/**
 * Branded emails. Every email has an HTML version (table layout and inline styles, which mail apps
 * handle reliably) and a plain-text version. Nothing here may carry health details: notification
 * emails only invite the person to sign in.
 */

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

interface Layout {
  /** Shown by mail apps next to the subject; never contains the code or anything sensitive. */
  preheader: string;
  heading: string;
  paragraphs: string[];
  code?: string;
  action?: { label: string; url: string };
  /** Small print under the main content. */
  note?: string;
}

const BRAND = "#047a39";
const BRAND_DARK = "#063f2a";
const INK = "#10241a";
const MUTED = "#476556";
const LINE = "#d3e6d9";
const CANVAS = "#f3fbf5";
/** The logo's own greens, for the name in the header. */
const LOGO_DARK = "#015d34";
const LOGO_BRIGHT = "#07bf2c";

function escape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function site(appUrl: string): string {
  return appUrl.replace(/\/+$/, "");
}

function html(appUrl: string, layout: Layout): string {
  const base = site(appUrl);
  const host = new URL(base).host;
  const font = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const paragraphs = layout.paragraphs
    .map((text) => `<p style="margin:0 0 16px;font:400 16px/1.6 ${font};color:${INK};">${escape(text)}</p>`)
    .join("");
  const code = layout.code
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
        <tr><td align="center" style="background:${CANVAS};border:1px solid ${LINE};border-radius:14px;padding:22px 12px;">
          <div style="font:600 13px/1 ${font};letter-spacing:.08em;text-transform:uppercase;color:${MUTED};margin-bottom:12px;">Your code</div>
          <div style="font:700 36px/1 'SF Mono',Menlo,Consolas,monospace;letter-spacing:.32em;color:${BRAND_DARK};padding-left:.32em;">${escape(layout.code)}</div>
        </td></tr>
      </table>`
    : "";
  const action = layout.action
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
        <tr><td style="border-radius:999px;background:${BRAND};">
          <a href="${escape(layout.action.url)}" style="display:inline-block;padding:14px 28px;font:600 16px/1 ${font};color:#ffffff;text-decoration:none;border-radius:999px;">${escape(layout.action.label)}</a>
        </td></tr>
      </table>`
    : "";
  const note = layout.note
    ? `<p style="margin:8px 0 0;padding-top:16px;border-top:1px solid ${LINE};font:400 13px/1.6 ${font};color:${MUTED};">${escape(layout.note)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(layout.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${CANVAS};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escape(layout.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CANVAS};">
  <tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 4px 20px;">
        <!-- The name is text, so the header still reads "Healthaid" when images are blocked. -->
        <a href="${escape(base)}" style="text-decoration:none;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td width="40" valign="middle" style="width:40px;"><img src="${escape(base)}/brand/mark.png" width="40" height="32" alt="" style="display:block;width:40px;height:32px;border:0;"></td>
            <td style="padding-left:10px;font:800 22px/1 ${font};color:${LOGO_DARK};">Health<span style="color:${LOGO_BRIGHT};">aid</span></td>
          </tr></table>
        </a>
      </td></tr>
      <tr><td style="background:#ffffff;border:1px solid ${LINE};border-radius:20px;padding:36px 32px;">
        <h1 style="margin:0 0 16px;font:700 24px/1.3 ${font};color:${INK};">${escape(layout.heading)}</h1>
        ${paragraphs}${code}${action}${note}
      </td></tr>
      <tr><td style="padding:24px 8px 0;font:400 12px/1.6 ${font};color:${MUTED};text-align:center;">
        Health Aid · Find, book and pay for trusted healthcare<br>
        <a href="${escape(base)}" style="color:${MUTED};">${escape(host)}</a> · We'll never ask for your code by phone, text or chat.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

function text(appUrl: string, layout: Layout): string {
  return [
    layout.heading,
    "",
    ...layout.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    ...(layout.code ? [`Your code: ${layout.code}`, ""] : []),
    ...(layout.action ? [`${layout.action.label}: ${layout.action.url}`, ""] : []),
    ...(layout.note ? [layout.note, ""] : []),
    "Health Aid",
    site(appUrl),
    "We'll never ask for your code by phone, text or chat.",
  ].join("\n");
}

function render(appUrl: string, subject: string, layout: Layout): RenderedEmail {
  return { subject, text: text(appUrl, layout), html: html(appUrl, layout) };
}

/** The sign-in code. Patients and staff use the same email. */
export function signInCodeEmail(appUrl: string, code: string): RenderedEmail {
  return render(appUrl, "Your Health Aid sign-in code", {
    preheader: "Use this code to finish signing in. It expires in 10 minutes.",
    heading: "Your sign-in code",
    paragraphs: ["Enter this code on the Health Aid screen to finish signing in. It expires in 10 minutes."],
    code,
    note: "Didn't ask for this? You can ignore this email; nobody can sign in without the code. Never share it with anyone, including people who say they're from Health Aid.",
  });
}

/** Any update (booking, results, messages): never says what it is, only to sign in. */
export function notificationEmail(appUrl: string, title: string, body: string): RenderedEmail {
  return render(appUrl, title, {
    preheader: body,
    heading: title,
    paragraphs: [body, "For your privacy, we don't put health details in emails."],
    action: { label: "Open Health Aid", url: `${site(appUrl)}/dashboard` },
    note: "You're getting this because you have a Health Aid account. You can choose which updates you get in your account settings.",
  });
}
