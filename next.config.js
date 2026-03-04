/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ["truesweden.co", "www.truesweden.co"],
    },
  },
};

module.exports = nextConfig;