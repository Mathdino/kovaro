"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonClass, cx, type BtnVariant } from "./ui";

export type ActionResult = { ok: boolean; message?: string; link?: string; fields?: string[] } | null;
type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>;

export function SubmitButton({ children, variant = "primary", small, pendingLabel, className }: { children: ReactNode; variant?: BtnVariant; small?: boolean; pendingLabel?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={cx(buttonClass(variant, small), className)}>
      {pending && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}

/**
 * Formulário ligado a uma server action com mensagem de retorno acessível.
 * `confirm` pede confirmação antes de enviar; `resetOnOk` limpa os campos.
 */
export function ActionForm({ action, children, className, confirm: confirmText, resetOnOk, onOk, showLink }: { action: Action; children: ReactNode; className?: string; confirm?: string; resetOnOk?: boolean; onOk?: () => void; showLink?: { label: string; copy: string; copied: string } }) {
  const [state, run] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnOk) ref.current?.reset();
      onOk?.();
    }
  }, [state, resetOnOk, onOk]);
  return (
    <form
      ref={ref}
      action={run}
      className={className}
      onSubmit={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}
    >
      {children}
      {state?.message && (
        <p role={state.ok ? "status" : "alert"} className={cx("mt-3 flex items-start gap-1.5 text-sm", state.ok ? "text-ok" : "text-bad")}>
          <span aria-hidden>{state.ok ? "✓" : "✕"}</span>{state.message}
        </p>
      )}
      {state?.ok && state.link && showLink && (
        <div className="mt-3 space-y-1.5 rounded-lg border border-line bg-canvas p-3">
          <p className="text-xs text-muted">{showLink.label}</p>
          <CopyField value={state.link} copy={showLink.copy} copied={showLink.copied} />
        </div>
      )}
    </form>
  );
}

export function CopyField({ value, copy, copied }: { value: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={value} aria-label={copy} onFocus={(e) => e.currentTarget.select()} className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 font-mono text-xs" />
      <button
        type="button"
        className={buttonClass("secondary", true)}
        onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* sem permissão: o campo já está selecionável */ } }}
      >
        <span aria-live="polite">{done ? `✓ ${copied}` : copy}</span>
      </button>
    </div>
  );
}

/** Diálogo nativo (<dialog>): foco preso, Esc fecha, acessível por teclado. */
export function DialogButton({ label, title, children, variant = "primary", small, defaultOpen }: { label: ReactNode; title: string; children: ReactNode; variant?: BtnVariant; small?: boolean; defaultOpen?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState(0); // remonta o conteúdo a cada abertura (limpa mensagens antigas)
  useEffect(() => { if (defaultOpen) ref.current?.showModal(); }, [defaultOpen]);
  return (
    <>
      <button type="button" className={buttonClass(variant, small)} onClick={() => { setKey((k) => k + 1); ref.current?.showModal(); }}>{label}</button>
      <dialog ref={ref} aria-label={title} className="m-auto w-[min(560px,calc(100vw-24px))] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-heading text-base font-semibold">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label={title + " ×"} className="grid size-8 place-items-center rounded-lg text-lg hover:bg-subtle">×</button>
        </div>
        <div key={key} className="max-h-[75dvh] overflow-y-auto p-5">{children}</div>
      </dialog>
    </>
  );
}

/** Menu lateral recolhível no celular. */
export function MobileNav({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((v) => !v)} className="grid size-10 place-items-center rounded-lg border border-line bg-surface lg:hidden">
        <span className="sr-only">{label}</span>
        <span aria-hidden className="flex flex-col gap-1"><span className="h-0.5 w-4 bg-ink" /><span className="h-0.5 w-4 bg-ink" /><span className="h-0.5 w-4 bg-ink" /></span>
      </button>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="fade-in absolute inset-0 bg-ink/40" />
          <div id="mobile-nav" className="nav-slide absolute inset-y-0 left-0 w-72 overflow-y-auto bg-surface p-4 shadow-xl" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); else e.stopPropagation(); }}>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
