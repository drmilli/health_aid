import { ApiError } from "@health-aid/types";
import { tokenStore } from "@/features/auth/token-store";
import { env } from "@/lib/env";

const extension: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg" };

/**
 * Downloads a private record file with the in-memory access token and hands it to the browser
 * as a short-lived Blob URL. The file never gets a shareable link.
 */
export async function downloadRecordFile(path: string, name: string): Promise<void> {
  const fetchWith = (token: string | null) =>
    fetch(`${env.apiBaseUrl.replace(/\/+$/, "")}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "omit",
      cache: "no-store",
    });
  let response: Response;
  try {
    response = await fetchWith(tokenStore.get());
    if (response.status === 401) response = await fetchWith(await tokenStore.refresh());
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach Health Aid.");
  }
  if (!response.ok) throw new ApiError(response.status, response.status === 404 ? "NOT_FOUND" : "INTERNAL_ERROR", "Download failed");

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}.${extension[blob.type] ?? "bin"}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
