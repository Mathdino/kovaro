"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

type Src = "a" | "b" | "m";
type Booking = { row: number; start: number; len: number; src: Src; conflict?: boolean };

const DAYS = 14;
const PROPS = ["Prenzlauer", "Kreuzberg", "Schwabing", "Elbblick", "Starnberg"];
/* start = índice do dia (0 = 3 dias antes de hoje). Check-out exclusivo, como no sistema. */
const BOOKINGS: Booking[] = [
  { row: 0, start: 0, len: 4, src: "a" },
  { row: 0, start: 5, len: 3, src: "b" },
  { row: 0, start: 10, len: 4, src: "a" },
  { row: 1, start: 1, len: 5, src: "b" },
  { row: 1, start: 7, len: 4, src: "a" },
  { row: 1, start: 9, len: 3, src: "b", conflict: true },
  { row: 2, start: 0, len: 2, src: "m" },
  { row: 2, start: 3, len: 6, src: "a" },
  { row: 3, start: 2, len: 3, src: "a" },
  { row: 3, start: 6, len: 5, src: "b" },
  { row: 4, start: 0, len: 5, src: "b" },
  { row: 4, start: 11, len: 3, src: "m" },
];
/* Reserva que "chega" em loop num espaço livre. */
const INCOMING: Booking = { row: 4, start: 6, len: 4, src: "a" };
const TODAY_IDX = 3;

const BAR: Record<Src, string> = {
  a: "bg-white text-ink",
  b: "bg-transparent text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.85)]",
  m: "text-white/80 bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.22)_0_5px,rgba(255,255,255,.06)_5px_10px)]",
};

type Labels = { airbnb: string; booking: string; manual: string; synced: string; newBooking: string; conflict: string };

export function AuthArt({ lines, labels, localeTag, today }: { lines: string[]; labels: Labels; localeTag: string; today: string }) {
  const root = useRef<HTMLDivElement>(null);

  const base = new Date(today + "T00:00:00Z");
  base.setUTCDate(base.getUTCDate() - TODAY_IDX);
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + i);
    return d;
  });
  const fmt = (o: Intl.DateTimeFormatOptions, d: Date) => new Intl.DateTimeFormat(localeTag, { ...o, timeZone: "UTC" }).format(d);
  const month = fmt({ month: "long", year: "numeric" }, days[TODAY_IDX]);
  const srcLabel = (s: Src) => (s === "a" ? labels.airbnb : s === "b" ? labels.booking : labels.manual);
  const pos = (b: Booking) => ({ left: `calc(${(b.start / DAYS) * 100}% + 2px)`, width: `calc(${(b.len / DAYS) * 100}% - 4px)` });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const intro = gsap.timeline({ delay: 0.1 });
        intro
          .from("[data-card]", { autoAlpha: 0, y: 40, rotateX: 8, duration: 0.9, ease: "expo.out" })
          .from("[data-head] > *", { autoAlpha: 0, y: -6, duration: 0.4, stagger: 0.06 }, "-=0.55")
          .from("[data-day]", { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.025 }, "-=0.4")
          .from("[data-prop]", { autoAlpha: 0, x: -10, duration: 0.35, stagger: 0.05 }, "<0.1")
          .from("[data-today]", { scaleY: 0, transformOrigin: "50% 0%", duration: 0.6, ease: "expo.out" }, "<")
          .from("[data-bk]", { scaleX: 0, transformOrigin: "0% 50%", duration: 0.65, ease: "expo.out", stagger: 0.05 }, "-=0.35")
          .from("[data-bk] > span", { autoAlpha: 0, duration: 0.3, stagger: 0.05 }, "<0.25")
          .from("[data-line] > span > span", { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.08 }, "-=0.6")
          .from("[data-legend] > *", { autoAlpha: 0, y: 6, duration: 0.35, stagger: 0.05 }, "-=0.5")
          .fromTo("[data-conflict]", { boxShadow: "0 0 0 0 rgba(232,93,93,.6)" }, { boxShadow: "0 0 0 7px rgba(232,93,93,0)", duration: 1.2, repeat: 2, ease: "power2.out" }, "-=0.2");

        // Loop: chega uma reserva nova pelo canal → aviso "importada" → ela fica um tempo → sai.
        const loop = gsap.timeline({ repeat: -1, repeatDelay: 2.5, delay: intro.duration() + 0.8 });
        loop
          .set("[data-incoming]", { autoAlpha: 1, scaleX: 0, transformOrigin: "0% 50%" })
          .fromTo("[data-toast]", { autoAlpha: 0, y: 10, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" })
          .to("[data-incoming]", { scaleX: 1, duration: 0.7, ease: "expo.out" }, "-=0.15")
          .fromTo("[data-incoming] > span", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, "-=0.35")
          .to("[data-sync]", { rotate: 360, duration: 0.8, ease: "power2.inOut" }, "<")
          .to("[data-toast]", { autoAlpha: 0, y: -6, duration: 0.35, ease: "power2.in" }, "+=1.8")
          .to("[data-incoming]", { autoAlpha: 0, duration: 0.4 }, "+=2.2");

        // Hoje "respira" de leve.
        gsap.to("[data-today]", { opacity: 0.55, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1.4 });

        // Leve inclinação 3D com o ponteiro.
        if (!window.matchMedia("(pointer: fine)").matches) return;
        const card = root.current!.querySelector<HTMLElement>("[data-card]")!;
        const rx = gsap.quickTo(card, "rotateX", { duration: 0.9, ease: "power3.out" });
        const ry = gsap.quickTo(card, "rotateY", { duration: 0.9, ease: "power3.out" });
        const onMove = (e: PointerEvent) => {
          const r = root.current!.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 6);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
        };
        const onLeave = () => { rx(0); ry(0); };
        root.current!.addEventListener("pointermove", onMove);
        root.current!.addEventListener("pointerleave", onLeave);
        return () => {
          root.current?.removeEventListener("pointermove", onMove);
          root.current?.removeEventListener("pointerleave", onLeave);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="absolute inset-0 flex flex-col justify-center gap-10 overflow-hidden px-10 py-12 xl:px-14 [perspective:1400px]">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.07),transparent)]" />

      <div data-card className="relative rounded-2xl border border-white/10 bg-[#17191c] shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)] [transform-style:preserve-3d]">
        {/* Barra superior do calendário */}
        <div data-head className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md border border-white/15 text-xs text-white/70">‹</span>
            <span className="grid size-7 place-items-center rounded-md border border-white/15 text-xs text-white/70">›</span>
            <span className="ml-1 font-heading text-[15px] font-semibold capitalize text-white">{month}</span>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-white/70">
            <span data-sync className="inline-block text-[#3ccf8e]">↻</span>
            {labels.synced}
          </span>
        </div>

        {/* Grade: imóveis × dias */}
        <div className="grid grid-cols-[96px_minmax(0,1fr)] xl:grid-cols-[112px_minmax(0,1fr)]">
          <div className="border-r border-white/10" />
          <div className="relative grid border-b border-white/10" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0,1fr))` }}>
            {days.map((d, i) => {
              const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
              return (
                <div key={i} data-day className={`py-2 text-center leading-tight ${weekend ? "bg-white/[0.025]" : ""}`}>
                  <div className="text-[9px] uppercase tracking-wide text-white/40">{fmt({ weekday: "narrow" }, d)}</div>
                  <div className={`mx-auto mt-0.5 grid size-6 place-items-center rounded-full text-[11px] font-semibold tabular-nums ${i === TODAY_IDX ? "bg-white text-ink" : "text-white/80"}`}>{d.getUTCDate()}</div>
                </div>
              );
            })}
          </div>

          {PROPS.map((name, row) => (
            <div key={name} className="contents">
              <div data-prop className="flex items-center border-r border-white/10 px-4 text-[12px] font-medium text-white/80">{name}</div>
              <div className="relative h-11 border-b border-white/[0.06] last:border-b-0">
                {/* colunas */}
                <div aria-hidden className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${DAYS}, minmax(0,1fr))` }}>
                  {days.map((d, i) => <div key={i} className={`border-r border-white/[0.04] ${d.getUTCDay() === 0 || d.getUTCDay() === 6 ? "bg-white/[0.025]" : ""}`} />)}
                </div>
                {BOOKINGS.filter((b) => b.row === row).map((b, j) => (
                  <div
                    key={j}
                    data-bk
                    {...(b.conflict ? { "data-conflict": true } : {})}
                    className={`absolute top-1/2 flex h-7 -translate-y-1/2 items-center gap-1 overflow-hidden rounded-md px-2 text-[10.5px] font-semibold whitespace-nowrap ${BAR[b.src]} ${b.conflict ? "!top-[62%] !h-6 outline outline-2 outline-[#e85d5d]" : ""}`}
                    style={pos(b)}
                  >
                    {b.conflict && <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-[#e85d5d] text-[9px] text-white">!</span>}
                    <span className="truncate">{srcLabel(b.src)}</span>
                  </div>
                ))}
                {row === INCOMING.row && (
                  <div data-incoming className={`absolute top-1/2 flex h-7 -translate-y-1/2 items-center overflow-hidden rounded-md px-2 text-[10.5px] font-semibold whitespace-nowrap opacity-0 ${BAR[INCOMING.src]}`} style={pos(INCOMING)}>
                    <span className="truncate">{srcLabel(INCOMING.src)}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Coluna "hoje" */}
        <div aria-hidden className="pointer-events-none absolute bottom-0 top-[57px] grid grid-cols-[96px_minmax(0,1fr)] inset-x-0 xl:grid-cols-[112px_minmax(0,1fr)]">
          <div />
          <div className="relative">
            <div data-today className="absolute inset-y-0 w-px bg-white/50" style={{ left: `${((TODAY_IDX + 0.5) / DAYS) * 100}%` }} />
          </div>
        </div>

        {/* Aviso de importação */}
        <div data-toast className="absolute -bottom-5 right-6 flex items-center gap-2 rounded-xl border border-white/10 bg-white px-3.5 py-2.5 text-[12px] font-medium text-ink opacity-0 shadow-[0_18px_40px_-16px_rgba(0,0,0,.7)]">
          <span className="grid size-5 place-items-center rounded-full bg-ink text-[10px] text-white">✓</span>
          {labels.newBooking} · {labels.airbnb}
        </div>
      </div>

      <div className="space-y-5">
        <p data-line className="font-heading text-3xl font-semibold leading-tight tracking-tight text-white xl:text-[40px]">
          {lines.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-1">
              <span className="block">{l}</span>
            </span>
          ))}
        </p>
        <div data-legend className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/60">
          <span className="flex items-center gap-2"><span className={`h-2.5 w-5 rounded-sm ${BAR.a}`} />{labels.airbnb}</span>
          <span className="flex items-center gap-2"><span className={`h-2.5 w-5 rounded-sm ${BAR.b}`} />{labels.booking}</span>
          <span className="flex items-center gap-2"><span className={`h-2.5 w-5 rounded-sm ${BAR.m}`} />{labels.manual}</span>
          <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-sm outline outline-2 outline-[#e85d5d]" />{labels.conflict}</span>
        </div>
      </div>
    </div>
  );
}
