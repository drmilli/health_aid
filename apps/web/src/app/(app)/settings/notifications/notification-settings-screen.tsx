"use client";

import { useCallback, useEffect, useState } from "react";
import { isApiError, type NotificationPreferences } from "@health-aid/types";
import { Alert, Spinner } from "@health-aid/ui";
import { Body, Panel, Screen, Toggle, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

type Channel = "email" | "sms";
const channels: { key: Channel; label: string; description: string }[] = [
  { key: "email", label: "Email", description: "Sent to the email address you sign in with." },
  { key: "sms", label: "Text message (SMS)", description: "Sent to the phone number in your profile." },
];

export function NotificationSettingsScreen() {
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [saving, setSaving] = useState<Channel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(() => api.notifications.preferences().then(setPrefs, (caught) => setError(apiErrorMessage(caught))), []);

  useEffect(() => {
    let live = true;
    api.notifications.preferences().then(
      (next) => { if (live) setPrefs(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  async function change(key: Channel, value: boolean) {
    if (!prefs) return;
    setSaving(key);
    setError(null);
    setSaved(false);
    try {
      setPrefs(await api.notifications.savePreferences({ ...prefs, [key]: value }));
      setSaved(true);
    } catch (caught) {
      setError(apiErrorMessage(caught));
      // Changed on another device: show what is actually saved.
      if (isApiError(caught) && caught.code === "CONFLICT") await load();
    } finally {
      setSaving(null);
    }
  }

  return (
    <Screen>
      <ScreenHeader title="Notification settings" backHref="/notifications" />
      <Body>
        {error && <Alert tone="danger" title="Couldn't save your settings">{error}</Alert>}
        {prefs === null ? (
          error ? (
            <button type="button" onClick={() => { setError(null); void load(); }} className={`${secondaryButton} w-full`}>Try again</button>
          ) : (
            <div className="grid place-items-center py-16"><Spinner label="Loading your settings" /></div>
          )
        ) : (
          <>
            <Panel title="How we contact you">
              <div className="divide-y divide-border">
                {channels.map((channel) => (
                  <Toggle
                    key={channel.key}
                    label={channel.label}
                    description={saving === channel.key ? "Saving…" : channel.description}
                    checked={prefs[channel.key]}
                    onChange={(value) => { if (!saving) void change(channel.key, value); }}
                  />
                ))}
              </div>
            </Panel>
            <p role="status" className="text-sm text-success-700">{saved ? "Saved." : ""}</p>
            <p className="text-sm text-text-muted">
              Messages only say you have an update, never what it&apos;s about, so nobody looking at your phone or inbox can see details of your care.
              Every update also appears under Notifications in the app. Push notifications on this device are coming soon.
            </p>
          </>
        )}
      </Body>
    </Screen>
  );
}
