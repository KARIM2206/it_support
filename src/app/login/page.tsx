import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getOptionalUser } from "@/lib/session";
import { LoginForm } from "@/components/auth/LoginForm";
import { FadeIn } from "@/components/motion/FadeIn";

async function LoginGate() {
  const user = await getOptionalUser();
  if (user) {
    redirect(user.role === "USER" ? "/tickets" : "/dashboard");
  }
  return (
    <FadeIn className="flex w-full justify-center">
      <LoginForm />
    </FadeIn>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 p-4 dark:bg-zinc-950">
      <Suspense fallback={<LoginForm />}>
        <LoginGate />
      </Suspense>
    </main>
  );
}
