/** @type {import("next").NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/db", "@workspace/ui"],
}

export default nextConfig
