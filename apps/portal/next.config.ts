import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera and microphone for online visits, delegated to Daily's call frame; passkeys on this site only.
  {
    key: "Permissions-Policy",
    value: 'camera=(self "https://*.daily.co"), microphone=(self "https://*.daily.co"), autoplay=(self "https://*.daily.co"), publickey-credentials-get=(self), publickey-credentials-create=(self), geolocation=()',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@health-aid/ui", "@health-aid/types", "@health-aid/validation"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
