"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale, type Locale } from "./dictionaries";

export async function setLocaleAction(nextLocale: Locale): Promise<void> {
  const normalized = normalizeLocale(nextLocale);
  const store = await cookies();
  store.set(LOCALE_COOKIE, normalized, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
