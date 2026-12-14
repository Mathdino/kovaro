"use client";

import { useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/*
 * Animações de interface (GSAP), seguindo boas práticas de motion para produto operacional:
 *  · só transform/opacity; entradas curtas (≤ 0,5 s), ease-out forte, stagger pequeno
 *  · nada some/bloqueia o uso: conteúdo já está no DOM e a animação só "assenta" a página
 *  · prefers-reduced-motion = sem animação (gsap.matchMedia)
 *  · drawers/diálogos não repetem animação ao trocar filtros
 */

/** Entrada simples de um bloco (telas de login/convite). */
export function EnterMotion({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(ref.current!.querySelectorAll(":scope > * > *:not(form), form > *"), { autoAlpha: 0, y: 12, duration: 0.5, stagger: 0.045, clearProps: "transform,opacity,visibility" });
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [path], revertOnUpdate: true },
  );
  return <div ref={ref} className={className}>{children}</div>;
}

/** Chave de animação da página: ignora os parâmetros que só abrem painel lateral (r, b). */
function useMotionKey() {
  const path = usePathname();
  const sp = useSearchParams();
  const p = new URLSearchParams(sp.toString());
  p.delete("r");
  p.delete("b");
  return path + "?" + p.toString();
}

/** Envolve o <main> do painel: entrada da página, contadores, barras do calendário, linhas de tabela. */
export function PageMotion({ children, id, className }: { children: ReactNode; id?: string; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const key = useMotionKey();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current!;
        const tl = gsap.timeline();
        const cp = { clearProps: "transform,opacity,visibility" };

        // 1. Blocos da página em cascata (cabeçalho, filtros, cards).
        const blocks = gsap.utils.toArray<HTMLElement>(root.querySelectorAll(":scope > *:not([data-drawer-root])"));
        tl.from(blocks, { autoAlpha: 0, y: 14, duration: 0.45, stagger: 0.05, ...cp });

        // 2. Cards dentro de grades (stats, imóveis) com leve escala — nunca de scale 0.
        const cards = root.querySelectorAll("[data-card]");
        if (cards.length) tl.from(cards, { autoAlpha: 0, y: 10, scale: 0.985, duration: 0.45, stagger: 0.04, ...cp }, 0.08);

        // 3. Linhas de tabela/lista.
        const rows = root.querySelectorAll("tbody tr, [data-row]");
        if (rows.length && rows.length < 120) tl.from(rows, { autoAlpha: 0, x: -6, duration: 0.3, stagger: 0.015, ...cp }, 0.15);

        // 4. Barras do mapa de ocupação crescem a partir do check-in.
        const bars = root.querySelectorAll("[data-bar]");
        if (bars.length) tl.from(bars, { scaleX: 0, transformOrigin: "0% 50%", duration: 0.6, ease: "expo.out", stagger: { each: 0.012, from: "start" }, clearProps: "transform" }, 0.2);

        // 5. Números contam até o valor final.
        root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
          const end = Number(el.dataset.count);
          if (!Number.isFinite(end) || end === 0) return;
          const suffix = el.dataset.suffix ?? "";
          const obj = { v: 0 };
          tl.to(obj, { v: end, duration: 0.9, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString(document.documentElement.lang) + suffix; } }, 0.1);
        });

        // 6. Alertas críticos: um pulso único para chamar atenção (sem loop infinito).
        const alerts = root.querySelectorAll("[data-alert]");
        if (alerts.length) tl.fromTo(alerts, { boxShadow: "0 0 0 0 rgba(184,50,50,.45)" }, { boxShadow: "0 0 0 8px rgba(184,50,50,0)", duration: 1.1, ease: "power2.out", stagger: 0.15, clearProps: "boxShadow" }, 0.5);
      });
      return () => mm.revert();
    },
    { scope: ref, dependencies: [key], revertOnUpdate: true },
  );

  return <main ref={ref} id={id} className={className}>{children}</main>;
}

/** Painel lateral (reserva/bloqueio): desliza da direita; fundo escurece. */
export function DrawerMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.timeline()
          .from("[data-backdrop]", { autoAlpha: 0, duration: 0.25, ease: "power1.out" })
          .from("[data-panel]", { xPercent: 100, duration: 0.45, ease: "expo.out" }, 0)
          .from("[data-panel-body] > *", { autoAlpha: 0, y: 10, duration: 0.35, stagger: 0.04, clearProps: "all" }, 0.12);
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return <div ref={ref} data-drawer-root>{children}</div>;
}
