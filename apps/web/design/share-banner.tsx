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
  const [regular, semibold, bold, photo, icon] = await Promise.all([
    readFile(join(root, "assets/fonts/Geist-Regular.ttf")),
    readFile(join(root, "assets/fonts/Geist-SemiBold.ttf")),
    readFile(join(root, "assets/fonts/Geist-Bold.ttf")),
    dataUri("public/images/landing/hero.jpg", "image/jpeg"),
    dataUri("public/icons/icon-192.png", "image/png"),
  ]);

  const chip = {
    display: "flex",
    alignItems: "center",
    padding: "10px 20px",
    borderRadius: 999,
    border: "1.5px solid rgba(255,255,255,0.35)",
    background: "rgba(255,255,255,0.10)",
    color: "#ffffff",
    fontSize: 22,
    fontWeight: 600,
    whiteSpace: "nowrap",
    flexShrink: 0,
  } as const;

  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", fontFamily: "Geist", background: "#123e58" }}>
        <img src={photo} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover", objectPosition: "75% 30%" }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, rgba(12,42,60,0.97) 0%, rgba(16,56,80,0.94) 46%, rgba(29,93,131,0.55) 70%, rgba(29,93,131,0.05) 100%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: 780, height: 630, padding: "56px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img src={icon} alt="" width={64} height={64} style={{ borderRadius: 16, border: "2px solid rgba(255,255,255,0.25)" }} />
            <span style={{ color: "#ffffff", fontSize: 38, fontWeight: 700, letterSpacing: -0.5 }}>Health Aid</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", color: "#ffffff", fontSize: 62, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5 }}>
              Your trusted partner in modern healthcare
            </div>
            <div style={{ display: "flex", color: "rgba(255,255,255,0.86)", fontSize: 27, fontWeight: 400, lineHeight: 1.4 }}>
              Book verified clinicians, see a doctor online and keep your records private.
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 6 }}>
              <span style={chip}>Verified clinicians</span>
              <span style={chip}>Online visits</span>
              <span style={chip}>Private records</span>
            </div>
          </div>

          <div style={{ display: "flex", color: "rgba(255,255,255,0.9)", fontSize: 26, fontWeight: 600 }}>healthaid.cc</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: semibold, weight: 600, style: "normal" },
        { name: "Geist", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
