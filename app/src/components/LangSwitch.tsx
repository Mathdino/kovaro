import { setLanguageAction } from "@/app/actions";
import { LOCALE_NAME, LOCALES, type Locale } from "@/lib/i18n/messages";
import { cx } from "./ui";

export function LangSwitch({ current, label }: { current: Locale; label: string }) {
  return (
    <form action={setLanguageAction} className="flex items-center gap-1" aria-label={label}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="submit"
          name="lang"
          value={l}
          aria-pressed={l === current}
          title={LOCALE_NAME[l]}
          className={cx("h-7 rounded-md px-2 text-xs font-semibold uppercase tracking-wide", l === current ? "bg-ink text-white" : "text-muted hover:bg-subtle")}
        >
          {l}
        </button>
      ))}
    </form>
  );
}
