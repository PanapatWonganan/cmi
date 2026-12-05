import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  async rewrites() {
    // Proxy API calls to the Go backend (server/) during development.
    const api = process.env.API_URL ?? "http://localhost:8080"
    return [
      { source: "/api/:path*", destination: `${api}/api/:path*` },
      { source: "/uploads/:path*", destination: `${api}/uploads/:path*` },
    ]
  },
}

export default nextConfig
