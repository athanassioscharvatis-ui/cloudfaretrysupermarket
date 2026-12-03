import { forwardRef } from 'react';
import { formatEuro, fromCents, toCents } from '../data/products';
import type { Product } from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';

interface SuccessStageProps {
  allProducts: Product[];
  basket: Record<string, number>;
  total: number;
  paid: number;
  simpleView?: boolean;
  onNewPurchase: () => void;
}

const CONFETTI_PIECES = [
  { left: '14%', top: '20px', color: '#4263eb', delay: '0ms' },
  { left: '26%', top: '10px', color: '#15803d', delay: '90ms' },
  { left: '38%', top: '26px', color: '#f59e0b', delay: '160ms' },
  { left: '62%', top: '22px', color: '#7c4ce0', delay: '60ms' },
  { left: '74%', top: '12px', color: '#15803d', delay: '140ms' },
  { left: '86%', top: '24px', color: '#4263eb', delay: '210ms' },
];

export const SuccessStage = forwardRef<HTMLHeadingElement, SuccessStageProps>(
  function SuccessStage(
    { allProducts, basket, total, paid, simpleView = false, onNewPurchase },
    headingRef
  ) {
    const purchasedProducts = allProducts.filter((p) => (basket[p.name] || 0) > 0);
    const change = fromCents(Math.max(0, toCents(paid) - toCents(total)));

    return (
      <section id="successStage" className="stage stage-focus-enter">
        <div className="surface-shadow focus-panel relative mx-auto my-6 max-w-[660px] overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--surface)] px-6 py-10 text-center shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:px-9">
          {!simpleView && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden"
              aria-hidden="true"
            >
              {CONFETTI_PIECES.map((piece, idx) => (
                <span
                  key={idx}
                  className="confetti-piece absolute h-2.5 w-2.5 rounded-[3px]"
                  style={{
                    left: piece.left,
                    top: piece.top,
                    backgroundColor: piece.color,
                    animationDelay: piece.delay,
                  }}
                />
              ))}
            </div>
          )}

          <div
            className="relative z-10 mx-auto mb-4 grid h-[74px] w-[74px] place-items-center rounded-full bg-[var(--success)] text-[2.3rem] font-black text-white shadow-[0_10px_24px_rgba(21,128,61,0.2)]"
            aria-hidden="true"
          >
            ✓
          </div>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="relative z-10 mb-2 text-[2rem] font-black [text-wrap:balance]"
          >
            Η αγορά ολοκληρώθηκε!
          </h2>
          <p className="relative z-10 mb-6 text-[var(--muted)]">
            {change > 0
              ? 'Υπολόγισες το κόστος, πλήρωσες και έλεγξες σωστά τα ρέστα.'
              : 'Υπολόγισες το κόστος και πλήρωσες ακριβώς το ποσό.'}
          </p>

          <div className="receipt-zig relative z-10 mx-auto mb-7 max-w-[460px] rounded-t-2xl rounded-b-xl border border-[var(--line)] border-t-[4px] border-t-[var(--success)] bg-[#fbfcff] px-5 pt-4 pb-6 text-left">
            <h3 className="mb-3 border-b border-dashed border-[#cbd5e1] pb-2 text-[1.02rem] font-black text-[var(--ink)]">
              🧾 Απόδειξη επιτυχίας
            </h3>

            {purchasedProducts.length > 0 && (
              <ul className="m-0 mb-3 list-none divide-y divide-dashed divide-[#e2e8f0] p-0">
                {purchasedProducts.map((product) => {
                  const qty = basket[product.name];
                  const subtotal = fromCents(toCents(product.price) * qty);
                  return (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-3 py-2 text-[0.94rem]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ProductIllustration
                          id={product.id}
                          name={product.name}
                          image={product.image}
                          size="thumb"
                          tint={product.tint}
                          borderTint={product.borderTint}
                        />
                        <span className="truncate font-bold text-[var(--ink)]">
                          {product.name}{' '}
                          <span className="font-semibold text-[var(--muted)]">× {qty}</span>
                        </span>
                      </div>
                      <strong className="shrink-0 font-black tabular-nums text-[var(--brand-dark)]">
                        {formatEuro(subtotal)}
                      </strong>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="space-y-1.5 border-t border-dashed border-[#cbd5e1] pt-3 text-[0.96rem]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--muted)]">Κόστος αγοράς:</span>
                <strong className="font-black tabular-nums text-[var(--ink)]">
                  {formatEuro(total)}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--muted)]">Πλήρωσες:</span>
                <strong className="font-black tabular-nums text-[var(--brand-dark)]">
                  {formatEuro(paid)}
                </strong>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-[var(--success-soft)] px-2.5 py-1.5">
                <span className="font-black text-[var(--success)]">Ρέστα:</span>
                <strong className="text-[1.12rem] font-black tabular-nums text-[var(--success)]">
                  {formatEuro(change)}
                </strong>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNewPurchase}
            className="relative z-10 min-h-[48px] rounded-xl bg-[var(--brand)] px-6 py-3 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
          >
            Ξεκίνα νέα αγορά
          </button>
        </div>
      </section>
    );
  }
);
