import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
  buildRandomShoppingList,
  BUILTIN_CATEGORY_ID_SET,
  CATEGORY_ICON_OPTIONS,
  CENT_DENOMINATIONS,
  DENOMINATIONS,
  formatEuro,
  formatEuroNumericText,
  fromCents,
  getDenominationSpeechLabel,
  parseEuroInput,
  PRODUCT_CATEGORIES,
  sumMoneyCounts,
  toCents,
} from '../data/products';
import {
  canEditSharedProduct,
  CATEGORY_CONSTRAINTS,
  PRODUCT_CONSTRAINTS,
  type CreateSharedProductInput,
  type UpdateSharedProductInput,
} from '../firebase';
import type {
  BudgetMode,
  CashierAllowedCents,
  CashierFirstOfferMode,
  CentDenomination,
  Denomination,
  Product,
  ProductCategoryId,
  ProductCategoryMeta,
  WalletCounts,
  WalletOverpayMode,
} from '../types/supermarket';
import type { GreekVoiceStatus } from '../utils/greekSpeech';
import { findProductPhotosForTitle, pickProductTint } from '../utils/productImageSearch';
import { prepareUploadedProductImage } from '../utils/productImageUpload';
import { EuroVisual } from './EuroVisual';
import { ProductIllustration } from './ProductIllustration';
import { TeacherGuideContent } from './TeacherGuideContent';
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface DecimalEuroInputProps {
  id?: string;
  value: number;
  min: number;
  ariaLabel: string;
  className: string;
  commitOnValidChange?: boolean;
  onCommit: (nextValue: number) => void;
}

const APP_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/Supermarket_Cart_and_Euro_Savings_Badge_9eeec470.png`;

function DecimalEuroInput({
  id,
  value,
  min,
  ariaLabel,
  className,
  commitOnValidChange = false,
  onCommit,
}: DecimalEuroInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatEuroNumericText(value));

  useEffect(() => {
    if (!focused) {
      setDraft(formatEuroNumericText(value));
    }
  }, [value, focused]);

  const parseSnappedCents = (raw: string): number | null => {
    const parsed = parseEuroInput(raw);
    const minCents = toCents(min);
    if (parsed === null || toCents(parsed) < minCents) return null;
    return Math.min(
      PRODUCT_CONSTRAINTS.maxPriceCents,
      Math.max(minCents, Math.round(toCents(parsed) / 10) * 10)
    );
  };

  const commitDraft = () => {
    const snappedCents = parseSnappedCents(draft);
    if (snappedCents !== null) {
      const snapped = fromCents(snappedCents);
      if (snappedCents !== toCents(value)) {
        onCommit(snapped);
      }
      setDraft(formatEuroNumericText(snapped));
    } else {
      setDraft(formatEuroNumericText(value));
    }
  };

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
        if (commitOnValidChange) {
          const snappedCents = parseSnappedCents(raw);
          if (snappedCents !== null && snappedCents !== toCents(value)) {
            onCommit(fromCents(snappedCents));
          }
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      onBlur={() => {
        setFocused(false);
        commitDraft();
      }}
      className={className}
    />
  );
}

interface AccessibilityPanelProps {
  speechSupported: boolean;
  voiceStatus?: GreekVoiceStatus;
  speechFailed?: boolean;
  speaking: boolean;
  onToggleSpeak: () => void;
  autoReadEnabled: boolean;
  onToggleAutoRead: (enabled: boolean) => void;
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
  activeBudget: number | null;
  shoppingListEnabled: boolean;
  onToggleShoppingList: (enabled: boolean) => void;
  shoppingList: Record<string, number>;
  onShoppingListChange: (list: Record<string, number>) => void;
  visibleProducts: Product[];
  products: Product[];
  categories?: ProductCategoryMeta[];
  enabledProductIds: Set<string>;
  onToggleProductEnabled: (id: string) => void;
  onSetCategoryProductsEnabled: (categoryId: ProductCategoryId, enabled: boolean) => void;
  onProductPriceChange: (id: string, price: number) => void;
  caregiverNotice: string;
  showWalletTotal: boolean;
  onToggleShowWalletTotal: (show: boolean) => void;
  onResetSettings: () => void;
  showBrandHeader?: boolean;
  onRestartClick?: () => void;
  authUser?: User | null;
  authBusy?: boolean;
  onSignInTeacher?: () => Promise<void>;
  onSignOutTeacher?: () => Promise<void>;
  onCreateSharedProduct?: (input: CreateSharedProductInput) => Promise<Product>;
  onUpdateSharedProduct?: (id: string, input: UpdateSharedProductInput) => Promise<Product>;
  onDeleteSharedProduct?: (id: string) => Promise<void>;
  onCreateCategory?: (input: { label: string; icon: string }) => Promise<ProductCategoryMeta>;
  onDeleteCategory?: (categoryId: string) => Promise<void>;
  zoomPercent?: number;
  onZoomChange?: (nextZoom: number) => void;
}

export function AccessibilityPanel({
  speechSupported,
  voiceStatus = 'ready',
  speechFailed = false,
  speaking,
  onToggleSpeak,
  autoReadEnabled,
  onToggleAutoRead,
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
  activeBudget,
  shoppingListEnabled,
  onToggleShoppingList,
  shoppingList,
  onShoppingListChange,
  visibleProducts,
  products,
  categories = PRODUCT_CATEGORIES,
  enabledProductIds,
  onToggleProductEnabled,
  onSetCategoryProductsEnabled,
  onProductPriceChange,
  caregiverNotice,
  showWalletTotal,
  onToggleShowWalletTotal,
  onResetSettings,
  showBrandHeader = false,
  onRestartClick,
  authUser = null,
  authBusy = false,
  onSignInTeacher,
  onSignOutTeacher,
  onCreateSharedProduct,
  onUpdateSharedProduct,
  onDeleteSharedProduct,
  onCreateCategory,
  onDeleteCategory,
  zoomPercent = 100,
  onZoomChange,
}: AccessibilityPanelProps) {
  const [caregiverOpen, setCaregiverOpen] = useState(false);
  const [teacherModalTab, setTeacherModalTab] = useState<'settings' | 'guide'>('settings');
  const [settingsSubTab, setSettingsSubTab] = useState<
    'wallet' | 'list' | 'products' | 'speech'
  >('wallet');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);

  const [activeManagePanel, setActiveManagePanel] = useState<'none' | 'product' | 'categories'>(
    'none'
  );
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [existingProductImage, setExistingProductImage] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newPrice, setNewPrice] = useState(1);
  const [newCategory, setNewCategory] = useState<ProductCategoryId>('other');
  const [inlineCategoryOpen, setInlineCategoryOpen] = useState(false);
  const [inlineCategoryLabel, setInlineCategoryLabel] = useState('');
  const [inlineCategoryIcon, setInlineCategoryIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0]);
  const [inlineCategoryBusy, setInlineCategoryBusy] = useState(false);
  const [inlineCategoryError, setInlineCategoryError] = useState('');

  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0]);
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [categoryFeedback, setCategoryFeedback] = useState<{ message: string; good: boolean } | null>(
    null
  );
  const [lastCreatedCategoryId, setLastCreatedCategoryId] = useState<string | null>(null);
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState<string | null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  const [photoCandidates, setPhotoCandidates] = useState<string[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [imageInputMode, setImageInputMode] = useState<'auto' | 'file' | 'url'>('auto');
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploadedImageBlob, setUploadedImageBlob] = useState<Blob | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState('');
  const [imagePrepBusy, setImagePrepBusy] = useState(false);
  const [photoCleared, setPhotoCleared] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [createBusy, setCreateBusy] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{ message: string; good: boolean } | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openListCategory, setOpenListCategory] = useState<ProductCategoryId | null>(null);
  const [openStoreCategory, setOpenStoreCategory] = useState<ProductCategoryId | null>(null);
  const searchSeqRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const manageSectionRef = useRef<HTMLDivElement>(null);
  const caregiverNoticeRef = useRef<HTMLParagraphElement>(null);
  const isTeacherVerified = Boolean(authUser && authUser.emailVerified);

  const validCategoryIds = new Set(categories.map((c) => c.id));
  const resolveProductCategory = (categoryId?: ProductCategoryId): ProductCategoryId =>
    categoryId && validCategoryIds.has(categoryId) ? categoryId : 'other';

  useEffect(() => {
    if (!categories.some((c) => c.id === newCategory)) {
      setNewCategory('other');
    }
  }, [categories, newCategory]);

  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) {
        URL.revokeObjectURL(uploadedPreviewUrl);
      }
    };
  }, [uploadedPreviewUrl]);

  const clearUploadedFile = () => {
    setUploadedImageBlob(null);
    setUploadedFileName('');
    setUploadedPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadedImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePrepBusy(true);
    setCreateFeedback(null);
    try {
      const blob = await prepareUploadedProductImage(file);
      setUploadedImageBlob(blob);
      setUploadedFileName(file.name);
      setUploadedPreviewUrl(URL.createObjectURL(blob));
      setPhotoCleared(false);
      setPhotoStatus('');
    } catch (err) {
      clearUploadedFile();
      setCreateFeedback({
        message:
          err instanceof Error ? err.message : 'Δεν ήταν δυνατή η φόρτωση της εικόνας.',
        good: false,
      });
    } finally {
      setImagePrepBusy(false);
    }
  };

  const runPhotoSearch = async (titleToSearch: string) => {
    const trimmed = titleToSearch.trim();
    const seq = ++searchSeqRef.current;
    if (trimmed.length < 2) {
      setPhotoCandidates([]);
      setPhotoIndex(0);
      setPhotoLoading(false);
      setPhotoStatus('');
      return;
    }

    setPhotoLoading(true);
    setPhotoStatus('Αναζήτηση αληθινής εικόνας...');
    const urls = await findProductPhotosForTitle(trimmed);
    if (searchSeqRef.current !== seq) return;

    setPhotoLoading(false);
    setPhotoCandidates(urls);
    setPhotoIndex(0);
    setPhotoCleared(false);
    setPhotoStatus(
      urls.length > 0
        ? `Βρέθηκαν ${urls.length} εικόνες`
        : 'Δεν βρέθηκε αυτόματη φωτογραφία — μπορείτε να βάλετε εικόνα ή να μείνει το εικονίδιο.'
    );
  };

  const scrollManageSectionIntoView = () => {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        manageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
    });
  };

  const resetProductForm = (categoryOverride: ProductCategoryId = 'other') => {
    searchSeqRef.current += 1;
    setEditingProductId(null);
    setExistingProductImage('');
    setNewTitle('');
    setNewPrice(1);
    setNewCategory(categoryOverride);
    setInlineCategoryOpen(false);
    setInlineCategoryLabel('');
    setInlineCategoryError('');
    setPhotoCandidates([]);
    setPhotoIndex(0);
    setManualImageUrl('');
    clearUploadedFile();
    setImageInputMode('auto');
    setPhotoCleared(false);
    setPhotoLoading(false);
    setPhotoStatus('');
  };

  const startCreateProductInCategory = (categoryId: ProductCategoryId = 'other') => {
    resetProductForm(resolveProductCategory(categoryId));
    setCreateFeedback(null);
    setActiveManagePanel('product');
    scrollManageSectionIntoView();
  };

  const startEditProduct = (product: Product) => {
    searchSeqRef.current += 1;
    const currentImage = product.image || '';
    setEditingProductId(product.id);
    setExistingProductImage(currentImage);
    setNewTitle(product.name);
    setNewPrice(product.price);
    setNewCategory(resolveProductCategory(product.category));
    setInlineCategoryOpen(false);
    setInlineCategoryLabel('');
    setInlineCategoryError('');
    setPhotoCandidates([]);
    setPhotoIndex(0);
    setManualImageUrl(currentImage);
    clearUploadedFile();
    setImageInputMode(currentImage ? 'url' : 'auto');
    setPhotoCleared(false);
    setPhotoLoading(false);
    setPhotoStatus('');
    setCreateFeedback(null);
    setActiveManagePanel('product');
    scrollManageSectionIntoView();
  };

  useEffect(() => {
    const trimmed = newTitle.trim();
    if (!isTeacherVerified || imageInputMode !== 'auto' || editingProductId || trimmed.length < 2) {
      if (trimmed.length < 2 && !editingProductId) {
        searchSeqRef.current += 1;
        setPhotoCandidates([]);
        setPhotoIndex(0);
        setPhotoLoading(false);
        setPhotoStatus('');
      }
      return;
    }

    const timer = window.setTimeout(() => {
      void runPhotoSearch(trimmed);
    }, 550);

    return () => window.clearTimeout(timer);
  }, [newTitle, isTeacherVerified, imageInputMode, editingProductId]);

  const previewTint = pickProductTint(newTitle.trim() || 'product');
  const activeUploadedPreview = imageInputMode === 'file' ? uploadedPreviewUrl : '';
  const activeManualUrl = imageInputMode === 'url' ? manualImageUrl.trim() : '';
  const activeAutoPreview =
    imageInputMode === 'auto'
      ? photoCandidates[photoIndex] || (editingProductId ? existingProductImage : '')
      : '';
  const fallbackExistingForFile =
    imageInputMode === 'file' && !uploadedPreviewUrl && editingProductId ? existingProductImage : '';
  const activePreviewImage = photoCleared
    ? ''
    : activeUploadedPreview || activeManualUrl || activeAutoPreview || fallbackExistingForFile || '';

  const handleCyclePhoto = () => {
    if (photoCandidates.length <= 1) return;
    setPhotoCleared(false);
    setManualImageUrl('');
    clearUploadedFile();
    setImageInputMode('auto');
    setPhotoIndex((prev) => (prev + 1) % photoCandidates.length);
  };

  const handleCreateCategoryInline = async () => {
    if (!onCreateCategory) return;
    setInlineCategoryBusy(true);
    setInlineCategoryError('');
    try {
      const created = await onCreateCategory({
        label: inlineCategoryLabel,
        icon: inlineCategoryIcon,
      });
      setNewCategory(created.id);
      setInlineCategoryLabel('');
      setInlineCategoryOpen(false);
      setCreateFeedback(null);
    } catch (error) {
      setInlineCategoryError(
        error instanceof Error
          ? error.message
          : 'Δεν ήταν δυνατή η δημιουργία της κατηγορίας.'
      );
    } finally {
      setInlineCategoryBusy(false);
    }
  };

  const handleCreateCategoryCard = async () => {
    if (!onCreateCategory) return;
    setCategoryBusy(true);
    setCategoryFeedback(null);
    setLastCreatedCategoryId(null);
    try {
      const created = await onCreateCategory({
        label: newCategoryLabel,
        icon: newCategoryIcon,
      });
      setNewCategoryLabel('');
      setLastCreatedCategoryId(created.id);
      setCategoryFeedback({
        message: `Η κατηγορία «${created.icon} ${created.label}» προστέθηκε!`,
        good: true,
      });
    } catch (error) {
      setCategoryFeedback({
        message:
          error instanceof Error
            ? error.message
            : 'Δεν ήταν δυνατή η δημιουργία της κατηγορίας.',
        good: false,
      });
    } finally {
      setCategoryBusy(false);
    }
  };

  const handleSubmitNewProduct = async () => {
    const isEditing = Boolean(editingProductId);
    if (isEditing && !onUpdateSharedProduct) return;
    if (!isEditing && !onCreateSharedProduct) return;

    const trimmed = newTitle.trim();
    if (trimmed.length < PRODUCT_CONSTRAINTS.nameMinLength) {
      setCreateFeedback({ message: 'Γράψτε έναν τίτλο προϊόντος.', good: false });
      return;
    }

    const useUploadedFile = Boolean(
      !photoCleared && imageInputMode === 'file' && uploadedImageBlob
    );

    if (
      !useUploadedFile &&
      activePreviewImage &&
      (!PRODUCT_CONSTRAINTS.httpsUrlPattern.test(activePreviewImage) ||
        activePreviewImage.length > PRODUCT_CONSTRAINTS.imageMaxLength)
    ) {
      setCreateFeedback({
        message: 'Το URL της εικόνας πρέπει να ξεκινά με https://.',
        good: false,
      });
      return;
    }

    setCreateBusy(true);
    setCreateFeedback(null);
    try {
      if (isEditing && editingProductId && onUpdateSharedProduct) {
        const updated = await onUpdateSharedProduct(editingProductId, {
          name: trimmed,
          price: newPrice,
          image: useUploadedFile ? '' : activePreviewImage,
          imageBlob: useUploadedFile ? uploadedImageBlob : null,
          category: newCategory,
        });
        resetProductForm('other');
        setCreateFeedback({
          message: `Οι αλλαγές στο «${updated.name}» αποθηκεύτηκαν!`,
          good: true,
        });
        setOpenStoreCategory(updated.category ?? newCategory);
      } else if (onCreateSharedProduct) {
        const created = await onCreateSharedProduct({
          name: trimmed,
          price: newPrice,
          image: useUploadedFile ? '' : activePreviewImage,
          imageBlob: useUploadedFile ? uploadedImageBlob : null,
          tint: previewTint.tint,
          borderTint: previewTint.borderTint,
          category: newCategory,
        });
        resetProductForm('other');
        setCreateFeedback({
          message: `Το προϊόν «${created.name}» προστέθηκε!`,
          good: true,
        });
        setOpenStoreCategory(created.category ?? newCategory);
      }
    } catch (error) {
      setCreateFeedback({
        message:
          error instanceof Error
            ? error.message
            : 'Δεν ήταν δυνατή η αποθήκευση του προϊόντος.',
        good: false,
      });
    } finally {
      setCreateBusy(false);
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (caregiverOpen && !dialog.open) {
      setOpenListCategory(null);
      setOpenStoreCategory(null);
      setActiveManagePanel('none');
      setConfirmDeleteCategoryId(null);
      setLastCreatedCategoryId(null);
      setCreateFeedback(null);
      setCategoryFeedback(null);
      resetProductForm('other');
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (!caregiverOpen && dialog.open) {
      setActiveManagePanel('none');
      setConfirmDeleteCategoryId(null);
      setCreateFeedback(null);
      setCategoryFeedback(null);
      resetProductForm('other');
      dialog.close();
    }
  }, [caregiverOpen]);

  useEffect(() => {
    if (caregiverNotice && caregiverOpen && settingsSubTab === 'products') {
      caregiverNoticeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [caregiverNotice, caregiverOpen, settingsSubTab]);

  useEffect(() => {
    if (!caregiverOpen || typeof window === 'undefined') return;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevHtmlScrollBehavior = html.style.scrollBehavior;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevBodyPaddingRight = body.style.paddingRight;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overflow = prevBodyOverflow;
      body.style.overscrollBehavior = prevBodyOverscroll;
      body.style.paddingRight = prevBodyPaddingRight;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = prevHtmlScrollBehavior;
    };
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

  const handleClearShoppingCategory = (categoryProducts: Product[]) => {
    const idsToRemove = new Set(categoryProducts.map((p) => p.id));
    const copy = { ...shoppingList };
    let changed = false;
    for (const id of idsToRemove) {
      if (id in copy) {
        delete copy[id];
        changed = true;
      }
    }
    if (changed) {
      onShoppingListChange(copy);
    }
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

  const settingsTabs: Array<{
    id: 'wallet' | 'list' | 'products' | 'speech';
    icon: string;
    label: string;
  }> = [
    { id: 'wallet', icon: '👛', label: 'Πορτοφόλι & Κανόνες' },
    { id: 'list', icon: '📝', label: 'Λίστα & Προϋπολογισμός' },
    { id: 'products', icon: '🛒', label: 'Προϊόντα & Τιμές' },
    { id: 'speech', icon: '🔊', label: 'Εκφώνηση' },
  ];

  const selectSubTab = (tabId: 'wallet' | 'list' | 'products' | 'speech') => {
    setSettingsSubTab(tabId);
    modalBodyRef.current?.scrollTo({ top: 0 });
  };

  return (
    <section
      className="@container surface-shadow rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[0_10px_28px_rgba(29,41,64,0.06)] md:p-3.5"
      aria-label="Ρυθμίσεις εκπαιδευτικού και εκφώνηση"
    >
      {showBrandHeader && (
        <div className="mb-2.5 flex items-center gap-2.5 px-1">
          <div className="aspect-[3/2] w-[2.75rem] shrink-0">
            <img
              src={APP_LOGO_URL}
              alt=""
              aria-hidden="true"
              width={1536}
              height={1024}
              draggable={false}
              className="block h-full w-full object-contain"
            />
          </div>
          <span className="min-w-0 truncate text-[0.98rem] font-black text-[var(--ink)]">
            Το σουπερμάρκετ
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onToggleSpeak}
          disabled={!speechSupported}
          aria-label="Άκουσε τις οδηγίες. Η εκφώνηση ξεκινά μόνο όταν πατήσεις το κουμπί."
          className={`flex min-h-[2.75rem] w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-center text-[0.88rem] font-black leading-snug transition disabled:cursor-not-allowed disabled:opacity-50 ${
            speaking
              ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_4px_12px_rgba(66,99,235,0.22)]'
              : 'border-[var(--line)] bg-[#f4f6fc] text-[var(--ink)] hover:bg-[#e8ecf7]'
          }`}
        >
          <span>{speaking ? '■ Σταμάτησε' : '🔊 Άκουσε τις οδηγίες'}</span>
        </button>

        {(speechFailed || voiceStatus === 'missing' || voiceStatus === 'unsupported') && (
          <button
            type="button"
            onClick={() => {
              setTeacherModalTab('guide');
              setCaregiverOpen(true);
              window.requestAnimationFrame(() => {
                window.setTimeout(() => {
                  const audioHelp = modalBodyRef.current?.querySelector('#teacher-audio-help');
                  audioHelp?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 40);
              });
            }}
            className="w-full rounded-lg border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2.5 py-1.5 text-left text-[0.76rem] font-extrabold leading-snug text-[var(--warn-text)] transition hover:bg-[#ffedd5]"
          >
            ⚠️ Δεν ακούγονται τα ελληνικά; Δείτε πώς να τα ενεργοποιήσετε →
          </button>
        )}

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={caregiverOpen && teacherModalTab === 'settings'}
          onClick={() => {
            setTeacherModalTab('settings');
            setCaregiverOpen(true);
          }}
          className="flex min-h-[2.75rem] w-full items-center justify-between gap-2 rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 px-3 py-2 text-left text-[0.86rem] font-black leading-snug text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
        >
          <span className="min-w-0">⚙️ Ρυθμίσεις εκπαιδευτικού</span>
          <span aria-hidden="true" className="shrink-0 text-[0.85rem]">
            ↗
          </span>
        </button>

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={caregiverOpen && teacherModalTab === 'guide'}
          onClick={() => {
            setTeacherModalTab('guide');
            setCaregiverOpen(true);
          }}
          className="flex min-h-[2.5rem] w-full items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-1.5 text-left text-[0.84rem] font-black leading-snug text-[var(--ink)] transition hover:border-[var(--brand)]/35 hover:bg-[#f4f7ff]"
        >
          <span className="min-w-0">📘 Οδηγίες εκπαιδευτικού</span>
          <span aria-hidden="true" className="shrink-0 text-[0.82rem] text-[var(--muted)]">
            ↗
          </span>
        </button>

        {onRestartClick && (
          <button
            type="button"
            onClick={onRestartClick}
            className="flex min-h-[2.625rem] w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3 py-1.5 text-center text-[0.86rem] font-black leading-snug text-[var(--ink)] transition hover:bg-[#e8ecf7]"
          >
            ↻ Νέα αγορά
          </button>
        )}

        {onZoomChange && (
          <div
            className="mt-0.5 flex flex-col gap-1.5 border-t border-[var(--line)]/70 pt-2.5"
            role="group"
            aria-label="Μέγεθος εμφάνισης εφαρμογής"
          >
            <span className="px-0.5 text-[0.78rem] font-extrabold text-[var(--muted)]">
              🔍 Μέγεθος οθόνης
            </span>
            <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-1.5">
              <button
                type="button"
                disabled={zoomPercent <= 60}
                aria-label="Σμίκρυνση οθόνης"
                title="Σμίκρυνση"
                onClick={() => onZoomChange(Math.max(60, zoomPercent - 10))}
                className="flex min-h-[2.375rem] items-center justify-center rounded-xl border border-[var(--line)] bg-[#f4f6fc] text-[1.05rem] font-black text-[var(--ink)] transition hover:bg-[#e8ecf7] disabled:cursor-not-allowed disabled:opacity-45"
              >
                −
              </button>
              <button
                type="button"
                aria-label={`Επαναφορά μεγέθους στο 100% (τρέχον ${zoomPercent}%)`}
                title="Επαναφορά στο 100%"
                onClick={() => onZoomChange(100)}
                className={`min-h-[2.375rem] rounded-xl border px-1.5 text-[0.84rem] font-black tabular-nums transition ${
                  zoomPercent === 100
                    ? 'border-[var(--line)] bg-white text-[var(--muted)]'
                    : 'border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand-dark)] hover:bg-[#dce2ff]'
                }`}
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                disabled={zoomPercent >= 130}
                aria-label="Μεγέθυνση οθόνης"
                title="Μεγέθυνση"
                onClick={() => onZoomChange(Math.min(130, zoomPercent + 10))}
                className="flex min-h-[2.375rem] items-center justify-center rounded-xl border border-[var(--line)] bg-[#f4f6fc] text-[1.05rem] font-black text-[var(--ink)] transition hover:bg-[#e8ecf7] disabled:cursor-not-allowed disabled:opacity-45"
              >
                ＋
              </button>
            </div>
          </div>
        )}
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
        className="m-auto h-[min(92vh,55rem)] max-h-[92vh] supports-[height:92dvh]:h-[min(92dvh,55rem)] supports-[height:92dvh]:max-h-[92dvh] w-[min(78rem,calc(100%-1rem))] sm:w-[min(78rem,calc(100%-1.5rem))] overflow-hidden overscroll-contain rounded-[1.25rem] sm:rounded-[1.5rem] border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-[0_24px_70px_rgba(15,23,42,0.25)] backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          {/* Compact Sticky Modal Top Bar */}
          <div className="shrink-0 border-b border-[var(--line)] bg-[#f8faff] px-4 py-3 sm:px-8 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="min-w-0">
                <h2
                  id="caregiverSettingsTitle"
                  className="m-0 text-[clamp(1.15rem,1rem+0.8vw,1.6rem)] font-black tracking-[-0.02em] text-[var(--ink)]"
                >
                  {teacherModalTab === 'guide'
                    ? '📘 Οδηγίες χρήσης εκπαιδευτικού'
                    : '⚙️ Ρυθμίσεις εκπαιδευτικού'}
                </h2>
                <p className="mt-0.5 mb-0 hidden text-[0.95rem] font-semibold text-[var(--muted)] sm:block sm:text-[1rem]">
                  {teacherModalTab === 'guide'
                    ? 'Οδηγός λειτουργίας της δραστηριότητας και των επιλογών παραμετροποίησης.'
                    : 'Επιλέξτε κατηγορία ρυθμίσεων για να προσαρμόσετε τη δραστηριότητα.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCaregiverOpen(false)}
                aria-label="Κλείσιμο παραθύρου εκπαιδευτικού"
                className="min-h-[2.625rem] shrink-0 rounded-xl border border-[var(--line)] bg-white px-3.5 py-2 text-[0.92rem] font-black text-[var(--ink)] transition hover:bg-[#eef1f8] sm:min-h-[2.875rem] sm:px-4 sm:text-[0.96rem]"
              >
                ✕ Κλείσιμο
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 sm:mt-3">
              <div
                role="tablist"
                aria-label="Καρτέλες εκπαιδευτικού"
                className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-white p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={teacherModalTab === 'settings'}
                  onClick={() => {
                    setTeacherModalTab('settings');
                    modalBodyRef.current?.scrollTo({ top: 0 });
                  }}
                  className={`min-h-[2.375rem] rounded-lg px-3.5 py-1.5 text-[0.9rem] font-black transition sm:min-h-[2.625rem] sm:px-4 sm:text-[0.96rem] ${
                    teacherModalTab === 'settings'
                      ? 'bg-[var(--brand)] text-white shadow-sm'
                      : 'text-[var(--muted)] hover:bg-[#f4f6fc] hover:text-[var(--ink)]'
                  }`}
                >
                  ⚙️ Ρυθμίσεις
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={teacherModalTab === 'guide'}
                  onClick={() => {
                    setTeacherModalTab('guide');
                    modalBodyRef.current?.scrollTo({ top: 0 });
                  }}
                  className={`min-h-[2.375rem] rounded-lg px-3.5 py-1.5 text-[0.9rem] font-black transition sm:min-h-[2.625rem] sm:px-4 sm:text-[0.96rem] ${
                    teacherModalTab === 'guide'
                      ? 'bg-[var(--brand)] text-white shadow-sm'
                      : 'text-[var(--muted)] hover:bg-[#f4f6fc] hover:text-[var(--ink)]'
                  }`}
                >
                  📘 Οδηγίες χρήσης
                </button>
              </div>
            </div>
          </div>

          {/* Modal Scrollable Body */}
          <div
            ref={modalBodyRef}
            className="@container min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain touch-pan-y px-4 py-4 sm:space-y-6 sm:px-8 sm:py-6"
          >
            {teacherModalTab === 'guide' ? (
              <TeacherGuideContent
                voiceStatus={voiceStatus}
                speechFailed={speechFailed}
                onSwitchToSettings={() => {
                  setTeacherModalTab('settings');
                  modalBodyRef.current?.scrollTo({ top: 0 });
                }}
              />
            ) : (
              <>
                <nav
                  aria-label="Κατηγορίες ρυθμίσεων"
                  className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--line)] bg-[#f8faff] p-2.5 sm:grid-cols-2 xl:grid-cols-4"
                >
                  {settingsTabs.map((tab) => {
                    const active = settingsSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => selectSubTab(tab.id)}
                        className={`flex h-full min-h-[2.875rem] items-center justify-center gap-2 rounded-xl border-2 px-3.5 py-2 text-center text-[0.94rem] font-black leading-snug transition ${
                          active
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[0_3px_10px_rgba(30,64,175,0.12)]'
                            : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--brand)]/40 hover:bg-[#f4f6fc]'
                        }`}
                      >
                        <span aria-hidden="true">{tab.icon}</span>
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {settingsSubTab === 'wallet' && (
                  <div className="space-y-6">
                    {/* Wallet & Change Rules */}
                    <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="m-0 flex items-center gap-3 text-[1.2rem] font-black text-[var(--ink)] sm:text-[1.28rem]">
                          <span className="flex h-[2.375rem] w-[3.125rem] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-white p-1">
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
                        <span className="rounded-xl bg-[var(--brand-soft)] px-4 py-1.5 text-[1.08rem] font-black tabular-nums text-[var(--brand-dark)]">
                          Σύνολο: {formatEuro(customWalletTotal)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5 @min-[34rem]:grid-cols-3 @min-[52rem]:grid-cols-5">
                        {DENOMINATIONS.map((denom) => {
                          const count = customWallet[denom] || 0;
                          const isCent = denom < 1;
                          const speechLabel = getDenominationSpeechLabel(denom);
                          return (
                            <div
                              key={denom}
                              className={`flex flex-col items-center gap-2 rounded-2xl border bg-white p-3.5 ${
                                isCent && count > 0
                                  ? 'border-[#eab308] bg-[#fefce8]/50'
                                  : 'border-[var(--line)]'
                              }`}
                            >
                              <EuroVisual value={denom} size="compact" />
                              <span className="text-[1.15rem] font-black tabular-nums text-[var(--brand-dark)]">
                                {formatEuro(denom)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={count === 0}
                                  aria-label={`Μείωση ${speechLabel} στο πορτοφόλι`}
                                  onClick={() => handleAdjustCustomWallet(denom, -1)}
                                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.15rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  −
                                </button>
                                <span className="min-w-[1.625rem] text-center text-[1.1rem] font-black tabular-nums">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Αύξηση ${speechLabel} στο πορτοφόλι`}
                                  onClick={() => handleAdjustCustomWallet(denom, 1)}
                                  className="min-h-[2.75rem] min-w-[2.75rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.15rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                                >
                                  ＋
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {customWalletTotal === 0 && (
                        <p className="mt-4 mb-0 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 text-[1rem] font-extrabold text-[var(--warn-text)]">
                          ⚠️ Πρόσθεσε τουλάχιστον ένα νόμισμα ή χαρτονόμισμα στο πορτοφόλι.
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                      <h3 className="mt-0 mb-4 text-[1.18rem] font-black text-[var(--ink)] sm:text-[1.24rem]">
                        Κανόνες πληρωμής &amp; Ρέστα ταμία
                      </h3>

                      <div className="mb-4 rounded-xl border border-[var(--line)] bg-white p-3.5">
                        <button
                          type="button"
                          aria-pressed={showWalletTotal}
                          onClick={() => onToggleShowWalletTotal(!showWalletTotal)}
                          className={`flex min-h-[3.375rem] w-full flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-[1.02rem] font-extrabold transition ${
                            showWalletTotal
                              ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                              : 'border-[var(--line)] bg-[#f8f9fd] text-[var(--ink)] hover:bg-[#eef1f8]'
                          }`}
                        >
                          <span>Εμφάνιση συνόλου στο πορτοφόλι του μαθητή</span>
                          <span className="shrink-0 text-[0.98rem] font-black">
                            {showWalletTotal ? '✓ Ναι' : 'Όχι (μετράει μόνος)'}
                          </span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-4 @min-[42rem]:grid-cols-2">
                        <label
                          htmlFor="walletOverpayMode"
                          className="grid gap-1.5 text-[1rem] font-extrabold text-[var(--ink)]"
                        >
                          Αν ο μαθητής δώσει παραπάνω χρήματα
                          <select
                            id="walletOverpayMode"
                            value={walletOverpayMode}
                            onChange={(e) =>
                              onWalletOverpayModeChange(e.target.value as WalletOverpayMode)
                            }
                            className="min-h-[3.125rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[1.02rem] font-bold text-[var(--ink)]"
                          >
                            <option value="correct">
                              Να τον διορθώνει (να διαλέγει το μικρότερο ποσό)
                            </option>
                            <option value="accept">
                              Να το δέχεται (να παίρνει περισσότερα ρέστα)
                            </option>
                          </select>
                        </label>

                        <label
                          htmlFor="cashierFirstOfferMode"
                          className="grid gap-1.5 text-[1rem] font-extrabold text-[var(--ink)]"
                        >
                          Ρέστα ταμία την 1η φορά (Βήμα 5)
                          <select
                            id="cashierFirstOfferMode"
                            value={cashierFirstOfferMode}
                            onChange={(e) =>
                              onCashierFirstOfferModeChange(
                                e.target.value as CashierFirstOfferMode
                              )
                            }
                            className="min-h-[3.125rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[1.02rem] font-bold text-[var(--ink)]"
                          >
                            <option value="random">Τυχαία (σωστά ή λάθος ρέστα)</option>
                            <option value="exact">Ναι — να δώσει σωστά ρέστα</option>
                            <option value="wrong">Όχι — να δώσει λάθος ρέστα</option>
                          </select>
                        </label>
                      </div>

                      <div className="mt-4 rounded-xl border border-[var(--line)] bg-white p-4">
                        <p className="mb-3 text-[1.02rem] font-extrabold text-[var(--ink)]">
                          🪙 Κέρματα λεπτών στα ρέστα του ταμία &amp; στα παραδείγματα (Βήμα 5)
                        </p>
                        <div className="grid grid-cols-1 gap-3 @min-[38rem]:grid-cols-3">
                          {CENT_DENOMINATIONS.map((cent) => {
                            const checked = cashierAllowedCents[cent];
                            return (
                              <button
                                key={cent}
                                type="button"
                                aria-pressed={checked}
                                onClick={() => onToggleCashierAllowedCent(cent)}
                                className={`flex min-h-[3.375rem] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2 text-[1.02rem] font-extrabold transition ${
                                  checked
                                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                                    : 'border-[var(--line)] bg-[#f8f9fd] text-[var(--ink)] hover:bg-[#eef1f8]'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <div className="w-[3.375rem] shrink-0">
                                    <EuroVisual value={cent} size="compact" />
                                  </div>
                                  <span>{formatEuro(cent)}</span>
                                </div>
                                <span className="shrink-0 text-[0.95rem] font-black">
                                  {checked ? '✓ Ναι' : 'Όχι'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-3 mb-0 text-[0.94rem] font-semibold text-[var(--muted)]">
                          Ο ταμίας θα χρησιμοποιεί μόνο όσα κέρματα λεπτών επιλέξεις εδώ στα ρέστα και στο «Άλλο παράδειγμα ταμία».
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {settingsSubTab === 'list' && (
                  <div className="space-y-6">
                    {/* Budget Limit */}
                    <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                      <h3 className="mt-0 mb-3 text-[1.2rem] font-black text-[var(--ink)] sm:text-[1.26rem]">
                        💰 Όριο προϋπολογισμού (Βήμα 1)
                      </h3>
                      <div className="grid grid-cols-1 gap-4 @min-[42rem]:grid-cols-2">
                        <label
                          htmlFor="budgetMode"
                          className="grid gap-1.5 text-[1rem] font-extrabold text-[var(--ink)]"
                        >
                          Επιλογή ορίου
                          <select
                            id="budgetMode"
                            value={budgetMode}
                            onChange={(e) => onBudgetModeChange(e.target.value as BudgetMode)}
                            className="min-h-[3.125rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[1.02rem] font-bold text-[var(--ink)]"
                          >
                            <option value="none">Χωρίς όριο προϋπολογισμού</option>
                            <option value="wallet">
                              Όσο έχει το πορτοφόλι ({formatEuro(customWalletTotal)})
                            </option>
                          </select>
                        </label>
                      </div>

                      {budgetMode !== 'none' && (
                        <p className="mt-3 mb-0 text-[0.98rem] font-semibold leading-relaxed text-[var(--muted)]">
                          Ο μαθητής βλέπει το όριο ({formatEuro(activeBudget ?? 0)}) στο καλάθι του και δεν μπορεί να προχωρήσει στο ταμείο αν το ξεπεράσει.
                        </p>
                      )}
                    </div>

                    {/* Shopping List Mission */}
                    <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="flex cursor-pointer items-center gap-3 text-[1.12rem] font-black text-[var(--ink)] sm:text-[1.2rem]">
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
                            className="h-[1.5rem] w-[1.5rem] shrink-0 accent-[var(--brand)]"
                          />
                          <span>📝 Λίστα αγορών (αποστολή για τον μαθητή)</span>
                        </label>

                        {shoppingListEnabled && (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                onShoppingListChange(
                                  buildRandomShoppingList(visibleProducts, activeBudget)
                                )
                              }
                              className="min-h-[2.75rem] rounded-xl border border-[var(--line)] bg-white px-4 py-2 text-[0.95rem] font-black text-[var(--brand-dark)] transition hover:bg-[var(--brand-soft)]"
                            >
                              🎲 Τυχαία λίστα
                            </button>
                            <button
                              type="button"
                              onClick={() => onShoppingListChange({})}
                              className="min-h-[2.75rem] rounded-xl border border-[var(--line)] bg-white px-4 py-2 text-[0.95rem] font-black text-[var(--muted)] transition hover:bg-[#f1f3f8]"
                            >
                              ✕ Καθαρισμός
                            </button>
                            <span className="rounded-xl bg-[var(--brand-soft)] px-3.5 py-2 text-[1rem] font-black tabular-nums text-[var(--brand-dark)]">
                              Κόστος λίστας: {formatEuro(shoppingListCost)}
                            </span>
                          </div>
                        )}
                      </div>

                      {shoppingListEnabled && (
                        <>
                          {activeBudget !== null &&
                            toCents(shoppingListCost) > toCents(activeBudget) && (
                              <p className="mt-3.5 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 text-[0.98rem] font-extrabold text-[var(--warn-text)]">
                                Προσοχή: Το κόστος της λίστας ({formatEuro(shoppingListCost)}) ξεπερνά τον προϋπολογισμό ({formatEuro(activeBudget)}).
                              </p>
                            )}

                          {shoppingListCount === 0 && (
                            <p className="mt-3.5 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 text-[0.98rem] font-extrabold text-[var(--warn-text)]">
                              Διάλεξε προϊόντα από τις κατηγορίες παρακάτω ή πάτησε «Τυχαία λίστα».
                            </p>
                          )}

                          <div className="mt-4 space-y-2.5">
                            {categories.map((category) => {
                              const catProducts = visibleProducts.filter(
                                (p) => resolveProductCategory(p.category) === category.id
                              );
                              if (catProducts.length === 0) return null;
                              const isOpen = openListCategory === category.id;
                              const selectedUnits = catProducts.reduce(
                                (sum, p) => sum + (shoppingList[p.id] || 0),
                                0
                              );
                              const panelId = `list-category-panel-${category.id}`;

                              return (
                                <div
                                  key={category.id}
                                  className={`overflow-hidden rounded-xl border transition ${
                                    isOpen
                                      ? 'border-[var(--brand)] bg-white shadow-[0_4px_12px_rgba(38,49,88,0.06)]'
                                      : 'border-[var(--line)] bg-white'
                                  }`}
                                >
                                  <div
                                    className={`flex min-h-[3.375rem] flex-wrap items-center justify-between gap-2 px-3 py-2 transition sm:px-4 ${
                                      isOpen
                                        ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                        : 'bg-white text-[var(--ink)] hover:bg-[#f4f6fc]'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      aria-expanded={isOpen}
                                      aria-controls={panelId}
                                      onClick={() =>
                                        setOpenListCategory((prev) =>
                                          prev === category.id ? null : category.id
                                        )
                                      }
                                      className="flex min-h-[2.5rem] min-w-[10rem] flex-1 items-center gap-2.5 rounded-lg px-1 py-1 text-left text-[1.04rem] font-black"
                                    >
                                      <span
                                        aria-hidden="true"
                                        className="w-4 shrink-0 text-[0.95rem] text-[var(--brand-dark)]"
                                      >
                                        {isOpen ? '▾' : '▸'}
                                      </span>
                                      <span aria-hidden="true">{category.icon}</span>
                                      <span className="min-w-0 break-words">{category.label}</span>
                                    </button>
                                    <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
                                      <span className="flex shrink-0 items-center gap-2 text-[0.92rem] font-extrabold tabular-nums">
                                        {selectedUnits > 0 && (
                                          <span className="text-[var(--brand-dark)]">
                                            {selectedUnits} στη λίστα ·
                                          </span>
                                        )}
                                        <span className="text-[var(--muted)]">
                                          {catProducts.length}{' '}
                                          {catProducts.length === 1 ? 'είδος' : 'είδη'}
                                        </span>
                                      </span>
                                      {selectedUnits > 0 && (
                                        <button
                                          type="button"
                                          aria-label={`Καθαρισμός επιλογών λίστας της κατηγορίας ${category.label}`}
                                          title="Αφαίρεση όλων των προϊόντων αυτής της κατηγορίας από τη λίστα"
                                          onClick={() => handleClearShoppingCategory(catProducts)}
                                          className="min-h-[2.25rem] whitespace-nowrap rounded-xl border border-[var(--line)] bg-white px-3 py-1 text-[0.86rem] font-black text-[var(--muted)] transition hover:border-[#f3b5ae] hover:bg-[#fff5f5] hover:text-[#b42318]"
                                        >
                                          ✕ Καθαρισμός
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {isOpen && (
                                    <div
                                      id={panelId}
                                      className="grid grid-cols-1 gap-3 border-t border-[var(--line)] bg-[#f9faff] p-3.5 @min-[44rem]:grid-cols-2"
                                    >
                                      {catProducts.map((product) => {
                                        const qty = shoppingList[product.id] || 0;
                                        return (
                                          <div
                                            key={product.id}
                                            className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                                              qty > 0
                                                ? 'border-[var(--brand)] bg-white'
                                                : 'border-[var(--line)] bg-white/90'
                                            }`}
                                          >
                                            <div className="flex min-w-[10rem] flex-1 items-center gap-3">
                                              <ProductIllustration
                                                id={product.id}
                                                name={product.name}
                                                image={product.image}
                                                size="thumb"
                                                tint={product.tint}
                                                borderTint={product.borderTint}
                                              />
                                              <div className="min-w-0">
                                                <div className="line-clamp-2 text-[1.02rem] font-black leading-snug text-[var(--ink)]">
                                                  {product.name}
                                                </div>
                                                <div className="text-[0.92rem] font-extrabold tabular-nums text-[var(--brand-dark)]">
                                                  {formatEuro(product.price)}
                                                </div>
                                              </div>
                                            </div>

                                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                              <button
                                                type="button"
                                                disabled={qty === 0}
                                                aria-label={`Μείωση ${product.name} στη λίστα`}
                                                onClick={() =>
                                                  handleAdjustShoppingItem(product.id, -1)
                                                }
                                                className="min-h-[2.625rem] min-w-[2.625rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.1rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                                              >
                                                −
                                              </button>
                                              <span className="min-w-[1.5rem] text-center text-[1.06rem] font-black tabular-nums">
                                                {qty}
                                              </span>
                                              <button
                                                type="button"
                                                aria-label={`Αύξηση ${product.name} στη λίστα`}
                                                onClick={() =>
                                                  handleAdjustShoppingItem(product.id, 1)
                                                }
                                                className="min-h-[2.625rem] min-w-[2.625rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.1rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff]"
                                              >
                                                ＋
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {settingsSubTab === 'products' && (
                  <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="m-0 text-[1.22rem] font-black text-[var(--ink)] sm:text-[1.28rem]">
                          🛒 Προϊόντα &amp; Τιμές καταστήματος
                        </h3>
                        <p className="mt-1 mb-0 text-[0.96rem] font-semibold text-[var(--muted)]">
                          Επιλέξτε ποια προϊόντα εμφανίζονται στο κατάστημα ή καθαρίστε ολόκληρη
                          κατηγορία. Οι τιμές δέχονται δεκαδικά ανά 0,10 € (π.χ. 1,50 ή 2,30).
                        </p>
                      </div>

                      {authUser && onSignOutTeacher && (
                        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#c7d2fe] bg-white px-3.5 py-2">
                          <span
                            className={`text-[0.92rem] font-extrabold ${
                              isTeacherVerified ? 'text-[var(--success)]' : 'text-[var(--warn-text)]'
                            }`}
                          >
                            {isTeacherVerified ? '✓' : '⚠️'} {authUser.displayName || authUser.email}
                            {!isTeacherVerified ? ' (μη επαληθευμένο email)' : ''}
                          </span>
                          <button
                            type="button"
                            disabled={authBusy}
                            onClick={() => void onSignOutTeacher()}
                            className="min-h-[2.375rem] rounded-lg border border-[var(--line)] bg-[#f4f6fc] px-3 py-1 text-[0.88rem] font-black text-[var(--ink)] transition hover:bg-[#e8ecf7] disabled:opacity-50"
                          >
                            Αποσύνδεση
                          </button>
                        </div>
                      )}
                    </div>

                    {caregiverNotice && (
                      <p
                        ref={caregiverNoticeRef}
                        role="status"
                        className="mb-3 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-2.5 text-[0.98rem] font-extrabold text-[var(--warn-text)]"
                      >
                        {caregiverNotice}
                      </p>
                    )}

                    <div className="space-y-2.5">
                      {categories.map((category) => {
                        const catProducts = products.filter(
                          (p) => resolveProductCategory(p.category) === category.id
                        );
                        const isCustomCategory =
                          !BUILTIN_CATEGORY_ID_SET.has(category.id) && Boolean(category.isCustom);
                        if (catProducts.length === 0 && !isCustomCategory) return null;
                        const isOpen = openStoreCategory === category.id;
                        const enabledCount = catProducts.filter((p) =>
                          enabledProductIds.has(p.id)
                        ).length;
                        const panelId = `store-category-panel-${category.id}`;

                        return (
                          <div
                            key={category.id}
                            className={`overflow-hidden rounded-xl border transition ${
                              isOpen
                                ? 'border-[var(--brand)] bg-white shadow-[0_4px_12px_rgba(38,49,88,0.06)]'
                                : 'border-[var(--line)] bg-white'
                            }`}
                          >
                            <div
                              className={`flex min-h-[3.375rem] flex-wrap items-center justify-between gap-2 px-3 py-2 transition sm:px-4 ${
                                isOpen
                                  ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                  : 'bg-white text-[var(--ink)] hover:bg-[#f4f6fc]'
                              }`}
                            >
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                aria-controls={panelId}
                                onClick={() =>
                                  setOpenStoreCategory((prev) =>
                                    prev === category.id ? null : category.id
                                  )
                                }
                                className="flex min-h-[2.5rem] min-w-[10rem] flex-1 items-center gap-2.5 rounded-lg px-1 py-1 text-left text-[1.06rem] font-black"
                              >
                                <span
                                  aria-hidden="true"
                                  className="w-4 shrink-0 text-[0.95rem] text-[var(--brand-dark)]"
                                >
                                  {isOpen ? '▾' : '▸'}
                                </span>
                                <span aria-hidden="true">{category.icon}</span>
                                <span className="min-w-0 break-words">{category.label}</span>
                              </button>
                              <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
                                <span
                                  className={`shrink-0 text-[0.94rem] font-extrabold tabular-nums ${
                                    catProducts.length > 0 && enabledCount < catProducts.length
                                      ? 'text-[var(--warn-text)]'
                                      : 'text-[var(--muted)]'
                                  }`}
                                >
                                  {catProducts.length === 0
                                    ? '0 είδη'
                                    : `${enabledCount}/${catProducts.length} ενεργά`}
                                </span>
                                {catProducts.length > 0 && enabledCount > 0 && (
                                  <button
                                    type="button"
                                    aria-label={`Καθαρισμός προϊόντων της κατηγορίας ${category.label}`}
                                    title="Απενεργοποίηση όλων των προϊόντων αυτής της κατηγορίας"
                                    onClick={() => {
                                      const isOnlyActiveCategory =
                                        enabledCount === enabledProductIds.size;
                                      onSetCategoryProductsEnabled(category.id, false);
                                      if (isOnlyActiveCategory) {
                                        window.requestAnimationFrame(() => {
                                          caregiverNoticeRef.current?.scrollIntoView({
                                            behavior: 'smooth',
                                            block: 'nearest',
                                          });
                                        });
                                      }
                                    }}
                                    className="min-h-[2.25rem] whitespace-nowrap rounded-xl border border-[var(--line)] bg-white px-3 py-1 text-[0.86rem] font-black text-[var(--muted)] transition hover:border-[#f3b5ae] hover:bg-[#fff5f5] hover:text-[#b42318]"
                                  >
                                    ✕ Καθαρισμός
                                  </button>
                                )}
                                {catProducts.length > 0 && enabledCount < catProducts.length && (
                                  <button
                                    type="button"
                                    aria-label={`Ενεργοποίηση όλων των προϊόντων της κατηγορίας ${category.label}`}
                                    title="Ενεργοποίηση όλων των προϊόντων αυτής της κατηγορίας"
                                    onClick={() => onSetCategoryProductsEnabled(category.id, true)}
                                    className="min-h-[2.25rem] whitespace-nowrap rounded-xl border border-[#c9d3f8] bg-white px-3 py-1 text-[0.86rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e5ebff]"
                                  >
                                    ✓ Όλα
                                  </button>
                                )}
                              </div>
                            </div>

                            {isOpen && (
                              <div
                                id={panelId}
                                className="border-t border-[var(--line)] bg-[#f9faff] p-3.5"
                              >
                                {catProducts.length === 0 ? (
                                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#c8d0e0] bg-white px-4 py-3.5">
                                    <span className="text-[0.95rem] font-semibold text-[var(--muted)]">
                                      Δεν υπάρχουν ακόμη προϊόντα σε αυτή την κατηγορία (δεν
                                      εμφανίζεται στο κατάστημα μέχρι να προσθέσετε είδη).
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => startCreateProductInCategory(category.id)}
                                      className="min-h-[2.625rem] shrink-0 rounded-xl bg-[var(--brand)] px-4 py-2 text-[0.92rem] font-black text-white shadow-[0_4px_10px_rgba(66,99,235,0.18)] transition hover:bg-[var(--brand-dark)]"
                                    >
                                      ＋ Προσθήκη προϊόντος εδώ
                                    </button>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 gap-3 @min-[44rem]:grid-cols-2">
                                    {catProducts.map((product) => {
                                      const isEnabled = enabledProductIds.has(product.id);
                                      const isOwner = canEditSharedProduct(product, authUser);
                                      const canEdit = Boolean(onUpdateSharedProduct) && isOwner;
                                      const canDelete = Boolean(onDeleteSharedProduct) && isOwner;

                                      return (
                                        <div
                                          key={product.id}
                                          className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border bg-white px-3.5 py-2.5 ${
                                            editingProductId === product.id
                                              ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/20'
                                              : 'border-[var(--line)]'
                                          }`}
                                        >
                                          <label className="flex min-w-[10.5rem] flex-1 cursor-pointer items-center gap-2.5">
                                            <input
                                              type="checkbox"
                                              checked={isEnabled}
                                              onChange={() => onToggleProductEnabled(product.id)}
                                              className="h-[1.5rem] w-[1.5rem] shrink-0 accent-[var(--brand)]"
                                            />
                                            <ProductIllustration
                                              id={product.id}
                                              name={product.name}
                                              image={product.image}
                                              size="thumb"
                                              tint={product.tint}
                                              borderTint={product.borderTint}
                                            />
                                            <span className="min-w-0 break-words text-[1.02rem] font-bold leading-snug text-[var(--ink)]">
                                              {product.name}
                                            </span>
                                          </label>
                                          <div className="ml-auto flex shrink-0 items-center gap-2">
                                            <DecimalEuroInput
                                              value={product.price}
                                              min={0.1}
                                              ariaLabel={`Τιμή για ${product.name} σε ευρώ (δέχεται και δεκαδικά π.χ. 1,50)`}
                                              onCommit={(nextPrice) =>
                                                onProductPriceChange(product.id, nextPrice)
                                              }
                                              className="min-h-[2.875rem] w-[5.5rem] rounded-xl border border-[#c8d0e0] bg-white px-2.5 py-1.5 text-center text-[1.05rem] font-extrabold tabular-nums text-[var(--ink)]"
                                            />
                                            {canEdit && (
                                              <button
                                                type="button"
                                                aria-label={`Επεξεργασία ${product.name}`}
                                                title="Επεξεργασία προϊόντος (όνομα, κατηγορία, εικόνα)"
                                                onClick={() => startEditProduct(product)}
                                                className="grid min-h-[2.75rem] min-w-[2.75rem] place-items-center rounded-xl border border-[#c9d3f8] bg-[#f4f7ff] text-[1.02rem] text-[var(--brand-dark)] transition hover:bg-[#e5ebff]"
                                              >
                                                ✏️
                                              </button>
                                            )}
                                            {canDelete && onDeleteSharedProduct && (
                                              <button
                                                type="button"
                                                disabled={deletingId === product.id}
                                                aria-label={`Διαγραφή ${product.name}`}
                                                title="Διαγραφή προϊόντος"
                                                onClick={async () => {
                                                  setDeletingId(product.id);
                                                  try {
                                                    await onDeleteSharedProduct(product.id);
                                                    if (editingProductId === product.id) {
                                                      resetProductForm('other');
                                                    }
                                                  } finally {
                                                    setDeletingId(null);
                                                  }
                                                }}
                                                className="grid min-h-[2.75rem] min-w-[2.75rem] place-items-center rounded-xl border border-[#f3d1cd] bg-[#fff5f5] text-[1.05rem] text-[#b42318] transition hover:bg-[#fee4e2] disabled:opacity-45"
                                              >
                                                🗑️
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Clean Bottom Action Buttons */}
                    <div ref={manageSectionRef} className="mt-6">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          aria-expanded={activeManagePanel === 'product'}
                          onClick={() => {
                            if (activeManagePanel === 'product') {
                              setActiveManagePanel('none');
                              return;
                            }
                            setCreateFeedback(null);
                            setActiveManagePanel('product');
                            scrollManageSectionIntoView();
                          }}
                          className={`min-h-[3.125rem] rounded-xl border-2 px-5 py-2.5 text-[1rem] font-black transition ${
                            activeManagePanel === 'product'
                              ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_6px_14px_rgba(66,99,235,0.22)]'
                              : 'border-[#c9d3f8] bg-white text-[var(--brand-dark)] hover:border-[var(--brand)] hover:bg-[#f4f7ff]'
                          }`}
                        >
                          {editingProductId
                            ? '✏️ Επεξεργασία προϊόντος'
                            : '➕ Δημιουργία προϊόντος'}
                        </button>

                        {onCreateCategory && (
                          <button
                            type="button"
                            aria-expanded={activeManagePanel === 'categories'}
                            onClick={() => {
                              if (activeManagePanel === 'categories') {
                                setActiveManagePanel('none');
                                return;
                              }
                              setCategoryFeedback(null);
                              setLastCreatedCategoryId(null);
                              setConfirmDeleteCategoryId(null);
                              setActiveManagePanel('categories');
                              scrollManageSectionIntoView();
                            }}
                            className={`min-h-[3.125rem] rounded-xl border-2 px-5 py-2.5 text-[1rem] font-black transition ${
                              activeManagePanel === 'categories'
                                ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[0_6px_14px_rgba(66,99,235,0.22)]'
                                : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--brand)] hover:bg-[#f4f7ff]'
                            }`}
                          >
                            🏷️ Διαχείριση κατηγοριών
                          </button>
                        )}
                      </div>

                      {/* Collapsible Product Creation / Edit Panel */}
                      {activeManagePanel === 'product' && (
                        <div className="mt-4 rounded-2xl border border-[#c9d3f8] bg-white p-4 sm:p-5">
                          {!isTeacherVerified ? (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0">
                                <p className="m-0 text-[1.08rem] font-black text-[var(--ink)]">
                                  {authUser
                                    ? '⚠️ Απαιτείται επαληθευμένος λογαριασμός Google'
                                    : '☁️ Απαιτείται σύνδεση με Google για δικά σας προϊόντα'}
                                </p>
                                <p className="mt-1 mb-0 text-[0.95rem] font-semibold text-[var(--muted)]">
                                  {authUser
                                    ? `Ο λογαριασμός (${authUser.email || authUser.displayName}) δεν έχει επαληθευμένο email για αποθήκευση στο cloud.`
                                    : 'Τα δικά σας προϊόντα και οι εικόνες αποθηκεύονται στον λογαριασμό Google σας, ώστε να παραμένουν διαθέσιμα σε κάθε συσκευή.'}
                                </p>
                              </div>
                              {!authUser && onSignInTeacher && (
                                <button
                                  type="button"
                                  disabled={authBusy}
                                  onClick={() => void onSignInTeacher()}
                                  className="min-h-[3rem] shrink-0 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-center text-[0.98rem] font-black text-white shadow-[0_6px_14px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
                                >
                                  {authBusy ? 'Σύνδεση...' : 'Σύνδεση εκπαιδευτικού (Google)'}
                                </button>
                              )}
                            </div>
                          ) : (
                            <div>
                              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="m-0 text-[1.08rem] font-black text-[var(--brand-dark)]">
                                    {editingProductId
                                      ? '✏️ Επεξεργασία προϊόντος'
                                      : '➕ Δημιουργία προϊόντος'}
                                  </p>
                                  <p className="mt-0.5 mb-0 text-[0.86rem] font-semibold text-[var(--muted)]">
                                    ☁️ Αποθηκεύεται στον λογαριασμό Google σας (
                                    {authUser?.email || authUser?.displayName})
                                  </p>
                                </div>
                                {editingProductId ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      resetProductForm('other');
                                      setCreateFeedback(null);
                                    }}
                                    className="min-h-[2.375rem] rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3.5 py-1.5 text-[0.88rem] font-black text-[var(--ink)] transition hover:bg-[#e8ecf7]"
                                  >
                                    ✕ Ακύρωση επεξεργασίας
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActiveManagePanel('none')}
                                    className="min-h-[2.375rem] rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3 py-1.5 text-[0.86rem] font-black text-[var(--muted)] transition hover:bg-[#e8ecf7]"
                                  >
                                    ✕ Κλείσιμο
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 gap-4 @min-[36rem]:grid-cols-[7.5rem_minmax(0,1fr)] @min-[36rem]:items-start">
                                {/* Live Photo Preview */}
                                <div className="flex flex-col items-center gap-2">
                                  <ProductIllustration
                                    id="preview_custom"
                                    name={newTitle.trim() || 'Νέο προϊόν'}
                                    image={activePreviewImage}
                                    size="card"
                                    tint={previewTint.tint}
                                    borderTint={previewTint.borderTint}
                                  />
                                  {imageInputMode === 'auto' && photoCandidates.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={handleCyclePhoto}
                                      className="min-h-[2.375rem] w-full rounded-lg border border-[var(--line)] bg-[#f4f6fc] px-2.5 py-1 text-[0.86rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e5eaf9]"
                                    >
                                      🔄 Άλλη ({photoIndex + 1}/{photoCandidates.length})
                                    </button>
                                  )}
                                </div>

                                {/* Title, Category, Price & Image Picker */}
                                <div className="space-y-3">
                                  <div className="grid grid-cols-1 gap-3 @min-[42rem]:grid-cols-[minmax(0,1fr)_minmax(0,15rem)_6.75rem]">
                                    <label className="grid gap-1 text-[0.95rem] font-extrabold text-[var(--ink)]">
                                      Τίτλος προϊόντος
                                      <input
                                        type="text"
                                        value={newTitle}
                                        maxLength={PRODUCT_CONSTRAINTS.nameMaxLength}
                                        onChange={(e) => {
                                          setNewTitle(e.target.value);
                                          setPhotoCleared(false);
                                          setCreateFeedback(null);
                                        }}
                                        placeholder="π.χ. Αχλάδια, Τυρόπιτα"
                                        className="min-h-[3rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[1rem] font-bold text-[var(--ink)]"
                                      />
                                    </label>

                                    <div className="grid gap-1 text-[0.95rem] font-extrabold text-[var(--ink)]">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <label htmlFor="newProductCategorySelect">Κατηγορία</label>
                                        {onCreateCategory && (
                                          <button
                                            type="button"
                                            aria-expanded={inlineCategoryOpen}
                                            onClick={() => {
                                              setInlineCategoryOpen((prev) => !prev);
                                              setInlineCategoryError('');
                                            }}
                                            className="rounded-lg border border-[var(--brand)]/35 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[0.82rem] font-black text-[var(--brand-dark)] transition hover:bg-[#dce2ff]"
                                          >
                                            {inlineCategoryOpen ? '✕ Κλείσιμο' : '＋ Νέα κατηγορία'}
                                          </button>
                                        )}
                                      </div>
                                      <select
                                        id="newProductCategorySelect"
                                        value={newCategory}
                                        onChange={(e) =>
                                          setNewCategory(e.target.value as ProductCategoryId)
                                        }
                                        className="min-h-[3rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3 py-2 text-[0.98rem] font-bold text-[var(--ink)]"
                                      >
                                        {categories.map((category) => (
                                          <option key={category.id} value={category.id}>
                                            {category.icon} {category.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <label className="grid gap-1 text-[0.95rem] font-extrabold text-[var(--ink)]">
                                      Τιμή (€)
                                      <DecimalEuroInput
                                        value={newPrice}
                                        min={0.1}
                                        ariaLabel="Τιμή προϊόντος σε ευρώ"
                                        commitOnValidChange
                                        onCommit={(val) => setNewPrice(val)}
                                        className="min-h-[3rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-2.5 py-2 text-center text-[1.05rem] font-extrabold tabular-nums text-[var(--ink)]"
                                      />
                                    </label>
                                  </div>

                                  {inlineCategoryOpen && onCreateCategory && (
                                    <div className="rounded-xl border border-[#b9c6f8] bg-[#f4f7ff] p-3.5">
                                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-[0.92rem] font-black text-[var(--brand-dark)]">
                                          🏷️ Νέα κατηγορία για αυτό το προϊόν
                                        </span>
                                      </div>
                                      <div
                                        role="radiogroup"
                                        aria-label="Εικονίδιο νέας κατηγορίας"
                                        className="mb-2.5 flex flex-wrap gap-1.5"
                                      >
                                        {CATEGORY_ICON_OPTIONS.map((icon) => {
                                          const selected = inlineCategoryIcon === icon;
                                          return (
                                            <button
                                              key={icon}
                                              type="button"
                                              role="radio"
                                              aria-checked={selected}
                                              onClick={() => setInlineCategoryIcon(icon)}
                                              className={`grid h-[2.25rem] w-[2.25rem] place-items-center rounded-lg border text-[1.1rem] transition ${
                                                selected
                                                  ? 'border-[var(--brand)] bg-white ring-2 ring-[var(--brand)]/30'
                                                  : 'border-[#c8d0e0] bg-white/80 hover:bg-white'
                                              }`}
                                            >
                                              {icon}
                                            </button>
                                          );
                                        })}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <input
                                          type="text"
                                          aria-label="Όνομα νέας κατηγορίας"
                                          value={inlineCategoryLabel}
                                          maxLength={CATEGORY_CONSTRAINTS.labelMaxLength}
                                          onChange={(e) => {
                                            setInlineCategoryLabel(e.target.value);
                                            setInlineCategoryError('');
                                          }}
                                          placeholder="π.χ. Σνακ, Κατεψυγμένα"
                                          className="min-h-[2.625rem] min-w-[10rem] flex-1 rounded-xl border border-[#c8d0e0] bg-white px-3 py-1.5 text-[0.95rem] font-bold text-[var(--ink)]"
                                        />
                                        <button
                                          type="button"
                                          disabled={
                                            inlineCategoryBusy ||
                                            inlineCategoryLabel.trim().length === 0
                                          }
                                          onClick={() => void handleCreateCategoryInline()}
                                          className="min-h-[2.625rem] rounded-xl bg-[var(--brand)] px-4 py-1.5 text-[0.92rem] font-black text-white transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                          {inlineCategoryBusy
                                            ? 'Αποθήκευση...'
                                            : '✓ Δημιουργία & Επιλογή'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setInlineCategoryOpen(false);
                                            setInlineCategoryError('');
                                          }}
                                          className="min-h-[2.625rem] rounded-xl border border-[var(--line)] bg-white px-3.5 py-1.5 text-[0.9rem] font-extrabold text-[var(--muted)] transition hover:bg-[#eef1f8]"
                                        >
                                          Ακύρωση
                                        </button>
                                      </div>
                                      {inlineCategoryError && (
                                        <p
                                          role="status"
                                          className="mt-2 mb-0 text-[0.88rem] font-extrabold text-[#c2410c]"
                                        >
                                          {inlineCategoryError}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {/* Unified 3-Way Image Picker */}
                                  <div className="rounded-xl border border-[#d6ddeb] bg-[#fafbfe] p-3">
                                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                                      <span className="text-[0.9rem] font-extrabold text-[var(--ink)]">
                                        Εικόνα προϊόντος (προαιρετικό)
                                      </span>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <div
                                          role="group"
                                          aria-label="Τρόπος επιλογής εικόνας"
                                          className="inline-flex flex-wrap rounded-xl border border-[#c8d0e0] bg-white p-1"
                                        >
                                          <button
                                            type="button"
                                            aria-pressed={imageInputMode === 'auto'}
                                            onClick={() => {
                                              setImageInputMode('auto');
                                              setPhotoCleared(false);
                                              setCreateFeedback(null);
                                            }}
                                            className={`min-h-[2.25rem] rounded-lg px-3 py-1 text-[0.86rem] font-black transition ${
                                              imageInputMode === 'auto'
                                                ? 'bg-[var(--brand)] text-white shadow-sm'
                                                : 'text-[var(--muted)] hover:bg-[#f4f6fc] hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            🔍 Αυτόματη
                                          </button>
                                          <button
                                            type="button"
                                            aria-pressed={imageInputMode === 'file'}
                                            onClick={() => {
                                              setImageInputMode('file');
                                              setPhotoCleared(false);
                                              setCreateFeedback(null);
                                            }}
                                            className={`min-h-[2.25rem] rounded-lg px-3 py-1 text-[0.86rem] font-black transition ${
                                              imageInputMode === 'file'
                                                ? 'bg-[var(--brand)] text-white shadow-sm'
                                                : 'text-[var(--muted)] hover:bg-[#f4f6fc] hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            💻 Υπολογιστής
                                          </button>
                                          <button
                                            type="button"
                                            aria-pressed={imageInputMode === 'url'}
                                            onClick={() => {
                                              setImageInputMode('url');
                                              setPhotoCleared(false);
                                              setCreateFeedback(null);
                                            }}
                                            className={`min-h-[2.25rem] rounded-lg px-3 py-1 text-[0.86rem] font-black transition ${
                                              imageInputMode === 'url'
                                                ? 'bg-[var(--brand)] text-white shadow-sm'
                                                : 'text-[var(--muted)] hover:bg-[#f4f6fc] hover:text-[var(--ink)]'
                                            }`}
                                          >
                                            🔗 URL
                                          </button>
                                        </div>

                                        {activePreviewImage && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setPhotoCleared(true);
                                              setManualImageUrl('');
                                              setExistingProductImage('');
                                              clearUploadedFile();
                                            }}
                                            className="min-h-[2.375rem] rounded-xl border border-[var(--line)] bg-white px-3 py-1 text-[0.84rem] font-extrabold text-[var(--muted)] transition hover:bg-[#f1f3f8]"
                                          >
                                            ✕ Χωρίς εικόνα
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {imageInputMode === 'auto' && (
                                      <div className="flex flex-wrap items-center gap-2.5">
                                        <button
                                          type="button"
                                          disabled={photoLoading || newTitle.trim().length < 2}
                                          onClick={() => {
                                            setPhotoCleared(false);
                                            void runPhotoSearch(newTitle);
                                          }}
                                          className="min-h-[2.625rem] rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-1.5 text-[0.92rem] font-black text-[var(--brand-dark)] transition hover:border-[var(--brand)] hover:bg-[#f4f7ff] disabled:opacity-50"
                                        >
                                          {photoLoading ? 'Αναζήτηση...' : '🔍 Εύρεση από τον τίτλο'}
                                        </button>
                                        <span className="text-[0.88rem] font-semibold text-[var(--muted)]">
                                          {photoStatus ||
                                            'Αναζητά αυτόματα φωτογραφία με βάση τον τίτλο του προϊόντος.'}
                                        </span>
                                      </div>
                                    )}

                                    {imageInputMode === 'file' && (
                                      <div className="flex flex-wrap items-center gap-2.5">
                                        <input
                                          ref={fileInputRef}
                                          type="file"
                                          accept="image/*"
                                          onChange={(e) => void handleUploadedImageChange(e)}
                                          className="sr-only"
                                        />
                                        <button
                                          type="button"
                                          disabled={imagePrepBusy}
                                          onClick={() => fileInputRef.current?.click()}
                                          className="min-h-[2.75rem] rounded-xl border border-[#c8d0e0] bg-white px-4 py-2 text-[0.95rem] font-black text-[var(--brand-dark)] transition hover:border-[var(--brand)] hover:bg-[#f4f7ff] disabled:opacity-50"
                                        >
                                          {imagePrepBusy
                                            ? 'Επεξεργασία εικόνας...'
                                            : uploadedFileName
                                              ? '🔄 Αλλαγή εικόνας'
                                              : '📁 Επιλογή εικόνας από υπολογιστή'}
                                        </button>
                                        {uploadedFileName && (
                                          <span className="min-w-0 flex-1 truncate text-[0.92rem] font-bold text-[var(--success)]">
                                            ✓ {uploadedFileName}
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {imageInputMode === 'url' && (
                                      <input
                                        type="url"
                                        aria-label="Σύνδεσμος εικόνας (https://)"
                                        value={manualImageUrl}
                                        maxLength={PRODUCT_CONSTRAINTS.imageMaxLength}
                                        onChange={(e) => {
                                          setManualImageUrl(e.target.value);
                                          setPhotoCleared(false);
                                          setCreateFeedback(null);
                                        }}
                                        placeholder="Επικολλήστε σύνδεσμο εικόνας (https://...)"
                                        className="min-h-[2.75rem] w-full rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[0.95rem] font-semibold text-[var(--ink)]"
                                      />
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <button
                                      type="button"
                                      disabled={
                                        createBusy || imagePrepBusy || newTitle.trim().length === 0
                                      }
                                      onClick={() => void handleSubmitNewProduct()}
                                      className="min-h-[3rem] rounded-xl bg-[var(--success)] px-5 py-2.5 text-[1rem] font-black text-white shadow-[0_6px_14px_rgba(21,128,61,0.2)] transition hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {createBusy
                                        ? 'Αποθήκευση...'
                                        : editingProductId
                                          ? '✓ Αποθήκευση αλλαγών'
                                          : '＋ Προσθήκη προϊόντος'}
                                    </button>

                                    {createFeedback && (
                                      <span
                                        role="status"
                                        className={`text-[0.96rem] font-extrabold ${
                                          createFeedback.good
                                            ? 'text-[var(--success)]'
                                            : 'text-[#c2410c]'
                                        }`}
                                      >
                                        {createFeedback.message}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Collapsible Category Manager Panel */}
                      {activeManagePanel === 'categories' && onCreateCategory && (
                        <div className="mt-4 rounded-2xl border border-[var(--line)] bg-white p-4 sm:p-5">
                          {!isTeacherVerified ? (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0">
                                <p className="m-0 text-[1.08rem] font-black text-[var(--ink)]">
                                  {authUser
                                    ? '⚠️ Απαιτείται επαληθευμένος λογαριασμός Google'
                                    : '☁️ Απαιτείται σύνδεση με Google για δικές σας κατηγορίες'}
                                </p>
                                <p className="mt-1 mb-0 text-[0.95rem] font-semibold text-[var(--muted)]">
                                  {authUser
                                    ? `Ο λογαριασμός (${authUser.email || authUser.displayName}) δεν έχει επαληθευμένο email για αποθήκευση στο cloud.`
                                    : 'Οι κατηγορίες και τα προϊόντα που προσθέτετε αποθηκεύονται μαζί στον λογαριασμό Google σας, ώστε να παραμένουν διαθέσιμα σε κάθε συσκευή.'}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {!authUser && onSignInTeacher && (
                                  <button
                                    type="button"
                                    disabled={authBusy}
                                    onClick={() => void onSignInTeacher()}
                                    className="min-h-[3rem] shrink-0 rounded-xl bg-[var(--brand)] px-5 py-2.5 text-center text-[0.98rem] font-black text-white shadow-[0_6px_14px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:opacity-50"
                                  >
                                    {authBusy ? 'Σύνδεση...' : 'Σύνδεση εκπαιδευτικού (Google)'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setActiveManagePanel('none')}
                                  className="min-h-[3rem] rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3.5 py-2 text-[0.9rem] font-black text-[var(--muted)] transition hover:bg-[#e8ecf7]"
                                >
                                  ✕ Κλείσιμο
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="m-0 text-[1.08rem] font-black text-[var(--ink)]">
                                    🏷️ Διαχείριση κατηγοριών προϊόντων
                                  </p>
                                  <p className="mt-0.5 mb-0 text-[0.88rem] font-semibold text-[var(--muted)]">
                                    ☁️ Αποθηκεύεται στον λογαριασμό Google σας (
                                    {authUser?.email || authUser?.displayName})
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setActiveManagePanel('none')}
                                  className="min-h-[2.375rem] rounded-xl border border-[var(--line)] bg-[#f4f6fc] px-3 py-1.5 text-[0.86rem] font-black text-[var(--muted)] transition hover:bg-[#e8ecf7]"
                                >
                                  ✕ Κλείσιμο
                                </button>
                              </div>

                              <div className="rounded-xl border border-[#d6ddeb] bg-[#fafbfe] p-3.5">
                                <div
                                  role="radiogroup"
                                  aria-label="Επιλογή εικονιδίου κατηγορίας"
                                  className="mb-2.5 flex flex-wrap gap-1.5"
                                >
                                  {CATEGORY_ICON_OPTIONS.map((icon) => {
                                    const selected = newCategoryIcon === icon;
                                    return (
                                      <button
                                        key={icon}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => setNewCategoryIcon(icon)}
                                        className={`grid h-[2.5rem] w-[2.5rem] place-items-center rounded-xl border text-[1.18rem] transition ${
                                          selected
                                            ? 'border-[var(--brand)] bg-white ring-2 ring-[var(--brand)]/30'
                                            : 'border-[#c8d0e0] bg-white/80 hover:bg-white'
                                        }`}
                                      >
                                        {icon}
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                  <input
                                    type="text"
                                    aria-label="Όνομα νέας κατηγορίας προϊόντων"
                                    value={newCategoryLabel}
                                    maxLength={CATEGORY_CONSTRAINTS.labelMaxLength}
                                    onChange={(e) => {
                                      setNewCategoryLabel(e.target.value);
                                      setCategoryFeedback(null);
                                      setLastCreatedCategoryId(null);
                                    }}
                                    placeholder="Όνομα νέας κατηγορίας (π.χ. Σνακ, Κρεοπωλείο)"
                                    className="min-h-[2.875rem] min-w-[11rem] flex-1 rounded-xl border border-[#c8d0e0] bg-white px-3.5 py-2 text-[0.98rem] font-bold text-[var(--ink)]"
                                  />
                                  <button
                                    type="button"
                                    disabled={categoryBusy || newCategoryLabel.trim().length === 0}
                                    onClick={() => void handleCreateCategoryCard()}
                                    className="min-h-[2.875rem] shrink-0 rounded-xl bg-[var(--brand)] px-4.5 py-2 text-[0.96rem] font-black text-white shadow-[0_4px_12px_rgba(66,99,235,0.18)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {categoryBusy ? 'Αποθήκευση...' : '＋ Προσθήκη κατηγορίας'}
                                  </button>
                                </div>

                                {categoryFeedback && (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                    <p
                                      role="status"
                                      className={`m-0 text-[0.94rem] font-extrabold ${
                                        categoryFeedback.good
                                          ? 'text-[var(--success)]'
                                          : 'text-[#c2410c]'
                                      }`}
                                    >
                                      {categoryFeedback.message}
                                    </p>
                                    {categoryFeedback.good && lastCreatedCategoryId && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          startCreateProductInCategory(lastCreatedCategoryId)
                                        }
                                        className="min-h-[2.25rem] rounded-lg border border-[var(--brand)]/35 bg-[var(--brand-soft)] px-3 py-1 text-[0.86rem] font-black text-[var(--brand-dark)] transition hover:bg-[#dce2ff]"
                                      >
                                        ＋ Πρόσθεσε προϊόν σε αυτήν →
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {categories.some(
                                (c) => !BUILTIN_CATEGORY_ID_SET.has(c.id) && c.isCustom
                              ) && (
                                <div className="mt-3.5 grid grid-cols-1 gap-2.5 @min-[32rem]:grid-cols-2 @min-[52rem]:grid-cols-3">
                                  {categories
                                    .filter((c) => !BUILTIN_CATEGORY_ID_SET.has(c.id) && c.isCustom)
                                    .map((category) => {
                                      const countInCat = products.filter(
                                        (p) => resolveProductCategory(p.category) === category.id
                                      ).length;
                                      const confirmingDelete =
                                        confirmDeleteCategoryId === category.id;

                                      return (
                                        <div
                                          key={category.id}
                                          className={`rounded-xl border px-3 py-2.5 ${
                                            confirmingDelete
                                              ? 'border-[#f3b5ae] bg-[#fff5f5]'
                                              : 'border-[#c9d3f8] bg-[#f4f7ff]'
                                          }`}
                                        >
                                          {confirmingDelete && onDeleteCategory ? (
                                            <div className="space-y-2">
                                              <p className="m-0 text-[0.86rem] font-extrabold leading-snug text-[#912018]">
                                                {countInCat > 0
                                                  ? `Τα ${countInCat} προϊόντα της «${category.label}» θα μεταφερθούν στα «Άλλα προϊόντα». Διαγραφή;`
                                                  : `Διαγραφή κατηγορίας «${category.label}»;`}
                                              </p>
                                              <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                  type="button"
                                                  disabled={deletingCategoryId === category.id}
                                                  onClick={async () => {
                                                    setDeletingCategoryId(category.id);
                                                    try {
                                                      await onDeleteCategory(category.id);
                                                    } finally {
                                                      setDeletingCategoryId(null);
                                                      setConfirmDeleteCategoryId(null);
                                                    }
                                                  }}
                                                  className="min-h-[2.125rem] rounded-lg bg-[#b42318] px-3 py-1 text-[0.84rem] font-black text-white transition hover:bg-[#912018] disabled:opacity-50"
                                                >
                                                  {deletingCategoryId === category.id
                                                    ? 'Διαγραφή...'
                                                    : 'Ναι, διαγραφή'}
                                                </button>
                                                <button
                                                  type="button"
                                                  disabled={deletingCategoryId === category.id}
                                                  onClick={() => setConfirmDeleteCategoryId(null)}
                                                  className="min-h-[2.125rem] rounded-lg border border-[var(--line)] bg-white px-3 py-1 text-[0.84rem] font-extrabold text-[var(--ink)] transition hover:bg-[#eef1f8]"
                                                >
                                                  Άκυρο
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="flex min-w-0 items-center gap-2">
                                                <span aria-hidden="true" className="text-[1.15rem]">
                                                  {category.icon}
                                                </span>
                                                <div className="min-w-0">
                                                  <div className="truncate text-[0.96rem] font-black text-[var(--ink)]">
                                                    {category.label}
                                                  </div>
                                                  <div className="text-[0.8rem] font-bold text-[var(--muted)]">
                                                    {countInCat}{' '}
                                                    {countInCat === 1 ? 'προϊόν' : 'προϊόντα'}
                                                  </div>
                                                </div>
                                              </div>
                                              {onDeleteCategory && (
                                                <button
                                                  type="button"
                                                  aria-label={`Διαγραφή κατηγορίας ${category.label}`}
                                                  title="Διαγραφή κατηγορίας"
                                                  onClick={() =>
                                                    setConfirmDeleteCategoryId(category.id)
                                                  }
                                                  className="grid min-h-[2.375rem] min-w-[2.375rem] shrink-0 place-items-center rounded-lg border border-[#f3d1cd] bg-[#fff5f5] text-[0.98rem] text-[#b42318] transition hover:bg-[#fee4e2]"
                                                >
                                                  🗑️
                                                </button>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {settingsSubTab === 'speech' && (
                  <div className="rounded-2xl border border-[var(--line)] bg-[#f8f9fd] p-5 sm:p-6">
                    <h3 className="mt-0 mb-3 text-[1.22rem] font-black text-[var(--ink)] sm:text-[1.28rem]">
                      🔊 Ρυθμίσεις εκφώνησης
                    </h3>
                    <button
                      type="button"
                      aria-pressed={autoReadEnabled}
                      onClick={() => onToggleAutoRead(!autoReadEnabled)}
                      className={`flex min-h-[3.75rem] w-full flex-wrap items-center justify-between gap-3 rounded-xl border-2 px-5 py-3 text-left text-[1.08rem] font-extrabold transition ${
                        autoReadEnabled
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[inset_0_0_0_1px_var(--brand)]'
                          : 'border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[#eef1f8]'
                      }`}
                    >
                      <span>Αυτόματη ανάγνωση βημάτων, μηνυμάτων &amp; υποδείξεων</span>
                      <span className="shrink-0 text-[1rem] font-black">
                        {autoReadEnabled ? '✓ Ναι (ενεργή)' : 'Όχι (χειροκίνητα)'}
                      </span>
                    </button>
                    <p className="mt-3.5 mb-0 text-[1rem] font-semibold leading-relaxed text-[var(--muted)]">
                      Όταν είναι ενεργή, η εφαρμογή διαβάζει αυτόματα στα ελληνικά τις οδηγίες κάθε βήματος, τα μηνύματα ελέγχου και τις υποδείξεις. Ο μαθητής μπορεί να πατήσει «■ Σταμάτησε» ή «🔊 Άκουσε τις οδηγίες» ανά πάσα στιγμή.
                    </p>

                    {(speechFailed || voiceStatus === 'missing' || voiceStatus === 'unsupported') && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3.5">
                        <span className="text-[0.98rem] font-extrabold text-[var(--warn-text)]">
                          ⚠️ Δεν εντοπίστηκε ελληνική φωνή στη συσκευή ή στον browser.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherModalTab('guide');
                            window.requestAnimationFrame(() => {
                              window.setTimeout(() => {
                                const audioHelp =
                                  modalBodyRef.current?.querySelector('#teacher-audio-help');
                                audioHelp?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 40);
                            });
                          }}
                          className="min-h-[2.625rem] rounded-xl border border-[var(--warn-border)] bg-white px-4 py-1.5 text-[0.94rem] font-black text-[var(--warn-text)] transition hover:bg-[#ffedd5]"
                        >
                          Οδηγίες ρύθμισης ήχου →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] bg-[#f8faff] px-5 py-4 sm:px-8">
            {teacherModalTab === 'settings' ? (
              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenListCategory(null);
                    setOpenStoreCategory(null);
                    setActiveManagePanel('none');
                    setConfirmDeleteCategoryId(null);
                    resetProductForm('other');
                    onResetSettings();
                  }}
                  className="min-h-[3rem] rounded-xl border border-[#e7d6d2] bg-[#faf5f3] px-4 py-2 text-[0.96rem] font-black text-[#72544f] transition hover:bg-[#f2e8e4]"
                >
                  ↺ Επαναφορά ρυθμίσεων
                </button>
                <span className="text-[0.94rem] font-semibold text-[var(--muted)]">
                  Οι ρυθμίσεις ισχύουν μόνο όσο είναι ανοιχτή η σελίδα (δεν αποθηκεύονται τοπικά).
                </span>
              </div>
            ) : (
              <span className="text-[0.94rem] font-semibold text-[var(--muted)]">
                Οδηγός χρήσης για εκπαιδευτικούς — Το σουπερμάρκετ
              </span>
            )}
            <button
              type="button"
              onClick={() => setCaregiverOpen(false)}
              className="min-h-[3.125rem] rounded-xl bg-[var(--brand)] px-7 py-2.5 text-[1.04rem] font-black text-white shadow-[0_6px_14px_rgba(66,99,235,0.22)] transition hover:bg-[var(--brand-dark)]"
            >
              ✓ Έτοιμο
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
