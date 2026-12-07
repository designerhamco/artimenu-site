import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Keep verification builds separate from the user's running development server.
  distDir: process.env.ARTIMENU_BUILD_DIR || ".next",
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  productionBrowserSourceMaps: false,
  enablePrerenderSourceMaps: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  redirects() {
    return [
      { source: "/apply/order", destination: "/apply", permanent: true },
      { source: "/services/order", destination: "/", permanent: true },
      { source: "/services/pro-v1", destination: "/", permanent: true },
      { source: "/services/qr-order", destination: "/", permanent: true },
      { source: "/services/smart-call", destination: "/", permanent: true },
      { source: "/services/custom", destination: "/apply/custom", permanent: true },
      { source: "/services/design-customizing", destination: "/apply/custom", permanent: true },
      { source: "/branding/visual-studio", destination: "/apply/custom", permanent: true },
      { source: "/branding/goods-package", destination: "/apply/custom", permanent: true },
      { source: "/branding/food-visual-art", destination: "/apply/custom", permanent: true },
      { source: "/store", destination: "/", permanent: true },
      { source: "/notifications", destination: "/mypage?tab=notifications", permanent: true },
    ];
  },
  // 내 메뉴판 썸네일 촬영 (2026-12-07): the serverless Chromium binary is read from disk at run time.
  outputFileTracingIncludes: {
    "/api/menu-thumbnails/*": ["./node_modules/@sparticuz/chromium/bin/**/*"],
  },
  images: {
    deviceSizes: [360, 640, 768, 1024, 1280, 1536],
    imageSizes: [48, 96, 160, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    preloadEntriesOnStart: false,
    serverSourceMaps: false,
    turbopackFileSystemCacheForBuild: true,
    webpackMemoryOptimizations: true,
  },
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
