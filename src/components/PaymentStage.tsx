import { forwardRef, useEffect, useMemo, useState } from 'react';
import {
  analyzeWalletForTarget,
  DENOMINATIONS,
  findRedundantOverpayDenomination,
  formatEuro,
  getDenominationSpeechLabel,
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
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface PaymentStageProps {
  total: number;
  walletOverpayMode: WalletOverpayMode;
  wallet: WalletCounts;
  onBackToCalculation: () => void;
  onBackToShop: () => void;
  onPaymentComplete: (paidAmount: number) => void;
}

interface WalletPiece {
  id: string;
  denom: Denomination;
}

export const PaymentStage = forwardRef<HTMLHeadingElement, PaymentStageProps>(
  function PaymentStage(
    {
      total,
      walletOverpayMode,
      wallet,
      onBackToCalculation,
      onBackToShop,
      onPaymentComplete,
    },
    headingRef
  ) {
    const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);

    useEffect(() => {
      setSelectedOrder([]);
      setFeedback(null);
    }, [wallet, total]);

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

    const selectedSet = useMemo(() => new Set(selectedOrder), [selectedOrder]);

    const history = useMemo(
      () =>
        selectedOrder
          .map((id) => pieceById[id])
          .filter((d): d is Denomination => d !== undefined),
      [selectedOrder, pieceById]
    );

    const counts = useMemo<WalletCounts>(() => {
      const result: WalletCounts = {};
      for (const denom of history) {
        result[denom] = (result[denom] || 0) + 1;
      }
      return result;
    }, [history]);

    const paid = sumMoneyCounts(counts);
    const walletTotal = sumMoneyCounts(wallet);
    const walletInsufficient = toCents(walletTotal) < toCents(total);

    const walletAnalysis = useMemo(
      () => analyzeWalletForTarget(wallet, total),
      [wallet, total]
    );

    const handleTogglePiece = (pieceId: string) => {
      setSelectedOrder((prev) =>
        prev.includes(pieceId) ? prev.filter((id) => id !== pieceId) : [...prev, pieceId]
      );
      setFeedback(null);
    };

    const handleUndoMoney = () => {
      if (selectedOrder.length === 0) return;
      setSelectedOrder((prev) => prev.slice(0, -1));
      setFeedback(null);
    };

    const handleClearMoney = () => {
      setSelectedOrder([]);
      setFeedback(null);
    };

    const handleCheckPayment = () => {
      if (walletInsufficient) {
        setFeedback({
          message:
            'Τα χρήματα στο πορτοφόλι δεν φτάνουν για αυτή την αγορά. Γύρισε πίσω για να προσαρμόσεις το καλάθι ή το πορτοφόλι.',
          good: false,
        });
        return;
      }
      if (toCents(paid) === 0) {
        setFeedback({
          message: 'Διάλεξε πρώτα χρήματα από το πορτοφόλι σου.',
          good: false,
        });
        return;
      }
      if (toCents(paid) < toCents(total)) {
        setFeedback({
          message: `Έχεις επιλέξει ${formatEuro(paid)}. Δεν φτάνουν ακόμη για το κόστος των ${formatEuro(total)}. Πρόσθεσε κι άλλα χρήματα από το πορτοφόλι σου.`,
          good: false,
        });
        return;
      }
      if (
        walletOverpayMode === 'correct' &&
        walletAnalysis.minPayable !== null &&
        toCents(paid) > toCents(walletAnalysis.minPayable)
      ) {
        const redundant = findRedundantOverpayDenomination(counts, total);
        setFeedback({
          message:
            redundant !== null
              ? `Έδωσες παραπάνω χρήματα απ' όσα χρειάζονται. Μπορείς να αφαιρέσεις το ${formatEuro(redundant)} και πάλι φτάνουν!`
              : `Στο πορτοφόλι σου υπάρχει μικρότερο ποσό (${formatEuro(walletAnalysis.minPayable)}) που φτάνει για να πληρώσεις!`,
          good: false,
        });
        return;
      }
      onPaymentComplete(paid);
    };

    return (
      <section id="paymentStage" className="stage stage-focus-enter">
        <div className="surface-shadow mb-5 flex flex-col items-start justify-between gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="mb-1 text-[clamp(1.65rem,3.2vw,2.35rem)] font-black tracking-[-0.035em] [text-wrap:balance]"
            >
              3. Πλήρωσε στο ταμείο
            </h2>
            <p className="m-0 font-semibold text-[var(--muted)]">
              Διάλεξε χρήματα από το πορτοφόλι σου ώστε να φτάνουν για το κόστος της αγοράς.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToCalculation}
            aria-label="Επιστροφή στον υπολογισμό χωρίς να χαθεί η πρόοδος"
            className="min-h-[46px] w-full shrink-0 whitespace-nowrap rounded-xl border border-[var(--line)] bg-[#f8faff] px-4 py-2 text-[0.94rem] font-black text-[var(--brand-dark)] shadow-[0_2px_6px_rgba(38,49,88,0.05)] transition hover:border-[var(--brand)]/40 hover:bg-[var(--brand-soft)] sm:w-auto"
          >
            ← Πίσω στον υπολογισμό
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="surface-shadow focus-panel rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-6">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-[52px] w-[66px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-white p-1 shadow-[0_2px_6px_rgba(38,49,88,0.06)]">
                <img
                  src={walletImg}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain mix-blend-multiply"
                  draggable={false}
                />
              </div>
              <h3 className="m-0 text-[1.2rem] font-black">Το πορτοφόλι σου</h3>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 font-black">
              <span>
                Κόστος αγοράς:{' '}
                <strong className="text-[1.18em] tabular-nums text-[var(--brand-dark)]">
                  {formatEuro(total)}
                </strong>
              </span>
              <span className="text-[0.92rem] font-extrabold tabular-nums text-[var(--muted)]">
                Σύνολο στο πορτοφόλι: {formatEuro(walletTotal)}
              </span>
            </div>

            {walletInsufficient ? (
              <div className="mb-4 rounded-2xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4">
                <p className="mb-3 font-extrabold text-[var(--warn-text)]">
                  Το πορτοφόλι έχει {formatEuro(walletTotal)}, αλλά η αγορά κοστίζει {formatEuro(total)}.
                  Πήγαινε πίσω στις αγορές για να αφαιρέσεις προϊόντα ή πρόσθεσε χρήματα στο πορτοφόλι.
                </p>
                <button
                  type="button"
                  onClick={onBackToShop}
                  className="min-h-[46px] rounded-xl bg-[var(--brand)] px-4 py-2 font-black text-white transition hover:bg-[var(--brand-dark)]"
                >
                  ← Πίσω στις αγορές
                </button>
              </div>
            ) : (
              <div
                className="grid grid-cols-2 gap-3 sm:grid-cols-3"
                aria-label="Χρήματα στο πορτοφόλι"
              >
                {walletPieces.map((piece) => {
                  const isSelected = selectedSet.has(piece.id);
                  const speechLabel = getDenominationSpeechLabel(piece.denom);
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${speechLabel}${isSelected ? ' — επιλέχθηκε για πληρωμή' : ''}`}
                      onClick={() => handleTogglePiece(piece.id)}
                      className={`flex min-h-[185px] flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2.5 py-3.5 transition ${
                        isSelected
                          ? 'border-[var(--brand)] bg-[#eef2ff] shadow-[inset_0_0_0_1px_var(--brand-dark)]'
                          : 'border-[#dde2ef] bg-[#fbfdfc] hover:-translate-y-0.5 hover:border-[#aaa1f3] hover:bg-[#f4f1ff]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-center rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-inset ring-slate-200/70">
                        <EuroVisual value={piece.denom} />
                      </div>
                      <span className="text-[1.4rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                        {formatEuro(piece.denom)}
                      </span>
                      <small
                        className={`text-[0.88rem] font-extrabold ${
                          isSelected ? 'text-[var(--brand-dark)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {isSelected ? '✓ Επιλέχθηκε' : 'Πάτησε για πληρωμή'}
                      </small>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-5 rounded-xl bg-[#f3f5ff] px-4 py-3">
              Έχεις επιλέξει:{' '}
              <strong className="text-[1.35rem] font-black tabular-nums text-[var(--brand-dark)]">
                {formatEuro(paid)}
              </strong>
            </div>

            <p
              aria-live="polite"
              aria-atomic="true"
              className="my-3 rounded-lg border border-[#c9d3f8] bg-[#f2f4ff] px-3.5 py-2.5 text-[1.1rem] font-black tabular-nums text-[var(--brand-dark)]"
            >
              {history.length > 0
                ? `${history.map(formatEuro).join(' + ')} = ${formatEuro(paid)}`
                : 'Η πρόσθεση των χρημάτων θα εμφανιστεί εδώ.'}
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleUndoMoney}
                disabled={history.length === 0}
                className="min-h-[48px] rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ↶ Αναίρεση τελευταίου
              </button>
              <button
                type="button"
                onClick={handleClearMoney}
                className="min-h-[48px] rounded-xl border border-[var(--line)] bg-[#f0f2f8] px-4 py-2.5 font-black text-[var(--ink)] transition hover:bg-[#e5e8f0]"
              >
                Καθάρισε τα χρήματα
              </button>
            </div>

            <button
              type="button"
              onClick={handleCheckPayment}
              disabled={walletInsufficient}
              className="mt-3.5 min-h-[50px] w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              Πλήρωσα
            </button>

            <p
              aria-live="polite"
              className={`mt-3 min-h-[1.5em] font-extrabold ${
                feedback ? (feedback.good ? 'text-[var(--success)]' : 'text-[#c2410c]') : ''
              }`}
            >
              {feedback?.message ?? ''}
            </p>
          </div>

          <aside className="surface-shadow rounded-[20px] border border-[var(--line)] border-t-[5px] border-t-[var(--yellow)] bg-[var(--surface)] p-6 shadow-[0_18px_50px_rgba(38,49,88,0.09)]">
            <h3 className="mb-3 text-[1.15rem] font-black">🧾 Απόδειξη</h3>
            <p className="my-2 text-[var(--muted)]">Συνολικό κόστος:</p>
            <strong className="my-2 block text-[2.5rem] font-black tabular-nums text-[var(--brand-dark)]">
              {formatEuro(total)}
            </strong>
            <p className="m-0 text-[0.95rem] text-[var(--muted)]">
              Διάλεξε από το πορτοφόλι σου χρήματα που να καλύπτουν το κόστος.
            </p>
          </aside>
        </div>
      </section>
    );
  }
);
