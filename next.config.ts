import type { NextConfig } from "next";

// The preview demo (see demo/README.md): every outside service is swapped for a
// fake at build time. Never in production, and never from main.
const DEMO =
  process.env.VERCEL_ENV !== "production" &&
  process.env.VERCEL_GIT_COMMIT_REF !== "main" &&
  (process.env.DEMO_MODE === "1" ||
    (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "claude/preview"));

const demoFakes = {
  "@clerk/nextjs": "./demo/fakes/clerk.tsx",
  "@clerk/nextjs/server": "./demo/fakes/clerk-server.ts",
  "@clerk/clerk-sdk-node": "./demo/fakes/clerk-server.ts",
  "firebase/app": "./demo/fakes/firebase-app.ts",
  "firebase/analytics": "./demo/fakes/firebase-analytics.ts",
  "firebase/auth": "./demo/fakes/firebase-auth.ts",
  "firebase/firestore": "./demo/fakes/firestore.ts",
  "firebase-admin/app": "./demo/fakes/firebase-admin-app.ts",
  "firebase-admin/auth": "./demo/fakes/firebase-admin-auth.ts",
  stripe: "./demo/fakes/stripe.ts",
  "@stripe/stripe-js": "./demo/fakes/stripe-js.ts",
  "@stripe/react-stripe-js": "./demo/fakes/stripe-react.tsx",
  nodemailer: "./demo/fakes/nodemailer.ts",
  // Demo email links are on screen, so they are never signed with a real secret.
  "@/lib/auth/completion-tokens": "./demo/fakes/completion-tokens.ts",
  "@vercel/blob": "./demo/fakes/blob.ts",
  "@/lib/files/store": "./demo/fakes/file-store.ts",
  "@/lib/payments/auto-release-status": "./demo/fakes/auto-release-status.ts",
  "posthog-js": "./demo/fakes/posthog.ts",
  "@vercel/analytics/next": "./demo/fakes/analytics.tsx",
  "@demo/jar": { browser: "./demo/jar.browser.ts", default: "./demo/jar.server.ts" },
};

// In the demo the browser may talk to this site only (map pictures aside).
const demoPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://cdn.jsdelivr.net https://unpkg.com",
  "font-src 'self' data:",
  // blob: is what the photo cropper reads its own picture from; nothing leaves the browser.
  "connect-src 'self' blob:",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const config: NextConfig = {
  ...(DEMO && {
    env: { NEXT_PUBLIC_DEMO: "1" },
    turbopack: { resolveAlias: demoFakes },
    pageExtensions: ["tsx", "ts", "jsx", "js", "demo.tsx"],
  }),
  typescript: {
    ignoreBuildErrors: true,
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // SAMEORIGIN, not DENY: the admin preview shows the app in a frame.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: DEMO ? demoPolicy : "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=()" },
        ],
      },
      {
        // Mail apps load the email fonts from outside the site.
        source: "/email/:path*",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        // A photo's address never changes what it shows, so the browser keeps it a while.
        source: "/api/files/photos/:path*",
        headers: [{ key: "Cache-Control", value: "private, max-age=86400" }],
      },
    ];
  },
  async rewrites() {
    if (DEMO) return [];
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
      {
        source: "/ingest/decide",
        destination: "https://us.i.posthog.com/decide",
      },
    ];
  },
  // Required by PostHog's reverse-proxy setup — without this, Next's
  // automatic trailing-slash redirect can break the /ingest/decide POST.
  skipTrailingSlashRedirect: true,
};

export default config;
