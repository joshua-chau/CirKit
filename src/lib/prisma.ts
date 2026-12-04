import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

function createPrismaClient() {
  // Connects Prisma to PostgreSQL using the connection string from .env
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
  });

  return new PrismaClient({
    adapter,
  });
}

// Share one PrismaClient (and pg.Pool) per Node.js process in both dev (HMR)
// and production (separate Next.js route bundles).
const prisma = globalForPrisma.prisma ?? (globalForPrisma.prisma = createPrismaClient());

export default prisma;
