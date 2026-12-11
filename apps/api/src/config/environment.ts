import { isIP } from "node:net";
import { z } from "zod";

const optionalSecret = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);
export const environmentSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    AI_PROVIDER: z.enum(["disabled", "nvidia"]).default("disabled"),
    NVIDIA_API_KEY: optionalSecret,
    NVIDIA_MODEL: optionalSecret,
    AI_REAL_DATA_ENABLED: z.enum(["false", "true"]).default("false"),
    AI_METRICS_RETENTION_MS: z.coerce
      .number()
      .int()
      .min(0)
      .max(604800000)
      .default(0),
    AI_METRICS_POLICY_REFERENCE: optionalSecret,
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_HOST: z.string().default("127.0.0.1"),
    TRUST_PROXY_IPS: z.string().default(""),
    /**
     * Number of reverse-proxy hops to trust when proxy IPs aren't fixed (Render: 1). Express then
     * takes the client address from the right of X-Forwarded-For, so callers can't forge it.
     */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
    /**
     * Shared with the web app's server (never NEXT_PUBLIC). When the web app passes API requests
     * through its own domain, it sends the visitor's address with this secret, so rate limits
     * apply per visitor instead of to the web host's few addresses. At least 32 characters.
     */
    API_PROXY_SECRET: optionalSecret,
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:3000,http://localhost:3001"),
    /**
     * Where the payment page sends the patient afterwards, e.g. https://app.example.com/payments/return.
     * Paystack appends ?reference=<payment id>. The page must not treat the redirect as proof of payment.
     */
    PAYMENT_RETURN_URL: z.string().optional(),
    DATABASE_URL: optionalSecret,
    AUTH_OTP_SECRET: optionalSecret,
    /**
     * "gmail" sends through a Gmail or Google Workspace account (an app password, over SMTP port 465).
     * "console" prints sign-in codes to the API's own output, for local development only.
     */
    EMAIL_PROVIDER: z.enum(["disabled", "brevo", "gmail", "resend", "appsscript", "console"]).default("disabled"),
    /**
     * "brevo" sends through Brevo's HTTPS API (works where mail ports are blocked). EMAIL_FROM must
     * be an address on a domain verified in Brevo, e.g. "Health Aid <no-reply@healthaid.cc>".
     */
    BREVO_API_KEY: optionalSecret,
    /** The public website, used for links and the logo in emails. */
    PUBLIC_APP_URL: z.string().default("https://healthaid.cc"),
    /**
     * "appsscript" sends through a Google Apps Script web app on the sending Gmail account, over
     * HTTPS (for hosts that block mail ports). APPS_SCRIPT_URL is the web app's /exec address;
     * APPS_SCRIPT_SECRET is the shared secret also stored in the script's properties.
     */
    APPS_SCRIPT_URL: optionalSecret,
    APPS_SCRIPT_SECRET: optionalSecret,
    /**
     * Test mode, until real email works: for these addresses only (comma-separated, at most 10),
     * sign-in codes are returned to the screen instead of emailed. Anyone who knows one of these
     * addresses can sign in as it, so use them only for test accounts. Leave empty to turn off.
     */
    SIGN_IN_TEST_EMAILS: z.string().default(""),
    RESEND_API_KEY: optionalSecret,
    GMAIL_USER: z.preprocess((value) => (value === "" ? undefined : value), z.email().optional()),
    /** A 16-character Google app password (spaces allowed), never the account's normal password. */
    GMAIL_APP_PASSWORD: z.preprocess(
      (value) => (typeof value === "string" ? value.replace(/\s+/g, "") || undefined : value),
      z.string().length(16).optional(),
    ),
    /**
     * Staff passkeys. WEBAUTHN_RP_ID is the domain passkeys belong to (e.g. "example.com"; the portal
     * must be on it or a subdomain). WEBAUTHN_ORIGINS lists the portal origin(s) allowed to use them.
     * Staff sign-in is unavailable until both are set.
     */
    WEBAUTHN_RP_ID: optionalSecret,
    WEBAUTHN_ORIGINS: optionalSecret,
    /** Optional for Gmail: defaults to "Health Aid <GMAIL_USER>". */
    EMAIL_FROM: optionalSecret,
    // Spaces around a pasted value would otherwise make every consent check fail.
    DATA_PROCESSING_CONSENT_VERSION: z.preprocess(
      (value) => (typeof value === "string" ? value.trim() || undefined : value),
      z.string().min(1).optional(),
    ),
    TELEHEALTH_CONSENT_VERSION: z.preprocess(
      (value) => (typeof value === "string" ? value.trim() || undefined : value),
      z.string().min(1).optional(),
    ),
    VIDEO_PROVIDER: z.enum(["disabled", "daily"]).default("disabled"),
    DAILY_API_KEY: optionalSecret,
    PAYSTACK_SECRET_KEY: optionalSecret,
    PAYSTACK_WEBHOOK_SECRET: optionalSecret,
    WHOP_API_KEY: optionalSecret,
    WHOP_WEBHOOK_SECRET: optionalSecret,
    WHOP_ACCOUNT_ID: optionalSecret,
    WHOP_MODE: z.enum(["sandbox", "live"]).default("sandbox"),
    WHOP_NGN_ENABLED: z.enum(["false", "true"]).default("false"),
    /** Run the payment and operations workers inside the API, for hosts without cron jobs. */
    RUN_JOBS_IN_API: z.enum(["false", "true"]).default("false"),
    FILE_SCAN_URL: optionalSecret,
    FILE_SCAN_TOKEN: optionalSecret,
    AFRICAS_TALKING_API_KEY: optionalSecret,
    AFRICAS_TALKING_USERNAME: optionalSecret,
    AFRICAS_TALKING_SENDER: optionalSecret,
    VAPID_PUBLIC_KEY: optionalSecret,
    VAPID_PRIVATE_KEY: optionalSecret,
    VAPID_SUBJECT: optionalSecret,
    CLOUDINARY_CLOUD_NAME: optionalSecret,
    CLOUDINARY_API_KEY: optionalSecret,
    CLOUDINARY_API_SECRET: optionalSecret,
  })
  .superRefine((env, ctx) => {
    if (
      env.AI_PROVIDER === "nvidia" &&
      (!env.NVIDIA_API_KEY ||
        !env.NVIDIA_MODEL ||
        !/^nvidia\/[a-z0-9._-]{1,150}$/.test(env.NVIDIA_MODEL))
    )
      ctx.addIssue({
        code: "custom",
        path: ["AI_PROVIDER"],
        message: "Configure NVIDIA credentials and a selected NVIDIA model",
      });
    if (env.AI_METRICS_RETENTION_MS > 0 && !env.AI_METRICS_POLICY_REFERENCE)
      ctx.addIssue({
        code: "custom",
        path: ["AI_METRICS_RETENTION_MS"],
        message: "Metrics retention requires an approved policy reference",
      });
    const push = [
      env.VAPID_PUBLIC_KEY,
      env.VAPID_PRIVATE_KEY,
      env.VAPID_SUBJECT,
    ];
    if (push.some(Boolean) && !push.every(Boolean))
      ctx.addIssue({
        code: "custom",
        path: ["VAPID_PUBLIC_KEY"],
        message: "Configure all VAPID fields together",
      });
    if (
      Boolean(env.AFRICAS_TALKING_API_KEY) !==
      Boolean(env.AFRICAS_TALKING_USERNAME)
    )
      ctx.addIssue({
        code: "custom",
        path: ["AFRICAS_TALKING_API_KEY"],
        message: "Configure SMS credentials together",
      });

    if (Boolean(env.FILE_SCAN_URL) !== Boolean(env.FILE_SCAN_TOKEN))
      ctx.addIssue({
        code: "custom",
        path: ["FILE_SCAN_URL"],
        message: "Configure scanner URL and token together",
      });
    if (env.FILE_SCAN_URL) {
      try {
        const u = new URL(env.FILE_SCAN_URL);
        if (u.protocol !== "https:" || u.username || u.password)
          throw new Error();
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["FILE_SCAN_URL"],
          message: "Scanner requires HTTPS",
        });
      }
    }
    if (
      env.WHOP_NGN_ENABLED === "true" &&
      (!env.WHOP_API_KEY || !env.WHOP_ACCOUNT_ID || !env.WHOP_WEBHOOK_SECRET)
    )
      ctx.addIssue({
        code: "custom",
        path: ["WHOP_NGN_ENABLED"],
        message: "Whop credentials required",
      });
    if (env.VIDEO_PROVIDER === "daily" && !env.DAILY_API_KEY)
      ctx.addIssue({
        code: "custom",
        path: ["VIDEO_PROVIDER"],
        message: "Video credentials required",
      });
    if (env.AUTH_OTP_SECRET && env.AUTH_OTP_SECRET.length < 32) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_OTP_SECRET"],
        message: "At least 32 characters required",
      });
    }
    if (
      env.EMAIL_PROVIDER === "console" &&
      (env.NODE_ENV === "production" || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Console codes are for local development only and need an OTP secret",
      });
    }
    if (
      env.EMAIL_PROVIDER === "gmail" &&
      (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Gmail account, app password and OTP secret required",
      });
    }
    if (
      env.EMAIL_PROVIDER === "brevo" &&
      (!env.BREVO_API_KEY || !env.EMAIL_FROM || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Brevo API key, EMAIL_FROM and OTP secret required",
      });
    }
    if (env.EMAIL_FROM && !parseSender(env.EMAIL_FROM))
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_FROM"],
        message: 'Use "Name <address@domain>" or just the address',
      });
    try {
      const site = new URL(env.PUBLIC_APP_URL);
      if (
        site.origin !== env.PUBLIC_APP_URL.replace(/\/+$/, "") ||
        (site.protocol !== "https:" &&
          !(env.NODE_ENV !== "production" && site.hostname === "localhost"))
      )
        throw new Error();
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["PUBLIC_APP_URL"],
        message: "Use the site's https origin, e.g. https://healthaid.cc",
      });
    }
    if (
      env.EMAIL_PROVIDER === "appsscript" &&
      (!env.APPS_SCRIPT_URL || !env.APPS_SCRIPT_SECRET || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Apps Script URL, secret and OTP secret required",
      });
    }
    if (env.APPS_SCRIPT_URL) {
      try {
        const url = new URL(env.APPS_SCRIPT_URL);
        if (
          url.protocol !== "https:" ||
          url.hostname !== "script.google.com" ||
          !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) ||
          url.search ||
          url.username ||
          url.password
        )
          throw new Error();
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["APPS_SCRIPT_URL"],
          message: "Use the web app's https://script.google.com/macros/s/<id>/exec address",
        });
      }
    }
    if (env.API_PROXY_SECRET && env.API_PROXY_SECRET.length < 32)
      ctx.addIssue({
        code: "custom",
        path: ["API_PROXY_SECRET"],
        message: "At least 32 characters required",
      });
    if (env.APPS_SCRIPT_SECRET && env.APPS_SCRIPT_SECRET.length < 32)
      ctx.addIssue({
        code: "custom",
        path: ["APPS_SCRIPT_SECRET"],
        message: "At least 32 characters required",
      });
    {
      const testEmails = env.SIGN_IN_TEST_EMAILS.split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      if (
        testEmails.length > 10 ||
        testEmails.some((value) => !z.email().safeParse(value).success)
      )
        ctx.addIssue({
          code: "custom",
          path: ["SIGN_IN_TEST_EMAILS"],
          message: "Up to 10 email addresses, comma-separated",
        });
    }
    if (
      env.EMAIL_PROVIDER === "resend" &&
      (!env.RESEND_API_KEY || !env.EMAIL_FROM || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Email credentials and OTP secret required",
      });
    }
    if (env.TRUST_PROXY_HOPS > 0 && env.TRUST_PROXY_IPS.trim())
      ctx.addIssue({
        code: "custom",
        path: ["TRUST_PROXY_HOPS"],
        message: "Use either TRUST_PROXY_IPS or TRUST_PROXY_HOPS, not both",
      });
    for (const address of env.TRUST_PROXY_IPS.split(",")
      .map((value) => value.trim())
      .filter(Boolean)) {
      if (!isIP(address))
        ctx.addIssue({
          code: "custom",
          path: ["TRUST_PROXY_IPS"],
          message: "Use explicit proxy IP addresses",
        });
    }
    const credentials = [
      env.CLOUDINARY_CLOUD_NAME,
      env.CLOUDINARY_API_KEY,
      env.CLOUDINARY_API_SECRET,
    ];
    if (credentials.some(Boolean) && !credentials.every(Boolean)) {
      ctx.addIssue({
        code: "custom",
        path: ["CLOUDINARY"],
        message: "Configure all Cloudinary credentials together",
      });
    }
    if (env.NODE_ENV === "production" && !env.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "Required in production",
      });
    }
    for (const origin of env.CORS_ORIGINS.split(",")) {
      try {
        const url = new URL(origin.trim());
        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.origin !== origin.trim() ||
          (env.NODE_ENV === "production" && url.protocol !== "https:")
        )
          throw new Error();
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["CORS_ORIGINS"],
          message: "Use explicit HTTP origins; HTTPS in production",
        });
      }
    }
    if (env.WEBAUTHN_RP_ID || env.WEBAUTHN_ORIGINS) {
      const rpId = env.WEBAUTHN_RP_ID ?? "";
      const corsOrigins = env.CORS_ORIGINS.split(",").map((value) => value.trim());
      const valid =
        /^[a-z0-9.-]+$/.test(rpId) &&
        !!env.WEBAUTHN_ORIGINS &&
        env.WEBAUTHN_ORIGINS.split(",").every((origin) => {
          try {
            const url = new URL(origin.trim());
            return (
              url.origin === origin.trim() &&
              corsOrigins.includes(url.origin) &&
              (url.protocol === "https:" || (env.NODE_ENV !== "production" && url.hostname === "localhost")) &&
              (url.hostname === rpId || url.hostname.endsWith(`.${rpId}`))
            );
          } catch {
            return false;
          }
        });
      if (!valid)
        ctx.addIssue({
          code: "custom",
          path: ["WEBAUTHN_ORIGINS"],
          message:
            "Set WEBAUTHN_RP_ID and WEBAUTHN_ORIGINS together; each origin must be on CORS_ORIGINS, on the RP domain, and HTTPS (localhost allowed outside production)",
        });
    }
    if (env.PAYMENT_RETURN_URL) {
      try {
        const url = new URL(env.PAYMENT_RETURN_URL);
        const origins = env.CORS_ORIGINS.split(",").map((value) =>
          value.trim(),
        );
        if (
          !origins.includes(url.origin) ||
          url.search ||
          url.hash ||
          (env.NODE_ENV === "production" && url.protocol !== "https:")
        )
          throw new Error();
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["PAYMENT_RETURN_URL"],
          message:
            "Use a URL on one of CORS_ORIGINS, without query or fragment; HTTPS in production",
        });
      }
    }
    if (env.DATABASE_URL) {
      try {
        const url = new URL(env.DATABASE_URL);
        if (!["postgres:", "postgresql:"].includes(url.protocol))
          throw new Error();
        const local = ["localhost", "127.0.0.1", "[::1]"].includes(
          url.hostname,
        );
        if (
          (env.NODE_ENV === "production" || !local) &&
          url.searchParams.get("sslmode") !== "verify-full"
        )
          throw new Error();
      } catch {
        ctx.addIssue({
          code: "custom",
          path: ["DATABASE_URL"],
          message:
            "Use a PostgreSQL URL; remote connections require sslmode=verify-full",
        });
      }
    }
  });
export type Environment = z.infer<typeof environmentSchema>;

/** Splits "Name <address@domain>" (or a bare address) into its parts; null if malformed. */
export function parseSender(value: string): { name?: string; email: string } | null {
  const trimmed = value.trim();
  const match = /^(?:"?([^"<>]{1,80}?)"?\s*)?<([^<>\s@]+@[^<>\s@]+\.[^<>\s@]+)>$/.exec(trimmed);
  if (match) return { name: match[1]?.trim() || undefined, email: match[2]! };
  return /^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(trimmed) ? { email: trimmed } : null;
}

/** Test-mode addresses (see SIGN_IN_TEST_EMAILS), lower-cased. */
export function isSignInTestEmail(env: Environment, email: string): boolean {
  const wanted = email.trim().toLowerCase();
  return env.SIGN_IN_TEST_EMAILS.split(",").some(
    (value) => value.trim().toLowerCase() === wanted && wanted.length > 0,
  );
}
export const ENVIRONMENT = Symbol("ENVIRONMENT");

export function parseEnvironment(input: NodeJS.ProcessEnv): Environment {
  // Hosts such as Render assign the listening port through PORT, and route traffic to it from
  // outside the machine, so the API must then listen on all interfaces unless told otherwise.
  // Without PORT (local development) it stays on 127.0.0.1.
  const hosted = Boolean(input.PORT);
  const source = {
    ...input,
    ...(hosted && !input.API_PORT ? { API_PORT: input.PORT } : {}),
    ...(hosted && !input.API_HOST ? { API_HOST: "0.0.0.0" } : {}),
  };
  const result = environmentSchema.safeParse(source);
  if (!result.success) {
    // Never stringify the input or a validator error that might include secrets.
    throw new Error(
      `Invalid environment fields: ${[...new Set(result.error.issues.map((issue) => issue.path.join(".")))].join(", ")}`,
    );
  }
  return result.data;
}
