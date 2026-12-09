import { useEffect, useMemo, useState } from 'react';
import { formatEuro, toCents } from '../data/products';

type VisualAidProps =
  | {
      mode: 'add';
      items: Array<{ name: string; price: number }>;
    }
  | {
      mode: 'subtract';
      paid: number;
      total: number;
    };

interface VisualToken {
  id: string;
  cents: number;
  label: string;
  isCent: boolean;
}

function buildTokensForCents(amountCents: number, prefix: string, splitUnitCents = 50): VisualToken[] {
  const tokens: VisualToken[] = [];
  const euros = Math.floor(amountCents / 100);
  let rem = amountCents % 100;

  for (let i = 0; i < euros; i++) {
    tokens.push({ id: `${prefix}-e-${i}`, cents: 100, label: '1€', isCent: false });
  }

  if (rem > 0) {
    if (rem % 50 === 0 && splitUnitCents >= 50) {
      const count = rem / 50;
      for (let i = 0; i < count; i++) {
        tokens.push({ id: `${prefix}-50c-${i}`, cents: 50, label: '50λ', isCent: true });
      }
      rem = 0;
    } else if (rem % 20 === 0 && splitUnitCents >= 20) {
      const count = rem / 20;
      for (let i = 0; i < count; i++) {
        tokens.push({ id: `${prefix}-20c-${i}`, cents: 20, label: '20λ', isCent: true });
      }
      rem = 0;
    } else {
      const count = Math.round(rem / 10);
      for (let i = 0; i < count; i++) {
        tokens.push({ id: `${prefix}-10c-${i}`, cents: 10, label: '10λ', isCent: true });
      }
    }
  }

  return tokens;
}

export function MathVisualAid(props: VisualAidProps) {
  const [open, setOpen] = useState(false);
  const [markedIds, setMarkedIds] = useState<Set<string>>(() => new Set());

  const resetKey =
    props.mode === 'add'
      ? props.items.map((i) => `${i.name}:${i.price}`).join('|')
      : `${props.paid}-${props.total}`;

  useEffect(() => {
    setMarkedIds(new Set());
  }, [resetKey]);

  const addGroups = useMemo(() => {
    if (props.mode !== 'add') return [];
    return props.items.map((item, idx) => ({
      name: item.name,
      price: item.price,
      tokens: buildTokensForCents(toCents(item.price), `add-${idx}`),
    }));
  }, [props]);

  const subtractTokens = useMemo(() => {
    if (props.mode !== 'subtract') return [];
    const paidCents = toCents(props.paid);
    const totalCents = toCents(props.total);
    const totalRem = totalCents % 100;
    const paidRem = paidCents % 100;

    if (totalRem === 0) {
      return buildTokensForCents(paidCents, 'sub');
    }

    if (paidRem >= totalRem) {
      const unit =
        totalRem % 50 === 0 && paidRem % 50 === 0
          ? 50
          : totalRem % 20 === 0 && paidRem % 20 === 0
            ? 20
            : 10;
      return buildTokensForCents(paidCents, 'sub', unit);
    }

    // Borrow 1 € from paid so fractional subtraction can be tapped cleanly
    const wholeEuros = Math.max(0, Math.floor(paidCents / 100) - 1);
    const borrowedCents = 100 + paidRem;
    const unit =
      totalRem % 50 === 0 && borrowedCents % 50 === 0
        ? 50
        : totalRem % 20 === 0 && borrowedCents % 20 === 0
          ? 20
          : 10;

    const euroTokens = buildTokensForCents(wholeEuros * 100, 'sub-w');
    const centCount = Math.round(borrowedCents / unit);
    const centTokens: VisualToken[] = Array.from({ length: centCount }, (_, i) => ({
      id: `sub-b-${i}`,
      cents: unit,
      label: `${unit}λ`,
      isCent: true,
    }));

    return [...euroTokens, ...centTokens];
  }, [props]);

  const toggleToken = (id: string) => {
    setMarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="mb-5 rounded-xl border border-[#c9d3f8] bg-[#f7f9ff] px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex min-h-[2.5rem] items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-[0.92rem] font-black text-[var(--brand-dark)] ring-1 ring-[#c9d3f8] transition hover:bg-[var(--brand-soft)]"
        >
          <span aria-hidden="true">🧮</span>
          <span>{open ? 'Κρύψε την οπτική βοήθεια' : 'Οπτική βοήθεια μέτρησης'}</span>
        </button>

        {open && markedIds.size > 0 && (
          <button
            type="button"
            onClick={() => setMarkedIds(new Set())}
            className="min-h-[2.25rem] rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-[0.82rem] font-extrabold text-[var(--muted)] transition hover:bg-[#eef1f8]"
          >
            Καθάρισε σημειώσεις
          </button>
        )}
      </div>

      {open && props.mode === 'add' && (
        <div className="mt-3 space-y-2.5">
          <p className="m-0 text-[0.86rem] font-bold text-[var(--muted)]">
            Πάτησε πάνω σε κάθε νόμισμα για να το μετράς ένα-ένα καθώς προσθέτεις:
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {addGroups.map((group, gIdx) => (
              <div key={`${group.name}-${gIdx}`} className="flex items-center gap-2.5">
                {gIdx > 0 && (
                  <span className="text-[1.25rem] font-black text-[var(--ink)]" aria-hidden="true">
                    +
                  </span>
                )}
                <div className="rounded-xl border border-[var(--line)] bg-white px-3 py-2">
                  <div className="mb-1.5 text-[0.78rem] font-extrabold text-[var(--muted)]">
                    {group.name} ({formatEuro(group.price)})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {group.tokens.map((token) => {
                      const active = markedIds.has(token.id);
                      return (
                        <button
                          key={token.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${group.name}: ${token.label}${active ? ' — μετρήθηκε' : ''}`}
                          onClick={() => toggleToken(token.id)}
                          className={`grid min-h-[2.35rem] min-w-[2.35rem] place-items-center rounded-full border-2 px-1 text-[0.78rem] font-black tabular-nums transition ${
                            active
                              ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)] scale-95'
                              : token.isCent
                                ? 'border-[#ca8a04] bg-[#fef9c3] text-[#854d0e] hover:bg-[#fef08a]'
                                : 'border-[#d97706] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                          }`}
                        >
                          {active ? '✓' : token.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {open && props.mode === 'subtract' && (
        <div className="mt-3 space-y-2.5">
          <p className="m-0 text-[0.86rem] font-bold text-[var(--muted)]">
            Πάτησε πάνω στα νομίσματα για να αφαιρέσεις το κόστος ({formatEuro(props.total)}) από τα{' '}
            {formatEuro(props.paid)} και μέτρησε όσα μένουν:
          </p>
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--line)] bg-white p-3">
            {subtractTokens.map((token) => {
              const crossed = markedIds.has(token.id);
              return (
                <button
                  key={token.id}
                  type="button"
                  aria-pressed={crossed}
                  aria-label={`${token.label}${crossed ? ' — αφαιρέθηκε' : ''}`}
                  onClick={() => toggleToken(token.id)}
                  className={`grid min-h-[2.5rem] min-w-[2.5rem] place-items-center rounded-full border-2 px-1 text-[0.8rem] font-black tabular-nums transition ${
                    crossed
                      ? 'border-[#e5b4b4] bg-[#fdf2f2] text-[#b91c1c] line-through opacity-55'
                      : token.isCent
                        ? 'border-[#ca8a04] bg-[#fef9c3] text-[#854d0e] hover:bg-[#fef08a]'
                        : 'border-[#d97706] bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]'
                  }`}
                >
                  {token.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
