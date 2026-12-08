"use client";

import { createContext, useContext, useMemo } from "react";

import { DEFAULT_LOCALE, intlLocale, localeDirection, type Locale } from "@/lib/i18n/config";
import { createTranslator } from "@/lib/i18n/translate";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** For client components (and shared leaf components marked "use client"). */
export function useI18n() {
  const locale = useContext(LocaleContext);

  return useMemo(
    () => ({
      locale,
      dir: localeDirection(locale),
      intl: intlLocale(locale),
      t: createTranslator(locale),
    }),
    [locale],
  );
}
