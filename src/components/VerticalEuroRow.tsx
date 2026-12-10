import { useEffect, useState, type DragEvent, type ReactNode } from 'react';

export type ArithmeticLayoutMode = 'horizontal' | 'vertical';

export function splitEuroParts(raw: string): { euros: string; cents: string } {
  const normalized = raw.replace('.', ',');
  const commaIdx = normalized.indexOf(',');
  if (commaIdx === -1) {
    return { euros: normalized.replace(/[^0-9]/g, ''), cents: '' };
  }
  const rawCents = normalized
    .slice(commaIdx + 1)
    .replace(/[^0-9]/g, '')
    .slice(0, 2);
  const cents = rawCents.length === 1 ? `${rawCents}0` : rawCents;
  return {
    euros: normalized.slice(0, commaIdx).replace(/[^0-9]/g, ''),
    cents,
  };
}

export function combineEuroParts(euros: string, cents: string): string {
  const cleanEuros = euros.replace(/[^0-9]/g, '');
  const cleanCents = cents.replace(/[^0-9]/g, '').slice(0, 2);
  if (cleanCents === '') {
    return cleanEuros;
  }
  const paddedCents = cleanCents.length === 1 ? `0${cleanCents}` : cleanCents;
  return `${cleanEuros},${paddedCents}`;
}

export function VerticalEuroHeader() {
  return (
    <div
      className="mb-1 flex items-center justify-end gap-1 text-[0.76rem] font-black uppercase tracking-[0.04em] text-[var(--muted)] sm:gap-1.5"
      aria-hidden="true"
    >
      <span className="w-[1.5rem] shrink-0" />
      <span className="w-[4.5rem] shrink-0 text-center sm:w-[5rem]">Ευρώ</span>
      <span className="w-[0.75rem] shrink-0" />
      <span className="w-[3.75rem] shrink-0 text-center sm:w-[4.25rem]">Λεπτά</span>
      <span className="w-[1.25rem] shrink-0" />
    </div>
  );
}

interface VerticalEuroRowProps {
  operator?: '+' | '−' | '=';
  label: ReactNode;
  value: string;
  onChange: (nextValue: string) => void;
  eurosAriaLabel: string;
  centsAriaLabel: string;
  eurosId?: string;
  isResult?: boolean;
}

export function VerticalEuroRow({
  operator,
  label,
  value,
  onChange,
  eurosAriaLabel,
  centsAriaLabel,
  eurosId,
  isResult = false,
}: VerticalEuroRowProps) {
  const { euros, cents } = splitEuroParts(value);
  const [centsFocused, setCentsFocused] = useState(false);
  const [centsDraft, setCentsDraft] = useState(cents);

  useEffect(() => {
    if (!centsFocused) {
      setCentsDraft(cents);
    }
  }, [cents, centsFocused]);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 py-1.5 sm:gap-3 ${
        isResult ? 'pt-2.5' : ''
      }`}
    >
      <div className="flex min-w-[7.5rem] flex-1 items-center gap-2 text-[0.94rem] font-extrabold text-[var(--ink)]">
        {label}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
        <span
          aria-hidden="true"
          className={`w-[1.5rem] shrink-0 text-center text-[1.45rem] font-black ${
            isResult ? 'text-[var(--success)]' : 'text-[var(--ink)]'
          }`}
        >
          {operator ?? ''}
        </span>

        <input
          id={eurosId}
          type="text"
          inputMode="numeric"
          placeholder="?"
          aria-label={eurosAriaLabel}
          value={euros}
          onChange={(e) => {
            const nextEuros = e.target.value.replace(/[^0-9]/g, '');
            onChange(combineEuroParts(nextEuros, centsFocused ? centsDraft : cents));
          }}
          className={`min-h-[3.375rem] w-[4.5rem] rounded-xl border-2 bg-white px-2.5 py-1.5 text-right text-[1.35rem] font-black tabular-nums sm:w-[5rem] ${
            isResult
              ? 'border-[var(--success)] text-[var(--success)]'
              : 'border-[var(--brand)] text-[var(--brand-dark)]'
          }`}
        />

        <span
          aria-hidden="true"
          className="w-[0.75rem] shrink-0 text-center text-[1.5rem] font-black text-[var(--ink)]"
        >
          ,
        </span>

        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          placeholder="00"
          aria-label={centsAriaLabel}
          value={centsFocused ? centsDraft : cents}
          onFocus={() => {
            setCentsDraft(cents);
            setCentsFocused(true);
          }}
          onChange={(e) => {
            const nextCents = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
            setCentsDraft(nextCents);
            onChange(combineEuroParts(euros, nextCents));
          }}
          onBlur={() => {
            setCentsFocused(false);
            setCentsDraft(cents);
          }}
          className={`min-h-[3.375rem] w-[3.75rem] rounded-xl border-2 bg-white px-2 py-1.5 text-center text-[1.35rem] font-black tabular-nums placeholder:text-slate-300 sm:w-[4.25rem] ${
            isResult
              ? 'border-[#86efac] text-[var(--success)]'
              : 'border-[#a5b4fc] text-[var(--brand-dark)]'
          }`}
        />

        <span
          aria-hidden="true"
          className="w-[1.25rem] shrink-0 text-center text-[1.25rem] font-black text-[var(--ink)]"
        >
          €
        </span>
      </div>
    </div>
  );
}

interface VerticalEuroSlotRowProps {
  operator?: '+' | '−' | '=';
  label: ReactNode;
  eurosText?: string;
  centsText?: string;
  isFilled: boolean;
  isDragOver: boolean;
  emptyAriaLabel: string;
  filledAriaLabel: string;
  onClickSlot: () => void;
  onDragOverSlot: (e: DragEvent<HTMLButtonElement>) => void;
  onDragLeaveSlot: () => void;
  onDropSlot: (e: DragEvent<HTMLButtonElement>) => void;
}

export function VerticalEuroSlotRow({
  operator,
  label,
  eurosText = '',
  centsText = '',
  isFilled,
  isDragOver,
  emptyAriaLabel,
  filledAriaLabel,
  onClickSlot,
  onDragOverSlot,
  onDragLeaveSlot,
  onDropSlot,
}: VerticalEuroSlotRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 sm:gap-3">
      <div className="flex min-w-[7.5rem] flex-1 items-center gap-2 text-[0.94rem] font-extrabold text-[var(--ink)]">
        {label}
      </div>

      <button
        type="button"
        onClick={onClickSlot}
        onDragOver={onDragOverSlot}
        onDragLeave={onDragLeaveSlot}
        onDrop={onDropSlot}
        aria-label={isFilled ? filledAriaLabel : emptyAriaLabel}
        title={isFilled ? 'Πάτησε για αφαίρεση' : 'Σύρε εδώ ένα προϊόν'}
        className={`ml-auto flex shrink-0 items-center gap-1 rounded-xl p-1 transition sm:gap-1.5 ${
          isDragOver
            ? 'bg-[var(--brand-soft)] ring-2 ring-[var(--brand)]'
            : isFilled
              ? 'hover:bg-[#eef2ff]'
              : ''
        }`}
      >
        <span
          aria-hidden="true"
          className="w-[1.5rem] shrink-0 text-center text-[1.45rem] font-black text-[var(--ink)]"
        >
          {operator ?? ''}
        </span>

        <span
          className={`grid min-h-[3.125rem] w-[4.5rem] shrink-0 place-items-center justify-items-end rounded-xl border-2 px-2.5 py-1 text-[1.35rem] font-black tabular-nums sm:w-[5rem] ${
            isFilled
              ? 'border-[var(--brand)] bg-white text-[var(--brand-dark)]'
              : isDragOver
                ? 'border-dashed border-[var(--brand)] bg-white text-[var(--brand)]'
                : 'border-dashed border-[#94a3b8] bg-white/70 text-[#94a3b8]'
          }`}
        >
          {isFilled ? eurosText : '?'}
        </span>

        <span
          aria-hidden="true"
          className="w-[0.75rem] shrink-0 text-center text-[1.5rem] font-black text-[var(--ink)]"
        >
          ,
        </span>

        <span
          className={`grid min-h-[3.125rem] w-[3.75rem] shrink-0 place-items-center rounded-xl border-2 px-2 py-1 text-[1.35rem] font-black tabular-nums sm:w-[4.25rem] ${
            isFilled
              ? 'border-[#a5b4fc] bg-white text-[var(--brand-dark)]'
              : isDragOver
                ? 'border-dashed border-[var(--brand)] bg-white text-[var(--brand)]'
                : 'border-dashed border-[#94a3b8] bg-white/70 text-[#cbd5e1]'
          }`}
        >
          {isFilled ? centsText : '00'}
        </span>

        <span
          aria-hidden="true"
          className="w-[1.25rem] shrink-0 text-center text-[1.25rem] font-black text-[var(--ink)]"
        >
          €
        </span>
      </button>
    </div>
  );
}
