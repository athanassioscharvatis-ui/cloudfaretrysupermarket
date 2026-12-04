import type {
  CashierAllowedCents,
  CentDenomination,
  Denomination,
  Product,
  WalletCounts,
} from '../types/supermarket';
import yogurtImg from '../assets/images/product_yogurt_1796197960972.jpg';
import deodorantImg from '../assets/images/product_deodorant_1796197961100.jpg';


export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'bread',
    name: 'Ψωμί',
    price: 1,
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=320&q=80',
    tint: '#fef3c7',
    borderTint: '#fde68a',
  },
  {
    id: 'milk',
    name: 'Γάλα',
    price: 2,
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=320&q=80',
    tint: '#e0f2fe',
    borderTint: '#bae6fd',
  },
  {
    id: 'juice',
    name: 'Χυμός',
    price: 3,
    image: 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=320&q=80',
    tint: '#ffedd5',
    borderTint: '#fed7aa',
  },
  {
    id: 'pasta',
    name: 'Μακαρόνια',
    price: 1,
    image: 'https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=320&q=80',
    tint: '#fef9c3',
    borderTint: '#fef08a',
  },
  {
    id: 'cheese',
    name: 'Τυρί',
    price: 4,
    image: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=320&q=80',
    tint: '#fef3c7',
    borderTint: '#fcd34d',
  },
  {
    id: 'cereal',
    name: 'Δημητριακά',
    price: 3,
    image: 'https://images.unsplash.com/photo-1521483451569-e33803c0330c?auto=format&fit=crop&w=320&q=80',
    tint: '#ffedd5',
    borderTint: '#fdba74',
  },
  {
    id: 'cookies',
    name: 'Μπισκότα',
    price: 2,
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=320&q=80',
    tint: '#fae8d8',
    borderTint: '#e7c6a9',
  },
  {
    id: 'coffee',
    name: 'Καφές',
    price: 5,
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=320&q=80',
    tint: '#ede0d4',
    borderTint: '#ddb892',
  },
  {
    id: 'honey',
    name: 'Μέλι',
    price: 7,
    image: 'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=320&q=80',
    tint: '#fef08a',
    borderTint: '#facc15',
  },
  {
    id: 'olive_oil',
    name: 'Ελαιόλαδο',
    price: 10,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=320&q=80',
    tint: '#ecfccb',
    borderTint: '#bef264',
  },
  {
    id: 'yogurt',
    name: 'Γιαούρτι',
    price: 2,
    image: yogurtImg,
    tint: '#f1f5f9',
    borderTint: '#cbd5e1',
  },
  {
    id: 'deodorant',
    name: 'Αποσμητικό',
    price: 3,
    image: deodorantImg,
    tint: '#e0f2fe',
    borderTint: '#7dd3fc',
  },
  
];

export const CENT_DENOMINATIONS: CentDenomination[] = [0.1, 0.2, 0.5];

export const DENOMINATIONS: Denomination[] = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];

export const DEFAULT_CASHIER_ALLOWED_CENTS: CashierAllowedCents = {
  0.1: false,
  0.2: false,
  0.5: false,
};

export const HINTS = {
  total: [
    'Κοίτα τις τιμές που φαίνονται δίπλα στα προϊόντα του καλαθιού.',
    'Πρόσθεσε την τιμή κάθε τεμαχίου. Αν έχεις πάνω από ένα ίδιο προϊόν, μέτρησε την τιμή του τόσες φορές.',
  ],
  change: [
    'Κοίτα τα ποσά «Πλήρωσες» και «Κόστος αγοράς».',
    'Ξεκίνα από τα χρήματα που πλήρωσες και αφαίρεσε το κόστος της αγοράς.',
  ],
  cashierCheck: [
    'Πάτησε πάνω σε κάθε νόμισμα ή χαρτονόμισμα για να το μετρήσεις ένα-ένα.',
    'Σύγκρινε το ποσό που σου έδωσε ο ταμίας με τα ρέστα που έπρεπε να πάρεις και βρες τη διαφορά τους.',
  ],
} as const;

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function roundEuro(amount: number): number {
  return fromCents(toCents(amount));
}

export function formatEuro(amount: number): string {
  const cents = toCents(amount);
  if (cents % 100 === 0) {
    return `${cents / 100} €`;
  }
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}

export function formatEuroNumericText(amount: number): string {
  const cents = toCents(amount);
  if (cents % 100 === 0) {
    return `${cents / 100}`;
  }
  return `${(cents / 100).toFixed(2).replace('.', ',')}`;
}

export function getDenominationSpeechLabel(denom: Denomination): string {
  const cents = toCents(denom);
  if (cents < 100) {
    return `${cents} λεπτά`;
  }
  return `${cents / 100} ευρώ`;
}

export function parseEuroInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!/^\d+([.]\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return roundEuro(value);
}

export function isValidEuroInput(raw: string): boolean {
  return parseEuroInput(raw) !== null;
}

export type CashierScenario = 'exact' | 'less' | 'more';

export interface CashierOffer {
  scenario: CashierScenario;
  offeredTotal: number;
  diff: number;
  items: Denomination[];
}

const EURO_ONLY_DESC: Denomination[] = [50, 20, 10, 5, 2, 1];
const CENTS_DESC: CentDenomination[] = [0.5, 0.2, 0.1];

const MAX_SMALL_CENT_COINS = 3;

function decomposeCentsRemainder(
  remainderCents: number,
  enabledCentValues: CentDenomination[],
  maxSmallCoins: number = MAX_SMALL_CENT_COINS
): CentDenomination[] | null {
  if (remainderCents === 0) return [];
  if (enabledCentValues.length === 0) return null;

  const has50 = enabledCentValues.includes(0.5);
  const has20 = enabledCentValues.includes(0.2);
  const has10 = enabledCentValues.includes(0.1);

  const max50 = has50 ? Math.floor(remainderCents / 50) : 0;
  const max20 = has20 ? Math.min(maxSmallCoins, Math.floor(remainderCents / 20)) : 0;
  const max10 = has10 ? Math.min(maxSmallCoins, Math.floor(remainderCents / 10)) : 0;

  let bestCombo: { n50: number; n20: number; n10: number; total: number; small: number } | null =
    null;

  for (let n50 = max50; n50 >= 0; n50--) {
    for (let n20 = max20; n20 >= 0; n20--) {
      for (let n10 = max10; n10 >= 0; n10--) {
        if (n50 * 50 + n20 * 20 + n10 * 10 !== remainderCents) continue;
        const total = n50 + n20 + n10;
        const small = n20 + n10;
        if (
          bestCombo === null ||
          total < bestCombo.total ||
          (total === bestCombo.total && small < bestCombo.small) ||
          (total === bestCombo.total && small === bestCombo.small && n10 < bestCombo.n10)
        ) {
          bestCombo = { n50, n20, n10, total, small };
        }
      }
    }
  }

  if (!bestCombo) return null;

  const result: CentDenomination[] = [];
  for (let i = 0; i < bestCombo.n50; i++) result.push(0.5);
  for (let i = 0; i < bestCombo.n20; i++) result.push(0.2);
  for (let i = 0; i < bestCombo.n10; i++) result.push(0.1);
  return result;
}

function buildOneEuroBreakupOptions(enabledCents: CentDenomination[]): CentDenomination[][] {
  const has10 = enabledCents.includes(0.1);
  const has20 = enabledCents.includes(0.2);
  const has50 = enabledCents.includes(0.5);

  if (!has50) {
    // Without 0.50 €, breaking 1 € requires 5–10 small coins, so keep whole euros unbroken.
    return [];
  }

  const options: CentDenomination[][] = [[0.5, 0.5]];
  if (has20 && has10) {
    // Keep 0.20 € and 0.10 € rare and within 1–3 coins (2×0.20 + 1×0.10).
    options.push([0.5, 0.5], [0.5, 0.5], [0.5, 0.2, 0.2, 0.1]);
  }
  return options;
}

export function decomposeAmountToDenominations(
  amount: number,
  allowedCents?: CashierAllowedCents
): Denomination[] {
  const totalCents = Math.max(0, toCents(amount));
  if (totalCents === 0) return [];

  const enabledCents: CentDenomination[] = allowedCents
    ? CENTS_DESC.filter((c) => allowedCents[c])
    : [];

  let euroPartCents = Math.floor(totalCents / 100) * 100;
  const centPartCents = totalCents % 100;

  const oneEuroOptions = enabledCents.length > 0 ? buildOneEuroBreakupOptions(enabledCents) : [];
  let chosenCentItems: CentDenomination[] = [];

  if (centPartCents > 0) {
    const primaryPool = enabledCents.length > 0 ? enabledCents : CENTS_DESC;
    let decomposed = decomposeCentsRemainder(centPartCents, primaryPool, MAX_SMALL_CENT_COINS);

    if (!decomposed && euroPartCents >= 100 && primaryPool.length > 0) {
      const withBorrowedEuro = decomposeCentsRemainder(
        centPartCents + 100,
        primaryPool,
        MAX_SMALL_CENT_COINS
      );
      if (withBorrowedEuro) {
        euroPartCents -= 100;
        decomposed = withBorrowedEuro;
      }
    }

    // Fallback to all standard Euro cents while still capping small coins at 1–3
    if (!decomposed) {
      decomposed =
        decomposeCentsRemainder(centPartCents, CENTS_DESC, MAX_SMALL_CENT_COINS) ??
        decomposeCentsRemainder(centPartCents, CENTS_DESC, 10) ??
        [];
    }
    chosenCentItems = decomposed;
  } else if (euroPartCents >= 100 && oneEuroOptions.length > 0 && Math.random() < 0.35) {
    // Only occasionally break 1 € into 0.50 € (or 0.50+0.20+0.20+0.10), instead of every whole-euro offer
    euroPartCents -= 100;
    chosenCentItems = oneEuroOptions[Math.floor(Math.random() * oneEuroOptions.length)];
  }

  const euroItems: Denomination[] = [];
  let remainingEuro = Math.floor(euroPartCents / 100);
  for (const denom of EURO_ONLY_DESC) {
    const dInt = denom as number;
    while (remainingEuro >= dInt) {
      euroItems.push(denom);
      remainingEuro -= dInt;
    }
  }

  return [...euroItems, ...chosenCentItems];
}

function buildDiffPoolsCents(enabledCents: CentDenomination[]): {
  majorDiffs: number[];
  smallCentDiffs: number[];
} {
  const has50 = enabledCents.includes(0.5);
  const has20 = enabledCents.includes(0.2);
  const has10 = enabledCents.includes(0.1);

  const majorDiffs = [100, 200];
  if (has50) {
    majorDiffs.unshift(50);
  }

  const smallSet = new Set<number>();
  if (has10) {
    smallSet.add(10);
    smallSet.add(20);
    if (has50) smallSet.add(60);
  }
  if (has20) {
    smallSet.add(20);
    smallSet.add(40);
    if (has50) smallSet.add(70);
  }
  if (has20 && has10) {
    smallSet.add(30);
    if (has50) smallSet.add(80);
  }

  return {
    majorDiffs,
    smallCentDiffs: [...smallSet].sort((a, b) => a - b),
  };
}

export function buildCashierChangeOffer(
  expectedChange: number,
  options?: {
    excludeExact?: boolean;
    forceScenario?: 'exact' | 'wrong';
    excludeTotals?: number[];
    allowedCents?: CashierAllowedCents;
  }
): CashierOffer {
  const expectedCents = Math.max(0, toCents(expectedChange));
  const excludedCents = new Set((options?.excludeTotals ?? []).map(toCents));
  const allowedCents = options?.allowedCents ?? DEFAULT_CASHIER_ALLOWED_CENTS;
  const enabledCents = CENTS_DESC.filter((c) => allowedCents[c]);
  const useCentsInDiffs = enabledCents.length > 0;
  const { majorDiffs, smallCentDiffs } = buildDiffPoolsCents(enabledCents);

  const minAllowedPositiveTotalCents = useCentsInDiffs
    ? Math.min(...enabledCents.map(toCents))
    : 100;

  const canBeLess = expectedCents > minAllowedPositiveTotalCents;
  const baseScenarios: CashierScenario[] = canBeLess
    ? ['exact', 'less', 'more']
    : ['exact', 'more'];

  let allowedScenarios = baseScenarios;
  if (options?.forceScenario === 'exact') {
    allowedScenarios = ['exact'];
  } else if (options?.forceScenario === 'wrong' || options?.excludeExact) {
    allowedScenarios = baseScenarios.filter((s) => s !== 'exact');
  }

  const isRemainderCompatibleWithTeacherCents = (totalCents: number): boolean => {
    const rem = totalCents % 100;
    if (rem === 0) return true;
    const pool = useCentsInDiffs ? enabledCents : CENTS_DESC;
    return (
      decomposeCentsRemainder(rem, pool, MAX_SMALL_CENT_COINS) !== null ||
      (totalCents >= 100 &&
        decomposeCentsRemainder(rem + 100, pool, MAX_SMALL_CENT_COINS) !== null)
    );
  };

  const getTotalsForDiffs = (scenario: CashierScenario, diffs: number[]): number[] => {
    if (scenario === 'exact') return [expectedCents];
    if (scenario === 'less') {
      return diffs
        .map((d) => expectedCents - d)
        .filter((t) => t > 0 && !excludedCents.has(t) && isRemainderCompatibleWithTeacherCents(t));
    }
    return diffs
      .map((d) => expectedCents + d)
      .filter((t) => !excludedCents.has(t) && isRemainderCompatibleWithTeacherCents(t));
  };

  // Prefer major diffs (euros / 0.50 €) ~75% of the time; use 0.10/0.20 diffs ~25% of the time
  const euroMoreFallback = expectedCents <= 400 ? [100, 200] : [100, 200, 500];
  const primaryMajor = useCentsInDiffs ? majorDiffs : euroMoreFallback;

  const scenarioCandidates = allowedScenarios
    .map((scenario) => {
      if (scenario === 'exact') {
        const totals = excludedCents.has(expectedCents) ? [] : [expectedCents];
        return { scenario, majorTotals: totals, smallTotals: [] as number[] };
      }
      const majorPool =
        scenario === 'more' && !useCentsInDiffs
          ? euroMoreFallback
          : useCentsInDiffs
            ? primaryMajor
            : [100, 200, 300, 500];
      return {
        scenario,
        majorTotals: getTotalsForDiffs(scenario, majorPool),
        smallTotals: useCentsInDiffs ? getTotalsForDiffs(scenario, smallCentDiffs) : [],
      };
    })
    .filter((entry) => entry.majorTotals.length > 0 || entry.smallTotals.length > 0);

  let chosenScenario: CashierScenario = allowedScenarios[0];
  let offeredCents = expectedCents;

  if (scenarioCandidates.length > 0) {
    const picked =
      scenarioCandidates[Math.floor(Math.random() * scenarioCandidates.length)];
    chosenScenario = picked.scenario;
    const useSmall =
      picked.smallTotals.length > 0 &&
      (picked.majorTotals.length === 0 || Math.random() < 0.25);
    const pool = useSmall ? picked.smallTotals : picked.majorTotals;
    offeredCents = pool[Math.floor(Math.random() * pool.length)];
  } else {
    const expanded: Array<{ scenario: CashierScenario; totalCents: number }> = [];
    const stepCents = useCentsInDiffs ? 10 : 100;

    if (allowedScenarios.includes('less')) {
      for (let t = expectedCents - stepCents; t >= minAllowedPositiveTotalCents; t -= stepCents) {
        if (!excludedCents.has(t) && isRemainderCompatibleWithTeacherCents(t)) {
          expanded.push({ scenario: 'less', totalCents: t });
        }
      }
    }
    if (allowedScenarios.includes('more')) {
      const extraOffsets = useCentsInDiffs
        ? [50, 100, 150, 200, 250, 300, 400, 500, 10, 20, 30, 40, 60, 70, 80, 90, 120, 700, 1000]
        : [300, 400, 500, 600, 700, 800, 900, 1000, 1200, 1500, 2000, 2500, 3000];
      for (const d of extraOffsets) {
        const t = expectedCents + d;
        if (!excludedCents.has(t) && isRemainderCompatibleWithTeacherCents(t)) {
          expanded.push({ scenario: 'more', totalCents: t });
        }
      }
    }

    if (expanded.length > 0) {
      const pool = expanded.slice(0, Math.min(3, expanded.length));
      const picked = pool[Math.floor(Math.random() * pool.length)];
      chosenScenario = picked.scenario;
      offeredCents = picked.totalCents;
    } else {
      let foundFallback: number | null = null;
      for (let attempt = 1; attempt <= 500; attempt++) {
        const candidate = expectedCents + attempt * stepCents;
        if (
          !excludedCents.has(candidate) &&
          isRemainderCompatibleWithTeacherCents(candidate)
        ) {
          foundFallback = candidate;
          break;
        }
      }
      if (foundFallback === null) {
        let fallbackEuro = Math.max(100, Math.ceil(expectedCents / 100) * 100 + 100);
        while (excludedCents.has(fallbackEuro)) {
          fallbackEuro += 100;
        }
        foundFallback = fallbackEuro;
      }
      chosenScenario = 'more';
      offeredCents = foundFallback;
    }
  }

  return {
    scenario: chosenScenario,
    offeredTotal: fromCents(offeredCents),
    diff: fromCents(Math.abs(offeredCents - expectedCents)),
    items: decomposeAmountToDenominations(fromCents(offeredCents), allowedCents),
  };
}

export const DEFAULT_CUSTOM_WALLET: WalletCounts = {
  0.1: 0,
  0.2: 0,
  0.5: 0,
  1: 0,
  2: 0,
  5: 0,
  10: 0,
  20: 0,
  50: 0,
};

export function formatRepeatedAddition(price: number, quantity: number): string {
  if (quantity <= 1) return formatEuro(price);
  return Array.from({ length: quantity }, () => formatEuro(price)).join(' + ');
}

export function sumMoneyCounts(counts: WalletCounts): number {
  const totalCents = DENOMINATIONS.reduce(
    (sum, denom) => sum + toCents(denom) * (counts[denom] || 0),
    0
  );
  return fromCents(totalCents);
}

export function analyzeWalletForTarget(
  wallet: WalletCounts,
  target: number
): { canPayExact: boolean; minPayable: number | null } {
  const targetCents = toCents(target);
  if (targetCents <= 0) return { canPayExact: true, minPayable: 0 };

  const totalWalletCents = toCents(sumMoneyCounts(wallet));
  if (totalWalletCents < targetCents) return { canPayExact: false, minPayable: null };

  const reachable = new Uint8Array(targetCents);
  reachable[0] = 1;
  let minPayableCents: number | null = null;

  for (const denom of DENOMINATIONS) {
    const count = wallet[denom] || 0;
    const denomCents = toCents(denom);
    for (let c = 0; c < count; c++) {
      for (let s = targetCents - 1; s >= 0; s--) {
        if (reachable[s]) {
          const next = s + denomCents;
          if (next >= targetCents) {
            if (minPayableCents === null || next < minPayableCents) {
              minPayableCents = next;
            }
          } else {
            reachable[next] = 1;
          }
        }
      }
    }
  }

  return {
    canPayExact: minPayableCents === targetCents,
    minPayable: minPayableCents !== null ? fromCents(minPayableCents) : null,
  };
}

export function findRedundantOverpayDenomination(
  counts: WalletCounts,
  total: number
): Denomination | null {
  const paidCents = toCents(sumMoneyCounts(counts));
  const totalCents = toCents(total);
  if (paidCents <= totalCents) return null;

  for (const denom of DENOMINATIONS) {
    if ((counts[denom] || 0) > 0 && paidCents - toCents(denom) >= totalCents) {
      return denom;
    }
  }
  return null;
}

export function buildRandomShoppingList(
  availableProducts: Product[],
  maxBudget: number | null = null
): Record<string, number> {
  if (availableProducts.length === 0) return {};

  const maxBudgetCents = maxBudget !== null ? toCents(maxBudget) : null;
  const pool = [...availableProducts].sort(() => Math.random() - 0.5);
  const list: Record<string, number> = {};
  let runningCostCents = 0;
  const targetKinds = Math.min(pool.length, Math.random() < 0.5 ? 2 : 3);

  for (const product of pool) {
    if (Object.keys(list).length >= targetKinds) break;
    const priceCents = toCents(product.price);
    if (priceCents <= 0) continue;
    if (maxBudgetCents !== null && runningCostCents + priceCents > maxBudgetCents) {
      continue;
    }
    const maxQty =
      maxBudgetCents !== null
        ? Math.min(2, Math.floor((maxBudgetCents - runningCostCents) / priceCents))
        : 2;
    if (maxQty < 1) continue;
    const qty = maxQty >= 2 && Math.random() < 0.4 ? 2 : 1;
    list[product.id] = qty;
    runningCostCents += qty * priceCents;
  }

  return list;
}
