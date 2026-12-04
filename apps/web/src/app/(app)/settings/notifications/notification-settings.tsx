"use client";

import { useState } from "react";
import { Alert } from "@health-aid/ui";
import { Body, Panel, Screen, Toggle } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";

const topics = [
  { key: "appointments", label: "Appointments & reminders", description: "Booking confirmations and reminders before visits" },
  { key: "results", label: "Results ready", description: "When lab or imaging results arrive" },
  { key: "orders", label: "Orders & deliveries", description: "Pharmacist review, dispatch and delivery" },
  { key: "refills", label: "Refills & vaccinations", description: "Refill reminders and vaccination schedules" },
  { key: "payments", label: "Payments & refunds", description: "Receipts and refund updates" },
  { key: "offers", label: "Health tips & offers", description: "Occasional updates. Off by default" },
] as const;

const channels = [
  { key: "inApp", label: "In-app" },
  { key: "push", label: "Web push" },
  { key: "sms", label: "SMS" },
  { key: "email", label: "Email" },
] as const;

export function NotificationSettings() {
  const [topicOn, setTopicOn] = useState<Record<string, boolean>>({ appointments: true, results: true, orders: true, refills: true, payments: true, offers: false });
  const [channelOn, setChannelOn] = useState<Record<string, boolean>>({ inApp: true, push: true, sms: true, email: true });
  const [discreet, setDiscreet] = useState(true);
  const [quiet, setQuiet] = useState(false);

  return (
    <Screen>
      <ScreenHeader title="Notifications" backHref="/settings" />
      <Body>
        <Panel title="How we reach you">
          <div className="divide-y divide-border">
            {channels.map((channel) => (
              <Toggle key={channel.key} checked={channelOn[channel.key] ?? false} onChange={(value) => setChannelOn((current) => ({ ...current, [channel.key]: value }))} label={channel.label} />
            ))}
          </div>
        </Panel>
        <Panel title="What we tell you about">
          <div className="divide-y divide-border">
            {topics.map((topic) => (
              <Toggle key={topic.key} checked={topicOn[topic.key] ?? false} onChange={(value) => setTopicOn((current) => ({ ...current, [topic.key]: value }))} label={topic.label} description={topic.description} />
            ))}
          </div>
        </Panel>
        <Panel title="Privacy">
          <div className="divide-y divide-border">
            <Toggle checked={discreet} onChange={setDiscreet} label="Discreet notifications" description='Messages say "You have an update from Health Aid" without naming a doctor, specialty or medicine' />
            <Toggle checked={quiet} onChange={setQuiet} label="Quiet hours (10 PM – 7 AM)" description="Hold non-urgent messages overnight" />
          </div>
        </Panel>
        <Alert tone="info" title="Preview">Preferences aren&apos;t saved yet. They&apos;ll sync to your account when notifications launch.</Alert>
      </Body>
    </Screen>
  );
}
