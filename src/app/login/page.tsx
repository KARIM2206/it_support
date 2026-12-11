import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerLocale } from "@/i18n/server";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getOptionalUser } from "@/lib/session";
import { LoginForm } from "@/components/auth/LoginForm";
import { FadeIn } from "@/components/motion/FadeIn";

async function LoginGate() {
  const [user, locale] = await Promise.all([
    getOptionalUser(),
    getServerLocale(),
  ]);
  if (user) {
    redirect(user.role === "USER" ? "/tickets" : "/dashboard");
  }
  return (
    <I18nProvider initialLocale={locale}>
      <main className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 p-4 dark:bg-zinc-950">
        <FadeIn className="flex w-full justify-center">
          <LoginForm />
        </FadeIn>
      </main>
    </I18nProvider>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-1 items-center justify-center bg-zinc-50 p-4 dark:bg-zinc-950">
          <LoginForm />
        </main>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
