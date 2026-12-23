import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {},
  // output: "export", // Uncomment if building for Capacitor (Static HTML)
  images: {
    unoptimized: true, // Required if output: "export"
  },
};

export default withPWA(nextConfig);
