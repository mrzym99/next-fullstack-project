// src/server/db.ts
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  // 生产 serverless 每个实例只留 1 条连接，否则实例一多就打满数据库连接上限
  max: process.env.VERCEL ? 1 : 10,
  // 默认 0 = 永不超时，池满时会一直挂着而不是报错
  connectionTimeoutMillis: 5_000,
});

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
