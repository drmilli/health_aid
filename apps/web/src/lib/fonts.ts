import { Hanken_Grotesk, Libre_Caslon_Condensed, Roboto_Mono } from "next/font/google";

/** Body text. */
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });
/** Headings (h1–h3 pick it up from the tokens). */
const heading = Libre_Caslon_Condensed({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], variable: "--font-heading", display: "swap", adjustFontFallback: false });
/** Eyebrow labels. */
const label = Roboto_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-label", display: "swap" });

/** Put on <html> so the font variables in tokens.css resolve. */
export const fontVariables = `${body.variable} ${heading.variable} ${label.variable}`;
