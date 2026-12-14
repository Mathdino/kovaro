import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { getT } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { MobileNav } from "@/components/client";
import { LangSwitch } from "@/components/LangSwitch";
import { NavLinks, type NavItem } from "@/components/NavLinks";
import { logoutAction } from "@/app/actions";
import { PageMotion } from "@/components/Motion";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireUser();
  const { locale, m } = await getT();
  const openIssues = await prisma.syncIssue.count({ where: { organizationId: ctx.organizationId, resolvedAt: null } });

  const items: NavItem[] = [
    { href: "/dashboard", label: m.nav.dashboard, icon: "grid", exact: true },
    { href: "/dashboard/calendario", label: m.nav.calendar, icon: "calendar" },
    { href: "/dashboard/reservas", label: m.nav.reservations, icon: "list" },
    { href: "/dashboard/imoveis", label: m.nav.properties, icon: "home" },
    { href: "/dashboard/integracoes", label: m.nav.integrations, icon: "sync", badge: openIssues || undefined },
    ...(can(ctx.role, "finance:read") ? [{ href: "/dashboard/financeiro", label: m.nav.finance, icon: "euro" as const }] : []),
    ...(can(ctx.role, "team:manage") ? [{ href: "/dashboard/equipe", label: m.nav.team, icon: "users" as const }] : []),
    { href: "/dashboard/configuracoes", label: m.nav.settings, icon: "settings" },
    ...(ctx.isPlatformAdmin ? [{ href: "/admin/operacoes", label: m.nav.admin, icon: "shield" as const }] : []),
  ];

  const sidebar = (
    <div className="flex h-full flex-col gap-6">
      <Link href="/dashboard" className="px-2 pt-1" aria-label="KOVARO">
        <Image src="/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} priority className="h-6 w-auto" />
      </Link>
      <NavLinks items={items} />
      <div className="mt-auto space-y-3 border-t border-line pt-4">
        <div className="px-2">
          <p className="truncate text-sm font-medium">{ctx.name}</p>
          <p className="truncate text-xs text-muted">{ctx.organizationName} · {m.roles[ctx.role]}</p>
        </div>
        <div className="flex items-center justify-between gap-2 px-1">
          <LangSwitch current={locale} label={m.common.language} />
          <form action={logoutAction}>
            <button type="submit" className="h-8 rounded-md px-2.5 text-xs font-medium text-muted hover:bg-subtle hover:text-ink">{m.nav.logout}</button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip</a>
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-surface px-3 py-5 lg:block">{sidebar}</aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <MobileNav label={m.nav.menu}>{sidebar}</MobileNav>
          <Image src="/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} className="h-5 w-auto" />
          <span className="size-10" />
        </header>
        <PageMotion id="conteudo" className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</PageMotion>
      </div>
    </div>
  );
}
