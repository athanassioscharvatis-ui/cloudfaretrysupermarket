import { useEffect, useRef, useState } from 'react';
import {
  buildRandomShoppingList,
  CENT_DENOMINATIONS,
  DENOMINATIONS,
  formatEuro,
  formatEuroNumericText,
  fromCents,
  getDenominationSpeechLabel,
  parseEuroInput,
  sumMoneyCounts,
  toCents,
} from '../data/products';
import type {
  BudgetMode,
  CashierAllowedCents,
  CashierFirstOfferMode,
  CentDenomination,
  Denomination,
  Product,
  WalletCounts,
  WalletOverpayMode,
} from '../types/supermarket';
import { ProductIllustration } from './ProductIllustration';
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface DecimalEuroInputProps {
  id?: string;
  value: number;
  min: number;
  ariaLabel: string;
  className: string;
  onCommit: (nextValue: number) => void;
}

function DecimalEuroInput({
  id,
  value,
  min,
  ariaLabel,
  className,
  onCommit,
}: DecimalEuroInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatEuroNumericText(value));

  useEffect(() => {
    if (!focused) {
      setDraft(formatEuroNumericText(value));
    }
  }, [value, focused]);

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={draft}
      aria-label={ariaLabel}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^[0-9.,]*$/.test(raw)) return;
        setDraft(raw);
        const parsed = parseEuroInput(raw);
        if (parsed !== null && parsed >= min && toCents(parsed) % 10 === 0) {
          onCommit(parsed);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseEuroInput(draft);
        const minCents = toCents(min);
        if (parsed !== null && toCents(parsed) >= minCents) {
          const snappedCents = Math.max(
            minCents,
            Math.round(toCents(parsed) / 10) * 10
          );
          const snapped = fromCents(snappedCents);
          onCommit(snapped);
          setDraft(formatEuroNumericText(snapped));
        } else {
          setDraft(formatEuroNumericText(value));
        }
      }}
      className={className}
    />
  );
}

interface AccessibilityPanelProps {
  largeText: boolean;
  onToggleLargeText: (checked: boolean) => void;
  highContrast: boolean;
  onToggleHighContrast: (checked: boolean) => void;
  simpleView: boolean;
  onToggleSimpleView: (checked: boolean) => void;
  speechSupported: boolean;
  speaking: boolean;
  onToggleSpeak: () => void;
  walletOverpayMode: WalletOverpayMode;
  onWalletOverpayModeChange: (mode: WalletOverpayMode) => void;
  cashierFirstOfferMode: CashierFirstOfferMode;
  onCashierFirstOfferModeChange: (mode: CashierFirstOfferMode) => void;
  cashierAllowedCents: CashierAllowedCents;
  onToggleCashierAllowedCent: (denom: CentDenomination) => void;
  customWallet: WalletCounts;
  onCustomWalletChange: (wallet: WalletCounts) => void;
  budgetMode: BudgetMode;
  onBudgetModeChange: (mode: BudgetMode) => void;
  budgetLimit: number;
  onBudgetLimitChange: (limit: number) => void;
  activeBudget: number | null;
  shoppingListEnabled: boolean;
  onToggleShoppingList: (enabled: boolean) => void;
  shoppingList: Record<string, number>;
  onShoppingListChange: (list: Record<string, number>) => void;
  visibleProducts: Product[];
  products: Product[];
  enabledProductIds: Set<string>;
  onToggleProductEnabled: (id: string) => void;
  onProductPriceChange: (id: string, price: number) => void;
  caregiverNotice: string;
}

const WALLET_PRESETS: Array<{ label: string; wallet: WalletCounts }> = [
  {
    label: 'Μόνο 1×10 €',
    wallet: { 0.1: 0, 0.2: 0, 0.5: 0, 1: 0, 2: 0, 5: 0, 10: 1, 20: 0, 50: 0 },
  },
  {
    label: 'Μόνο 1×20 €',
    wallet: { 0.1: 0, 0.2: 0, 0.5: 0, 1: 0, 2: 0, 5: 0, 10: 0, 20: 1, 50: 0 },
  },
  {
    label: 'Μόνο 1×50 €',
    wallet: { 0.1: 0, 0.2: 0, 0.5: 0, 1: 0, 2: 0, 5: 0, 10: 0, 20: 0, 50: 1 },
  },
  {
    label: 'Ανάμεικτο (2 € + 5 € + 10 € + 20 €)',
    wallet: { 0.1: 0, 0.2: 0, 0.5: 0, 1: 0, 2: 1, 5: 1, 10: 1, 20: 1, 50: 0 },
  },
  {
    label: 'Ανάμεικτο με λεπτά',
    wallet: { 0.1: 2, 0.2: 2, 0.5: 1, 1: 1, 2: 1, 5: 1, 10: 1, 20: 0, 50: 0 },
  },
];

export function AccessibilityPanel({
  largeText,
  onToggleLargeText,
  highContrast,
  onToggleHighContrast,
  simpleView,
  onToggleSimpleView,
  speechSupported,
  speaking,
  onToggleSpeak,
  walletOverpayMode,
  onWalletOverpayModeChange,
  cashierFirstOfferMode,
  onCashierFirstOfferModeChange,
  cashierAllowedCents,
  onToggleCashierAllowedCent,
  customWallet,
  onCustomWalletChange,
  budgetMode,
  onBudgetModeChange,
  budgetLimit,
  onBudgetLimitChange,
  activeBudget,
  shoppingListEnabled,
  onToggleShoppingList,
  shoppingList,
  onShoppingListChange,
  visibleProducts,
  products,
  enabledProductIds,
  onToggleProductEnabled,
  onProductPriceChange,
  caregiverNotice,
}: AccessibilityPanelProps) {
  const [caregiverOpen, setCaregiverOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (caregiverOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (!caregiverOpen && dialog.open) {
      dialog.close();
    }
  }, [caregiverOpen]);

  const customWalletTotal = sumMoneyCounts(customWallet);

  const handleAdjustCustomWallet = (denom: Denomination, delta: number) => {
    const current = customWallet[denom] || 0;
    const next = Math.max(0, Math.min(20, current + delta));
    onCustomWalletChange({ ...customWallet, [denom]: next });
  };

  const handleAdjustShoppingItem = (productId: string, delta: number) => {
    const current = shoppingList[productId] || 0;
    const next = Math.max(0, Math.min(5, current + delta));
    const copy = { ...shoppingList };
    if (next <= 0) delete copy[productId];
    else copy[productId] = next;
    onShoppingListChange(copy);
  };

  const shoppingListCost = fromCents(
    visibleProducts.reduce(
      (sum, p) => sum + (shoppingList[p.id] || 0) * toCents(p.price),
      0
    )
  );
  const shoppingListCount = visibleProducts.reduce(
    (sum, p) => sum + (shoppingList[p.id] || 0),
    0
  );

  return (
    <section
      className="surface-shadow rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_10px_28px_rgba(29,41,64,0.06)] md:p-3.5"
      aria-label="Ρυθμίσεις εκπαιδευτικού και εκφώνηση"
    >
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onToggleSpeak}
          disabled={!speechSupported}
          aria-label="Άκουσε τις οδηγίες. Η εκφώνηση ξεκινά μόνο όταν πατήσεις το κουμπί."
          className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-[0.88rem] font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
            speaking
              ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_4px_12px_rgba(66,99,235,0.22)]'
              : 'border-[var(--line)] bg-[#f4f6fc] text-[var(--ink)] hover:bg-[#e8ecf7]'
          }`}
        >
          <span>{speaking ? '■ Σταμάτησε' : '🔊 Άκουσε τις οδηγίες'}</span>
        </button>

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={caregiverOpen}
          onClick={() => setCaregiverOpen(true)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 px-3.5 py-2 text-left text-[0.88rem] font-black text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
        >
          <span>⚙️ Ρυθμίσεις εκπαιδευτικού</span>
          <span aria-hidden="true" className="text-[0.85rem]">
            ↗
          </span>
        </button>
      </div>

      <dialog
        ref={dialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setCaregiverOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setCaregiverOpen(false);
          }
        }}
        aria-labelledby="caregiverSettingsTitle"
        className="m-auto max-h-[88vh] w-[min(940px,calc(100%-24px))] overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-[0_24px_70px_rgba(15,23,42,0.25)] backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex max-h-[88vh] flex-col">
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[#f8faff] px-5 py-4 sm:px-6">
            <div>
              <h2
                id="caregiverSettingsTitle"
                className="m-0 text-[1.25rem] font-black text-[var(--ink)]"
              >
                ⚙️ Ρυθμίσεις εκπαιδευτικού & προσβασιμότητας
              </h2>
              <p className="mt-0.5 mb-0 text-[0.86rem] font-semibold text-[var(--muted)]">
                Προσαρμόστε την εμφάνιση, το πορτοφόλι, τον προϋπολογισμό, τη λίστα αγορών και τα προϊόντα.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCaregiverOpen(false)}
              aria-label="Κλείσιμο ρυθμίσεων"
              className="min-h-[42px] shrink-0 rounded-xl border border-[var(--line)] bg-white px-3.5 py-1.5 text-[0.9rem] font-black text-[var(--ink)] transition hover:bg-[#eef1f8]"
            >
              ✕ Κλείσιμο
            </button>
          </div>

          {/* Modal Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* 1. Accessibility Controls */}
            <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-4">
              <h3 className="mb-3 text-[0.98rem] font-black text-[var(--ink)]">
                👁️ Προσβασιμότητα & Εμφάνιση
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  aria-pressed={largeText}
                  onClick={() => onToggleLargeText(!largeText)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[0.9rem] font-extrabold transition ${
                    largeText
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                      : 'border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[#eef1f8]'
                  }`}
                >
                  <span>Μεγαλύτερα γράμματα</span>
                  <span className="text-[0.82rem] font-black">
                    {largeText ? '✓ Ναι' : 'Όχι'}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={highContrast}
                  onClick={() => onToggleHighContrast(!highContrast)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[0.9rem] font-extrabold transition ${
                    highContrast
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                      : 'border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[#eef1f8]'
                  }`}
                >
                  <span>◐ Έντονη αντίθεση</span>
                  <span className="text-[0.82rem] font-black">
                    {highContrast ? '✓ Ναι' : 'Όχι'}
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={simpleView}
                  onClick={() => onToggleSimpleView(!simpleView)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[0.9rem] font-extrabold transition ${
                    simpleView
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                      : 'border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[#eef1f8]'
                  }`}
                >
                  <span>▭ Απλή προβολή</span>
                  <span className="text-[0.82rem] font-black">
                    {simpleView ? '✓ Ναι' : 'Όχι'}
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Wallet & Change Rules */}
            <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="m-0 flex items-center gap-2.5 text-[0.98rem] font-black text-[var(--ink)]">
                  <span className="flex h-[32px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white p-0.5">
                    <img
                      src={walletImg}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-contain mix-blend-multiply"
                      draggable={false}
                    />
                  </span>
                  <span>Πορτοφόλι μαθητή</span>
                </h3>
                <span className="rounded-lg bg-[var(--brand-soft)] px-3 py-1 text-[0.9rem] font-black tabular-nums text-[var(--brand-dark)]">
                  Σύνολο: {formatEuro(customWalletTotal)}
                </span>
              </div>

              <div className="mb-3 flex flex-wrap gap-2">
                {WALLET_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onCustomWalletChange(preset.wallet)}
                    className="min-h-[38px] rounded-lg border border-[var(--line)] bg-white px-3 py-1 text-[0.82rem] font-extrabold text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                {DENOMINATIONS.map((denom) => {
                  const count = customWallet[denom] || 0;
                  const isCent = denom < 1;
                  const speechLabel = getDenominationSpeechLabel(denom);
                  return (
                    <div
                      key={denom}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border bg-white p-2.5 ${
                        isCent && count > 0 ? 'border-[#eab308] bg-[#fefce8]/50' : 'border-[var(--line)]'
                      }`}
                    >
                      <span className="text-[1rem] font-black tabular-nums text-[var(--brand-dark)]">
                        {formatEuro(denom)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={count === 0}
                          aria-label={`Μείωση ${speechLabel} στο πορτοφόλι`}
                          onClick={() => handleAdjustCustomWallet(denom, -1)}
                          className="min-h-[36px] min-w-[36px] rounded-lg border border-[#cbd5e1] bg-[#f2f4ff] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          −
                        </button>
                        <span className="min-w-[22px] text-center text-[0.95rem] font-black tabular-nums">
                          {count}
                        </span>
                        <button
                          type="button"
                          aria-label={`Αύξηση ${speechLabel} στο πορτοφόλι`}
                          onClick={() => handleAdjustCustomWallet(denom, 1)}
                          className="min-h-[36px] min-w-[36px] rounded-lg border border-[#cbd5e1] bg-[#f2f4ff] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                        >
                          ＋
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                <label
                  htmlFor="walletOverpayMode"
                  className="grid gap-1 text-[0.86rem] font-extrabold text-[var(--ink)]"
                >
                  Αν ο μαθητής δώσει παραπάνω χρήματα
                  <select
                    id="walletOverpayMode"
                    value={walletOverpayMode}
                    onChange={(e) => onWalletOverpayModeChange(e.target.value as WalletOverpayMode)}
                    className="min-h-[44px] rounded-[10px] border border-[#c8d0e0] bg-white px-3 py-1.5 text-[0.95rem] font-bold text-[var(--ink)]"
                  >
                    <option value="correct">Να τον διορθώνει (να διαλέγει το μικρότερο ποσό)</option>
                    <option value="accept">Να το δέχεται (να παίρνει περισσότερα ρέστα)</option>
                  </select>
                </label>

                <label
                  htmlFor="cashierFirstOfferMode"
                  className="grid gap-1 text-[0.86rem] font-extrabold text-[var(--ink)]"
                >
                  Ρέστα ταμία την 1η φορά (Βήμα 4)
                  <select
                    id="cashierFirstOfferMode"
                    value={cashierFirstOfferMode}
                    onChange={(e) =>
                      onCashierFirstOfferModeChange(e.target.value as CashierFirstOfferMode)
                    }
                    className="min-h-[44px] rounded-[10px] border border-[#c8d0e0] bg-white px-3 py-1.5 text-[0.95rem] font-bold text-[var(--ink)]"
                  >
                    <option value="random">Τυχαία (σωστά ή λάθος ρέστα)</option>
                    <option value="exact">Ναι — να δώσει σωστά ρέστα</option>
                    <option value="wrong">Όχι — να δώσει λάθος ρέστα</option>
                  </select>
                </label>
              </div>

              <div className="mt-3.5 rounded-xl border border-[var(--line)] bg-white p-3">
                <p className="mb-2 text-[0.86rem] font-extrabold text-[var(--ink)]">
                  🪙 Κέρματα λεπτών στα ρέστα του ταμία &amp; στα παραδείγματα (Βήμα 4)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {CENT_DENOMINATIONS.map((cent) => {
                    const checked = cashierAllowedCents[cent];
                    return (
                      <button
                        key={cent}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => onToggleCashierAllowedCent(cent)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[0.88rem] font-extrabold transition ${
                          checked
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                            : 'border-[var(--line)] bg-[#f8f9fd] text-[var(--ink)] hover:bg-[#eef1f8]'
                        }`}
                      >
                        <span>{formatEuro(cent)}</span>
                        <span className="text-[0.8rem] font-black">
                          {checked ? '✓ Ναι' : 'Όχι'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                  Ο ταμίας θα χρησιμοποιεί μόνο όσα κέρματα λεπτών επιλέξεις εδώ στα ρέστα και στα «Άλλο παράδειγμα ταμία».
                </p>
              </div>

              {customWalletTotal === 0 && (
                <p className="mt-2.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]">
                  Πρόσθεσε τουλάχιστον ένα νόμισμα ή χαρτονόμισμα στο πορτοφόλι.
                </p>
              )}
            </div>

            {/* 3. Budget Limit */}
            <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-4">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <label
                  htmlFor="budgetMode"
                  className="grid gap-1 text-[0.86rem] font-extrabold text-[var(--ink)]"
                >
                  💰 Όριο προϋπολογισμού (Βήμα 1)
                  <select
                    id="budgetMode"
                    value={budgetMode}
                    onChange={(e) => onBudgetModeChange(e.target.value as BudgetMode)}
                    className="min-h-[44px] rounded-[10px] border border-[#c8d0e0] bg-white px-3 py-1.5 text-[0.95rem] font-bold text-[var(--ink)]"
                  >
                    <option value="none">Χωρίς όριο προϋπολογισμού</option>
                    <option value="wallet">
                      Όσο έχει το πορτοφόλι ({formatEuro(customWalletTotal)})
                    </option>
                    <option value="custom">Συγκεκριμένο ποσό (€)</option>
                  </select>
                </label>

                {budgetMode === 'custom' && (
                  <label
                    htmlFor="budgetLimit"
                    className="grid gap-1 text-[0.86rem] font-extrabold text-[var(--ink)]"
                  >
                    Μέγιστο ποσό αγορών (€)
                    <DecimalEuroInput
                      id="budgetLimit"
                      value={budgetLimit}
                      min={0.1}
                      ariaLabel="Μέγιστο ποσό αγορών σε ευρώ"
                      onCommit={onBudgetLimitChange}
                      className="min-h-[44px] w-full max-w-[160px] rounded-[10px] border border-[#c8d0e0] bg-white px-3 py-1.5 text-center text-[1rem] font-extrabold tabular-nums text-[var(--ink)]"
                    />
                  </label>
                )}
              </div>

              {budgetMode !== 'none' && (
                <p className="mt-2.5 mb-0 text-[0.86rem] font-semibold text-[var(--muted)]">
                  Ο μαθητής βλέπει το όριο ({formatEuro(activeBudget ?? 0)}) στο καλάθι του και δεν μπορεί να προχωρήσει στο ταμείο αν το ξεπεράσει.
                </p>
              )}
            </div>

            {/* 4. Shopping List Mission */}
            <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-[0.94rem] font-black text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={shoppingListEnabled}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      onToggleShoppingList(checked);
                      if (checked && shoppingListCount === 0) {
                        onShoppingListChange(
                          buildRandomShoppingList(visibleProducts, activeBudget)
                        );
                      }
                    }}
                    className="h-5 w-5 accent-[var(--brand)]"
                  />
                  📝 Λίστα αγορών (αποστολή για τον μαθητή)
                </label>

                {shoppingListEnabled && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onShoppingListChange(
                          buildRandomShoppingList(visibleProducts, activeBudget)
                        )
                      }
                      className="min-h-[38px] rounded-lg border border-[var(--line)] bg-white px-3 py-1 text-[0.84rem] font-extrabold text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
                    >
                      🎲 Τυχαία λίστα
                    </button>
                    <button
                      type="button"
                      onClick={() => onShoppingListChange({})}
                      className="min-h-[38px] rounded-lg border border-[var(--line)] bg-white px-3 py-1 text-[0.84rem] font-extrabold text-[var(--muted)] transition hover:bg-[#f1f3f8]"
                    >
                      ✕ Καθαρισμός
                    </button>
                    <span className="rounded-lg bg-[var(--brand-soft)] px-2.5 py-1 text-[0.86rem] font-black tabular-nums text-[var(--brand-dark)]">
                      Κόστος λίστας: {formatEuro(shoppingListCost)}
                    </span>
                  </div>
                )}
              </div>

              {shoppingListEnabled && (
                <>
                  {activeBudget !== null && toCents(shoppingListCost) > toCents(activeBudget) && (
                    <p className="mt-2.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]">
                      Προσοχή: Το κόστος της λίστας ({formatEuro(shoppingListCost)}) ξεπερνά τον προϋπολογισμό ({formatEuro(activeBudget)}).
                    </p>
                  )}

                  {shoppingListCount === 0 && (
                    <p className="mt-2.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.86rem] font-extrabold text-[var(--warn-text)]">
                      Διάλεξε προϊόντα για τη λίστα ή πάτησε «Τυχαία λίστα».
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {visibleProducts.map((product) => {
                      const qty = shoppingList[product.id] || 0;
                      return (
                        <div
                          key={product.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                            qty > 0
                              ? 'border-[var(--brand)] bg-white'
                              : 'border-[var(--line)] bg-white/75'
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
                            <div className="min-w-0">
                              <div className="truncate text-[0.88rem] font-bold text-[var(--ink)]">
                                {product.name}
                              </div>
                              <div className="text-[0.78rem] font-extrabold tabular-nums text-[var(--brand-dark)]">
                                {formatEuro(product.price)}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={qty === 0}
                              aria-label={`Μείωση ${product.name} στη λίστα`}
                              onClick={() => handleAdjustShoppingItem(product.id, -1)}
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-[#cbd5e1] bg-[#f2f4ff] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              −
                            </button>
                            <span className="min-w-[18px] text-center text-[0.9rem] font-black tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Αύξηση ${product.name} στη λίστα`}
                              onClick={() => handleAdjustShoppingItem(product.id, 1)}
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-[#cbd5e1] bg-[#f2f4ff] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                            >
                              ＋
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* 5. Products & Prices */}
            <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-4">
              <h3 className="mb-1 text-[0.98rem] font-black text-[var(--ink)]">
                🛒 Προϊόντα & Τιμές καταστήματος
              </h3>
              <p className="mt-0 mb-3 text-[0.82rem] font-semibold text-[var(--muted)]">
                Οι τιμές δέχονται δεκαδικά ανά 0,10 € (π.χ. 1,50 ή 2,30).
              </p>

              {caregiverNotice && (
                <p
                  role="status"
                  className="mb-2.5 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-2 text-[0.88rem] font-extrabold text-[var(--warn-text)]"
                >
                  {caregiverNotice}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {products.map((product) => {
                  const isEnabled = enabledProductIds.has(product.id);
                  return (
                    <label
                      key={product.id}
                      className="grid grid-cols-[22px_40px_minmax(0,1fr)_74px] items-center gap-2.5 rounded-xl border border-[var(--line)] bg-white px-3 py-2"
                    >
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={() => onToggleProductEnabled(product.id)}
                        className="h-5 w-5 accent-[var(--brand)]"
                      />
                      <ProductIllustration
                        id={product.id}
                        name={product.name}
                        image={product.image}
                        size="thumb"
                        tint={product.tint}
                        borderTint={product.borderTint}
                      />
                      <span className="break-words text-[0.94rem] font-bold leading-snug text-[var(--ink)]">
                        {product.name}
                      </span>
                      <DecimalEuroInput
                        value={product.price}
                        min={0.1}
                        ariaLabel={`Τιμή για ${product.name} σε ευρώ (δέχεται και δεκαδικά π.χ. 1,50)`}
                        onCommit={(nextPrice) => onProductPriceChange(product.id, nextPrice)}
                        className="min-h-[40px] w-full rounded-lg border border-[#c8d0e0] bg-white px-2 py-1 text-center text-[0.95rem] font-extrabold tabular-nums text-[var(--ink)]"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end border-t border-[var(--line)] bg-[#f8faff] px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => setCaregiverOpen(false)}
              className="min-h-[46px] rounded-xl bg-[var(--brand)] px-6 py-2 text-[0.95rem] font-black text-white shadow-[0_6px_14px_rgba(66,99,235,0.22)] transition hover:bg-[var(--brand-dark)]"
            >
              ✓ Έτοιμο
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
