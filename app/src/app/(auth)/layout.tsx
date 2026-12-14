import Image from "next/image";
import { getT } from "@/lib/i18n/server";
import { LOCALE_TAG } from "@/lib/i18n/messages";
import { todayIn } from "@/lib/dates";
import { LangSwitch } from "@/components/LangSwitch";
import { AuthArt } from "@/components/AuthArt";
import { EnterMotion } from "@/components/Motion";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { locale, m } = await getT();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="flex flex-col bg-surface px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between gap-4">
          <Image src="/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} priority className="h-6 w-auto sm:h-7" />
          <LangSwitch current={locale} label={m.common.language} />
        </div>
        <EnterMotion className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</EnterMotion>
        <p className="text-xs text-muted">© KOVARO</p>
      </main>
      <aside aria-hidden className="relative hidden overflow-hidden bg-ink lg:block">
        <AuthArt
          key={locale}
          lines={m.auth.tagline}
          localeTag={LOCALE_TAG[locale]}
          today={todayIn("Europe/Berlin")}
          labels={{ airbnb: m.channels.AIRBNB, booking: m.channels.BOOKING, manual: m.channels.MANUAL, synced: m.auth.legendSynced, newBooking: m.auth.artNewBooking, conflict: m.calendar.conflict }}
        />
      </aside>
    </div>
  );
}
