import { cookies } from "next/headers";
import { io } from "next/cache";
import {
  createTranslator,
  getDirection,
  LOCALE_COOKIE,
  normalizeLocale,
  type Locale,
} from "./dictionaries";

export async function getServerLocale(): Promise<Locale> {
  await io();
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function getServerI18n() {
  const locale = await getServerLocale();
  return {
    locale,
    dir: getDirection(locale),
    t: createTranslator(locale),
  };
}
