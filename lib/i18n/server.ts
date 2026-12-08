import { cookies } from "next/headers";

import { LOCALE_COOKIE, intlLocale, localeDirection, normalizeLocale } from "@/lib/i18n/config";
import { createTranslator } from "@/lib/i18n/translate";

/** For server components, route handlers and server actions. */
export async function getI18n() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);

  return {
    locale,
    dir: localeDirection(locale),
    intl: intlLocale(locale),
    t: createTranslator(locale),
  };
}
