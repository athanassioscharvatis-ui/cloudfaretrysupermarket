import { forwardRef, useEffect, useState } from 'react';
import { formatEuro, formatRepeatedAddition, toCents } from '../data/products';
import type { BasketAction, Product } from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';

interface ShopStageProps {
  visibleProducts: Product[];
  allProducts: Product[];
  basket: Record<string, number>;
  basketHistory: BasketAction[];
  basketTotal: number;
  activeBudget: number | null;
  shoppingListEnabled: boolean;
  shoppingList: Record<string, number>;
  simpleView: boolean;
  onAddProduct: (name: string) => void;
  onChangeQuantity: (name: string, delta: number) => void;
  onRemoveProduct: (name: string) => void;
  onUndoProduct: () => void;
  onProceedToCalculation: () => void;
}

export const ShopStage = forwardRef<HTMLHeadingElement, ShopStageProps>(function ShopStage(
  {
    visibleProducts,
    allProducts,
    basket,
    basketHistory,
    basketTotal,
    activeBudget,
    shoppingListEnabled,
    shoppingList,
    simpleView,
    onAddProduct,
    onChangeQuantity,
    onRemoveProduct,
    onUndoProduct,
    onProceedToCalculation,
  },
  headingRef
) {
  const [proceedError, setProceedError] = useState('');

  useEffect(() => {
    setProceedError('');
  }, [basket, shoppingList, shoppingListEnabled, activeBudget]);

  const chosenProducts = allProducts.filter((p) => (basket[p.name] || 0) > 0);
  const totalItems = Object.values(basket).reduce((sum, count) => sum + count, 0);
  const isOverBudget = activeBudget !== null && toCents(basketTotal) > toCents(activeBudget);

  const listProducts = allProducts.filter((p) => (shoppingList[p.id] || 0) > 0);
  const hasActiveList = shoppingListEnabled && listProducts.length > 0;
  const listComplete =
    hasActiveList &&
    listProducts.every((p) => (basket[p.name] || 0) === (shoppingList[p.id] || 0)) &&
    chosenProducts.every((p) => (shoppingList[p.id] || 0) > 0);

  const handleProceed = () => {
    if (isOverBudget && activeBudget !== null) {
      setProceedError(
        `Ξεπέρασες τον προϋπολογισμό των ${formatEuro(activeBudget)}. Αφαίρεσε κάποιο προϊόν από το καλάθι για να συνεχίσεις.`
      );
      return;
    }

    if (hasActiveList) {
      const missing: string[] = [];
      const tooMany: string[] = [];
      for (const product of listProducts) {
        const targetQty = shoppingList[product.id] || 0;
        const currentQty = basket[product.name] || 0;
        if (currentQty < targetQty) {
          missing.push(`${targetQty - currentQty}× ${product.name}`);
        } else if (currentQty > targetQty) {
          tooMany.push(`${currentQty - targetQty}× ${product.name}`);
        }
      }
      const extras = chosenProducts
        .filter((p) => !(shoppingList[p.id] > 0))
        .map((p) => p.name);

      if (missing.length > 0) {
        setProceedError(`Κοίτα τη λίστα αγορών! Λείπουν ακόμη: ${missing.join(', ')}.`);
        return;
      }
      if (tooMany.length > 0) {
        setProceedError(
          `Έβαλες παραπάνω από τη λίστα: ${tooMany.join(', ')}. Αφαίρεσε τα επιπλέον.`
        );
        return;
      }
      if (extras.length > 0) {
        setProceedError(
          `Υπάρχουν προϊόντα που δεν είναι στη λίστα: ${extras.join(', ')}. Αφαίρεσέ τα.`
        );
        return;
      }
    }

    setProceedError('');
    onProceedToCalculation();
  };

  return (
    <section id="shopStage" className="stage">
      <div className="surface-shadow mb-5 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:px-6">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mb-1 text-[clamp(1.65rem,3.2vw,2.35rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
        >
          1. Διάλεξε τα προϊόντα σου
        </h2>
        <p className="m-0 font-semibold text-[var(--muted)]">
          {hasActiveList
            ? 'Ακολούθησε τη λίστα αγορών και πάτησε «Προσθήκη».'
            : 'Πάτησε «Προσθήκη» για κάθε προϊόν που θέλεις.'}
        </p>
      </div>

      {hasActiveList && (
        <div
          className={`surface-shadow mb-5 rounded-[18px] border p-4 shadow-[0_6px_18px_rgba(38,49,88,0.04)] ${
            listComplete
              ? 'border-[var(--success)] bg-[var(--success-soft)]'
              : 'border-[#c9d3f8] bg-[#f4f7ff]'
          }`}
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[1.06rem] font-black text-[var(--ink)]">
              📝 Λίστα αγορών
            </h3>
            {listComplete && (
              <span className="rounded-lg bg-[var(--success)] px-3 py-1 text-[0.84rem] font-black text-white">
                ✓ Έτοιμη η λίστα!
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {listProducts.map((product) => {
              const targetQty = shoppingList[product.id] || 0;
              const currentQty = basket[product.name] || 0;
              const matched = currentQty === targetQty;
              const over = currentQty > targetQty;

              return (
                <div
                  key={product.id}
                  className={`flex items-center justify-between gap-2.5 rounded-xl border bg-white px-3 py-2 ${
                    matched
                      ? 'border-[var(--success)]'
                      : over
                        ? 'border-[#f59e0b]'
                        : 'border-[var(--line)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <ProductIllustration
                      id={product.id}
                      name={product.name}
                      image={product.image}
                      size="thumb"
                      tint={product.tint}
                      borderTint={product.borderTint}
                    />
                    <span className="truncate text-[0.94rem] font-black text-[var(--ink)]">
                      {targetQty}× {product.name}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[0.86rem] font-black tabular-nums ${
                      matched
                        ? 'text-[var(--success)]'
                        : over
                          ? 'text-[#c2410c]'
                          : 'text-[var(--brand-dark)]'
                    }`}
                  >
                    {matched ? `✓ ${currentQty}/${targetQty}` : `${currentQty}/${targetQty}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div
          className={`grid gap-3.5 ${
            simpleView ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-2'
          }`}
        >
          {visibleProducts.map((product) => {
            const qty = basket[product.name] || 0;
            const inBasket = qty > 0;
            const isTargetItem = hasActiveList && (shoppingList[product.id] || 0) > 0;

            return (
              <article
                key={product.id}
                className={`surface-shadow flex min-w-0 items-center gap-3.5 rounded-[18px] border p-3.5 shadow-[0_5px_18px_rgba(38,49,88,0.04)] transition ${
                  inBasket
                    ? 'border-[var(--brand)] bg-[#fafbff] ring-1 ring-[var(--brand)]/20'
                    : isTargetItem
                      ? 'border-[#a9baf7] bg-white'
                      : 'border-[var(--line)] bg-[var(--surface)]'
                } ${
                  simpleView
                    ? ''
                    : 'hover:-translate-y-0.5 hover:border-[#b9c4ff] hover:shadow-[0_12px_26px_rgba(37,67,77,0.09)]'
                }`}
              >
                <ProductIllustration
                  id={product.id}
                  name={product.name}
                  image={product.image}
                  size="card"
                  tint={product.tint}
                  borderTint={product.borderTint}
                  quantityBadge={qty}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="break-words text-[clamp(1.02rem,1.45vw,1.22rem)] font-black leading-tight text-[var(--ink)]">
                    {product.name}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-block rounded-[9px] bg-[var(--brand-soft)] px-3 py-1 text-[1.2rem] font-black tabular-nums text-[var(--brand-dark)]">
                      {formatEuro(product.price)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddProduct(product.name)}
                      className={`min-h-[46px] shrink-0 whitespace-nowrap rounded-[11px] border px-3.5 py-2 text-[0.9rem] font-black transition ${
                        inBasket
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white hover:bg-[var(--brand-dark)]'
                          : 'border-[var(--line)] bg-[var(--brand-soft)] text-[var(--brand-dark)] hover:bg-[#dce2ff]'
                      }`}
                    >
                      ＋ Προσθήκη
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className="surface-shadow receipt-zig rounded-t-[20px] rounded-b-[12px] border border-[var(--line)] border-t-[5px] border-t-[var(--brand)] bg-[var(--surface)] p-6 pb-8 shadow-[0_18px_50px_rgba(38,49,88,0.09)] lg:sticky lg:top-5">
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
                  const qty = basket[product.name];
                  return (
                    <div
                      key={product.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 text-[0.92rem]"
                    >
                      <div className="flex items-center gap-2.5">
                        <ProductIllustration
                          id={product.id}
                          name={product.name}
                          image={product.image}
                          size="thumb"
                          tint={product.tint}
                          borderTint={product.borderTint}
                        />
                        <div className="flex flex-col">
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

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(product.name, -1)}
                          aria-label={`Μείωση ποσότητας ${product.name}`}
                          className="min-h-[44px] min-w-[44px] rounded-[9px] border border-[#cbd5e1] bg-[#f2f4ff] px-2 font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                        >
                          −
                        </button>
                        <span
                          aria-label="Ποσότητα"
                          className="min-w-[20px] text-center font-extrabold tabular-nums"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(product.name, 1)}
                          aria-label={`Αύξηση ποσότητας ${product.name}`}
                          className="min-h-[44px] min-w-[44px] rounded-[9px] border border-[#cbd5e1] bg-[#f2f4ff] px-2 font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                        >
                          ＋
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveProduct(product.name)}
                          aria-label={`Αφαίρεση ${product.name}`}
                          className="min-h-[44px] rounded-[9px] border border-[#e7d6d2] bg-[#faf5f3] px-2.5 text-[0.8rem] font-black text-[#72544f] transition hover:bg-[#f2e8e4]"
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
            className="mt-4 min-h-[48px] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 text-[0.95rem] font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50"
          >
            ↶ Αναίρεση τελευταίου προϊόντος
          </button>

          <button
            type="button"
            onClick={handleProceed}
            disabled={chosenProducts.length === 0}
            className="mt-3 min-h-[48px] w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 text-[0.98rem] font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            Ολοκλήρωσα τις αγορές
          </button>

          {proceedError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]"
            >
              {proceedError}
            </p>
          )}
        </aside>
      </div>
    </section>
  );
});
