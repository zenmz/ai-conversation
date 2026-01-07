import { PrismaClient } from '@/generated/prisma';
import { PrismaLibSql } from '@prisma/adapter-libsql';

// Get database URL from environment
const databaseUrl = process.env.DATABASE_URL || 'file:./prisma/dev.db';

// Create Prisma adapter for SQLite using LibSQL
const adapter = new PrismaLibSql({ url: databaseUrl });

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
