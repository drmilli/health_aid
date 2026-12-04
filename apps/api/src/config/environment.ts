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
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_HOST: z.string().default("127.0.0.1"),
    TRUST_PROXY_IPS: z.string().default(""),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:3000,http://localhost:3001"),
    DATABASE_URL: optionalSecret,
    AUTH_OTP_SECRET: optionalSecret,
    EMAIL_PROVIDER: z.enum(["disabled", "resend"]).default("disabled"),
    RESEND_API_KEY: optionalSecret,
    EMAIL_FROM: optionalSecret,
    DATA_PROCESSING_CONSENT_VERSION: optionalSecret,
    TELEHEALTH_CONSENT_VERSION: optionalSecret,
    VIDEO_PROVIDER: z.enum(["disabled", "daily"]).default("disabled"),
    DAILY_API_KEY: optionalSecret,
    PAYSTACK_SECRET_KEY: optionalSecret,
    PAYSTACK_WEBHOOK_SECRET: optionalSecret,
    WHOP_API_KEY: optionalSecret,
    WHOP_WEBHOOK_SECRET: optionalSecret,
    WHOP_ACCOUNT_ID: optionalSecret,
    WHOP_MODE: z.enum(["sandbox", "live"]).default("sandbox"),
    WHOP_NGN_ENABLED: z.enum(["false", "true"]).default("false"),
    FILE_SCAN_URL: optionalSecret,
    FILE_SCAN_TOKEN: optionalSecret,
    CLOUDINARY_CLOUD_NAME: optionalSecret,
    CLOUDINARY_API_KEY: optionalSecret,
    CLOUDINARY_API_SECRET: optionalSecret,
  })
  .superRefine((env, ctx) => {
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
      env.EMAIL_PROVIDER === "resend" &&
      (!env.RESEND_API_KEY || !env.EMAIL_FROM || !env.AUTH_OTP_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["EMAIL_PROVIDER"],
        message: "Email credentials and OTP secret required",
      });
    }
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
export const ENVIRONMENT = Symbol("ENVIRONMENT");

export function parseEnvironment(input: NodeJS.ProcessEnv): Environment {
  const result = environmentSchema.safeParse(input);
  if (!result.success) {
    // Never stringify the input or a validator error that might include secrets.
    throw new Error(
      `Invalid environment fields: ${[...new Set(result.error.issues.map((issue) => issue.path.join(".")))].join(", ")}`,
    );
  }
  return result.data;
}
