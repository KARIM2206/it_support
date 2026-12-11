import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { seedSlaPolicies } from "./sla";
import { seedDepartments } from "./departments";
import { seedUsers } from "./users";
import { seedAssets } from "./assets";
import { seedTickets } from "./tickets";
import { seedTroubleshootingCases } from "./troubleshooting";
import { seedKbArticles } from "./kb";

async function main() {
  if (process.env.VERCEL_ENV === "production") {
    throw new Error(
      "Refusing to run destructive seed inside VERCEL_ENV=production runtime."
    );
  }

  const rawConnectionString =
    process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!rawConnectionString) {
    throw new Error("DATABASE_URL or DIRECT_URL must be set to run seed.");
  }

  const connectionString = rawConnectionString.replace(
    /([?&])sslmode=require(?=&|$)/g,
    "$1sslmode=verify-full"
  );

  const host = new URL(connectionString).hostname;
  console.log(`Seeding database on host: ${host}`);

  const adapter = new PrismaPg({ connectionString });
  const db = new PrismaClient({ adapter });

  try {
    await db.$executeRawUnsafe(`
      TRUNCATE TABLE
        "TicketKbLink",
        "KbArticle",
        "DiagnosticStep",
        "TroubleshootingCase",
        "Comment",
        "Ticket",
        "Asset",
        "AuditLog",
        "LoginAttempt",
        "User",
        "Department",
        "SlaPolicy"
      RESTART IDENTITY CASCADE;
    `);

    const now = new Date();
    await seedSlaPolicies(db);
    const departments = await seedDepartments(db);
    const users = await seedUsers(db, departments, now);
    const assets = await seedAssets(db, departments, users, now);
    const ticketIds = await seedTickets(db, users, assets, now);
    await seedTroubleshootingCases(db, users, ticketIds, now);
    await seedKbArticles(db, users, ticketIds);

    const [
      slaCount,
      deptCount,
      userCount,
      assetCount,
      ticketCount,
      caseCount,
      kbCount,
      commentCount,
      auditCount,
    ] = await Promise.all([
      db.slaPolicy.count(),
      db.department.count(),
      db.user.count(),
      db.asset.count(),
      db.ticket.count(),
      db.troubleshootingCase.count(),
      db.kbArticle.count(),
      db.comment.count(),
      db.auditLog.count(),
    ]);

    console.log("Seed complete:", {
      slaPolicies: slaCount,
      departments: deptCount,
      users: userCount,
      assets: assetCount,
      tickets: ticketCount,
      troubleshootingCases: caseCount,
      kbArticles: kbCount,
      comments: commentCount,
      auditLogs: auditCount,
    });
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
