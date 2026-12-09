import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/domain/permissions";

declare module "next-auth" {
  interface User {
    id: string;
    role: UserRole;
  }

  interface Session {
    user: {
      id: string;
      role: UserRole;
    } & DefaultSession["user"];
  }
}
