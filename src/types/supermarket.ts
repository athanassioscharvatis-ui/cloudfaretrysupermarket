export type Stage = 'shop' | 'calculation' | 'payment' | 'change' | 'cashier' | 'success';

export type Operation = 'add' | 'subtract' | null;

export type CentDenomination = 0.1 | 0.2 | 0.5;

export type Denomination = CentDenomination | 1 | 2 | 5 | 10 | 20 | 50;

export type CashierAllowedCents = Record<CentDenomination, boolean>;

export type WalletOverpayMode = 'correct' | 'accept';

export type CashierFirstOfferMode = 'random' | 'exact' | 'wrong';

export type BudgetMode = 'none' | 'wallet';

export type WalletCounts = Partial<Record<Denomination, number>>;

export type BuiltinProductCategoryId =
  | 'produce'
  | 'dairy'
  | 'bakery_breakfast'
  | 'pantry'
  | 'beverages'
  | 'hygiene'
  | 'other';

export type ProductCategoryId = string;

export interface ProductCategoryMeta {
  id: ProductCategoryId;
  label: string;
  icon: string;
  isCustom?: boolean;
  createdByUid?: string;
  createdAtMs?: number;
}

export type ProductId = string;

export interface Product {
  id: ProductId;
  name: string;
  price: number;
  image: string;
  tint: string;
  borderTint: string;
  category: ProductCategoryId;
  isShared?: boolean;
  createdByUid?: string;
  createdByLabel?: string;
  createdAtMs?: number;
}

export interface BasketAction {
  productId: ProductId;
  delta: number;
}

export interface FeedbackState {
  message: string;
  good: boolean;
}
