import { describe, expect, it } from "vitest";
import {
  DICTIONARIES,
  createTranslator,
  getDirection,
  normalizeLocale,
} from "@/i18n/dictionaries";

describe("i18n dictionaries and locale helpers", () => {
  it("normalizes unknown or missing locales safely to 'en'", () => {
    expect(normalizeLocale(undefined)).toBe("en");
    expect(normalizeLocale(null)).toBe("en");
    expect(normalizeLocale("")).toBe("en");
    expect(normalizeLocale("fr")).toBe("en");
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("ar")).toBe("ar");
  });

  it("returns correct text direction for English (ltr) and Arabic (rtl)", () => {
    expect(getDirection("en")).toBe("ltr");
    expect(getDirection("ar")).toBe("rtl");
  });

  it("ensures EN and AR dictionaries have identical non-empty keys", () => {
    const enKeys = Object.keys(DICTIONARIES.en).sort();
    const arKeys = Object.keys(DICTIONARIES.ar).sort();

    expect(arKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(150);

    for (const key of enKeys) {
      const enVal = DICTIONARIES.en[key as keyof typeof DICTIONARIES.en];
      const arVal = DICTIONARIES.ar[key as keyof typeof DICTIONARIES.ar];
      expect(enVal.trim().length, `EN key ${key} is empty`).toBeGreaterThan(0);
      expect(arVal.trim().length, `AR key ${key} is empty`).toBeGreaterThan(0);
    }
  });

  it("translates core IT Service Desk labels in both languages", () => {
    const tEn = createTranslator("en");
    const tAr = createTranslator("ar");

    expect(tEn("appName")).toBe("IT Service Desk");
    expect(tAr("appName")).toBe("مكتب خدمات الدعم الفني");
    expect(tEn("sla.BREACHED")).toBe("Breached");
    expect(tAr("sla.BREACHED")).toBe("متجاوزة للمهلة");
    expect(tEn("switchToArabic")).toBe("العربية");
    expect(tAr("switchToEnglish")).toBe("English");
  });
});
