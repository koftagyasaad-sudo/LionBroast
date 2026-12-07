"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { Check, ChevronDown, Clock, MapPin, Search, X } from "lucide-react";

export interface ZoneOption {
  id: string;
  name: string;
  fee: number;
  eta?: string;
}

interface Props {
  options: ZoneOption[];
  value: string;
  onChange: (id: string) => void;
  /** class of the field-looking button (same look as the other inputs in the form) */
  className?: string;
  placeholder?: string;
  title?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  currency?: string;
  /** extra option at the bottom, e.g. "my area is not in the list" */
  extra?: { id: string; label: string };
  dir?: "rtl" | "ltr";
  invalid?: boolean;
}

/** Arabic-friendly matching: ignores diacritics and alef / ya / ta-marbuta spelling differences. */
function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** A card that opens over the page (not a native dropdown): search box on top, tap a zone to pick it. */
export default function ZonePicker({
  options,
  value,
  onChange,
  className = "",
  placeholder = "اختر المنطقة",
  title = "اختار منطقة التوصيل",
  searchPlaceholder = "اكتب اسم منطقتك",
  emptyText = "مفيش منطقة بالاسم ده",
  currency = "ج.م",
  extra,
  dir = "rtl",
  invalid = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.id === value);
  const selectedLabel = selected ? `${selected.name} — ${selected.fee} ${currency}` : extra && value === extra.id ? extra.label : "";

  const list = useMemo(() => {
    const n = norm(q);
    return n ? options.filter((o) => norm(o.name).includes(n)) : options;
  }, [options, q]);

  const close = () => {
    setOpen(false);
    setQ("");
  };

  // Esc closes; the page behind does not scroll while the card is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQ("");
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [open]);

  const pick = (id: string) => {
    onChange(id);
    close();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`${className} flex items-center justify-between gap-2 text-start ${invalid ? "!border-red-500" : ""}`}
      >
        <span className={`min-w-0 flex-1 truncate ${selectedLabel ? "" : "text-ink-2/70"}`}>{selectedLabel || placeholder}</span>
        <ChevronDown className="size-4 shrink-0 text-ink-2" strokeWidth={2} />
      </button>

      {open &&
        createPortal(
          <>
            {
              <motion.div
                key="zone-picker"
                dir={dir}
                className="fixed inset-0 z-[400] flex items-end justify-center sm:items-center sm:p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.18 }}
              >
                <button type="button" aria-label="إغلاق" onClick={close} className="absolute inset-0 cursor-default bg-[#1a0a02]/60 backdrop-blur-sm" />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label={title}
                  className="relative flex h-[85dvh] max-h-[40rem] w-full max-w-md flex-col overflow-hidden rounded-t-[2rem] border border-line bg-bg text-ink shadow-2xl sm:rounded-[2rem]"
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
                    <h3 className="flex items-center gap-2 text-base font-extrabold">
                      <span className="icon-tile !size-9">
                        <MapPin className="size-4" strokeWidth={1.9} />
                      </span>
                      {title}
                    </h3>
                    <button type="button" onClick={close} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full bg-ink/5 transition hover:bg-ink/10">
                      <X className="size-4" strokeWidth={2} />
                    </button>
                  </div>

                  <div className="px-5 pb-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
                      <input
                        ref={inputRef}
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder={searchPlaceholder}
                        maxLength={40}
                        enterKeyHint="search"
                        autoComplete="off"
                        className="w-full rounded-2xl border border-line bg-surface/80 py-3 pe-4 ps-10 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                      />
                    </div>
                    <p className="mt-2 text-[11px] font-semibold text-ink-2">
                      {q.trim() ? `${list.length} نتيجة` : `${options.length} منطقة`}
                    </p>
                  </div>

                  <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-5 pb-5">
                    {list.map((o) => {
                      const on = o.id === value;
                      return (
                        <li key={o.id}>
                          <button
                            type="button"
                            onClick={() => pick(o.id)}
                            className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition active:scale-[0.99] ${
                              on ? "border-brand-500 bg-brand-500/10" : "border-line bg-surface/60 hover:border-brand-400/60 hover:bg-brand-500/5"
                            }`}
                          >
                            <span className={`grid size-9 shrink-0 place-items-center rounded-full ${on ? "bg-brand-500 text-white" : "bg-ink/5 text-ink-2"}`}>
                              {on ? <Check className="size-4" strokeWidth={3} /> : <MapPin className="size-4" strokeWidth={1.8} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-extrabold">{o.name}</span>
                              {o.eta && (
                                <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-ink-2">
                                  <Clock className="size-3 text-brand-600" strokeWidth={1.9} />
                                  {o.eta}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 rounded-xl bg-brand-500/10 px-3 py-1.5 leading-none ring-1 ring-brand-500/20">
                              <span className="text-base font-extrabold tabular-nums text-brand-600">{o.fee}</span>
                              <span className="ms-1 text-[10px] font-bold text-ink-2">{currency}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {list.length === 0 && (
                      <li className="rounded-2xl border border-dashed border-line p-5 text-center text-sm font-bold text-ink-2">{emptyText}</li>
                    )}
                    {extra && (
                      <li>
                        <button
                          type="button"
                          onClick={() => pick(extra.id)}
                          className={`w-full rounded-2xl border border-dashed p-3 text-start text-xs font-extrabold transition ${
                            value === extra.id ? "border-brand-500 bg-brand-500/10 text-brand-700" : "border-line text-ink-2 hover:border-brand-400/60 hover:text-brand-700"
                          }`}
                        >
                          {extra.label}
                        </button>
                      </li>
                    )}
                  </ul>
                </motion.div>
              </motion.div>
            }
          </>,
          document.body,
        )}
    </>
  );
}
