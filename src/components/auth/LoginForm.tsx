"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, KeyRound } from "lucide-react";
import { loginWithCredentials } from "@/server/auth/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
} from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@example.com", role: "ADMIN" },
  { label: "Tech L1", email: "tech1@example.com", role: "TECHNICIAN" },
  { label: "Employee", email: "user1@example.com", role: "USER" },
  { label: "Locked", email: "user4@example.com", role: "LOCKED" },
];

export function LoginForm() {
  const router = useRouter();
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
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              IT Service Desk
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Sign in with your internal corporate account
            </p>
          </div>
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
            <Label htmlFor="login-email">Work email</Label>
            <Input
              id="login-email"
              name="email"
              type="email"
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
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              name="password"
              type="password"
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
            Sign in
          </Button>
        </form>
      </Card>

      <Card className="p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Demo quick-fill (password: Demo@12345)</span>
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
              {acc.label} ({acc.role})
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
