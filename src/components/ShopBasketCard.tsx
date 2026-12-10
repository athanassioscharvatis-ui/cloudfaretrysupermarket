import { formatEuro, formatRepeatedAddition } from '../data/products';
import type { BasketAction, Product } from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';
import { SpeakButton } from './SpeakButton';

interface ShopBasketCardProps {
  allProducts: Product[];
  basket: Record<string, number>;
  basketHistory: BasketAction[];
  activeBudget: number | null;
  isOverBudget: boolean;
  isWalletEmpty: boolean;
  proceedError: string;
  stickyDesktop?: boolean;
  onChangeQuantity: (productId: string, delta: number) => void;
  onRemoveProduct: (productId: string) => void;
  onUndoProduct: () => void;
  onProceed: () => void;
}

export function ShopBasketCard({
  allProducts,
  basket,
  basketHistory,
  activeBudget,
  isOverBudget,
  isWalletEmpty,
  proceedError,
  stickyDesktop = false,
  onChangeQuantity,
  onRemoveProduct,
  onUndoProduct,
  onProceed,
}: ShopBasketCardProps) {
  const chosenProducts = allProducts.filter((p) => (basket[p.id] || 0) > 0);
  const totalItems = Object.values(basket).reduce((sum, count) => sum + count, 0);

  return (
    <aside
      aria-label="Το καλάθι μου"
      className={`surface-shadow receipt-zig min-w-0 rounded-t-[20px] rounded-b-[12px] border border-[var(--line)] border-t-[5px] border-t-[var(--brand)] bg-[var(--surface)] p-5 pb-7 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-6 sm:pb-8 ${
        stickyDesktop ? 'min-[1400px]:sticky min-[1400px]:top-5' : ''
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-dashed border-[#cbd5e1] pb-3">
        <h3 className="m-0 text-[1.15rem] font-black text-[var(--ink)]">
          🧺 Το καλάθι μου
        </h3>
        <span className="text-[0.86rem] font-black tabular-nums text-[var(--muted)]">
          {totalItems} τεμ.
        </span>
      </div>

      {activeBudget !== null && (
        <div
          className={`mb-3.5 rounded-xl border px-3 py-2.5 ${
            isOverBudget
              ? 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]'
              : 'border-[#c7ebd4] bg-[var(--success-soft)] text-[var(--success)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[0.9rem] font-black">
            <span>💰 Προϋπολογισμός:</span>
            <span className="tabular-nums">{formatEuro(activeBudget)}</span>
          </div>
          <p className="mt-1 mb-0 text-[0.82rem] font-extrabold">
            {isOverBudget
              ? '⚠️ Ξεπέρασες το όριο! Αφαίρεσε κάποιο προϊόν.'
              : '✓ Εντός προϋπολογισμού'}
          </p>
        </div>
      )}

      <div className="min-h-[54px]">
        {chosenProducts.length === 0 ? (
          <p className="mb-4 text-[0.94rem] text-[var(--muted)]">
            Δεν έχεις προσθέσει προϊόντα.
          </p>
        ) : (
          <div className="divide-y divide-dashed divide-[#dde3ee]">
            {chosenProducts.map((product) => {
              const qty = basket[product.id];
              return (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 text-[0.92rem]"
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
                    <div className="flex min-w-0 flex-col">
                      <span className="flex flex-wrap items-baseline gap-x-1 font-semibold text-[var(--ink)]">
                        <span className="break-words">{product.name}</span>
                        <span>
                          · {qty} {qty === 1 ? 'τεμάχιο' : 'τεμάχια'}
                        </span>
                      </span>
                      <strong className="font-black tabular-nums text-[var(--brand-dark)]">
                        {formatRepeatedAddition(product.price, qty)}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeQuantity(product.id, -1)}
                        aria-label={`Μείωση ποσότητας ${product.name}`}
                        className="min-h-[2.5rem] min-w-[2.5rem] rounded-[0.5625rem] border border-[#cbd5e1] bg-[#f2f4ff] px-2 font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                      >
                        −
                      </button>
                      <span
                        aria-label="Ποσότητα"
                        className="min-w-[1.35rem] text-center font-extrabold tabular-nums"
                      >
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQuantity(product.id, 1)}
                        aria-label={`Αύξηση ποσότητας ${product.name}`}
                        className="min-h-[2.5rem] min-w-[2.5rem] rounded-[0.5625rem] border border-[#cbd5e1] bg-[#f2f4ff] px-2 font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                      >
                        ＋
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveProduct(product.id)}
                      aria-label={`Αφαίρεση ${product.name}`}
                      className="min-h-[2.5rem] shrink-0 whitespace-nowrap rounded-[0.5625rem] border border-[#e7d6d2] bg-[#faf5f3] px-2.5 text-[0.8rem] font-black text-[#72544f] transition hover:bg-[#f2e8e4]"
                    >
                      Αφαίρεση
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onUndoProduct}
        disabled={basketHistory.length === 0}
        className="mt-4 min-h-[2.875rem] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2 text-[0.94rem] font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50"
      >
        ↶ Αναίρεση τελευταίου προϊόντος
      </button>

      <button
        type="button"
        onClick={onProceed}
        disabled={chosenProducts.length === 0 || isWalletEmpty}
        className="mt-3 min-h-[3rem] w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 text-[0.98rem] font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
      >
        Ολοκλήρωσα τις αγορές
      </button>

      {chosenProducts.length > 0 && isWalletEmpty && !proceedError && (
        <div
          role="status"
          className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]"
        >
          <span>
            Το πορτοφόλι είναι άδειο (0 €)! Ζήτησε από τον εκπαιδευτικό να προσθέσει χρήματα.
          </span>
          <SpeakButton text="Το πορτοφόλι είναι άδειο! Ζήτησε από τον εκπαιδευτικό να προσθέσει χρήματα." />
        </div>
      )}

      {proceedError && (
        <div
          role="alert"
          className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]"
        >
          <span>{proceedError}</span>
          <SpeakButton text={proceedError} />
        </div>
      )}
    </aside>
  );
}
