import { forwardRef, useEffect, useMemo, useState, type DragEvent } from 'react';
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
  onSelectedCountsChange?: (counts: WalletCounts) => void;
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
      showWalletTotal = false,
      onSelectedCountsChange,
      onBackToCalculation,
      onBackToShop,
      onPaymentComplete,
    },
    headingRef
  ) {
    const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
    const [draggedPieceId, setDraggedPieceId] = useState<string | null>(null);
    const [isDragOverTray, setIsDragOverTray] = useState(false);
    const [layoutMode, setLayoutMode] = useState<ArithmeticLayoutMode>('horizontal');
    const [sumInput, setSumInput] = useState('');
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);
    const [confirmedInsufficient, setConfirmedInsufficient] = useState(false);

    useEffect(() => {
      setSelectedOrder([]);
      setDraggedPieceId(null);
      setIsDragOverTray(false);
      setSumInput('');
      setFeedback(null);
      setConfirmedInsufficient(false);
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

    const walletAnalysis = useMemo(
      () => analyzeWalletForTarget(wallet, total),
      [wallet, total]
    );

    const addPieceToPayment = (pieceId: string) => {
      if (!(pieceId in pieceById)) return;
      setSelectedOrder((prev) => (prev.includes(pieceId) ? prev : [...prev, pieceId]));
      setSumInput('');
      setFeedback(null);
      setConfirmedInsufficient(false);
    };

    const removePieceFromPayment = (pieceId: string) => {
      setSelectedOrder((prev) => prev.filter((id) => id !== pieceId));
      setSumInput('');
      setFeedback(null);
      setConfirmedInsufficient(false);
    };

    const handleUndoMoney = () => {
      if (selectedOrder.length === 0) return;
      setSelectedOrder((prev) => prev.slice(0, -1));
      setSumInput('');
      setFeedback(null);
      setConfirmedInsufficient(false);
    };

    const handleClearMoney = () => {
      setSelectedOrder([]);
      setSumInput('');
      setFeedback(null);
      setConfirmedInsufficient(false);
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

    const handleNotEnoughMoney = () => {
      if (walletInsufficient) {
        setConfirmedInsufficient(true);
        setFeedback({
          message:
            'Πολύ σωστά το κατάλαβες! Τα χρήματα στο πορτοφόλι δεν φτάνουν για αυτή την αγορά. Γύρισε πίσω στις αγορές για να αφαιρέσεις κάποιο προϊόν.',
          good: true,
        });
      } else {
        setConfirmedInsufficient(false);
        setFeedback({
          message:
            'Έχεις αρκετά χρήματα στο πορτοφόλι σου! Κοίτα ξανά τα κέρματα και τα χαρτονομίσματα που έχεις.',
          good: false,
        });
      }
    };

    const handleCheckPayment = () => {
      if (toCents(paid) === 0) {
        setFeedback({
          message:
            walletPieces.length === 0
              ? 'Το πορτοφόλι σου δεν έχει χρήματα. Πάτησε «Δεν μου φτάνουν τα χρήματα» για να γυρίσεις πίσω.'
              : 'Σύρε ή πάτησε πρώτα χρήματα από το πορτοφόλι σου στα κουτάκια πληρωμής.',
          good: false,
        });
        return;
      }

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
            history.length > 1
              ? 'Το άθροισμα των χρημάτων που διάλεξες δεν είναι σωστό. Πρόσθεσε ξανά τα ποσά.'
              : 'Το ποσό που έγραψες δεν ταιριάζει με το νόμισμα ή χαρτονόμισμα που διάλεξες.',
          good: false,
        });
        return;
      }

      if (toCents(paid) < toCents(total)) {
        if (walletInsufficient && toCents(paid) === toCents(walletTotal)) {
          setFeedback({
            message:
              'Διάλεξες όλα τα χρήματα που έχεις και πάλι δεν φτάνουν για το κόστος. Πάτησε «Δεν μου φτάνουν τα χρήματα».',
            good: false,
          });
        } else {
          setFeedback({
            message: `Έχεις επιλέξει ${formatEuro(paid)}. Δεν φτάνουν ακόμη για το κόστος των ${formatEuro(total)}. Πρόσθεσε κι άλλα χρήματα από το πορτοφόλι σου.`,
            good: false,
          });
        }
        return;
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
              Σύρε ή πάτησε χρήματα από το πορτοφόλι σου για να τα βάλεις στα κουτάκια πληρωμής.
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

        <div className="surface-shadow mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--line)] border-t-[5px] border-t-[var(--yellow)] bg-[var(--surface)] px-5 py-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] sm:px-6">
          <div>
            <h3 className="m-0 text-[1.1rem] font-black text-[var(--ink)]">
              🧾 Ταμείο · Κόστος αγοράς
            </h3>
            <p className="mt-0.5 mb-0 text-[0.9rem] font-semibold text-[var(--muted)]">
              Βάλε από το πορτοφόλι σου χρήματα που να καλύπτουν αυτό το ποσό.
            </p>
          </div>
          <strong className="rounded-xl bg-[var(--warn-bg)] px-4 py-2 text-[2rem] font-black leading-none tabular-nums text-[var(--brand-dark)] ring-1 ring-[var(--warn-border)]">
            {formatEuro(total)}
          </strong>
        </div>

        <div className="surface-shadow focus-panel rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[0_18px_50px_rgba(38,49,88,0.09)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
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
            {showWalletTotal && (
              <span className="rounded-xl bg-[var(--brand-soft)] px-3.5 py-1.5 text-[0.95rem] font-black tabular-nums text-[var(--brand-dark)]">
                Σύνολο στο πορτοφόλι: {formatEuro(walletTotal)}
              </span>
            )}
          </div>

          {walletPieces.length === 0 ? (
            <div className="mb-4 rounded-2xl border border-[var(--warn-border)] bg-[var(--warn-bg)] p-4">
              <p className="m-0 font-extrabold text-[var(--warn-text)]">
                Το πορτοφόλι είναι άδειο. Πρόσθεσε χρήματα από τις Ρυθμίσεις εκπαιδευτικού ή γύρισε πίσω στις αγορές.
              </p>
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
                    className={`flex min-h-[185px] flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2.5 py-3.5 transition ${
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
                      className={`text-[0.88rem] font-extrabold ${
                        isSelected ? 'text-[var(--success)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {isSelected ? '✓ Στα κουτάκια' : 'Σύρε ή πάτησε'}
                    </small>
                  </button>
                );
              })}
            </div>
          )}

          {walletPieces.length > 0 && (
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
                  className="inline-flex rounded-xl border border-[var(--line)] bg-[#f3f5fc] p-1"
                >
                  <button
                    type="button"
                    aria-pressed={layoutMode === 'horizontal'}
                    onClick={() => setLayoutMode('horizontal')}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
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
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-[0.84rem] font-black transition ${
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
                          className="flex min-h-[76px] min-w-[116px] flex-col items-center justify-center gap-1 rounded-xl border-2 border-[var(--brand)] bg-white px-2.5 py-2 text-[var(--brand-dark)] transition hover:bg-[#eef2ff]"
                        >
                          <div className="w-[84px]">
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
                          className={`flex min-h-[76px] min-w-[144px] items-center justify-center rounded-xl border-2 border-dashed px-3.5 py-2 text-center text-[0.92rem] font-extrabold transition ${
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

                    {selectedEntries.length > 0 && (
                      <>
                        <span
                          className="text-[1.6rem] font-black text-[var(--ink)]"
                          aria-hidden="true"
                        >
                          =
                        </span>
                        <div className="flex items-center gap-2">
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
                            className="min-h-[68px] w-[112px] rounded-xl border-2 border-[var(--brand)] bg-white px-3 py-2 text-center text-[1.4rem] font-black tabular-nums text-[var(--brand-dark)]"
                          />
                          <span className="text-[1.4rem] font-black text-[var(--ink)]">€</span>
                        </div>
                      </>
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
                </div>
              )}
            </div>
          )}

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

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCheckPayment}
              disabled={walletPieces.length === 0}
              className="min-h-[50px] w-full rounded-xl bg-[var(--brand)] px-4 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
            >
              Πλήρωσα
            </button>
            <button
              type="button"
              onClick={handleNotEnoughMoney}
              className="min-h-[50px] w-full rounded-xl border-2 border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-2.5 font-black text-[var(--warn-text)] transition hover:bg-[#ffedd5]"
            >
              Δεν μου φτάνουν τα χρήματα
            </button>
          </div>

          {confirmedInsufficient && (
            <button
              type="button"
              onClick={onBackToShop}
              className="mt-3 min-h-[48px] w-full rounded-xl bg-[var(--success)] px-4 py-2.5 font-black text-white shadow-[0_7px_15px_rgba(21,128,61,0.2)] transition hover:bg-[#166534]"
            >
              ← Πίσω στις αγορές για αλλαγή καλαθιού
            </button>
          )}

          <div
            aria-live="polite"
            className={`mt-3 flex min-h-[1.5em] items-center justify-between gap-2 font-extrabold ${
              feedback ? (feedback.good ? 'text-[var(--success)]' : 'text-[#c2410c]') : ''
            }`}
          >
            <span>{feedback?.message ?? ''}</span>
            {feedback?.message && <SpeakButton text={feedback.message} />}
          </div>
        </div>
      </section>
    );
  }
);
