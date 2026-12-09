import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getOptionalUser } from "@/lib/session";

async function RootRedirect(): Promise<React.ReactNode> {
  const user = await getOptionalUser();
  if (!user) {
    redirect("/login");
  }
  redirect(user.role === "USER" ? "/tickets" : "/dashboard");
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <RootRedirect />
    </Suspense>
  );
}
