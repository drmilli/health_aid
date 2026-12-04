"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { CheckIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Panel, Screen, Toggle } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";

const languages = [
  { code: "en", label: "English", available: true },
  { code: "pcm", label: "Nigerian Pidgin", available: false },
  { code: "ha", label: "Hausa", available: false },
  { code: "yo", label: "Yorùbá", available: false },
  { code: "ig", label: "Igbo", available: false },
  { code: "fr", label: "Français", available: false },
];

export function LanguageSettings() {
  const [size, setSize] = useState<"default" | "large" | "larger">("default");
  const [reduceMotion, setReduceMotion] = useState(false);

  function applySize(value: typeof size) {
    setSize(value);
    // Session-only preview: scales rem-based sizes across the app.
    document.documentElement.style.fontSize = value === "default" ? "" : value === "large" ? "112.5%" : "125%";
  }

  return (
    <Screen>
      <ScreenHeader title="Language & accessibility" backHref="/settings" />
      <Body>
        <Panel title="Language">
          <ul className="divide-y divide-border">
            {languages.map((language) => (
              <li key={language.code} className={cn("flex items-center justify-between py-3 text-sm", !language.available && "text-text-muted")}>
                <span className="font-medium">{language.label}</span>
                {language.available ? <CheckIcon className="size-5 text-brand-600" aria-label="Selected" /> : <Badge tone="muted">Coming soon</Badge>}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Text size">
          <ChoiceChips name="size" value={size} onChange={applySize} options={[{ value: "default", label: "Default" }, { value: "large", label: "Large" }, { value: "larger", label: "Larger" }]} />
          <p className="mt-3 text-sm text-text-muted">Preview of how text will look across Health Aid.</p>
        </Panel>
        <Panel title="Display">
          <Toggle checked={reduceMotion} onChange={setReduceMotion} label="Reduce motion" description="Health Aid also follows your device setting" />
        </Panel>
        <p className="text-xs text-text-muted">Currency is shown in Naira (₦) and times in Lagos time (WAT).</p>
      </Body>
    </Screen>
  );
}
