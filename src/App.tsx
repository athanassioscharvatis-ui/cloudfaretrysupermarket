import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityPanel } from './components/AccessibilityPanel';
import { CalculationStage } from './components/CalculationStage';
import { CashierStage } from './components/CashierStage';
import { ChangeStage } from './components/ChangeStage';
import { Header } from './components/Header';
import { PaymentStage } from './components/PaymentStage';
import { RestartModal } from './components/RestartModal';
import { ShopStage } from './components/ShopStage';
import { StepBar } from './components/StepBar';
import { StudentWalletSidebar } from './components/StudentWalletSidebar';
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
    subtitle:
      'Έλεγξε πρώτα αν σου φτάνουν τα χρήματα του πορτοφολιού σου και μετά διάλεξε ποια θα δώσεις στο ταμείο.',
  },
  change: {
    title: '4. Υπολόγισε τα ρέστα',
    subtitle: 'Αφαίρεσε το κόστος από τα χρήματα που πλήρωσες για να βρεις τα ρέστα.',
  },
  cashier: {
    title: '5. Έλεγξε τα ρέστα του ταμία',
    subtitle: 'Μέτρησε τα χρήματα που σου έδωσε ο ταμίας και έλεγξε αν είναι σωστά.',
  },
  success: {
    title: 'Η αγορά ολοκληρώθηκε!',
    subtitle: 'Υπολόγισες το κόστος, πλήρωσες και έλεγξες σωστά τα ρέστα.',
  },
};

const SETTINGS_STORAGE_KEY = 'supermarket_teacher_settings_v1';

interface SavedSettings {
  prices?: Record<string, number>;
  enabledIds?: string[];
  walletOverpayMode?: WalletOverpayMode;
  cashierFirstOfferMode?: CashierFirstOfferMode;
  cashierAllowedCents?: CashierAllowedCents;
  customWallet?: WalletCounts;
  showWalletTotal?: boolean;
  budgetMode?: BudgetMode;
  shoppingListEnabled?: boolean;
  shoppingList?: Record<string, number>;
}

function loadSavedSettings(): SavedSettings {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SavedSettings) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [initialSaved] = useState<SavedSettings>(() => loadSavedSettings());

  const [products, setProducts] = useState<Product[]>(() =>
    INITIAL_PRODUCTS.map((p) => {
      const savedPrice = initialSaved.prices?.[p.id];
      return typeof savedPrice === 'number' && Number.isFinite(savedPrice) && savedPrice >= 0.1
        ? { ...p, price: savedPrice }
        : { ...p };
    })
  );
  const [enabledProductIds, setEnabledProductIds] = useState<Set<string>>(() => {
    const validIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));
    if (Array.isArray(initialSaved.enabledIds)) {
      const filtered = initialSaved.enabledIds.filter((id) => validIds.has(id as Product['id']));
      if (filtered.length > 0) return new Set(filtered);
    }
    return new Set(INITIAL_PRODUCTS.map((p) => p.id));
  });
  const [caregiverNotice, setCaregiverNotice] = useState('');

  const [walletOverpayMode, setWalletOverpayMode] = useState<WalletOverpayMode>(() =>
    initialSaved.walletOverpayMode === 'accept' ? 'accept' : 'correct'
  );
  const [cashierFirstOfferMode, setCashierFirstOfferMode] = useState<CashierFirstOfferMode>(() =>
    initialSaved.cashierFirstOfferMode === 'exact' || initialSaved.cashierFirstOfferMode === 'wrong'
      ? initialSaved.cashierFirstOfferMode
      : 'random'
  );
  const [cashierAllowedCents, setCashierAllowedCents] = useState<CashierAllowedCents>(() => ({
    ...DEFAULT_CASHIER_ALLOWED_CENTS,
    ...(initialSaved.cashierAllowedCents ?? {}),
  }));
  const [customWallet, setCustomWallet] = useState<WalletCounts>(() => ({
    ...DEFAULT_CUSTOM_WALLET,
    ...(initialSaved.customWallet ?? {}),
  }));
  const [showWalletTotal, setShowWalletTotal] = useState<boolean>(() =>
    typeof initialSaved.showWalletTotal === 'boolean' ? initialSaved.showWalletTotal : false
  );
  const [budgetMode, setBudgetMode] = useState<BudgetMode>(() =>
    initialSaved.budgetMode === 'wallet' ? 'wallet' : 'none'
  );
  const [shoppingListEnabled, setShoppingListEnabled] = useState<boolean>(() =>
    Boolean(initialSaved.shoppingListEnabled)
  );
  const [shoppingList, setShoppingList] = useState<Record<string, number>>(() =>
    initialSaved.shoppingList && typeof initialSaved.shoppingList === 'object'
      ? initialSaved.shoppingList
      : {}
  );

  const [stage, setStage] = useState<Stage>('shop');
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [basketHistory, setBasketHistory] = useState<BasketAction[]>([]);

  const [calculationKey, setCalculationKey] = useState(0);
  const [paymentKey, setPaymentKey] = useState(0);
  const [changeKey, setChangeKey] = useState(0);
  const [cashierKey, setCashierKey] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);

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
    try {
      const prices: Record<string, number> = {};
      for (const p of products) {
        prices[p.id] = p.price;
      }
      const payload: SavedSettings = {
        prices,
        enabledIds: Array.from(enabledProductIds),
        walletOverpayMode,
        cashierFirstOfferMode,
        cashierAllowedCents,
        customWallet,
        showWalletTotal,
        budgetMode,
        shoppingListEnabled,
        shoppingList,
      };
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [
    products,
    enabledProductIds,
    walletOverpayMode,
    cashierFirstOfferMode,
    cashierAllowedCents,
    customWallet,
    showWalletTotal,
    budgetMode,
    shoppingListEnabled,
    shoppingList,
  ]);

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
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  const totalBasketItems = useMemo(
    () => Object.values(basket).reduce((sum, qty) => sum + qty, 0),
    [basket]
  );

  const handleToggleCashierAllowedCent = (denom: CentDenomination) => {
    setCashierAllowedCents((prev) => ({ ...prev, [denom]: !prev[denom] }));
  };

  const activeBudget = useMemo<number | null>(() => {
    if (budgetMode === 'none') return null;
    return sumMoneyCounts(customWallet);
  }, [budgetMode, customWallet]);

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
      const nextBasket = { ...basket };
      delete nextBasket[targetProduct.name];
      setBasket(nextBasket);
      setBasketHistory((prev) => prev.filter((action) => action.name !== targetProduct.name));
      setShoppingList((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      const remainingCount = Object.values(nextBasket).reduce((sum, q) => sum + q, 0);
      if (remainingCount === 0 && stage !== 'shop') {
        navigateToStage('shop');
      }
    }

    setCaregiverNotice('');
  };

  const handleProductPriceChange = (id: string, price: number) => {
    const updatedProducts = products.map((p) => (p.id === id ? { ...p, price } : p));
    setProducts(updatedProducts);

    if (stage === 'change' || stage === 'cashier') {
      const nextTotalCents = updatedProducts.reduce(
        (sum, p) => sum + (basket[p.name] || 0) * toCents(p.price),
        0
      );
      if (nextTotalCents > toCents(paidAmount)) {
        if (totalBasketItems <= 1) {
          setPaymentKey((k) => k + 1);
          navigateToStage('payment');
        } else {
          setCalculationKey((k) => k + 1);
          navigateToStage('calculation');
        }
      }
    }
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
    } else if (stage === 'calculation') {
      const totalItemsCount = Object.values(basket).reduce((sum, qty) => sum + qty, 0);
      if (totalItemsCount <= 1) {
        subtitle = 'Επέλεξες μόνο ένα προϊόν, οπότε δεν χρειάζεται πράξη.';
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
    setCashierKey((k) => k + 1);
    navigateToStage('shop', 'top');
  };

  const handleResetSettings = () => {
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setProducts(INITIAL_PRODUCTS.map((p) => ({ ...p })));
    setEnabledProductIds(new Set(INITIAL_PRODUCTS.map((p) => p.id)));
    setCaregiverNotice('');
    setWalletOverpayMode('correct');
    setCashierFirstOfferMode('random');
    setCashierAllowedCents({ ...DEFAULT_CASHIER_ALLOWED_CENTS });
    setCustomWallet({ ...DEFAULT_CUSTOM_WALLET });
    setShowWalletTotal(false);
    setBudgetMode('none');
    setShoppingListEnabled(false);
    setShoppingList({});
  };

  const isFocusMode = stage !== 'shop';
  const showRightWallet = stage !== 'payment';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)]">
      {!isFocusMode && <Header onRestartClick={() => setRestartOpen(true)} />}

      <main
        className={`mx-auto mb-14 w-[min(1440px,calc(100%-24px))] flex-1 sm:w-[min(1440px,calc(100%-36px))] ${
          isFocusMode ? 'mt-4 sm:mt-6' : 'mt-6'
        }`}
      >
        <div
          ref={focusTopRef}
          className={`scroll-mt-4 grid grid-cols-1 items-start gap-5 md:grid-cols-[236px_minmax(0,1fr)] ${
            showRightWallet ? 'lg:grid-cols-[236px_minmax(0,1fr)_268px]' : ''
          }`}
        >
          <aside className="flex flex-col gap-3.5 md:sticky md:top-5">
            <AccessibilityPanel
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
              showWalletTotal={showWalletTotal}
              onToggleShowWalletTotal={setShowWalletTotal}
              onResetSettings={handleResetSettings}
              showBrandHeader={isFocusMode}
              onRestartClick={isFocusMode ? () => setRestartOpen(true) : undefined}
            />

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
                onAddProduct={handleAddProduct}
                onChangeQuantity={handleChangeQuantity}
                onRemoveProduct={handleRemoveProduct}
                onUndoProduct={handleUndoProduct}
                onProceedToCalculation={() => {
                  if (totalBasketItems <= 1) {
                    setPaymentKey((k) => k + 1);
                    navigateToStage('payment');
                    return;
                  }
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
                showWalletTotal={showWalletTotal}
                onBackToCalculation={() =>
                  navigateToStage(totalBasketItems <= 1 ? 'shop' : 'calculation')
                }
                backButtonLabel={
                  totalBasketItems <= 1 ? '← Πίσω στις αγορές' : '← Πίσω στον υπολογισμό'
                }
                onBackToShop={() => navigateToStage('shop')}
                onPaymentComplete={(paid) => {
                  setPaidAmount(paid);
                  if (toCents(paid) === toCents(basketTotal)) {
                    navigateToStage('success');
                    return;
                  }
                  setChangeKey((k) => k + 1);
                  setCashierKey((k) => k + 1);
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
                cashierAllowedCents={cashierAllowedCents}
                onBackToPayment={() => navigateToStage('payment')}
                onContinueToCashier={() => navigateToStage('cashier')}
                onCompleteSuccess={() => navigateToStage('success')}
              />
            </div>

            <div className={stage === 'cashier' ? '' : 'hidden'}>
              <CashierStage
                key={cashierKey}
                ref={stage === 'cashier' ? stageHeadingRef : undefined}
                paid={paidAmount}
                total={basketTotal}
                cashierFirstOfferMode={cashierFirstOfferMode}
                cashierAllowedCents={cashierAllowedCents}
                onBackToChange={() => navigateToStage('change')}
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
                onNewPurchase={() => setRestartOpen(true)}
              />
            )}
          </div>

          {showRightWallet && (
            <StudentWalletSidebar
              wallet={customWallet}
              showTotal={showWalletTotal}
            />
          )}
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
