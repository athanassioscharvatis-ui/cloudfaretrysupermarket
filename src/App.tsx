import type { User } from 'firebase/auth';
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
  BUILTIN_CATEGORY_ID_SET,
  DEFAULT_CASHIER_ALLOWED_CENTS,
  DEFAULT_CUSTOM_WALLET,
  formatEuro,
  fromCents,
  INITIAL_PRODUCTS,
  mergeProductCategories,
  sumMoneyCounts,
  toCents,
} from './data/products';
import {
  buildUserCategoryId,
  canEditSharedProduct,
  CATEGORY_CONSTRAINTS,
  createSharedProduct,
  createUserCategory,
  deleteSharedProduct,
  deleteUserCategory,
  signInTeacherWithGoogle,
  signOutTeacher,
  subscribeAuth,
  subscribeUserCategories,
  subscribeUserProducts,
  updateSharedProduct,
  updateSharedProductCategory,
  updateSharedProductPrice,
  type CreateSharedProductInput,
  type UpdateSharedProductInput,
} from './firebase';
import type {
  BasketAction,
  BudgetMode,
  CashierAllowedCents,
  CashierFirstOfferMode,
  CentDenomination,
  Product,
  ProductCategoryMeta,
  Stage,
  WalletCounts,
  WalletOverpayMode,
} from './types/supermarket';
import {
  APP_SPEECH_RESET_EVENT,
  AutoReadProvider,
  AutoReadScope,
  speakGreekText,
  stopAllGreekSpeech,
  useGreekVoiceStatus,
} from './utils/greekSpeech';

const STAGE_INSTRUCTIONS: Record<Stage, { title: string; subtitle: string }> = {
  shop: {
    title: '1. Διάλεξε τα προϊόντα σου',
    subtitle: 'Πάτησε «Προσθήκη» για κάθε προϊόν που θέλεις.',
  },
  calculation: {
    title: '2. Υπολόγισε πόσο κοστίζουν όλα',
    subtitle: 'Κάνε τη σωστή πράξη για να βρεις πόσο κοστίζουν όλα.',
  },
  payment: {
    title: '3. Πλήρωσε στο ταμείο',
    subtitle:
      'Έλεγξε πρώτα αν σου φτάνουν τα χρήματα του πορτοφολιού σου και μετά διάλεξε ποια θα δώσεις στο ταμείο.',
  },
  change: {
    title: '4. Υπολόγισε τα ρέστα',
    subtitle: 'Κάνε τη σωστή πράξη για να βρεις τα ρέστα.',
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

interface SavedCustomCategory {
  id: string;
  label: string;
  icon: string;
}

interface SavedSettings {
  prices?: Record<string, number>;
  enabledIds?: string[];
  disabledIds?: string[];
  customCategories?: SavedCustomCategory[];
  walletOverpayMode?: WalletOverpayMode;
  cashierFirstOfferMode?: CashierFirstOfferMode;
  cashierAllowedCents?: CashierAllowedCents;
  customWallet?: WalletCounts;
  showWalletTotal?: boolean;
  budgetMode?: BudgetMode;
  shoppingListEnabled?: boolean;
  shoppingList?: Record<string, number>;
  autoReadEnabled?: boolean;
}

function normalizeCategoryLabel(label: string): string {
  return label
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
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

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [sharedProducts, setSharedProducts] = useState<Product[]>([]);
  const [sharedCategories, setSharedCategories] = useState<ProductCategoryMeta[]>([]);
  const [localCustomCategories, setLocalCustomCategories] = useState<ProductCategoryMeta[]>(() => {
    if (!Array.isArray(initialSaved.customCategories)) return [];
    const loaded: ProductCategoryMeta[] = [];
    const seenIds = new Set<string>();
    for (const raw of initialSaved.customCategories) {
      if (!raw || typeof raw !== 'object') continue;
      const id = typeof raw.id === 'string' ? raw.id.trim() : '';
      const label =
        typeof raw.label === 'string'
          ? raw.label.trim().slice(0, CATEGORY_CONSTRAINTS.labelMaxLength)
          : '';
      const icon =
        typeof raw.icon === 'string' && raw.icon.trim()
          ? raw.icon.trim().slice(0, CATEGORY_CONSTRAINTS.iconMaxLength)
          : '🧺';
      if (
        !id ||
        id.length > CATEGORY_CONSTRAINTS.idMaxLength ||
        !CATEGORY_CONSTRAINTS.idPattern.test(id) ||
        BUILTIN_CATEGORY_ID_SET.has(id) ||
        seenIds.has(id) ||
        label.length < CATEGORY_CONSTRAINTS.labelMinLength
      ) {
        continue;
      }
      seenIds.add(id);
      loaded.push({ id, label, icon, isCustom: true });
    }
    return loaded;
  });

  const [localPriceOverrides, setLocalPriceOverrides] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    if (initialSaved.prices && typeof initialSaved.prices === 'object') {
      for (const [id, val] of Object.entries(initialSaved.prices)) {
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0.1) {
          map[id] = val;
        }
      }
    }
    return map;
  });

  const [disabledProductIds, setDisabledProductIds] = useState<Set<string>>(() => {
    if (Array.isArray(initialSaved.disabledIds)) {
      return new Set(initialSaved.disabledIds.filter((id) => typeof id === 'string'));
    }
    if (Array.isArray(initialSaved.enabledIds)) {
      const enabledSet = new Set(initialSaved.enabledIds);
      const disabledBuiltin = INITIAL_PRODUCTS.filter((p) => !enabledSet.has(p.id)).map(
        (p) => p.id
      );
      if (disabledBuiltin.length < INITIAL_PRODUCTS.length) {
        return new Set(disabledBuiltin);
      }
    }
    return new Set();
  });
  const [caregiverNotice, setCaregiverNotice] = useState('');

  useEffect(() => {
    return subscribeAuth((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!authUser || !authUser.emailVerified) {
      setSharedProducts([]);
      setSharedCategories([]);
      return;
    }
    const unsubProducts = subscribeUserProducts(
      authUser.uid,
      (items) => {
        setSharedProducts(items);
      },
      () => {
        setCaregiverNotice('Δεν ήταν δυνατή η φόρτωση των πρόσθετων προϊόντων από το cloud.');
      }
    );
    const unsubCategories = subscribeUserCategories(
      authUser.uid,
      (items) => {
        setSharedCategories(items);
      },
      () => {
        setCaregiverNotice('Δεν ήταν δυνατή η φόρτωση των κατηγοριών από το cloud.');
      }
    );
    return () => {
      unsubProducts();
      unsubCategories();
    };
  }, [authReady, authUser]);

  const categories = useMemo<ProductCategoryMeta[]>(
    () => mergeProductCategories([...localCustomCategories, ...sharedCategories]),
    [localCustomCategories, sharedCategories]
  );

  const products = useMemo<Product[]>(() => {
    const merged = [...INITIAL_PRODUCTS, ...sharedProducts];
    return merged.map((p) => {
      const override = localPriceOverrides[p.id];
      return typeof override === 'number' && Number.isFinite(override) && override >= 0.1
        ? { ...p, price: override }
        : p;
    });
  }, [sharedProducts, localPriceOverrides]);

  const enabledProductIds = useMemo(
    () => new Set(products.filter((p) => !disabledProductIds.has(p.id)).map((p) => p.id)),
    [products, disabledProductIds]
  );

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
  const [autoReadEnabled, setAutoReadEnabled] = useState<boolean>(() =>
    typeof initialSaved.autoReadEnabled === 'boolean' ? initialSaved.autoReadEnabled : false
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
  const [speechFailed, setSpeechFailed] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);

  const stageHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusTopRef = useRef<HTMLDivElement>(null);
  const hasNavigatedRef = useRef(false);
  const scrollTargetRef = useRef<'top' | 'step'>('step');

  const { speechSupported, voiceStatus } = useGreekVoiceStatus();

  const stopSpeech = useCallback(() => {
    stopAllGreekSpeech();
    setSpeaking(false);
  }, []);

  useEffect(() => {
    const handleReset = (event: Event) => {
      const detail = (event as CustomEvent<{ sourceId?: string | null }>).detail;
      if (detail?.sourceId !== 'main-instructions') {
        setSpeaking(false);
      }
    };
    const handleSpeechFailed = () => setSpeechFailed(true);
    window.addEventListener(APP_SPEECH_RESET_EVENT, handleReset);
    window.addEventListener('supermarket-speech-failed', handleSpeechFailed);
    return () => {
      window.removeEventListener(APP_SPEECH_RESET_EVENT, handleReset);
      window.removeEventListener('supermarket-speech-failed', handleSpeechFailed);
    };
  }, []);

  useEffect(() => {
    try {
      const payload: SavedSettings = {
        prices: localPriceOverrides,
        disabledIds: Array.from(disabledProductIds),
        customCategories: localCustomCategories.map(({ id, label, icon }) => ({
          id,
          label,
          icon,
        })),
        walletOverpayMode,
        cashierFirstOfferMode,
        cashierAllowedCents,
        customWallet,
        showWalletTotal,
        budgetMode,
        shoppingListEnabled,
        shoppingList,
        autoReadEnabled,
      };
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [
    localPriceOverrides,
    disabledProductIds,
    localCustomCategories,
    walletOverpayMode,
    cashierFirstOfferMode,
    cashierAllowedCents,
    customWallet,
    showWalletTotal,
    budgetMode,
    shoppingListEnabled,
    shoppingList,
    autoReadEnabled,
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
        products.reduce((sum, p) => sum + (basket[p.id] || 0) * toCents(p.price), 0)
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

  const walletTotal = useMemo(() => sumMoneyCounts(customWallet), [customWallet]);

  const activeBudget = useMemo<number | null>(() => {
    if (budgetMode === 'none') return null;
    return walletTotal;
  }, [budgetMode, walletTotal]);

  const handleToggleProductEnabled = (id: string) => {
    const targetProduct = products.find((p) => p.id === id);
    const isCurrentlyEnabled = enabledProductIds.has(id);

    if (isCurrentlyEnabled && enabledProductIds.size <= 1) {
      setCaregiverNotice('Πρέπει να παραμείνει ενεργό τουλάχιστον 1 προϊόν στο κατάστημα.');
      return;
    }

    setDisabledProductIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyEnabled) next.add(id);
      else next.delete(id);
      return next;
    });

    if (isCurrentlyEnabled && targetProduct) {
      const nextBasket = { ...basket };
      delete nextBasket[targetProduct.id];
      setBasket(nextBasket);
      setBasketHistory((prev) => prev.filter((action) => action.productId !== targetProduct.id));
      setChangeKey((k) => k + 1);
      setCashierKey((k) => k + 1);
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
    const targetProduct = products.find((p) => p.id === id);
    if (targetProduct && canEditSharedProduct(targetProduct, authUser)) {
      setSharedProducts((prev) => prev.map((p) => (p.id === id ? { ...p, price } : p)));
      setLocalPriceOverrides((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      void updateSharedProductPrice(id, price).catch(() => {
        setCaregiverNotice('Δεν αποθηκεύτηκε η αλλαγή τιμής στο cloud.');
      });
    } else {
      setLocalPriceOverrides((prev) => ({ ...prev, [id]: price }));
    }

    const updatedProducts = products.map((p) => (p.id === id ? { ...p, price } : p));
    if (stage === 'change' || stage === 'cashier' || stage === 'success') {
      const nextTotalCents = updatedProducts.reduce(
        (sum, p) => sum + (basket[p.id] || 0) * toCents(p.price),
        0
      );
      if (nextTotalCents > toCents(paidAmount)) {
        setPaidAmount(0);
        if (totalBasketItems <= 1) {
          setPaymentKey((k) => k + 1);
          navigateToStage('payment');
        } else {
          setCalculationKey((k) => k + 1);
          navigateToStage('calculation');
        }
      } else if ((stage === 'cashier' || stage === 'success') && nextTotalCents === toCents(paidAmount)) {
        if (stage === 'cashier') {
          setChangeKey((k) => k + 1);
          navigateToStage('change');
        }
      }
    }
  };

  const handleSignInTeacher = async () => {
    setAuthBusy(true);
    setCaregiverNotice('');
    try {
      await signInTeacherWithGoogle();
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setCaregiverNotice(
          `Το domain (${window.location.hostname}) δεν έχει προστεθεί στα Authorized domains του Firebase Authentication.`
        );
        return;
      }
      setCaregiverNotice('Η σύνδεση με Google απέτυχε. Δοκιμάστε ξανά.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutTeacher = async () => {
    setAuthBusy(true);
    try {
      const privateIds = new Set(sharedProducts.map((p) => p.id));
      await signOutTeacher();
      if (privateIds.size > 0) {
        const nextBasket: Record<string, number> = {};
        for (const [productId, qty] of Object.entries(basket)) {
          if (!privateIds.has(productId)) nextBasket[productId] = qty;
        }
        setBasket(nextBasket);
        setBasketHistory((prev) => prev.filter((action) => !privateIds.has(action.productId)));
        setChangeKey((k) => k + 1);
        setCashierKey((k) => k + 1);
        setShoppingList((prev) => {
          const copy: Record<string, number> = {};
          for (const [id, qty] of Object.entries(prev)) {
            if (!privateIds.has(id)) copy[id] = qty;
          }
          return copy;
        });
        const remainingCount = Object.values(nextBasket).reduce((sum, q) => sum + q, 0);
        if (remainingCount === 0 && stage !== 'shop') {
          navigateToStage('shop');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreateSharedProduct = async (input: CreateSharedProductInput): Promise<Product> => {
    const created = await createSharedProduct(input);
    setSharedProducts((prev) =>
      prev.some((item) => item.id === created.id) ? prev : [...prev, created]
    );
    setDisabledProductIds((prev) => {
      if (!prev.has(created.id)) return prev;
      const next = new Set(prev);
      next.delete(created.id);
      return next;
    });
    setCaregiverNotice('');
    return created;
  };

  const handleUpdateSharedProduct = async (
    id: string,
    input: UpdateSharedProductInput
  ): Promise<Product> => {
    const existing = sharedProducts.find((item) => item.id === id);
    const updated = await updateSharedProduct(id, input);
    const merged: Product = {
      ...(existing ?? {}),
      ...updated,
      tint: existing?.tint ?? updated.tint,
      borderTint: existing?.borderTint ?? updated.borderTint,
      createdAtMs: existing?.createdAtMs,
    };

    setSharedProducts((prev) => prev.map((item) => (item.id === id ? merged : item)));
    setLocalPriceOverrides((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    const updatedProducts = products.map((p) =>
      p.id === id
        ? {
            ...p,
            name: merged.name,
            price: merged.price,
            image: merged.image,
            category: merged.category,
          }
        : p
    );
    if (stage === 'change' || stage === 'cashier' || stage === 'success') {
      const nextTotalCents = updatedProducts.reduce(
        (sum, p) => sum + (basket[p.id] || 0) * toCents(p.price),
        0
      );
      if (nextTotalCents > toCents(paidAmount)) {
        setPaidAmount(0);
        if (totalBasketItems <= 1) {
          setPaymentKey((k) => k + 1);
          navigateToStage('payment');
        } else {
          setCalculationKey((k) => k + 1);
          navigateToStage('calculation');
        }
      } else if ((stage === 'cashier' || stage === 'success') && nextTotalCents === toCents(paidAmount)) {
        if (stage === 'cashier') {
          setChangeKey((k) => k + 1);
          navigateToStage('change');
        }
      }
    }

    setCaregiverNotice('');
    return merged;
  };

  const handleCreateCategory = async (input: {
    label: string;
    icon: string;
  }): Promise<ProductCategoryMeta> => {
    const trimmedLabel = input.label.trim().slice(0, CATEGORY_CONSTRAINTS.labelMaxLength);
    if (trimmedLabel.length < CATEGORY_CONSTRAINTS.labelMinLength) {
      throw new Error('Γράψτε ένα όνομα κατηγορίας.');
    }
    const normalizedInput = normalizeCategoryLabel(trimmedLabel);
    if (categories.some((c) => normalizeCategoryLabel(c.label) === normalizedInput)) {
      throw new Error('Υπάρχει ήδη κατηγορία με αυτό το όνομα.');
    }

    const trimmedIcon =
      input.icon.trim().slice(0, CATEGORY_CONSTRAINTS.iconMaxLength) || '🧺';

    if (authUser && authUser.emailVerified) {
      const created = await createUserCategory({ label: trimmedLabel, icon: trimmedIcon });
      setSharedCategories((prev) =>
        prev.some((c) => c.id === created.id) ? prev : [...prev, created]
      );
      setCaregiverNotice('');
      return created;
    }

    const created: ProductCategoryMeta = {
      id: buildUserCategoryId(trimmedLabel),
      label: trimmedLabel,
      icon: trimmedIcon,
      isCustom: true,
      createdAtMs: Date.now(),
    };
    setLocalCustomCategories((prev) => [...prev, created]);
    setCaregiverNotice('');
    return created;
  };

  const handleDeleteCategory = async (categoryId: string): Promise<void> => {
    if (BUILTIN_CATEGORY_ID_SET.has(categoryId)) return;

    const isSharedCategory = sharedCategories.some((c) => c.id === categoryId);
    if (isSharedCategory) {
      if (!authUser || !authUser.emailVerified) {
        setCaregiverNotice('Χρειάζεται σύνδεση με Google για διαγραφή κατηγορίας.');
        return;
      }
      try {
        await deleteUserCategory(categoryId);
      } catch {
        setCaregiverNotice('Δεν ήταν δυνατή η διαγραφή της κατηγορίας.');
        return;
      }
      setSharedCategories((prev) => prev.filter((c) => c.id !== categoryId));
    }

    setLocalCustomCategories((prev) => prev.filter((c) => c.id !== categoryId));

    const affectedProducts = sharedProducts.filter((p) => p.category === categoryId);
    if (affectedProducts.length > 0) {
      setSharedProducts((prev) =>
        prev.map((p) => (p.category === categoryId ? { ...p, category: 'other' } : p))
      );
      for (const prod of affectedProducts) {
        if (canEditSharedProduct(prod, authUser)) {
          void updateSharedProductCategory(prod.id, 'other').catch(() => {
            // Best-effort fallback to 'other'
          });
        }
      }
    }

    setCaregiverNotice('');
  };

  const handleDeleteSharedProduct = async (id: string) => {
    const targetProduct = products.find((p) => p.id === id);
    if (!targetProduct) return;

    if (enabledProductIds.has(id) && enabledProductIds.size <= 1) {
      setCaregiverNotice('Πρέπει να παραμείνει τουλάχιστον 1 ενεργό προϊόν στο κατάστημα.');
      return;
    }

    try {
      await deleteSharedProduct(id);
    } catch {
      setCaregiverNotice('Δεν ήταν δυνατή η διαγραφή του προϊόντος.');
      return;
    }
    setSharedProducts((prev) => prev.filter((p) => p.id !== id));
    setLocalPriceOverrides((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setDisabledProductIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });

    const nextBasket = { ...basket };
    delete nextBasket[targetProduct.id];
    setBasket(nextBasket);
    setBasketHistory((prev) => prev.filter((action) => action.productId !== targetProduct.id));
    setChangeKey((k) => k + 1);
    setCashierKey((k) => k + 1);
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
    setCaregiverNotice('');
  };

  const handleAddProduct = (productId: string) => {
    setCaregiverNotice('');
    setBasket((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
    setBasketHistory((prev) => [...prev, { productId, delta: 1 }]);
    setChangeKey((k) => k + 1);
    setCashierKey((k) => k + 1);
  };

  const handleChangeQuantity = (productId: string, delta: number) => {
    setBasket((prev) => {
      const current = prev[productId] || 0;
      const nextQty = current + delta;
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[productId];
      else copy[productId] = nextQty;
      return copy;
    });
    setBasketHistory((prev) => [...prev, { productId, delta }]);
    setChangeKey((k) => k + 1);
    setCashierKey((k) => k + 1);
  };

  const handleRemoveProduct = (productId: string) => {
    setBasket((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
    setBasketHistory((prev) => prev.filter((action) => action.productId !== productId));
    setChangeKey((k) => k + 1);
    setCashierKey((k) => k + 1);
  };

  const handleUndoProduct = () => {
    const action = basketHistory[basketHistory.length - 1];
    if (!action) return;
    setBasketHistory((prev) => prev.slice(0, -1));
    setBasket((prev) => {
      const current = prev[action.productId] || 0;
      const nextQty = current - action.delta;
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[action.productId];
      else copy[action.productId] = nextQty;
      return copy;
    });
    setChangeKey((k) => k + 1);
    setCashierKey((k) => k + 1);
  };

  const buildStageSpeechText = useCallback(
    (targetStage: Stage) => {
      const { title } = STAGE_INSTRUCTIONS[targetStage];
      let { subtitle } = STAGE_INSTRUCTIONS[targetStage];

      if (targetStage === 'shop') {
        const listItemsText = shoppingListEnabled
          ? visibleProducts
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
      } else if (targetStage === 'calculation') {
        const totalItemsCount = Object.values(basket).reduce((sum, qty) => sum + qty, 0);
        if (totalItemsCount <= 1) {
          subtitle = 'Επέλεξες μόνο ένα προϊόν, οπότε δεν χρειάζεται πράξη.';
        }
      }

      return subtitle ? `${title}. ${subtitle}` : `${title}.`;
    },
    [activeBudget, basket, shoppingList, shoppingListEnabled, visibleProducts]
  );

  const buildStageSpeechTextRef = useRef(buildStageSpeechText);
  buildStageSpeechTextRef.current = buildStageSpeechText;

  const speakStageInstructions = useCallback(
    (targetStage: Stage, isAuto: boolean) => {
      if (!speechSupported) return;
      const text = buildStageSpeechTextRef.current(targetStage);
      setSpeaking(true);
      const started = speakGreekText(text, {
        sourceId: 'main-instructions',
        isAuto,
        onEnd: () => setSpeaking(false),
        onError: (isRealFailure) => {
          setSpeaking(false);
          if (isRealFailure) {
            setSpeechFailed(true);
          }
        },
      });
      if (!started) {
        setSpeaking(false);
      }
    },
    [speechSupported]
  );

  useEffect(() => {
    if (!autoReadEnabled) {
      stopSpeech();
      return;
    }
    if (!speechSupported) return;
    speakStageInstructions(stage, true);
  }, [stage, autoReadEnabled, speechSupported, speakStageInstructions, stopSpeech]);

  const handleToggleSpeak = () => {
    if (!speechSupported) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    speakStageInstructions(stage, false);
  };

  const handleConfirmRestart = () => {
    setRestartOpen(false);
    stopSpeech();
    setBasket({});
    setBasketHistory([]);
    setPaidAmount(0);
    setCustomWallet({ ...DEFAULT_CUSTOM_WALLET });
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
    setLocalPriceOverrides({});
    setDisabledProductIds(new Set());
    setLocalCustomCategories([]);
    setCaregiverNotice('');
    setWalletOverpayMode('correct');
    setCashierFirstOfferMode('random');
    setCashierAllowedCents({ ...DEFAULT_CASHIER_ALLOWED_CENTS });
    setCustomWallet({ ...DEFAULT_CUSTOM_WALLET });
    setShowWalletTotal(false);
    setBudgetMode('none');
    setShoppingListEnabled(false);
    setShoppingList({});
    setAutoReadEnabled(false);
    if (stage !== 'shop') {
      stopSpeech();
      setBasket({});
      setBasketHistory([]);
      setPaidAmount(0);
      setCalculationKey((k) => k + 1);
      setPaymentKey((k) => k + 1);
      setChangeKey((k) => k + 1);
      setCashierKey((k) => k + 1);
      navigateToStage('shop', 'top');
    }
  };

  const isFocusMode = stage !== 'shop';
  const showRightWallet = stage !== 'payment';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)]">
      {!isFocusMode && <Header onRestartClick={() => setRestartOpen(true)} />}

      <AutoReadProvider enabled={autoReadEnabled}>
        <main
          className={`mx-auto mb-14 w-[min(1440px,calc(100%-24px))] flex-1 sm:w-[min(1440px,calc(100%-36px))] 2xl:w-[min(1640px,calc(100%-40px))] ${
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
                voiceStatus={voiceStatus}
                speechFailed={speechFailed}
                speaking={speaking}
                onToggleSpeak={handleToggleSpeak}
                autoReadEnabled={autoReadEnabled}
                onToggleAutoRead={setAutoReadEnabled}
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
                categories={categories}
                enabledProductIds={enabledProductIds}
                onToggleProductEnabled={handleToggleProductEnabled}
                onProductPriceChange={handleProductPriceChange}
                caregiverNotice={caregiverNotice}
                showWalletTotal={showWalletTotal}
                onToggleShowWalletTotal={setShowWalletTotal}
                onResetSettings={handleResetSettings}
                showBrandHeader={isFocusMode}
                onRestartClick={isFocusMode ? () => setRestartOpen(true) : undefined}
                authUser={authUser}
                authBusy={authBusy}
                onSignInTeacher={handleSignInTeacher}
                onSignOutTeacher={handleSignOutTeacher}
                onCreateSharedProduct={handleCreateSharedProduct}
                onUpdateSharedProduct={handleUpdateSharedProduct}
                onDeleteSharedProduct={handleDeleteSharedProduct}
                onCreateCategory={handleCreateCategory}
                onDeleteCategory={handleDeleteCategory}
              />

              <StepBar stage={stage} />
            </aside>

            <div className="min-w-0">
              {stage === 'shop' && (
                <AutoReadScope active={stage === 'shop'}>
                  <ShopStage
                    ref={stageHeadingRef}
                    visibleProducts={visibleProducts}
                    allProducts={products}
                    categories={categories}
                    basket={basket}
                    basketHistory={basketHistory}
                    basketTotal={basketTotal}
                    walletTotal={walletTotal}
                    activeBudget={activeBudget}
                    shoppingListEnabled={shoppingListEnabled}
                    shoppingList={shoppingList}
                    onAddProduct={handleAddProduct}
                    onChangeQuantity={handleChangeQuantity}
                    onRemoveProduct={handleRemoveProduct}
                    onUndoProduct={handleUndoProduct}
                    onProceedToCalculation={() => {
                      if (toCents(walletTotal) <= 0) return;
                      if (totalBasketItems <= 1) {
                        navigateToStage('payment');
                        return;
                      }
                      navigateToStage('calculation');
                    }}
                  />
                </AutoReadScope>
              )}

              <AutoReadScope active={stage === 'calculation'}>
                <div className={stage === 'calculation' ? '' : 'hidden'}>
                  <CalculationStage
                    key={calculationKey}
                    ref={stage === 'calculation' ? stageHeadingRef : undefined}
                    isActive={stage === 'calculation'}
                    allProducts={products}
                    basket={basket}
                    total={basketTotal}
                    onBackToShop={() => navigateToStage('shop')}
                    onContinueToPayment={() => navigateToStage('payment')}
                  />
                </div>
              </AutoReadScope>

              <AutoReadScope active={stage === 'payment'}>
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
                      navigateToStage('change');
                    }}
                  />
                </div>
              </AutoReadScope>

              <AutoReadScope active={stage === 'change'}>
                <div className={stage === 'change' ? '' : 'hidden'}>
                  <ChangeStage
                    key={changeKey}
                    ref={stage === 'change' ? stageHeadingRef : undefined}
                    isActive={stage === 'change'}
                    paid={paidAmount}
                    total={basketTotal}
                    cashierAllowedCents={cashierAllowedCents}
                    onBackToPayment={() => navigateToStage('payment')}
                    onContinueToCashier={() => navigateToStage('cashier')}
                    onCompleteSuccess={() => navigateToStage('success')}
                  />
                </div>
              </AutoReadScope>

              <AutoReadScope active={stage === 'cashier'}>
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
              </AutoReadScope>

              {stage === 'success' && (
                <AutoReadScope active={stage === 'success'}>
                  <SuccessStage
                    ref={stageHeadingRef}
                    allProducts={products}
                    basket={basket}
                    total={basketTotal}
                    paid={paidAmount}
                    onNewPurchase={() => setRestartOpen(true)}
                  />
                </AutoReadScope>
              )}
            </div>

            {showRightWallet && (
              <StudentWalletSidebar
                wallet={customWallet}
                showTotal={showWalletTotal}
                canQuickEdit={stage === 'shop'}
                onAdjustWallet={(denom, delta) =>
                  setCustomWallet((prev) => ({
                    ...prev,
                    [denom]: Math.max(0, (prev[denom] || 0) + delta),
                  }))
                }
                onClearWallet={() => setCustomWallet({ ...DEFAULT_CUSTOM_WALLET })}
              />
            )}
          </div>
        </main>
      </AutoReadProvider>

      <RestartModal
        open={restartOpen}
        completed={stage === 'success'}
        onCancel={() => setRestartOpen(false)}
        onConfirm={handleConfirmRestart}
      />

      <footer className="px-5 pb-7 text-center text-[0.84rem] font-semibold text-[var(--muted)]">
        Εκπαιδευτική προσομοίωση · Δεν χρησιμοποιούνται πραγματικά χρήματα
      </footer>
    </div>
  );
}
