"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, useGSAP } from "@/lib/gsap";
import { cx } from "./ui";

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; exact?: boolean; badge?: number };

const ICONS = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  sync: "M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3M4 4v4h4M20 20v-4h-4",
  euro: "M17 6.5A7 7 0 1 0 17 17.5M4 10h10M4 14h10",
  users: "M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
} as const;

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  // Realce preto desliza até o item ativo (sem animação na 1ª pintura e com reduced-motion).
  useGSAP(
    () => {
      const active = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
      if (!active) { gsap.set(pill.current, { autoAlpha: 0 }); return; }
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const vars = { autoAlpha: 1, y: active.offsetTop, height: active.offsetHeight };
      if (first.current || reduce) gsap.set(pill.current, vars);
      else gsap.to(pill.current, { ...vars, duration: 0.35, ease: "power3.out" });
      first.current = false;
    },
    { dependencies: [path], scope: nav },
  );

  return (
    <nav ref={nav} aria-label="Main" className="relative flex flex-col gap-0.5">
      <span ref={pill} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-ink opacity-0" />
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "group relative z-10 flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-200",
              active ? "text-white" : "text-[#3a4048] hover:bg-subtle hover:text-ink",
            )}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0 transition-transform duration-200 ease-out group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[it.icon]} />
            </svg>
            <span className="flex-1 truncate">{it.label}</span>
            {it.badge ? (
              <span className={cx("min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums", active ? "bg-white text-ink" : "bg-bad text-white")}>{it.badge}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
