import { Controller, Get, Header } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { Public } from "../common/decorators/public.decorator";
import { DatabaseService } from "../database/database.service";

/**
 * A plain page at the server's base address, so a person opening it in a browser can see the
 * API is up. It says only whether the process and database are reachable: no versions, settings
 * or data. Monitoring should keep using /v1/health/ready.
 */
@ApiExcludeController()
@Controller()
export class StatusController {
  constructor(private readonly database: DatabaseService) {}

  @Public()
  @Get()
  @Header("Content-Type", "text/html; charset=utf-8")
  @Header("Cache-Control", "no-store")
  async status(): Promise<string> {
    const database = await this.database.isReady().catch(() => false);
    const checked = new Date().toUTCString();
    const row = (label: string, ok: boolean, good: string, bad: string) =>
      `<li><span class="dot ${ok ? "ok" : "bad"}"></span><span>${label}</span><strong>${ok ? good : bad}</strong></li>`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Health Aid API · ${database ? "Running" : "Degraded"}</title>
<style>
  :root { color-scheme: light dark; --bg:#f6f8f7; --card:#fff; --text:#13201b; --muted:#5b6b64; --line:#e3e9e6; --ok:#1f8a5b; --bad:#c2410c; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0f1513; --card:#17201d; --text:#e8efec; --muted:#9aaba4; --line:#26322e; --ok:#3ccf8e; --bad:#fb923c; } }
  * { box-sizing:border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:var(--bg); color:var(--text); font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif; padding:24px; }
  main { width:100%; max-width:440px; background:var(--card); border:1px solid var(--line); border-radius:20px; padding:28px; }
  .badge { display:inline-flex; align-items:center; gap:8px; font-size:13px; font-weight:600; padding:4px 12px; border-radius:999px; background:color-mix(in srgb, var(--${database ? "ok" : "bad"}) 14%, transparent); color:var(--${database ? "ok" : "bad"}); }
  h1 { margin:16px 0 4px; font-size:22px; }
  p { margin:0; color:var(--muted); font-size:14px; }
  ul { list-style:none; margin:24px 0 0; padding:0; border-top:1px solid var(--line); }
  li { display:flex; align-items:center; gap:10px; padding:12px 0; border-bottom:1px solid var(--line); font-size:15px; }
  li strong { margin-left:auto; font-weight:600; }
  .dot { width:10px; height:10px; border-radius:50%; }
  .ok { background:var(--ok); } .bad { background:var(--bad); }
  footer { margin-top:20px; font-size:12px; color:var(--muted); }
</style>
</head>
<body>
<main>
  <span class="badge"><span class="dot ${database ? "ok" : "bad"}"></span>${database ? "All systems running" : "Partly unavailable"}</span>
  <h1>Health Aid API</h1>
  <p>${database ? "The server is up and connected to its database." : "The server is up, but it can't reach its database right now."}</p>
  <ul>
    ${row("Server", true, "Running", "Down")}
    ${row("Database", database, "Connected", "Not reachable")}
  </ul>
  <footer>Checked ${checked}. This page is for people; apps use /v1.</footer>
</main>
</body>
</html>`;
  }
}
