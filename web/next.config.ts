import type { NextConfig } from "next";

// Where the FastAPI backend (ai/) listens: https://iwdc-1.onrender.com when
// using the deployed backend on Render, http://localhost:8000 when running
// ai/ locally.
// Server-side only: the browser never sees it, it calls the paths below on
// this app and Next.js forwards the request. That keeps phone testing to a
// single tunnel and avoids HTTPS-page -> HTTP-backend mixed content and CORS.
const aiApiOrigin = process.env.AI_API_ORIGIN?.replace(/\/+$/, "");

const AI_API_PATHS = [
  "/api/analyze-food",
  "/api/ingredient-detail",
  "/api/foods",
  "/api/foods/:foodId",
  "/api/chat",
];

// The proxy gives up after 30 s by default. The Render backend can take
// longer: a free instance waking from sleep needs ~50 s, and /api/chat waits
// up to 45 s for the local Ollama model before falling back to Gemini.
const AI_PROXY_TIMEOUT_MS = 120_000;

// Forwarded to the backend's root, a cheap reply with no AI or database
// work: BackendWarmup requests it when the app opens so a sleeping Render
// instance starts waking before the user needs it.
const AI_WAKE_PATH = "/api/ai-wake";

if (!aiApiOrigin) {
  console.warn(
    `[next.config] AI_API_ORIGIN is not set, so ${AI_API_PATHS.join(", ")} will 404 instead of reaching the AI backend.`,
  );
}

const nextConfig: NextConfig = {
  // Allow the cloudflared quick-tunnel origin (random *.trycloudflare.com
  // subdomain each run) to request dev-only assets/HMR; Next.js blocks
  // cross-origin dev requests by default, which otherwise breaks hydration
  // (page renders, but onClick handlers never attach) when testing over a
  // tunnel from a phone.
  allowedDevOrigins: ["*.trycloudflare.com"],

  experimental: {
    proxyTimeout: AI_PROXY_TIMEOUT_MS,
  },

  async rewrites() {
    if (!aiApiOrigin) return [];
    return [
      ...AI_API_PATHS.map((path) => ({
        source: path,
        destination: `${aiApiOrigin}${path}`,
      })),
      { source: AI_WAKE_PATH, destination: `${aiApiOrigin}/` },
    ];
  },
};

export default nextConfig;
