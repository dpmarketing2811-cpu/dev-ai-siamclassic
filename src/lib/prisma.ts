import { PrismaClient } from '@prisma/client';

if (process.env.NETLIFY_DB_URL && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith('file:'))) {
  process.env.DATABASE_URL = process.env.NETLIFY_DB_URL;
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
