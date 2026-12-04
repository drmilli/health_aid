import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadIcon, FlaskIcon, ShareIcon } from "@/components/app/icons";
import { Badge, Body, Panel, Screen, SampleTag, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { PreviewGate } from "@/features/commerce/preview-gate";
import { dayParts } from "@/features/providers/format";
import { resultById } from "@/features/records/sample";
import { TrendChart } from "@/features/records/trend-chart";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Result" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = env.demoMode ? resultById(id) : undefined;
  if (env.demoMode && !result) notFound();
  const latest = result?.points.at(-1);
  return (
    <PreviewGate title="Result" icon={FlaskIcon} backHref="/dashboard" description="Secure results with PDF reports, values and trends are coming soon.">
      {result && (
        <Screen>
          <ScreenHeader title={result.name} backHref="/records?tab=results" />
          <Body>
            <Panel>
              <div className="flex items-center gap-2"><Badge tone="success">Ready</Badge><SampleTag /></div>
              <p className="mt-3 text-sm text-text-muted">{result.lab}{latest ? ` · ${dayParts(latest.date).long}` : ""}</p>
              {latest && result.unit && (
                <>
                  <p className="mt-2 text-4xl font-semibold text-brand-900">{latest.value} <span className="text-base font-normal text-text-muted">{result.unit}</span></p>
                  <p className="mt-1 text-sm text-text-muted">Lab reference range: {result.range.low}–{result.range.high} {result.unit}</p>
                </>
              )}
              {result.report && <p className="mt-4 rounded-2xl bg-surface-muted p-4 text-sm">{result.report}</p>}
            </Panel>
            {result.points.length > 1 && (
              <Panel title="Trend"><TrendChart result={result} /><p className="mt-3 text-xs text-text-muted">Green band shows the lab&apos;s reference range.</p></Panel>
            )}
            <Panel>
              <p className="text-sm text-text">Questions about this result? Your clinician can explain what it means for you. Health Aid doesn&apos;t interpret results.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/records?tab=sharing" className={smallPrimary}><ShareIcon className="size-4" />Share with a doctor</Link>
                <button type="button" disabled className={`${secondaryButton} opacity-60`}><DownloadIcon className="size-4" />PDF report</button>
                <Link href="/search" className={secondaryButton}>Book a consultation</Link>
              </div>
            </Panel>
          </Body>
        </Screen>
      )}
    </PreviewGate>
  );
}
