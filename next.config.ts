import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Зураг бүр шинэ id-тай тул оновчилсон хувилбарыг удаан кэшлэнэ
    minimumCacheTTL: 31536000,
    formats: ["image/webp"],
    deviceSizes: [480, 640, 828, 1080, 1280],
    imageSizes: [64, 128, 256],
  },
};

export default nextConfig;
