"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound } from "lucide-react";
import type { TranslationKey } from "@/i18n/dictionaries";
import { useI18n } from "@/i18n/I18nProvider";
import { loginWithCredentials } from "@/server/auth/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
} from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

const DEMO_ACCOUNTS: Array<{
  labelKey: TranslationKey;
  email: string;
  role: string;
}> = [
  { labelKey: "login.demoAdmin", email: "admin@example.com", role: "ADMIN" },
  {
    labelKey: "login.demoTech",
    email: "tech1@example.com",
    role: "TECHNICIAN",
  },
  { labelKey: "login.demoUser", email: "user1@example.com", role: "USER" },
  { labelKey: "login.demoLocked", email: "user4@example.com", role: "LOCKED" },
];

export function LoginForm() {
  const router = useRouter();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await loginWithCredentials({ email, password });
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      router.push(res.data.redirectTo);
      router.refresh();
    });
  };

  return (
    <div className="w-full max-w-md space-y-4">
      <Card className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {t("appName")}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {t("login.subtitle")}
              </p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        <Collapse open={Boolean(error)}>
          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
            >
              {error}
            </div>
          ) : null}
        </Collapse>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <Label htmlFor="login-email">{t("login.email")}</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              className="mt-1.5"
            />
            <FieldError id="email-error" message={fieldErrors.email?.[0]} />
          </div>

          <div>
            <Label htmlFor="login-password">{t("login.password")}</Label>
            <Input
              id="login-password"
              name="password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              required
              placeholder="••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "password-error" : undefined
              }
              className="mt-1.5"
            />
            <FieldError
              id="password-error"
              message={fieldErrors.password?.[0]}
            />
          </div>

          <Button
            type="submit"
            loading={isPending}
            className="w-full"
            size="lg"
          >
            {t("login.submit")}
          </Button>
        </form>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <KeyRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t("login.demoHint")}</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => {
                setEmail(acc.email);
                setPassword("Demo@12345");
                setError(null);
              }}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-800 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:border-blue-700"
            >
              {t(acc.labelKey)} ({acc.role})
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
