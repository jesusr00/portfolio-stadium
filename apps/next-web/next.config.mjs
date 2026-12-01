import { fileURLToPath } from "node:url"

/** @type {import("next").NextConfig} */
const nextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
  transpilePackages: ["@workspace/db", "@workspace/ui"],
}

export default nextConfig
