import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, Environment } from "../../config/environment";
export interface MediaLeaseInput {
  room: string;
  participant: string;
  expiresAt: number;
  roomExpiresAt: number;
  mode: "video" | "audio";
}
export interface MediaLease {
  url: string;
  token: string;
  expiresAt: number;
}
export const VIDEO = Symbol("VIDEO");
export interface VideoAdapter {
  lease(input: MediaLeaseInput): Promise<MediaLease>;
  close(room: string): Promise<void>;
}
@Injectable()
export class DailyVideoAdapter implements VideoAdapter {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  private async request(path: string, method: string, body?: unknown) {
    if (this.env.VIDEO_PROVIDER !== "daily" || !this.env.DAILY_API_KEY)
      throw new ServiceUnavailableException();
    try {
      const response = await fetch(`https://api.daily.co/v1${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.env.DAILY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
      return response;
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async lease(input: MediaLeaseInput): Promise<MediaLease> {
    try {
      const room = encodeURIComponent(input.room);
      let response = await this.request(`/rooms/${room}`, "GET");
      if (response.status === 404)
        response = await this.request("/rooms", "POST", {
          name: input.room,
          privacy: "private",
          properties: {
            exp: input.roomExpiresAt,
            eject_at_room_exp: true,
            max_participants: 2,
            enforce_unique_user_ids: true,
            enable_chat: false,
            enable_screenshare: false,
            enable_recording: false,
            enable_transcription_storage: false,
            enable_knocking: false,
            enable_terse_logging: true,
          },
        });
      if (!response.ok) throw new ServiceUnavailableException();
      const data = (await response.json()) as {
        url?: string;
        privacy?: string;
        config?: { enable_recording?: unknown };
      };
      if (
        !data.url ||
        data.privacy !== "private" ||
        data.config?.enable_recording
      )
        throw new ServiceUnavailableException();
      const url = new URL(data.url);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".daily.co"))
        throw new ServiceUnavailableException();
      const tokenResponse = await this.request("/meeting-tokens", "POST", {
        properties: {
          room_name: input.room,
          user_id: input.participant,
          exp: input.expiresAt,
          eject_at_token_exp: true,
          is_owner: false,
          enable_screenshare: false,
          enable_recording_ui: false,
          start_cloud_recording: false,
          auto_start_transcription: false,
          start_video_off: input.mode === "audio",
          permissions: {
            canSend: input.mode === "audio" ? ["audio"] : ["audio", "video"],
            canAdmin: false,
          },
        },
      });
      if (!tokenResponse.ok) throw new ServiceUnavailableException();
      const token = (await tokenResponse.json()) as { token?: string };
      if (!token.token) throw new ServiceUnavailableException();
      return { url: data.url, token: token.token, expiresAt: input.expiresAt };
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async close(room: string) {
    const response = await this.request(
      `/rooms/${encodeURIComponent(room)}`,
      "POST",
      {
        properties: {
          exp: Math.floor(Date.now() / 1000),
          eject_at_room_exp: true,
        },
      },
    );
    if (!response.ok && response.status !== 404)
      throw new ServiceUnavailableException();
  }
}
