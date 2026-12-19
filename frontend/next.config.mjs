/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: process.env.NEXT_OUTPUT?.trim() === "standalone" ? "standalone" : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
