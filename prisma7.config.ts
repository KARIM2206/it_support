import "dotenv/config";
import { defineConfig } from "prisma/config";

function sanitizeCliUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  // Prisma's schema engine can fail TLS handshakes with channel_binding=require on Windows.
  return raw
    .replace(/([?&])channel_binding=[^&]*&?/g, (_, sep: string) =>
      sep === "?" ? "?" : ""
    )
    .replace(/[?&]$/, "");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations use the direct (unpooled) Neon URL when available.
    url: sanitizeCliUrl(
      process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"]
    ),
  },
});
