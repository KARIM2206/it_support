"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useOptimistic,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  createTranslator,
  getDirection,
  LOCALE_COOKIE,
  type Locale,
  type TranslationKey,
} from "./dictionaries";
import { setLocaleAction } from "./actions";

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  isPending: boolean;
  t: (key: TranslationKey) => string;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setOptimisticLocale] = useOptimistic<Locale>(initialLocale);
  const [isPending, startTransition] = useTransition();

  const dir = getDirection(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = useCallback(
    (next: Locale) => {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      startTransition(async () => {
        setOptimisticLocale(next);
        await setLocaleAction(next);
        router.refresh();
      });
    },
    [router, setOptimisticLocale]
  );

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "ar" : "en");
  }, [locale, setLocale]);

  const t = createTranslator(locale);

  return (
    <I18nContext.Provider
      value={{ locale, dir, isPending, t, setLocale, toggleLocale }}
    >
      <div
        dir={dir}
        lang={locale}
        className={
          locale === "ar"
            ? "flex min-h-screen flex-1 flex-col font-[family-name:var(--font-cairo)]"
            : "flex min-h-screen flex-1 flex-col font-sans"
        }
      >
        {children}
      </div>
    </I18nContext.Provider>
  );
}

const FALLBACK_T = createTranslator("en");

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: "en",
      dir: "ltr",
      isPending: false,
      t: FALLBACK_T,
      setLocale: () => {},
      toggleLocale: () => {},
    };
  }
  return ctx;
}
