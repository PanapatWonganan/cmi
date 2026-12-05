import type { NextConfig } from "next"

// BUILD_STATIC=1 → สร้าง static export สำหรับ embed เข้า Go binary (ดู build.sh)
const isExport = process.env.BUILD_STATIC === "1"

const nextConfig: NextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  ...(isExport
    ? { output: "export" as const, trailingSlash: true }
    : {
        async rewrites() {
          // Proxy API calls to the Go backend (server/) during development.
          const api = process.env.API_URL ?? "http://localhost:8080"
          return [
            { source: "/api/:path*", destination: `${api}/api/:path*` },
            { source: "/uploads/:path*", destination: `${api}/uploads/:path*` },
          ]
        },
      }),
}

export default nextConfig
