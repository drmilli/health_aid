/* eslint-disable @next/next/no-img-element -- ImageResponse renders plain <img> elements */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Source of the share banner (src/app/opengraph-image.jpg and twitter-image.jpg): the picture shown
// when a healthaid.cc link is shared on WhatsApp, Facebook, X, LinkedIn and others.
//
// The live banner is a compressed JPEG (WhatsApp skips large preview images). To change it:
// 1. Copy this file to src/app/opengraph-image.tsx and move the two .jpg files aside.
// 2. Run the web app, open http://localhost:3000/opengraph-image and save the PNG.
// 3. Convert it to a JPEG under 200 KB, save it as both .jpg files, and delete the copied .tsx.
export const alt = "Health Aid: find, book and pay for trusted healthcare";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const root = process.cwd();

async function dataUri(path: string, type: string) {
  return `data:${type};base64,${(await readFile(join(root, path))).toString("base64")}`;
}

export default async function Image() {
  const [heading, headingItalic, body, bodySemibold, mono, photo, mark, wordmark] = await Promise.all([
    readFile(join(root, "assets/fonts/LibreCaslonCondensed-Medium.ttf")),
    readFile(join(root, "assets/fonts/LibreCaslonCondensed-MediumItalic.ttf")),
    readFile(join(root, "assets/fonts/HankenGrotesk-Regular.ttf")),
    readFile(join(root, "assets/fonts/HankenGrotesk-SemiBold.ttf")),
    readFile(join(root, "assets/fonts/RobotoMono-Medium.ttf")),
    dataUri("public/images/landing/hero.jpg", "image/jpeg"),
    dataUri("assets/brand/mark.png", "image/png"),
    dataUri("public/brand/wordmark.png", "image/png"),
  ]);

  const sage = "#b1cc9f";
  const chip = {
    display: "flex",
    alignItems: "center",
    padding: "10px 22px",
    borderRadius: 999,
    border: `1.5px solid rgba(177,204,159,0.5)`,
    color: "#ffffff",
    fontSize: 22,
    fontWeight: 600,
    whiteSpace: "nowrap",
    flexShrink: 0,
  } as const;

  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", fontFamily: "Hanken Grotesk", background: "#1c2e1c" }}>
        <img src={photo} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover", objectPosition: "75% 30%" }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, rgba(28,46,28,0.97) 0%, rgba(42,69,41,0.93) 48%, rgba(42,69,41,0.5) 72%, rgba(42,69,41,0.05) 100%)",
          }}
        />
        {/* Soft sage glow, as on the site. */}
        <div style={{ position: "absolute", top: -180, left: -140, width: 520, height: 520, borderRadius: 999, display: "flex", backgroundImage: "radial-gradient(circle, rgba(177,204,159,0.22) 0%, rgba(177,204,159,0) 70%)" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: 820, height: 630, padding: "52px 68px" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#ffffff", borderRadius: 999, padding: "10px 24px 10px 16px" }}>
              <img src={mark} alt="" width={58} height={46} />
              <img src={wordmark} alt="" width={174} height={39} />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Roboto Mono", fontSize: 20, color: sage, letterSpacing: 2 }}>CONSULT · CARE · LIVE HEALTHIER</div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 18, color: "#ffffff", fontFamily: "Libre Caslon Condensed", fontSize: 80, lineHeight: 1.0 }}>
              <div style={{ display: "flex" }}>
                Your&nbsp;<span style={{ fontStyle: "italic", color: sage }}>trusted</span>&nbsp;partner
              </div>
              <div style={{ display: "flex" }}>in modern healthcare</div>
            </div>
            <div style={{ display: "flex", marginTop: 22, color: "rgba(255,255,255,0.86)", fontSize: 26, lineHeight: 1.4 }}>
              Book verified clinicians, see a doctor online and keep your records private.
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 26 }}>
              <span style={{ ...chip, background: sage, border: `1.5px solid ${sage}`, color: "#1c2e1c" }}>Verified clinicians</span>
              <span style={chip}>Online visits</span>
              <span style={chip}>Private records</span>
            </div>
          </div>

          <div style={{ display: "flex", fontFamily: "Roboto Mono", fontSize: 24, color: "rgba(255,255,255,0.92)" }}>healthaid.cc</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Libre Caslon Condensed", data: heading, weight: 500, style: "normal" },
        { name: "Libre Caslon Condensed", data: headingItalic, weight: 500, style: "italic" },
        { name: "Hanken Grotesk", data: body, weight: 400, style: "normal" },
        { name: "Hanken Grotesk", data: bodySemibold, weight: 600, style: "normal" },
        { name: "Roboto Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
