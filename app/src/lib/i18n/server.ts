import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getCtx } from "../auth/session";
import { LOCALES, MESSAGES, type Locale } from "./messages";

export const LANG_COOKIE = "kovaro.lang";

/** Idioma: preferência do usuário logado → cookie → Accept-Language → alemão (cliente inicial na Alemanha). */
export const getLocale = cache(async (): Promise<Locale> => {
  const ctx = await getCtx();
  if (ctx?.locale && LOCALES.includes(ctx.locale)) return ctx.locale;
  const c = (await cookies()).get(LANG_COOKIE)?.value as Locale | undefined;
  if (c && LOCALES.includes(c)) return c;
  const al = (await headers()).get("accept-language")?.toLowerCase() ?? "";
  for (const part of al.split(",")) {
    const code = part.trim().slice(0, 2) as Locale;
    if (LOCALES.includes(code)) return code;
  }
  return "de";
});

export async function getT() {
  const locale = await getLocale();
  return { locale, m: MESSAGES[locale] };
}
