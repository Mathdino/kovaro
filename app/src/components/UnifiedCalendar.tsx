import Link from "next/link";
import type { Locale, Messages } from "@/lib/i18n/messages";
import { fmtDate } from "@/lib/i18n/format";
import { addDays, eachNight, fromISODate, nightsBetween, type ISODate } from "@/lib/dates";
import type { CalendarItem } from "@/modules/reservations/service";
import { ChannelBadge, cx } from "./ui";

type Prop = { id: string; name: string; nickname: string | null; listings: { channel: string; status: string; lastSuccessfulSyncAt: Date | null; active: boolean }[] };

const barClass = (it: CalendarItem) =>
  cx(
    it.kind === "BLOCK" ? "bar-manual" : it.state === "UNKNOWN_BLOCK" ? "bar-block-channel" : it.source === "AIRBNB" ? "bar-airbnb" : it.source === "BOOKING" ? "bar-booking" : "bar-unknown",
    it.conflict && "bar-conflict",
    it.suspect && "bar-suspect",
  );

const label = (it: CalendarItem, m: Messages) => {
  const src = it.kind === "BLOCK" ? m.channels.MANUAL : m.channels[it.source as "AIRBNB"];
  return it.label ? `${src} · ${it.label}` : it.state === "UNKNOWN_BLOCK" ? `${src} · ${m.states.UNKNOWN_BLOCK}` : src;
};

/**
 * Mapa de ocupação: linhas = imóveis, colunas = noites. Barra de check-in até a noite anterior ao check-out
 * (check-out exclusivo). Origem por texto dentro da barra + padrão (preto = Airbnb, contorno = Booking,
 * listras = bloqueio manual, tracejado = indisponível sem detalhe). Conflito = contorno vermelho + "!".
 */
export function UnifiedCalendar({ m, locale, from, to, today, properties, items, linkBase }: { m: Messages; locale: Locale; from: ISODate; to: ISODate; today: ISODate; properties: Prop[]; items: CalendarItem[]; linkBase: string }) {
  const days = eachNight(from, to);
  const n = days.length;
  const colW = n > 10 ? 38 : 110;
  const gridCols = `200px repeat(${n}, minmax(${colW}px, 1fr))`;
  const href = (it: CalendarItem) => (it.kind === "RES" ? `${linkBase}r=${it.id}` : `${linkBase}b=${it.id}`);

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface" role="region" aria-label={m.calendar.title} tabIndex={0}>
      <div className="min-w-max">
        {/* Cabeçalho de dias */}
        <div className="sticky top-0 z-10 grid border-b border-line bg-surface" style={{ gridTemplateColumns: gridCols }}>
          <div className="sticky left-0 z-10 border-r border-line bg-surface px-4 py-2 text-xs font-medium text-muted">{m.common.property}</div>
          {days.map((d) => {
            const dow = fromISODate(d).getUTCDay();
            return (
              <div key={d} className={cx("border-r border-line/60 px-1 py-1.5 text-center leading-tight", (dow === 0 || dow === 6) && "bg-canvas", d === today && "bg-ink text-white")}>
                <div className={cx("text-[10px] uppercase", d === today ? "text-white/80" : "text-muted")}>{fmtDate(locale, d, { weekday: n > 10 ? "narrow" : "short" })}</div>
                <div className="text-[13px] font-semibold tabular-nums">{fmtDate(locale, d, { day: "numeric" })}</div>
              </div>
            );
          })}
        </div>
        {/* Linhas por imóvel */}
        {properties.map((p) => {
          const rowItems = items.filter((i) => i.propertyId === p.id).sort((a, b) => (a.start < b.start ? -1 : 1));
          // Empilha barras sobrepostas (conflitos) em faixas.
          const lanes: CalendarItem[][] = [];
          for (const it of rowItems) {
            const lane = lanes.find((l) => l[l.length - 1].end <= it.start);
            if (lane) lane.push(it); else lanes.push([it]);
          }
          const laneCount = Math.max(1, lanes.length);
          const degraded = p.listings.some((l) => l.active && (l.status === "DEGRADED" || l.status === "ERROR"));
          return (
            <div key={p.id} className="grid border-b border-line last:border-b-0" style={{ gridTemplateColumns: gridCols }}>
              <div className="sticky left-0 z-[5] flex flex-col justify-center gap-0.5 border-r border-line bg-surface px-4 py-2">
                <Link href={`/dashboard/imoveis/${p.id}`} className="truncate text-sm font-medium hover:underline">{p.nickname || p.name}</Link>
                {degraded && <span className="flex items-center gap-1 text-[11px] font-medium text-warn"><span aria-hidden>▲</span>{m.calendar.stale}</span>}
              </div>
              <div className="relative" style={{ gridColumn: `2 / span ${n}`, height: laneCount * 34 + 10 }}>
                {/* Fundo de colunas */}
                <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(${colW}px, 1fr))` }} aria-hidden>
                  {days.map((d) => {
                    const dow = fromISODate(d).getUTCDay();
                    return <div key={d} className={cx("border-r border-line/60", (dow === 0 || dow === 6) && "bg-canvas/70", d === today && "bg-[#eef1f6]")} />;
                  })}
                </div>
                {lanes.map((lane, li) =>
                  lane.map((it) => {
                    const s = it.start < from ? from : it.start;
                    const e = it.end > to ? to : it.end;
                    const left = (nightsBetween(from, s) / n) * 100;
                    const width = (nightsBetween(s, e) / n) * 100;
                    const text = label(it, m);
                    const title = `${text} — ${fmtDate(locale, it.start)} → ${fmtDate(locale, it.end)} (${nightsBetween(it.start, it.end)} ${m.common.nights})${it.conflict ? ` — ${m.calendar.conflict}` : ""}${it.suspect ? ` — ${m.calendar.suspect}` : ""}`;
                    return (
                      <Link
                        key={it.kind + it.id}
                        data-bar
                        href={href(it)}
                        scroll={false}
                        title={title}
                        aria-label={title}
                        className={cx("absolute flex h-7 items-center gap-1 overflow-hidden rounded-md px-2 text-[12px] font-medium whitespace-nowrap hover:brightness-110 focus-visible:z-10", barClass(it), it.start < from && "rounded-l-none", it.end > to && "rounded-r-none")}
                        style={{ left: `calc(${left}% + 2px)`, width: `calc(${width}% - 4px)`, top: 5 + li * 34 }}
                      >
                        {it.conflict && <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-bad text-[10px] font-bold text-white">!</span>}
                        <span className="truncate">{text}</span>
                      </Link>
                    );
                  }),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CalendarLegend({ m }: { m: Messages }) {
  const items = [
    ["bar-airbnb", m.channels.AIRBNB + " · " + m.states.ACTIVE],
    ["bar-booking", m.channels.BOOKING],
    ["bar-block-channel", m.states.UNKNOWN_BLOCK],
    ["bar-manual", m.channels.MANUAL],
  ] as const;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted" aria-label={m.calendar.legend}>
      {items.map(([c, l]) => <span key={c} className="flex items-center gap-1.5"><span aria-hidden className={cx("h-3 w-6 rounded-[3px]", c)} />{l}</span>)}
      <span className="flex items-center gap-1.5"><span aria-hidden className="grid size-4 place-items-center rounded-full bg-bad text-[10px] font-bold text-white">!</span>{m.calendar.conflict}</span>
      <span className="flex items-center gap-1.5"><span aria-hidden className="h-3 w-6 rounded-[3px] bar-airbnb bar-suspect" />{m.calendar.suspect}</span>
    </div>
  );
}

/** Visão em lista (celular): agrupada por imóvel, ordenada por check-in. */
export function CalendarList({ m, locale, properties, items, linkBase }: { m: Messages; locale: Locale; properties: Prop[]; items: CalendarItem[]; linkBase: string }) {
  const any = items.length > 0;
  if (!any) return <p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">{m.calendar.empty}</p>;
  return (
    <div className="space-y-4">
      {properties.map((p) => {
        const list = items.filter((i) => i.propertyId === p.id).sort((a, b) => (a.start < b.start ? -1 : 1));
        if (!list.length) return null;
        return (
          <section key={p.id} className="rounded-xl border border-line bg-surface">
            <h3 className="border-b border-line px-4 py-2.5 font-heading text-[15px] font-semibold">{p.name}</h3>
            <ul className="divide-y divide-line">
              {list.map((it) => (
                <li key={it.kind + it.id} data-row>
                  <Link href={it.kind === "RES" ? `${linkBase}r=${it.id}` : `${linkBase}b=${it.id}`} scroll={false} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-canvas">
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="flex items-center gap-2">
                        <ChannelBadge source={it.source} state={it.state} m={m} />
                        {it.conflict && <span className="text-xs font-semibold text-bad">! {m.calendar.conflict}</span>}
                      </span>
                      {it.label && <span className="truncate text-xs text-muted">{it.label}</span>}
                    </span>
                    <span className="shrink-0 text-right text-sm tabular-nums">
                      {fmtDate(locale, it.start, { day: "2-digit", month: "short" })} → {fmtDate(locale, it.end, { day: "2-digit", month: "short" })}
                      <span className="block text-xs text-muted">{nightsBetween(it.start, it.end)} {m.common.nights}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export const monthRange = (anchor: ISODate) => {
  const from = anchor.slice(0, 8) + "01";
  const d = fromISODate(from);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return { from, to: d.toISOString().slice(0, 10) };
};
export const weekRange = (start: ISODate) => ({ from: start, to: addDays(start, 7) });
