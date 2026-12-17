import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { formatEuro, PRODUCT_CATEGORIES } from '../data/products';
import type {
  BasketAction,
  Product,
  ProductCategoryId,
  ProductCategoryMeta,
} from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';
import { ShopBasketCard } from './ShopBasketCard';
import { SpeakButton } from './SpeakButton';

interface ShopStageProps {
  visibleProducts: Product[];
  allProducts: Product[];
  categories?: ProductCategoryMeta[];
  basket: Record<string, number>;
  basketHistory: BasketAction[];
  activeBudget: number | null;
  isOverBudget: boolean;
  isWalletEmpty: boolean;
  shoppingListEnabled: boolean;
  shoppingList: Record<string, number>;
  showInlineBasket: boolean;
  proceedError: string;
  budgetModalOpen: boolean;
  onCloseBudgetModal: () => void;
  onAddProduct: (productId: string) => void;
  onChangeQuantity: (productId: string, delta: number) => void;
  onRemoveProduct: (productId: string) => void;
  onUndoProduct: () => void;
  onProceedToCalculation: () => void;
}

export const ShopStage = forwardRef<HTMLHeadingElement, ShopStageProps>(function ShopStage(
  {
    visibleProducts,
    allProducts,
    categories = PRODUCT_CATEGORIES,
    basket,
    basketHistory,
    activeBudget,
    isOverBudget,
    isWalletEmpty,
    shoppingListEnabled,
    shoppingList,
    showInlineBasket,
    proceedError,
    budgetModalOpen,
    onCloseBudgetModal,
    onAddProduct,
    onChangeQuantity,
    onRemoveProduct,
    onUndoProduct,
    onProceedToCalculation,
  },
  headingRef
) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategoryId>('all');
  const budgetDialogRef = useRef<HTMLDialogElement>(null);

  const validCategoryIds = useMemo(
    () => new Set(categories.map((category) => category.id)),
    [categories]
  );

  const categorySections = useMemo(() => {
    return categories
      .map((category) => ({
        category,
        items: visibleProducts.filter((p) => {
          const resolved = p.category && validCategoryIds.has(p.category) ? p.category : 'other';
          return resolved === category.id;
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [categories, validCategoryIds, visibleProducts]);

  useEffect(() => {
    if (
      selectedCategory !== 'all' &&
      !categorySections.some((section) => section.category.id === selectedCategory)
    ) {
      setSelectedCategory('all');
    }
  }, [selectedCategory, categorySections]);

  const displayedSections = useMemo(() => {
    if (selectedCategory === 'all') return categorySections;
    return categorySections.filter((section) => section.category.id === selectedCategory);
  }, [categorySections, selectedCategory]);

  useEffect(() => {
    const dialog = budgetDialogRef.current;
    if (!dialog) return;

    if (budgetModalOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (!budgetModalOpen && dialog.open) {
      dialog.close();
    }
  }, [budgetModalOpen]);

  const chosenProducts = allProducts.filter((p) => (basket[p.id] || 0) > 0);
  const listProducts = visibleProducts.filter((p) => (shoppingList[p.id] || 0) > 0);
  const hasActiveList = shoppingListEnabled && listProducts.length > 0;
  const listComplete =
    hasActiveList &&
    listProducts.every((p) => (basket[p.id] || 0) === (shoppingList[p.id] || 0)) &&
    chosenProducts.every((p) => (shoppingList[p.id] || 0) > 0);

  const renderProductCard = (product: Product) => {
    const qty = basket[product.id] || 0;
    const inBasket = qty > 0;
    const isTargetItem = hasActiveList && (shoppingList[product.id] || 0) > 0;

    return (
      <article
        key={product.id}
        className={`surface-shadow flex h-full min-w-0 items-center gap-3.5 rounded-[1.125rem] border p-3.5 shadow-[0_5px_18px_rgba(38,49,88,0.04)] transition hover:-translate-y-0.5 hover:border-[#b9c4ff] hover:shadow-[0_12px_26px_rgba(37,67,77,0.09)] ${
          inBasket
            ? 'border-[var(--brand)] bg-[#fafbff] ring-1 ring-[var(--brand)]/20'
            : isTargetItem
              ? 'border-[#a9baf7] bg-white'
              : 'border-[var(--line)] bg-[var(--surface)]'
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
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 self-stretch">
          <div
            title={product.name}
            className="line-clamp-2 break-words text-[1rem] font-black leading-snug text-[var(--ink)]"
          >
            {product.name}
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex min-h-[2.25rem] items-center rounded-[0.5625rem] bg-[var(--brand-soft)] px-2.5 py-1 text-[1.08rem] font-black tabular-nums text-[var(--brand-dark)]">
              {formatEuro(product.price)}
            </div>
            <button
              type="button"
              onClick={() => onAddProduct(product.id)}
              className={`min-h-[2.75rem] shrink-0 whitespace-nowrap rounded-[0.6875rem] border px-3 py-1.5 text-[0.88rem] font-black transition ${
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
  };

  return (
    <section id="shopStage" className="stage">
      <div className="surface-shadow mb-5 rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:px-6">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mb-1 text-[clamp(1.35rem,1.2rem+1.2vw,2.15rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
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
          className={`@container surface-shadow mb-5 rounded-[1.125rem] border p-4 shadow-[0_6px_18px_rgba(38,49,88,0.04)] ${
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

          <div className="grid grid-cols-1 gap-2 @min-[30rem]:grid-cols-2 @min-[50rem]:grid-cols-3">
            {listProducts.map((product) => {
              const targetQty = shoppingList[product.id] || 0;
              const currentQty = basket[product.id] || 0;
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

      <div
        className={`grid grid-cols-1 items-start gap-5 ${
          showInlineBasket ? 'min-[1400px]:grid-cols-[minmax(0,1fr)_18.5rem]' : ''
        }`}
      >
        <div className="@container min-w-0 space-y-5">
          {categorySections.length > 1 && (
            <nav
              aria-label="Κατηγορίες προϊόντων"
              className="surface-shadow rounded-[1.125rem] border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_5px_18px_rgba(38,49,88,0.04)]"
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`flex min-h-[2.625rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[0.88rem] font-black transition ${
                    selectedCategory === 'all'
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_4px_12px_rgba(66,99,235,0.2)]'
                      : 'border-[var(--line)] bg-[#f4f6fc] text-[var(--ink)] hover:bg-[#e8ecf7]'
                  }`}
                >
                  <span aria-hidden="true">🏪</span>
                  <span>Όλα</span>
                  <span
                    className={`text-[0.8rem] font-extrabold tabular-nums ${
                      selectedCategory === 'all' ? 'text-white/85' : 'text-[var(--muted)]'
                    }`}
                  >
                    ({visibleProducts.length})
                  </span>
                </button>

                {categorySections.map(({ category, items }) => {
                  const active = selectedCategory === category.id;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`flex min-h-[2.625rem] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[0.88rem] font-black transition ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_4px_12px_rgba(66,99,235,0.2)]'
                          : 'border-[var(--line)] bg-[#f4f6fc] text-[var(--ink)] hover:bg-[#e8ecf7]'
                      }`}
                    >
                      <span aria-hidden="true">{category.icon}</span>
                      <span>{category.label}</span>
                      <span
                        className={`text-[0.8rem] font-extrabold tabular-nums ${
                          active ? 'text-white/85' : 'text-[var(--muted)]'
                        }`}
                      >
                        ({items.length})
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}

          {visibleProducts.length === 0 ? (
            <div className="surface-shadow rounded-[1.125rem] border border-[var(--warn-border)] bg-[var(--warn-bg)] px-5 py-6 text-center">
              <p className="m-0 font-extrabold text-[var(--warn-text)]">
                Δεν υπάρχουν ενεργά προϊόντα στο κατάστημα. Ενεργοποιήστε προϊόντα από τις
                «Ρυθμίσεις εκπαιδευτικού».
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {displayedSections.map(({ category, items }) => (
                <section key={category.id} aria-label={category.label}>
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
                    <h3 className="m-0 flex items-center gap-2 text-[1.08rem] font-black text-[var(--ink)]">
                      <span aria-hidden="true">{category.icon}</span>
                      <span>{category.label}</span>
                    </h3>
                    <span className="text-[0.84rem] font-extrabold tabular-nums text-[var(--muted)]">
                      {items.length} {items.length === 1 ? 'είδος' : 'είδη'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 items-stretch gap-3.5 @min-[36rem]:grid-cols-2">
                    {items.map(renderProductCard)}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {showInlineBasket && (
          <ShopBasketCard
            allProducts={allProducts}
            basket={basket}
            basketHistory={basketHistory}
            activeBudget={activeBudget}
            isOverBudget={isOverBudget}
            isWalletEmpty={isWalletEmpty}
            proceedError={proceedError}
            stickyDesktop
            onChangeQuantity={onChangeQuantity}
            onRemoveProduct={onRemoveProduct}
            onUndoProduct={onUndoProduct}
            onProceed={onProceedToCalculation}
          />
        )}
      </div>

      <dialog
        ref={budgetDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          onCloseBudgetModal();
        }}
        onClick={(e) => {
          if (e.target === budgetDialogRef.current) {
            onCloseBudgetModal();
          }
        }}
        aria-labelledby="budgetAlertTitle"
        className="m-auto w-[min(28.75rem,calc(100%-2rem))] rounded-[1.25rem] border-2 border-[var(--warn-border)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-[0_22px_56px_rgba(38,49,88,0.22)] backdrop:bg-slate-900/55"
      >
        <div className="mb-3 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--warn-bg)] text-[1.45rem] ring-1 ring-[var(--warn-border)]"
          >
            ⚠️
          </span>
          <h3 id="budgetAlertTitle" className="m-0 text-[1.3rem] font-black text-[var(--warn-text)]">
            Προσοχή!
          </h3>
        </div>
        <p className="mb-6 text-[1.04rem] font-bold leading-relaxed text-[var(--ink)]">
          Δεν έχεις αρκετά χρήματα για να αγοράσεις όλα τα προϊόντα που διάλεξες! Αφαίρεσε κάποιο
          προϊόν από το καλάθι σου.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <SpeakButton
            text="Προσοχή! Δεν έχεις αρκετά χρήματα για να αγοράσεις όλα τα προϊόντα που διάλεξες! Αφαίρεσε κάποιο προϊόν από το καλάθι σου."
            label="Άκουσε"
            autoRead={budgetModalOpen}
          />
          <button
            type="button"
            onClick={onCloseBudgetModal}
            className="min-h-[3rem] rounded-xl bg-[var(--brand)] px-6 py-2.5 text-[0.98rem] font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
          >
            Εντάξει, κατάλαβα
          </button>
        </div>
      </dialog>
    </section>
  );
});
