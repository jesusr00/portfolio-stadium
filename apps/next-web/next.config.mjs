import { fileURLToPath } from "node:url"

/** @type {import("next").NextConfig} */
const nextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  transpilePackages: ["@workspace/db", "@workspace/ui"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  headers() {
    return [
      {
        source: "/estadio/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600" }],
      },
    ]
  },
  redirects() {
    return [
      { source: "/acceso", destination: "/sign-in", permanent: true },
      { source: "/mi-porfolio", destination: "/my-portfolio", permanent: true },
      { source: "/votacion", destination: "/vote", permanent: true },
      { source: "/puntos", destination: "/feedback", permanent: true },
    ]
  },
}

export default nextConfig
