import { forwardRef, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  analyzeWalletForTarget,
  DENOMINATIONS,
  formatEuro,
  getDenominationSpeechLabel,
  parseEuroInput,
  sumMoneyCounts,
  toCents,
} from '../data/products';
import type {
  Denomination,
  FeedbackState,
  WalletCounts,
  WalletOverpayMode,
} from '../types/supermarket';
import { EuroVisual } from './EuroVisual';
import { SpeakButton } from './SpeakButton';
import {
  type ArithmeticLayoutMode,
  VerticalEuroHeader,
  VerticalEuroRow,
  VerticalEuroSlotRow,
} from './VerticalEuroRow';
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface PaymentStageProps {
  total: number;
  walletOverpayMode: WalletOverpayMode;
  wallet: WalletCounts;
  showWalletTotal?: boolean;
  walletAlreadyCounted?: boolean;
  onWalletCounted?: () => void;
  onSelectedCountsChange?: (counts: WalletCounts) => void;
  onBackToCalculation: () => void;
  backButtonLabel?: string;
  onBackToShop: () => void;
  onPaymentComplete: (paidAmount: number) => void;
}

interface WalletPiece {
  id: string;
  denom: Denomination;
}

type AffordabilityStatus = 'pending' | 'enough_confirmed' | 'insufficient_confirmed';

export const PaymentStage = forwardRef<HTMLHeadingElement, PaymentStageProps>(
  function PaymentStage(
    {
      total,
      walletOverpayMode,
      wallet,
      showWalletTotal = false,
      walletAlreadyCounted = false,
      onWalletCounted,
      onSelectedCountsChange,
      onBackToCalculation,
      backButtonLabel = '← Πίσω στον υπολογισμό',
      onBackToShop,
      onPaymentComplete,
    },
    headingRef
  ) {
    // Phase 1: Count wallet & check if money is enough
    const [countOrder, setCountOrder] = useState<string[]>([]);
    const [draggedCountPieceId, setDraggedCountPieceId] = useState<string | null>(null);
    const [isDragOverCountTray, setIsDragOverCountTray] = useState(false);
    const [countLayoutMode, setCountLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [walletTotalInput, setWalletTotalInput] = useState('');
    const [affordChoice, setAffordChoice] = useState<'yes' | 'no' | null>(null);
    const [affordabilityStatus, setAffordabilityStatus] =
      useState<AffordabilityStatus>('pending');
    const [affordFeedback, setAffordFeedback] = useState<FeedbackState | null>(null);

    // Phase 2: Select money to pay at the register
    const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
    const [draggedPieceId, setDraggedPieceId] = useState<string | null>(null);
    const [isDragOverTray, setIsDragOverTray] = useState(false);
    const [layoutMode, setLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [sumInput, setSumInput] = useState('');
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);

    const affordResultRef = useRef<HTMLDivElement>(null);

    const walletSignature = useMemo(
      () => DENOMINATIONS.map((denom) => `${denom}:${wallet[denom] || 0}`).join('|'),
      [wallet]
    );
    const totalCents = toCents(total);
    const prevWalletSignatureRef = useRef(walletSignature);
    const prevTotalCentsRef = useRef(totalCents);

    useEffect(() => {
      const walletChanged = prevWalletSignatureRef.current !== walletSignature;
      const totalChanged = prevTotalCentsRef.current !== totalCents;
      if (!walletChanged && !totalChanged) return;
      prevWalletSignatureRef.current = walletSignature;
      prevTotalCentsRef.current = totalCents;

      if (walletChanged) {
        setCountOrder([]);
        setDraggedCountPieceId(null);
        setIsDragOverCountTray(false);
        setWalletTotalInput('');
      }
      setAffordChoice(null);
      setAffordabilityStatus('pending');
      setAffordFeedback(null);
      setSelectedOrder([]);
      setDraggedPieceId(null);
      setIsDragOverTray(false);
      setSumInput('');
      setFeedback(null);
    }, [walletSignature, totalCents]);

    const walletPieces = useMemo<WalletPiece[]>(() => {
      const pieces: WalletPiece[] = [];
      for (const denom of DENOMINATIONS) {
        const count = wallet[denom] || 0;
        for (let i = 0; i < count; i++) {
          pieces.push({ id: `${denom}-${i}`, denom });
        }
      }
      return pieces;
    }, [wallet]);

    const pieceById = useMemo(() => {
      const map: Record<string, Denomination> = {};
      for (const piece of walletPieces) {
        map[piece.id] = piece.denom;
      }
      return map;
    }, [walletPieces]);

    const countSet = useMemo(() => new Set(countOrder), [countOrder]);

    const countEntries = useMemo(
      () =>
        countOrder
          .map((id) => ({ id, denom: pieceById[id] }))
          .filter((item): item is { id: string; denom: Denomination } => item.denom !== undefined),
      [countOrder, pieceById]
    );

    const selectedSet = useMemo(() => new Set(selectedOrder), [selectedOrder]);

    const selectedEntries = useMemo(
      () =>
        selectedOrder
          .map((id) => ({ id, denom: pieceById[id] }))
          .filter((item): item is { id: string; denom: Denomination } => item.denom !== undefined),
      [selectedOrder, pieceById]
    );

    const history = useMemo(
      () => selectedEntries.map((item) => item.denom),
      [selectedEntries]
    );

    const counts = useMemo<WalletCounts>(() => {
      const result: WalletCounts = {};
      for (const denom of history) {
        result[denom] = (result[denom] || 0) + 1;
      }
      return result;
    }, [history]);

    useEffect(() => {
      onSelectedCountsChange?.(counts);
    }, [counts, onSelectedCountsChange]);

    const paid = sumMoneyCounts(counts);
    const walletTotal = sumMoneyCounts(wallet);
    const walletInsufficient = toCents(walletTotal) < toCents(total);
    const needsWalletCount =
      !showWalletTotal && !walletAlreadyCounted && walletPieces.length > 1;
    const needsPaymentAssembly = walletPieces.length > 1;
    const needsPaymentSum = selectedEntries.length > 1;
    const isPaymentUnlocked = affordabilityStatus === 'enough_confirmed';
    const showInsufficientBackToShop =
      walletInsufficient && affordabilityStatus === 'insufficient_confirmed';

    const walletAnalysis = useMemo(
      () => analyzeWalletForTarget(wallet, total),
      [wallet, total]
    );

    const addPieceToCount = (pieceId: string) => {
      if (!(pieceId in pieceById)) return;
      setCountOrder((prev) => (prev.includes(pieceId) ? prev : [...prev, pieceId]));
      setAffordabilityStatus('pending');
      setAffordFeedback(null);
    };

    const removePieceFromCount = (pieceId: string) => {
      setCountOrder((prev) => prev.filter((id) => id !== pieceId));
      setAffordabilityStatus('pending');
      setAffordFeedback(null);
    };

    const handleClearCount = () => {
      setCountOrder([]);
      setAffordabilityStatus('pending');
      setAffordFeedback(null);
    };

    const handleCountTrayDragOver = (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (!isDragOverCountTray) {
        setIsDragOverCountTray(true);
      }
    };

    const handleCountTrayDrop = (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      const rawId = e.dataTransfer.getData('text/plain');
      const targetId = rawId !== '' ? rawId : draggedCountPieceId;
      setIsDragOverCountTray(false);
      setDraggedCountPieceId(null);
      if (targetId && targetId in pieceById) {
        addPieceToCount(targetId);
      }
    };

    const handleCheckAffordability = (choice: 'yes' | 'no') => {
      if (needsWalletCount) {
        if (countEntries.length < walletPieces.length) {
          setAffordChoice(null);
          setAffordabilityStatus('pending');
          setAffordFeedback({
            message:
              'Πάτησε ή σύρε πρώτα όλα τα κέρματα και χαρτονομίσματα του πορτοφολιού σου για να μπουν στα κουτάκια μέτρησης.',
            good: false,
          });
          return;
        }

        const parsedWallet = parseEuroInput(walletTotalInput);
        if (parsedWallet === null) {
          setAffordChoice(null);
          setAffordabilityStatus('pending');
          setAffordFeedback({
            message: 'Γράψε πρώτα πόσα € έχεις στο πορτοφόλι σου (π.χ. 10 ή 7,50).',
            good: false,
          });
          return;
        }
        if (toCents(parsedWallet) !== toCents(walletTotal)) {
          setAffordChoice(null);
          setAffordabilityStatus('pending');
          setAffordFeedback({
            message:
              'Έλεγξε ξανά το μέτρημα του πορτοφολιού σου. Πρόσθεσε τα χρήματα στα κουτάκια και γράψε το σωστό σύνολο.',
            good: false,
          });
          return;
        }
        setCountOrder([]);
        setDraggedCountPieceId(null);
        setIsDragOverCountTray(false);
        onWalletCounted?.();
      }

      setAffordChoice(choice);

      if (choice === 'yes' && walletInsufficient) {
        setAffordabilityStatus('pending');
        setAffordFeedback({
          message: `Κοίτα ξανά: έχεις ${formatEuro(walletTotal)} στο πορτοφόλι σου, ενώ το κόστος είναι ${formatEuro(total)}. Δεν σου φτάνουν για να πληρώσεις τα προϊόντα. Ξαναπροσπάθησε και πάτησε «Όχι, δεν μου φτάνουν»!`,
          good: false,
        });
        window.requestAnimationFrame(() => {
          affordResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        return;
      }

      if (choice === 'no' && !walletInsufficient) {
        setAffordabilityStatus('pending');
        setAffordFeedback({
          message: `Κοίτα ξανά: έχεις ${formatEuro(walletTotal)} στο πορτοφόλι σου και το κόστος είναι ${formatEuro(total)}. Σου φτάνουν!`,
          good: false,
        });
        return;
      }

      if (choice === 'no' && walletInsufficient) {
        setAffordabilityStatus('insufficient_confirmed');
        setAffordFeedback({
          message: `Μπράβο! Κατάλαβες σωστά ότι τα ${formatEuro(walletTotal)} δεν φτάνουν για να πληρώσεις ${formatEuro(total)}. Γύρισε πίσω στις αγορές για να αφαιρέσεις κάποιο προϊόν.`,
          good: true,
        });
        window.requestAnimationFrame(() => {
          affordResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
        return;
      }

      setCountOrder([]);
      setDraggedCountPieceId(null);
      setIsDragOverCountTray(false);
      setAffordabilityStatus('enough_confirmed');
      setAffordFeedback({
        message: needsPaymentAssembly
          ? `Μπράβο! Έχεις ${formatEuro(walletTotal)} και σου φτάνουν. Τώρα διάλεξε ποια χρήματα θα δώσεις στο ταμείο.`
          : `Μπράβο! Έχεις ${formatEuro(walletTotal)} και σου φτάνουν. Πάτησε «Πλήρωσα» για να δώσεις ${formatEuro(walletTotal)}.`,
        good: true,
      });
    };

    const addPieceToPayment = (pieceId: string) => {
      if (!(pieceId in pieceById)) return;
      setSelectedOrder((prev) => (prev.includes(pieceId) ? prev : [...prev, pieceId]));
      setSumInput('');
      setFeedback(null);
    };

    const removePieceFromPayment = (pieceId: string) => {
      setSelectedOrder((prev) => prev.filter((id) => id !== pieceId));
      setSumInput('');
      setFeedback(null);
    };

    const handleUndoMoney = () => {
      if (selectedOrder.length === 0) return;
      setSelectedOrder((prev) => prev.slice(0, -1));
      setSumInput('');
      setFeedback(null);
    };

    const handleClearMoney = () => {
      setSelectedOrder([]);
      setSumInput('');
      setFeedback(null);
    };

    const handleTrayDragOver = (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (!isDragOverTray) {
        setIsDragOverTray(true);
      }
    };

    const handleTrayDrop = (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      const rawId = e.dataTransfer.getData('text/plain');
      const targetId = rawId !== '' ? rawId : draggedPieceId;
      setIsDragOverTray(false);
      setDraggedPieceId(null);
      if (targetId && targetId in pieceById) {
        addPieceToPayment(targetId);
      }
    };

    const handleCheckPayment = () => {
      if (!needsPaymentAssembly) {
        const singleAmount = walletPieces[0]?.denom ?? 0;
        if (toCents(singleAmount) < toCents(total)) {
          setFeedback({
            message: `Δεν έχεις συγκεντρώσει ακόμα αρκετά χρήματα για να πληρώσεις τα προϊόντα (χρειάζονται ${formatEuro(total)}). Ξαναπροσπάθησε!`,
            good: false,
          });
          return;
        }
        onPaymentComplete(singleAmount);
        return;
      }

      if (toCents(paid) === 0) {
        setFeedback({
          message: `Δεν έχεις βάλει ακόμα χρήματα στα κουτάκια πληρωμής (χρειάζονται ${formatEuro(total)}). Σύρε ή πάτησε χρήματα από το πορτοφόλι σου και ξαναπροσπάθησε!`,
          good: false,
        });
        return;
      }

      if (toCents(paid) < toCents(total)) {
        setFeedback({
          message: `Δεν έχεις συγκεντρώσει ακόμα αρκετά χρήματα για να πληρώσεις τα προϊόντα (χρειάζονται ${formatEuro(total)}). Πρόσθεσε κι άλλα χρήματα από το πορτοφόλι σου στα κουτάκια και ξαναπροσπάθησε!`,
          good: false,
        });
        return;
      }

      if (needsPaymentSum) {
        const parsedSum = parseEuroInput(sumInput);
        if (parsedSum === null) {
          setFeedback({
            message: 'Υπολόγισε και γράψε πόσα € έχεις βάλει για πληρωμή (π.χ. 10 ή 2,50).',
            good: false,
          });
          return;
        }
        if (toCents(parsedSum) !== toCents(paid)) {
          setFeedback({
            message:
              'Το άθροισμα των χρημάτων που διάλεξες δεν είναι σωστό. Πρόσθεσε ξανά τα ποσά.',
            good: false,
          });
          return;
        }
      }

      if (
        walletOverpayMode === 'correct' &&
        walletAnalysis.minPayable !== null &&
        toCents(paid) > toCents(walletAnalysis.minPayable)
      ) {
        setFeedback({
          message:
            "Έδωσες παραπάνω χρήματα απ' όσα χρειάζονται. Προσπάθησε να αφαιρέσεις κάποιο κέρμα ή χαρτονόμισμα ώστε να πληρώσεις με μικρότερο ποσό.",
          good: false,
        });
        return;
      }
      onPaymentComplete(paid);
    };

    const allPiecesPlaced =
      walletPieces.length > 0 && selectedEntries.length === walletPieces.length;
    const allCountPiecesPlaced =
      walletPieces.length > 0 && countEntries.length === walletPieces.length;

    return (
      <section id="paymentStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mb-1 text-[clamp(1.35rem,1.2rem+1.2vw,2.15rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
            >
              3. Πλήρωσε στο ταμείο
            </h2>
            <p className="m-0 font-semibold text-[var(--muted)]">
              {isPaymentUnlocked
                ? needsPaymentAssembly
                  ? 'Σύρε ή πάτησε χρήματα από το πορτοφόλι σου για να τα βάλεις στα κουτάκια πληρωμής.'
                  : `Πάτησε «Πλήρωσα» για να δώσεις ${formatEuro(walletTotal)} στο ταμείο.`
                : 'Έλεγξε πρώτα αν σου φτάνουν τα χρήματα του πορτοφολιού σου για αυτή την αγορά.'}
            </p>
          </div>
          <button
            type="button"
            onClick={showInsufficientBackToShop ? onBackToShop : onBackToCalculation}
            aria-label={
              showInsufficientBackToShop
                ? 'Επιστροφή στις αγορές για αλλαγή καλαθιού'
                : 'Επιστροφή στο προηγούμενο βήμα χωρίς να χαθεί η πρόοδος'
            }
            className="min-h-[2.875rem] w-full shrink-0 rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-center text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            {showInsufficientBackToShop ? '← Πίσω στις αγορές' : backButtonLabel}
          </button>
        </div>

        <div className="surface-shadow mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] border border-[var(--line)] border-t-[5px] border-t-[var(--yellow)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:px-6">
          <div className="min-w-0">
            <h3 className="m-0 text-[1.1rem] font-black text-[var(--ink)]">
              🧾 Ταμείο · Κόστος αγοράς
            </h3>
            <p className="mt-0.5 mb-0 text-[0.9rem] font-semibold text-[var(--muted)]">
              {isPaymentUnlocked
                ? needsPaymentAssembly
                  ? 'Βάλε από το πορτοφόλι σου χρήματα που να καλύπτουν αυτό το ποσό.'
                  : `Θα πληρώσεις με ${formatEuro(walletTotal)}.`
                : 'Σύγκρινε τα χρήματα του πορτοφολιού σου με αυτό το ποσό.'}
            </p>
          </div>
          <strong className="shrink-0 rounded-xl bg-[var(--warn-bg)] px-4 py-2 text-[clamp(1.45rem,1.25rem+0.9vw,2rem)] font-black leading-none tabular-nums text-[var(--brand-dark)] ring-1 ring-[var(--warn-border)]">
            {formatEuro(total)}
          </strong>
        </div>

        <div className="@container surface-shadow focus-panel rounded-[1.25rem] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-[3.25rem] w-[4.125rem] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-white p-1 shadow-[0_2px_6px_rgba(38,49,88,0.06)]">
                <img
                  src={walletImg}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain mix-blend-multiply"
                  draggable={false}
                />
              </div>
              <div>
                <h3 className="m-0 text-[1.2rem] font-black">Το πορτοφόλι σου</h3>
                {!isPaymentUnlocked && needsWalletCount && (
                  <p className="mt-0.5 mb-0 text-[0.84rem] font-semibold text-[var(--muted)]">
                    Πάτησε ή σύρε κάθε νόμισμα και χαρτονόμισμα για να μπει στα κουτάκια μέτρησης.
                  </p>
                )}
                {!isPaymentUnlocked &&
                  !needsWalletCount &&
                  walletAlreadyCounted &&
                  !showWalletTotal &&
                  walletPieces.length > 1 && (
                    <p className="mt-0.5 mb-0 text-[0.84rem] font-extrabold text-[var(--success)]">
                      ✓ Έχεις ήδη μετρήσει τα χρήματα του πορτοφολιού σου.
                    </p>
                  )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(showWalletTotal || walletAlreadyCounted || isPaymentUnlocked) && (
                <span className="rounded-xl bg-[var(--brand-soft)] px-3.5 py-1.5 text-[0.95rem] font-black tabular-nums text-[var(--brand-dark)]">
                  Σύνολο στο πορτοφόλι: {formatEuro(walletTotal)}
                </span>
              )}
            </div>
          </div>

          {walletPieces.length === 0 ? (
            <div className="rounded-2xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4">
              <p className="m-0 font-extrabold text-[var(--warn-text)]">
                Το πορτοφόλι είναι άδειο (0 €). Πρόσθεσε χρήματα από τις Ρυθμίσεις εκπαιδευτικού ή γύρισε πίσω στις αγορές.
              </p>
              <button
                type="button"
                onClick={onBackToShop}
                className="mt-3 min-h-[3rem] w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
              >
                ← Πίσω στις αγορές για αλλαγή καλαθιού
              </button>
            </div>
          ) : (
            <div
              className={
                walletPieces.length === 1
                  ? 'flex justify-center'
                  : 'grid grid-cols-2 gap-3 @min-[34rem]:grid-cols-3'
              }
              aria-label="Χρήματα στο πορτοφόλι"
            >
              {walletPieces.map((piece) => {
                const speechLabel = getDenominationSpeechLabel(piece.denom);

                if (isPaymentUnlocked && needsPaymentAssembly) {
                  const isSelected = selectedSet.has(piece.id);
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      disabled={isSelected}
                      draggable={!isSelected}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', piece.id);
                        setDraggedPieceId(piece.id);
                      }}
                      onDragEnd={() => {
                        setDraggedPieceId(null);
                        setIsDragOverTray(false);
                      }}
                      onClick={() => addPieceToPayment(piece.id)}
                      aria-label={
                        isSelected
                          ? `${speechLabel} — μπήκε για πληρωμή`
                          : `Βάλε ${speechLabel} για πληρωμή`
                      }
                      className={`flex h-full min-h-[11rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2.5 py-3.5 text-center transition ${
                        isSelected
                          ? 'cursor-default border-dashed border-[#cbd5e1] bg-white/55 opacity-45'
                          : 'cursor-grab border-[#dde2ef] bg-[#fbfdfc] hover:-translate-y-0.5 hover:border-[var(--brand)] hover:bg-[#f4f1ff] active:cursor-grabbing'
                      }`}
                    >
                      <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                        <EuroVisual value={piece.denom} />
                      </div>
                      <span className="text-[1.4rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                        {formatEuro(piece.denom)}
                      </span>
                      <small
                        className={`text-[0.88rem] font-extrabold leading-tight ${
                          isSelected ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {isSelected ? '✓ Στα κουτάκια' : 'Σύρε ή πάτησε'}
                      </small>
                    </button>
                  );
                }

                if (needsWalletCount) {
                  const isCounted = countSet.has(piece.id);
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      disabled={isCounted}
                      draggable={!isCounted}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', piece.id);
                        setDraggedCountPieceId(piece.id);
                      }}
                      onDragEnd={() => {
                        setDraggedCountPieceId(null);
                        setIsDragOverCountTray(false);
                      }}
                      onClick={() => addPieceToCount(piece.id)}
                      aria-label={
                        isCounted
                          ? `${speechLabel} — μπήκε στα κουτάκια μέτρησης`
                          : `Βάλε ${speechLabel} στα κουτάκια μέτρησης`
                      }
                      className={`flex h-full min-h-[10.75rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2.5 py-3 text-center transition ${
                        isCounted
                          ? 'cursor-default border-dashed border-[#cbd5e1] bg-white/55 opacity-45'
                          : 'cursor-grab border-[#dde2ef] bg-[#fbfdfc] hover:-translate-y-0.5 hover:border-[var(--brand)] hover:bg-[#f4f1ff] active:cursor-grabbing'
                      }`}
                    >
                      <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                        <EuroVisual value={piece.denom} />
                      </div>
                      <span className="text-[1.4rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                        {formatEuro(piece.denom)}
                      </span>
                      <small
                        className={`text-[0.86rem] font-extrabold leading-tight ${
                          isCounted ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {isCounted ? '✓ Στα κουτάκια' : 'Πάτησε ή σύρε'}
                      </small>
                    </button>
                  );
                }

                return (
                  <div
                    key={piece.id}
                    className={`flex min-h-[10.5rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[#dde2ef] bg-[#fbfdfc] px-2.5 py-3 ${
                      walletPieces.length === 1 ? 'w-full max-w-[15rem]' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                      <EuroVisual value={piece.denom} />
                    </div>
                    <span className="text-[1.4rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                      {formatEuro(piece.denom)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Phase 1 Questions & Check */}
          {walletPieces.length > 0 && !isPaymentUnlocked && (
            <div className="mt-5 rounded-2xl border border-[#c9d3f8] bg-[#f7f9ff] p-4 sm:p-5">
              {needsWalletCount && (
                <div className="mb-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                    <label
                      htmlFor="walletTotalCheckInput"
                      className="block font-extrabold text-[var(--ink)]"
                    >
                      1. Πρόσθεσε και γράψε πόσα € έχεις στο πορτοφόλι σου:
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      {countEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCount}
                          className="min-h-[2.375rem] rounded-lg border border-[var(--line)] bg-white px-2.5 py-1 text-[0.8rem] font-black text-[var(--muted)] transition hover:bg-[#eef1f8]"
                        >
                          ↺ Άδειασε
                        </button>
                      )}

                      <div
                        role="group"
                        aria-label="Διάταξη μέτρησης πορτοφολιού"
                        className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-white p-1"
                      >
                        <button
                          type="button"
                          aria-pressed={countLayoutMode === 'horizontal'}
                          onClick={() => setCountLayoutMode('horizontal')}
                          className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                            countLayoutMode === 'horizontal'
                              ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                              : 'text-[var(--muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          ↔ Οριζόντια
                        </button>
                        <button
                          type="button"
                          aria-pressed={countLayoutMode === 'vertical'}
                          onClick={() => setCountLayoutMode('vertical')}
                          className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                            countLayoutMode === 'vertical'
                              ? 'bg-[var(--brand-soft)] text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                              : 'text-[var(--muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          ↕ Κάθετη πράξη
                        </button>
                      </div>
                    </div>
                  </div>

                  {countLayoutMode === 'horizontal' ? (
                    <div
                      onDragOver={handleCountTrayDragOver}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setIsDragOverCountTray(false);
                        }
                      }}
                      onDrop={handleCountTrayDrop}
                      aria-label="Κουτάκια πρόσθεσης για το μέτρημα του πορτοφολιού"
                      className={`rounded-2xl border-2 p-4 transition ${
                        isDragOverCountTray
                          ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                          : 'border-[#c9d3f8] bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        {countEntries.map((entry, idx) => (
                          <div key={`count-${entry.id}`} className="flex items-center gap-2.5">
                            {idx > 0 && (
                              <span
                                className="text-[1.6rem] font-black text-[var(--ink)]"
                                aria-hidden="true"
                              >
                                +
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => removePieceFromCount(entry.id)}
                              aria-label={`${getDenominationSpeechLabel(entry.denom)} — πάτησε για αφαίρεση από το μέτρημα`}
                              title="Πάτησε για αφαίρεση"
                              className="flex min-h-[4.75rem] min-w-[7.25rem] flex-col items-center justify-center gap-1 rounded-xl border-2 border-[var(--brand)] bg-[#f8faff] px-2.5 py-2 text-[var(--brand-dark)] transition hover:bg-[#eef2ff]"
                            >
                              <div className="w-[5.25rem]">
                                <EuroVisual value={entry.denom} size="compact" />
                              </div>
                              <span className="text-[1rem] font-black leading-none tabular-nums">
                                {formatEuro(entry.denom)}
                              </span>
                            </button>
                          </div>
                        ))}

                        {!allCountPiecesPlaced && (
                          <>
                            {countEntries.length > 0 && (
                              <span
                                className="text-[1.6rem] font-black text-[var(--ink)]"
                                aria-hidden="true"
                              >
                                +
                              </span>
                            )}
                            <div
                              className={`flex min-h-[4.75rem] min-w-[9rem] items-center justify-center rounded-xl border-2 border-dashed px-3.5 py-2 text-center text-[0.92rem] font-extrabold transition ${
                                isDragOverCountTray
                                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-dark)]'
                                  : 'border-[#94a3b8] bg-[#f8faff] text-[var(--muted)]'
                              }`}
                            >
                              {isDragOverCountTray
                                ? 'Άφησέ το!'
                                : countEntries.length === 0
                                  ? '? Πάτησε ή σύρε χρήματα'
                                  : '+ Πάτησε κι άλλο'}
                            </div>
                          </>
                        )}

                        {countEntries.length > 0 && (
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              className="text-[1.6rem] font-black text-[var(--ink)]"
                              aria-hidden="true"
                            >
                              =
                            </span>
                            <input
                              id="walletTotalCheckInput"
                              type="text"
                              inputMode="decimal"
                              placeholder="?"
                              aria-label="Σύνολο χρημάτων στο πορτοφόλι σε ευρώ"
                              value={walletTotalInput}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (!/^[0-9.,]*$/.test(raw)) return;
                                setWalletTotalInput(raw);
                                setAffordabilityStatus('pending');
                                setAffordFeedback(null);
                              }}
                              className="min-h-[4.25rem] w-[7.25rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                            />
                            <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={handleCountTrayDragOver}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                          setIsDragOverCountTray(false);
                        }
                      }}
                      onDrop={handleCountTrayDrop}
                      className={`rounded-2xl border-2 p-4 transition sm:p-5 ${
                        isDragOverCountTray
                          ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                          : 'border-[#c9d3f8] bg-white'
                      }`}
                      aria-label="Κάθετη πρόσθεση χρημάτων πορτοφολιού"
                    >
                      <VerticalEuroHeader />

                      <div className="divide-y divide-dashed divide-[#e2e8f0]">
                        {countEntries.map((entry, idx) => {
                          const amountCents = toCents(entry.denom);
                          const eurosText = String(Math.floor(amountCents / 100));
                          const centsText = String(amountCents % 100).padStart(2, '0');
                          return (
                            <VerticalEuroSlotRow
                              key={`vcount-${entry.id}`}
                              operator={idx > 0 ? '+' : undefined}
                              label={
                                <span className="truncate">
                                  {getDenominationSpeechLabel(entry.denom)}
                                </span>
                              }
                              eurosText={eurosText}
                              centsText={centsText}
                              isFilled
                              isDragOver={false}
                              emptyAriaLabel=""
                              filledAriaLabel={`${getDenominationSpeechLabel(entry.denom)} — πάτησε για αφαίρεση`}
                              onClickSlot={() => removePieceFromCount(entry.id)}
                              onDragOverSlot={handleCountTrayDragOver}
                              onDragLeaveSlot={() => {}}
                              onDropSlot={handleCountTrayDrop}
                            />
                          );
                        })}

                        {!allCountPiecesPlaced && (
                          <VerticalEuroSlotRow
                            operator={countEntries.length > 0 ? '+' : undefined}
                            label={
                              <span className="text-[var(--muted)]">
                                {countEntries.length === 0
                                  ? 'Πάτησε ή σύρε χρήματα'
                                  : 'Πρόσθεσε το επόμενο'}
                              </span>
                            }
                            isFilled={false}
                            isDragOver={isDragOverCountTray}
                            emptyAriaLabel="Πάτησε ή σύρε εδώ νόμισμα ή χαρτονόμισμα από το πορτοφόλι"
                            filledAriaLabel=""
                            onClickSlot={() => {}}
                            onDragOverSlot={handleCountTrayDragOver}
                            onDragLeaveSlot={() => setIsDragOverCountTray(false)}
                            onDropSlot={handleCountTrayDrop}
                          />
                        )}
                      </div>

                      <div className="my-1.5 border-t-[3px] border-[var(--ink)]" aria-hidden="true" />

                      <VerticalEuroRow
                        eurosId="walletTotalCheckInput"
                        operator="="
                        isResult
                        label={
                          <span className="text-[1rem] font-black text-[var(--success)]">
                            Σύνολο πορτοφολιού
                          </span>
                        }
                        value={walletTotalInput}
                        onChange={(nextVal) => {
                          setWalletTotalInput(nextVal);
                          setAffordabilityStatus('pending');
                          setAffordFeedback(null);
                        }}
                        eurosAriaLabel="Σύνολο πορτοφολιού — Ευρώ"
                        centsAriaLabel="Σύνολο πορτοφολιού — Λεπτά"
                      />

                      <p className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                        Ξεκίνα προσθέτοντας πρώτα τα λεπτά (δεξιά) και μετά τα ευρώ (αριστερά). Αν δεν έχει λεπτά, άφησε το δεξί κουτάκι κενό ή γράψε 00.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <p className="mb-2.5 font-extrabold text-[var(--ink)]">
                  {needsWalletCount ? 2 : 1}. Σου φτάνουν τα χρήματα για να πληρώσεις (Κόστος:{' '}
                  {formatEuro(total)});
                </p>
                <div className="grid grid-cols-1 gap-2.5 @min-[26rem]:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={affordChoice === 'yes'}
                    onClick={() => handleCheckAffordability('yes')}
                    className={`flex h-full min-h-[3.375rem] items-center justify-center rounded-xl border-2 px-4 py-2.5 text-center text-[0.98rem] font-black leading-snug transition ${
                      affordChoice === 'yes'
                        ? 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)] shadow-[inset_0_0_0_1px_var(--warn-border)]'
                        : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--brand)]/50'
                    }`}
                  >
                    ✓ Ναι, μου φτάνουν
                  </button>
                  <button
                    type="button"
                    aria-pressed={affordChoice === 'no'}
                    onClick={() => handleCheckAffordability('no')}
                    className={`flex h-full min-h-[3.375rem] items-center justify-center rounded-xl border-2 px-4 py-2.5 text-center text-[0.98rem] font-black leading-snug transition ${
                      affordChoice === 'no'
                        ? 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)] shadow-[inset_0_0_0_1px_var(--warn-border)]'
                        : 'border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--brand)]/50'
                    }`}
                  >
                    ✗ Όχι, δεν μου φτάνουν
                  </button>
                </div>
              </div>

              {affordFeedback && (
                <div
                  ref={affordResultRef}
                  aria-live="polite"
                  className={`mt-4 rounded-2xl border p-4 ${
                    affordFeedback.good
                      ? 'border-[#c7ebd4] bg-[var(--success-soft)] text-[var(--success)]'
                      : 'border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5 font-extrabold leading-relaxed">
                    <span>{affordFeedback.message}</span>
                    <SpeakButton text={affordFeedback.message} />
                  </div>
                  {showInsufficientBackToShop && (
                    <button
                      type="button"
                      onClick={onBackToShop}
                      className="mt-3 min-h-[3.125rem] w-full rounded-xl bg-[var(--success)] px-4 py-2.5 text-[1rem] font-black text-white shadow-[0_7px_15px_rgba(38,49,88,0.18)] transition hover:bg-[#166534]"
                    >
                      🛒 Πίσω στις αγορές για αλλαγή καλαθιού
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Phase 2: Unlocked Payment Selection */}
          {walletPieces.length > 0 && isPaymentUnlocked && (
            <>
              {affordFeedback && (
                <div
                  aria-live="polite"
                  className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#c7ebd4] bg-[var(--success-soft)] px-4 py-3 font-extrabold text-[var(--success)]"
                >
                  <span>{affordFeedback.message}</span>
                  <SpeakButton text={affordFeedback.message} />
                </div>
              )}

              {needsPaymentAssembly && (
              <div className="mt-5 mb-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
                  <label
                    htmlFor="paymentSumInput"
                    className="block font-extrabold text-[var(--ink)]"
                  >
                    Χρήματα που δίνεις στο ταμείο:
                  </label>

                  <div
                    role="group"
                    aria-label="Διάταξη πληρωμής"
                    className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[#f3f5fc] p-1"
                  >
                    <button
                      type="button"
                      aria-pressed={layoutMode === 'horizontal'}
                      onClick={() => setLayoutMode('horizontal')}
                      className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                        layoutMode === 'horizontal'
                          ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      ↔ Οριζόντια
                    </button>
                    <button
                      type="button"
                      aria-pressed={layoutMode === 'vertical'}
                      onClick={() => setLayoutMode('vertical')}
                      className={`min-h-[2.375rem] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
                        layoutMode === 'vertical'
                          ? 'bg-white text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.08)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      ↕ Κάθετη πράξη
                    </button>
                  </div>
                </div>

                {layoutMode === 'horizontal' ? (
                  <div
                    onDragOver={handleTrayDragOver}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setIsDragOverTray(false);
                      }
                    }}
                    onDrop={handleTrayDrop}
                    aria-label="Περιοχή πληρωμής — σύρε εδώ χρήματα"
                    className={`rounded-2xl border-2 p-4 transition ${
                      isDragOverTray
                        ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                        : 'border-[#c9d3f8] bg-[#f4f7ff]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      {selectedEntries.map((entry, idx) => (
                        <div key={entry.id} className="flex items-center gap-2.5">
                          {idx > 0 && (
                            <span
                              className="text-[1.6rem] font-black text-[var(--ink)]"
                              aria-hidden="true"
                            >
                              +
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removePieceFromPayment(entry.id)}
                            aria-label={`${getDenominationSpeechLabel(entry.denom)} — πάτησε για αφαίρεση από την πληρωμή`}
                            title="Πάτησε για αφαίρεση"
                            className="flex min-h-[4.75rem] min-w-[7.25rem] flex-col items-center justify-center gap-1 rounded-xl border-2 border-[var(--brand)] bg-white px-2.5 py-2 text-[var(--brand-dark)] transition hover:bg-[#eef2ff]"
                          >
                            <div className="w-[5.25rem]">
                              <EuroVisual value={entry.denom} size="compact" />
                            </div>
                            <span className="text-[1rem] font-black leading-none tabular-nums">
                              {formatEuro(entry.denom)}
                            </span>
                          </button>
                        </div>
                      ))}

                      {!allPiecesPlaced && (
                        <>
                          {selectedEntries.length > 0 && (
                            <span
                              className="text-[1.6rem] font-black text-[var(--ink)]"
                              aria-hidden="true"
                            >
                              +
                            </span>
                          )}
                          <div
                            className={`flex min-h-[4.75rem] min-w-[9rem] items-center justify-center rounded-xl border-2 border-dashed px-3.5 py-2 text-center text-[0.92rem] font-extrabold transition ${
                              isDragOverTray
                                ? 'border-[var(--brand)] bg-white text-[var(--brand-dark)]'
                                : 'border-[#94a3b8] bg-white/80 text-[var(--muted)]'
                            }`}
                          >
                            {isDragOverTray
                              ? 'Άφησέ το!'
                              : selectedEntries.length === 0
                                ? '? Σύρε ή πάτησε χρήματα'
                                : '+ Σύρε κι άλλο'}
                          </div>
                        </>
                      )}

                      {needsPaymentSum && (
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span
                            className="text-[1.6rem] font-black text-[var(--ink)]"
                            aria-hidden="true"
                          >
                            =
                          </span>
                          <input
                            id="paymentSumInput"
                            type="text"
                            inputMode="decimal"
                            placeholder="?"
                            aria-label="Σύνολο χρημάτων που επέλεξες σε ευρώ"
                            value={sumInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (!/^[0-9.,]*$/.test(raw)) return;
                              setSumInput(raw);
                              setFeedback(null);
                            }}
                            className="min-h-[4.25rem] w-[7.25rem] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                          />
                          <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={handleTrayDragOver}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setIsDragOverTray(false);
                      }
                    }}
                    onDrop={handleTrayDrop}
                    className={`rounded-2xl border-2 p-4 transition sm:p-5 ${
                      isDragOverTray
                        ? 'border-dashed border-[var(--brand)] bg-[var(--brand-soft)] ring-4 ring-[var(--brand)]/20'
                        : 'border-[#c9d3f8] bg-[#f8faff]'
                    }`}
                    aria-label="Κάθετη πρόσθεση χρημάτων πληρωμής"
                  >
                    <VerticalEuroHeader />

                    <div className="divide-y divide-dashed divide-[#e2e8f0]">
                      {selectedEntries.map((entry, idx) => {
                        const amountCents = toCents(entry.denom);
                        const eurosText = String(Math.floor(amountCents / 100));
                        const centsText = String(amountCents % 100).padStart(2, '0');
                        return (
                          <VerticalEuroSlotRow
                            key={entry.id}
                            operator={idx > 0 ? '+' : undefined}
                            label={
                              <span className="truncate">
                                {getDenominationSpeechLabel(entry.denom)}
                              </span>
                            }
                            eurosText={eurosText}
                            centsText={centsText}
                            isFilled
                            isDragOver={false}
                            emptyAriaLabel=""
                            filledAriaLabel={`${getDenominationSpeechLabel(entry.denom)} — πάτησε για αφαίρεση`}
                            onClickSlot={() => removePieceFromPayment(entry.id)}
                            onDragOverSlot={handleTrayDragOver}
                            onDragLeaveSlot={() => {}}
                            onDropSlot={handleTrayDrop}
                          />
                        );
                      })}

                      {!allPiecesPlaced && (
                        <VerticalEuroSlotRow
                          operator={selectedEntries.length > 0 ? '+' : undefined}
                          label={
                            <span className="text-[var(--muted)]">
                              {selectedEntries.length === 0
                                ? 'Σύρε ή πάτησε χρήματα'
                                : 'Πρόσθεσε κι άλλο (προαιρετικό)'}
                            </span>
                          }
                          isFilled={false}
                          isDragOver={isDragOverTray}
                          emptyAriaLabel="Σύρε εδώ νόμισμα ή χαρτονόμισμα από το πορτοφόλι"
                          filledAriaLabel=""
                          onClickSlot={() => {}}
                          onDragOverSlot={handleTrayDragOver}
                          onDragLeaveSlot={() => setIsDragOverTray(false)}
                          onDropSlot={handleTrayDrop}
                        />
                      )}
                    </div>

                    {needsPaymentSum && (
                      <>
                        <div className="my-1.5 border-t-[3px] border-[var(--ink)]" aria-hidden="true" />

                        <VerticalEuroRow
                          eurosId="paymentSumInput"
                          operator="="
                          isResult
                          label={
                            <span className="text-[1rem] font-black text-[var(--success)]">
                              Σύνολο πληρωμής
                            </span>
                          }
                          value={sumInput}
                          onChange={(nextVal) => {
                            setSumInput(nextVal);
                            setFeedback(null);
                          }}
                          eurosAriaLabel="Σύνολο πληρωμής — Ευρώ"
                          centsAriaLabel="Σύνολο πληρωμής — Λεπτά"
                        />

                        <p className="mt-2.5 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                          Ξεκίνα προσθέτοντας πρώτα τα λεπτά (δεξιά) και μετά τα ευρώ (αριστερά). Αν δεν έχει λεπτά, άφησε το δεξί κουτάκι κενό ή γράψε 00.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
              )}

              {needsPaymentAssembly && (
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleUndoMoney}
                    disabled={history.length === 0}
                    className="min-h-[3rem] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50 @min-[24rem]:w-auto"
                  >
                    ↶ Αναίρεση τελευταίου
                  </button>
                  <button
                    type="button"
                    onClick={handleClearMoney}
                    className="min-h-[3rem] w-full rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] @min-[24rem]:w-auto"
                  >
                    Καθάρισε τα χρήματα
                  </button>
                </div>
              )}

              <div className={needsPaymentAssembly ? 'mt-3.5' : 'mt-5'}>
                <button
                  type="button"
                  onClick={handleCheckPayment}
                  className="min-h-[3.125rem] w-full rounded-xl bg-[var(--brand)] px-5 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] @min-[24rem]:w-auto @min-[24rem]:min-w-[13.75rem]"
                >
                  {needsPaymentAssembly ? 'Πλήρωσα' : `Πλήρωσα (${formatEuro(walletTotal)})`}
                </button>
              </div>

              <div
                aria-live="polite"
                className={`mt-3 flex min-h-[1.5em] items-center justify-between gap-2 font-extrabold ${
                  feedback ? (feedback.good ? 'text-[var(--success)]' : 'text-[#c2410c]') : ''
                }`}
              >
                <span>{feedback?.message ?? ''}</span>
                {feedback?.message && <SpeakButton text={feedback.message} />}
              </div>
            </>
          )}
        </div>
      </section>
    );
  }
);
