import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityPanel } from './components/AccessibilityPanel';
import { CalculationStage } from './components/CalculationStage';
import { ChangeStage } from './components/ChangeStage';
import { Header } from './components/Header';
import { PaymentStage } from './components/PaymentStage';
import { RestartModal } from './components/RestartModal';
import { ShopStage } from './components/ShopStage';
import { StepBar } from './components/StepBar';
import { SuccessStage } from './components/SuccessStage';
import {
  DEFAULT_CASHIER_ALLOWED_CENTS,
  DEFAULT_CUSTOM_WALLET,
  formatEuro,
  fromCents,
  INITIAL_PRODUCTS,
  sumMoneyCounts,
  toCents,
} from './data/products';
import type {
  BasketAction,
  BudgetMode,
  CashierAllowedCents,
  CashierFirstOfferMode,
  CentDenomination,
  Product,
  Stage,
  WalletCounts,
  WalletOverpayMode,
} from './types/supermarket';

const STAGE_INSTRUCTIONS: Record<Stage, { title: string; subtitle: string }> = {
  shop: {
    title: '1. Διάλεξε τα προϊόντα σου',
    subtitle: 'Πάτησε «Προσθήκη» για κάθε προϊόν που θέλεις.',
  },
  calculation: {
    title: '2. Υπολόγισε πόσο κοστίζουν όλα',
    subtitle: 'Πρόσθεσε τις τιμές των προϊόντων για να βρεις το συνολικό κόστος.',
  },
  payment: {
    title: '3. Πλήρωσε στο ταμείο',
    subtitle: 'Διάλεξε χρήματα από το πορτοφόλι σου ώστε να φτάνουν για το κόστος της αγοράς.',
  },
  change: {
    title: '4. Υπολόγισε και έλεγξε τα ρέστα',
    subtitle: 'Αφαίρεσε το κόστος από τα χρήματα που πλήρωσες και έλεγξε αν ο ταμίας σού έδωσε σωστά ρέστα.',
  },
  success: {
    title: 'Η αγορά ολοκληρώθηκε!',
    subtitle: 'Υπολόγισες το κόστος, πλήρωσες και έλεγξες σωστά τα ρέστα.',
  },
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(() =>
    INITIAL_PRODUCTS.map((p) => ({ ...p }))
  );
  const [enabledProductIds, setEnabledProductIds] = useState<Set<string>>(
    () => new Set(INITIAL_PRODUCTS.map((p) => p.id))
  );
  const [caregiverNotice, setCaregiverNotice] = useState('');

  const [walletOverpayMode, setWalletOverpayMode] = useState<WalletOverpayMode>('correct');
  const [cashierFirstOfferMode, setCashierFirstOfferMode] =
    useState<CashierFirstOfferMode>('random');
  const [cashierAllowedCents, setCashierAllowedCents] = useState<CashierAllowedCents>(() => ({
    ...DEFAULT_CASHIER_ALLOWED_CENTS,
  }));
  const [customWallet, setCustomWallet] = useState<WalletCounts>(() => ({
    ...DEFAULT_CUSTOM_WALLET,
  }));
  const [budgetMode, setBudgetMode] = useState<BudgetMode>('none');
  const [budgetLimit, setBudgetLimit] = useState<number>(15);
  const [shoppingListEnabled, setShoppingListEnabled] = useState(false);
  const [shoppingList, setShoppingList] = useState<Record<string, number>>({});

  const [stage, setStage] = useState<Stage>('shop');
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [basketHistory, setBasketHistory] = useState<BasketAction[]>([]);

  const [calculationKey, setCalculationKey] = useState(0);
  const [paymentKey, setPaymentKey] = useState(0);
  const [changeKey, setChangeKey] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);

  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [simpleView, setSimpleView] = useState(false);

  const [speaking, setSpeaking] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);

  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusTopRef = useRef<HTMLDivElement>(null);
  const hasNavigatedRef = useRef(false);
  const scrollTargetRef = useRef<'top' | 'step'>('step');

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;

  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [speechSupported]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('large-text', largeText);
  }, [largeText]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('simple-view', simpleView);
  }, [simpleView]);

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  const navigateToStage = useCallback(
    (nextStage: Stage, scrollTarget: 'top' | 'step' = 'step') => {
      stopSpeech();
      hasNavigatedRef.current = true;
      scrollTargetRef.current = scrollTarget;
      setStage(nextStage);
    },
    [stopSpeech]
  );

  useEffect(() => {
    if (!hasNavigatedRef.current) return;
    const reducedMotion =
      document.documentElement.classList.contains('simple-view') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';

    requestAnimationFrame(() => {
      if (scrollTargetRef.current === 'top') {
        window.scrollTo({ top: 0, behavior });
      } else {
        focusTopRef.current?.scrollIntoView({ behavior, block: 'start' });
      }
      stageHeadingRef.current?.focus({ preventScroll: true });
    });
  }, [stage]);

  const visibleProducts = useMemo(
    () => products.filter((p) => enabledProductIds.has(p.id)),
    [products, enabledProductIds]
  );

  const basketTotal = useMemo(
    () =>
      fromCents(
        products.reduce((sum, p) => sum + (basket[p.name] || 0) * toCents(p.price), 0)
      ),
    [products, basket]
  );

  const handleToggleCashierAllowedCent = (denom: CentDenomination) => {
    setCashierAllowedCents((prev) => ({ ...prev, [denom]: !prev[denom] }));
  };

  const activeBudget = useMemo<number | null>(() => {
    if (budgetMode === 'none') return null;
    if (budgetMode === 'wallet') return sumMoneyCounts(customWallet);
    return budgetLimit;
  }, [budgetMode, customWallet, budgetLimit]);

  const handleToggleProductEnabled = (id: string) => {
    const targetProduct = products.find((p) => p.id === id);
    const isCurrentlyEnabled = enabledProductIds.has(id);

    if (isCurrentlyEnabled && enabledProductIds.size <= 1) {
      setCaregiverNotice('Πρέπει να παραμείνει ενεργό τουλάχιστον 1 προϊόν στο κατάστημα.');
      return;
    }

    setEnabledProductIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyEnabled) next.delete(id);
      else next.add(id);
      return next;
    });

    if (isCurrentlyEnabled && targetProduct) {
      setBasket((prev) => {
        if (!(targetProduct.name in prev)) return prev;
        const copy = { ...prev };
        delete copy[targetProduct.name];
        return copy;
      });
      setBasketHistory((prev) => prev.filter((action) => action.name !== targetProduct.name));
      setShoppingList((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }

    setCaregiverNotice('');
  };

  const handleProductPriceChange = (id: string, price: number) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, price } : p)));
  };

  const handleAddProduct = (name: string) => {
    setCaregiverNotice('');
    setBasket((prev) => ({ ...prev, [name]: (prev[name] || 0) + 1 }));
    setBasketHistory((prev) => [...prev, { name, delta: 1 }]);
  };

  const handleChangeQuantity = (name: string, delta: number) => {
    setBasket((prev) => {
      const current = prev[name] || 0;
      const nextQty = current + delta;
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[name];
      else copy[name] = nextQty;
      return copy;
    });
    setBasketHistory((prev) => [...prev, { name, delta }]);
  };

  const handleRemoveProduct = (name: string) => {
    setBasket((prev) => {
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
    setBasketHistory((prev) => prev.filter((action) => action.name !== name));
  };

  const handleUndoProduct = () => {
    const action = basketHistory[basketHistory.length - 1];
    if (!action) return;
    setBasketHistory((prev) => prev.slice(0, -1));
    setBasket((prev) => {
      const current = prev[action.name] || 0;
      const nextQty = current - action.delta;
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[action.name];
      else copy[action.name] = nextQty;
      return copy;
    });
  };

  const handleToggleSpeak = () => {
    if (!speechSupported) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    let { title, subtitle } = STAGE_INSTRUCTIONS[stage];

    if (stage === 'shop') {
      const listItemsText = shoppingListEnabled
        ? products
            .filter((p) => (shoppingList[p.id] || 0) > 0)
            .map((p) => `${shoppingList[p.id]} ${p.name}`)
            .join(', ')
        : '';
      const extraParts: string[] = [];
      if (listItemsText) extraParts.push(`Λίστα αγορών: ${listItemsText}.`);
      if (activeBudget !== null) {
        extraParts.push(`Προϋπολογισμός: μέχρι ${formatEuro(activeBudget)}.`);
      }
      if (extraParts.length > 0) {
        subtitle = `${subtitle} ${extraParts.join(' ')}`;
      }
    }

    const text = `${title}. ${subtitle}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'el-GR';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleConfirmRestart = () => {
    setRestartOpen(false);
    stopSpeech();
    setBasket({});
    setBasketHistory([]);
    setPaidAmount(0);
    setCalculationKey((k) => k + 1);
    setPaymentKey((k) => k + 1);
    setChangeKey((k) => k + 1);
    navigateToStage('shop', 'top');
  };

  const isFocusMode = stage !== 'shop';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)]">
      {!isFocusMode && <Header onRestartClick={() => setRestartOpen(true)} />}

      <main
        className={`mx-auto mb-14 w-[min(1260px,calc(100%-24px))] flex-1 sm:w-[min(1260px,calc(100%-36px))] ${
          isFocusMode ? 'mt-4 sm:mt-6' : 'mt-6'
        }`}
      >
        <div
          ref={focusTopRef}
          className="scroll-mt-4 grid grid-cols-1 items-start gap-6 md:grid-cols-[248px_minmax(0,1fr)]"
        >
          <aside className="flex flex-col gap-3.5 md:sticky md:top-5">
            {!isFocusMode ? (
              <AccessibilityPanel
                largeText={largeText}
                onToggleLargeText={setLargeText}
                highContrast={highContrast}
                onToggleHighContrast={setHighContrast}
                simpleView={simpleView}
                onToggleSimpleView={setSimpleView}
                speechSupported={speechSupported}
                speaking={speaking}
                onToggleSpeak={handleToggleSpeak}
                walletOverpayMode={walletOverpayMode}
                onWalletOverpayModeChange={setWalletOverpayMode}
                cashierFirstOfferMode={cashierFirstOfferMode}
                onCashierFirstOfferModeChange={setCashierFirstOfferMode}
                cashierAllowedCents={cashierAllowedCents}
                onToggleCashierAllowedCent={handleToggleCashierAllowedCent}
                customWallet={customWallet}
                onCustomWalletChange={setCustomWallet}
                budgetMode={budgetMode}
                onBudgetModeChange={setBudgetMode}
                budgetLimit={budgetLimit}
                onBudgetLimitChange={setBudgetLimit}
                activeBudget={activeBudget}
                shoppingListEnabled={shoppingListEnabled}
                onToggleShoppingList={setShoppingListEnabled}
                shoppingList={shoppingList}
                onShoppingListChange={setShoppingList}
                visibleProducts={visibleProducts}
                products={products}
                enabledProductIds={enabledProductIds}
                onToggleProductEnabled={handleToggleProductEnabled}
                onProductPriceChange={handleProductPriceChange}
                caregiverNotice={caregiverNotice}
              />
            ) : (
              <div className="surface-shadow rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_10px_28px_rgba(29,41,64,0.06)]">
                <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <span className="text-[0.98rem] font-black text-[var(--ink)]">
                    🛒 Το σουπερμάρκετ
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={handleToggleSpeak}
                      className={`min-h-[42px] w-full whitespace-nowrap rounded-xl border px-3 py-1.5 text-[0.86rem] font-black transition ${
                        speaking
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                          : 'border-[var(--line)] bg-[#f4f6fc] text-[var(--ink)] hover:bg-[#e8ecf7]'
                      }`}
                    >
                      {speaking ? '■ Σταμάτησε' : '🔊 Άκουσε τις οδηγίες'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRestartOpen(true)}
                    className="min-h-[42px] w-full whitespace-nowrap rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3 py-1.5 text-[0.86rem] font-black text-[var(--ink)] transition hover:bg-[#e8ecf7]"
                  >
                    ↻ Νέα αγορά
                  </button>
                </div>
              </div>
            )}

            <StepBar stage={stage} />
          </aside>

          <div className="min-w-0">
            {stage === 'shop' && (
              <ShopStage
                ref={stageHeadingRef}
                visibleProducts={visibleProducts}
                allProducts={products}
                basket={basket}
                basketHistory={basketHistory}
                basketTotal={basketTotal}
                activeBudget={activeBudget}
                shoppingListEnabled={shoppingListEnabled}
                shoppingList={shoppingList}
                simpleView={simpleView}
                onAddProduct={handleAddProduct}
                onChangeQuantity={handleChangeQuantity}
                onRemoveProduct={handleRemoveProduct}
                onUndoProduct={handleUndoProduct}
                onProceedToCalculation={() => {
                  setCalculationKey((k) => k + 1);
                  navigateToStage('calculation');
                }}
              />
            )}

            <div className={stage === 'calculation' ? '' : 'hidden'}>
              <CalculationStage
                key={calculationKey}
                ref={stage === 'calculation' ? stageHeadingRef : undefined}
                allProducts={products}
                basket={basket}
                total={basketTotal}
                onBackToShop={() => navigateToStage('shop')}
                onContinueToPayment={() => {
                  setPaymentKey((k) => k + 1);
                  navigateToStage('payment');
                }}
              />
            </div>

            <div className={stage === 'payment' ? '' : 'hidden'}>
              <PaymentStage
                key={paymentKey}
                ref={stage === 'payment' ? stageHeadingRef : undefined}
                total={basketTotal}
                walletOverpayMode={walletOverpayMode}
                wallet={customWallet}
                onBackToCalculation={() => navigateToStage('calculation')}
                onBackToShop={() => navigateToStage('shop')}
                onPaymentComplete={(paid) => {
                  setPaidAmount(paid);
                  setChangeKey((k) => k + 1);
                  navigateToStage('change');
                }}
              />
            </div>

            <div className={stage === 'change' ? '' : 'hidden'}>
              <ChangeStage
                key={changeKey}
                ref={stage === 'change' ? stageHeadingRef : undefined}
                paid={paidAmount}
                total={basketTotal}
                simpleView={simpleView}
                cashierFirstOfferMode={cashierFirstOfferMode}
                cashierAllowedCents={cashierAllowedCents}
                onBackToPayment={() => navigateToStage('payment')}
                onCompleteSuccess={() => navigateToStage('success')}
              />
            </div>

            {stage === 'success' && (
              <SuccessStage
                ref={stageHeadingRef}
                allProducts={products}
                basket={basket}
                total={basketTotal}
                paid={paidAmount}
                simpleView={simpleView}
                onNewPurchase={() => setRestartOpen(true)}
              />
            )}
          </div>
        </div>
      </main>

      <RestartModal
        open={restartOpen}
        onCancel={() => setRestartOpen(false)}
        onConfirm={handleConfirmRestart}
      />

      <footer className="px-5 pb-7 text-center text-[0.84rem] font-semibold text-[var(--muted)]">
        Εκπαιδευτική προσομοίωση · Δεν χρησιμοποιούνται πραγματικά χρήματα
      </footer>
    </div>
  );
}
