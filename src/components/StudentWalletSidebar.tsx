import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DENOMINATIONS,
  formatEuro,
  getDenominationSpeechLabel,
  sumMoneyCounts,
} from '../data/products';
import type { Denomination, WalletCounts } from '../types/supermarket';
import { EuroVisual } from './EuroVisual';
import walletImg from '../assets/images/real_leather_wallet_1796287542052.jpg';

interface StudentWalletSidebarProps {
  wallet: WalletCounts;
  showTotal: boolean;
  subtitle?: string;
  allUsedForPayment?: boolean;
  canQuickEdit?: boolean;
  sticky?: boolean;
  compactMaxHeight?: boolean;
  onAdjustWallet?: (denom: Denomination, delta: number) => void;
  onClearWallet?: () => void;
}

export function StudentWalletSidebar({
  wallet,
  showTotal,
  subtitle,
  allUsedForPayment = false,
  canQuickEdit = false,
  sticky = true,
  compactMaxHeight = false,
  onAdjustWallet,
  onClearWallet,
}: StudentWalletSidebarProps) {
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const quickDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!canQuickEdit) {
      setQuickAddOpen(false);
    }
  }, [canQuickEdit]);

  useEffect(() => {
    const dialog = quickDialogRef.current;
    if (!dialog) return;

    if (quickAddOpen && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (!quickAddOpen && dialog.open) {
      dialog.close();
    }
  }, [quickAddOpen]);

  const pieces = useMemo<Array<{ id: string; denom: Denomination }>>(() => {
    const list: Array<{ id: string; denom: Denomination }> = [];
    for (const denom of DENOMINATIONS) {
      const count = wallet[denom] || 0;
      for (let i = 0; i < count; i++) {
        list.push({ id: `${denom}-${i}`, denom });
      }
    }
    return list;
  }, [wallet]);

  const walletTotal = sumMoneyCounts(wallet);
  const quickEditAvailable = canQuickEdit && typeof onAdjustWallet === 'function';

  return (
    <>
      <aside
        aria-label="Το πορτοφόλι του μαθητή"
        className={`@container surface-shadow min-w-0 rounded-[1.25rem] border border-[var(--line)] border-t-[5px] border-t-[var(--brand)] bg-[var(--surface)] p-4 shadow-[0_10px_28px_rgba(38,49,88,0.06)] ${
          sticky ? 'lg:sticky lg:top-5' : ''
        }`}
      >
        <div className="mb-3 flex flex-col items-center gap-2 border-b border-dashed border-[#cbd5e1] pb-3 text-center">
          <div className="flex h-[7.25rem] w-full items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-white p-2 shadow-[0_2px_8px_rgba(38,49,88,0.05)]">
            <img
              src={walletImg}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain mix-blend-multiply"
              draggable={false}
            />
          </div>
          <div className="flex w-full items-center justify-center gap-2">
            <h3 className="m-0 text-[1.1rem] font-black leading-tight text-[var(--ink)]">
              Το πορτοφόλι μου
            </h3>
            {quickEditAvailable && (
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={quickAddOpen}
                aria-label="Προσθήκη χρημάτων στο πορτοφόλι (εκπαιδευτικός)"
                title="Προσθήκη χρημάτων (Εκπαιδευτικός)"
                onClick={() => setQuickAddOpen(true)}
                className="flex h-[2.125rem] w-[2.125rem] shrink-0 items-center justify-center rounded-xl border border-[#c9d3f8] bg-[#f4f7ff] text-[1.05rem] font-black text-[var(--brand-dark)] transition hover:bg-[#dce2ff]"
              >
                ＋
              </button>
            )}
          </div>
          {subtitle && (
            <p className="m-0 text-[0.82rem] font-extrabold text-[var(--muted)]">{subtitle}</p>
          )}
        </div>

        {showTotal && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[var(--brand-soft)] px-3 py-2">
            <span className="text-[0.86rem] font-extrabold text-[var(--muted)]">Σύνολο:</span>
            <strong className="text-[1.18rem] font-black tabular-nums text-[var(--brand-dark)]">
              {formatEuro(walletTotal)}
            </strong>
          </div>
        )}

        {pieces.length === 0 ? (
          allUsedForPayment ? (
            <div className="rounded-xl border border-[#c9d3f8] bg-[#f4f7ff] px-3 py-3 text-center">
              <p className="m-0 text-[0.88rem] font-extrabold text-[var(--brand-dark)]">
                Έχεις διαλέξει όλα τα χρήματα από το πορτοφόλι.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-3 py-3 text-center">
              <p className="m-0 text-[0.88rem] font-extrabold text-[var(--warn-text)]">
                Το πορτοφόλι είναι άδειο.
              </p>
              {quickEditAvailable ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setQuickAddOpen(true)}
                  className="mt-2.5 inline-flex min-h-[2.5rem] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--brand)]/35 bg-white px-3 py-2 text-[0.86rem] font-black text-[var(--brand-dark)] transition hover:bg-[#f4f7ff]"
                >
                  ＋ Προσθήκη χρημάτων
                </button>
              ) : (
                <p className="mt-1 mb-0 text-[0.8rem] font-semibold text-[var(--muted)]">
                  Πρόσθεσε χρήματα από τις «Ρυθμίσεις εκπαιδευτικού».
                </p>
              )}
            </div>
          )
        ) : (
          <div
            className={`grid grid-cols-2 gap-2 overflow-y-auto pr-0.5 ${
              compactMaxHeight ? 'max-h-[38vh]' : 'max-h-[60vh]'
            }`}
            aria-label="Εικόνες χρημάτων στο πορτοφόλι"
          >
            {pieces.map((piece) => (
              <div
                key={piece.id}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#dde2ef] bg-[#fbfdfc] px-2 py-2"
              >
                <EuroVisual value={piece.denom} size="compact" />
                <span className="text-[0.95rem] font-black leading-none tabular-nums text-[var(--brand-dark)]">
                  {formatEuro(piece.denom)}
                </span>
              </div>
            ))}
          </div>
        )}
      </aside>

      {quickEditAvailable && (
        <dialog
          ref={quickDialogRef}
          onCancel={(e) => {
            e.preventDefault();
            setQuickAddOpen(false);
          }}
          onClick={(e) => {
            if (e.target === quickDialogRef.current) {
              setQuickAddOpen(false);
            }
          }}
          aria-labelledby="quickWalletTitle"
          className="m-auto max-h-[90vh] supports-[height:90dvh]:max-h-[90dvh] w-[min(58rem,calc(100%-1rem))] sm:w-[min(58rem,calc(100%-1.5rem))] overflow-hidden overscroll-contain rounded-[1.25rem] sm:rounded-[1.5rem] border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] shadow-[0_24px_70px_rgba(15,23,42,0.25)] backdrop:bg-slate-900/50 backdrop:backdrop-blur-[2px]"
        >
          <div className="flex max-h-[90vh] supports-[height:90dvh]:max-h-[90dvh] min-h-0 flex-col overflow-hidden">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[#f8faff] px-4 py-3.5 sm:px-7 sm:py-5">
              <div className="min-w-0">
                <h2
                  id="quickWalletTitle"
                  className="m-0 text-[1.3rem] font-black tracking-[-0.02em] text-[var(--ink)] sm:text-[1.45rem]"
                >
                  👛 Προσθήκη χρημάτων στο πορτοφόλι
                </h2>
                <p className="mt-1 mb-0 text-[0.95rem] font-semibold text-[var(--muted)]">
                  Επιλέξτε τα κέρματα και χαρτονομίσματα που θα έχει ο μαθητής.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-xl bg-[var(--brand-soft)] px-4 py-2 text-[1.08rem] font-black tabular-nums text-[var(--brand-dark)]">
                  Σύνολο: {formatEuro(walletTotal)}
                </span>
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(false)}
                  aria-label="Κλείσιμο παραθύρου προσθήκης χρημάτων"
                  className="min-h-[2.75rem] shrink-0 rounded-xl border border-[var(--line)] bg-white px-4 py-2 text-[0.95rem] font-black text-[var(--ink)] transition hover:bg-[#eef1f8]"
                >
                  ✕ Κλείσιμο
                </button>
              </div>
            </div>

            <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 py-4 sm:px-7 sm:py-6">
              <div className="grid grid-cols-2 gap-3.5 @min-[34rem]:grid-cols-3 @min-[50rem]:grid-cols-5">
                {DENOMINATIONS.map((denom) => {
                  const count = wallet[denom] || 0;
                  const isCent = denom < 1;
                  const speechLabel = getDenominationSpeechLabel(denom);
                  return (
                    <div
                      key={denom}
                      className={`flex flex-col items-center gap-2 rounded-2xl border p-3.5 transition ${
                        count > 0
                          ? 'border-[var(--brand)] bg-[#fafbff] ring-1 ring-[var(--brand)]/20'
                          : isCent
                            ? 'border-[#eab308]/60 bg-[#fefce8]/30'
                            : 'border-[var(--line)] bg-white'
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
                          onClick={() => onAdjustWallet(denom, -1)}
                          className="min-h-[2.75rem] min-w-[2.75rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.15rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          −
                        </button>
                        <span className="min-w-[1.625rem] text-center text-[1.1rem] font-black tabular-nums">
                          {count}
                        </span>
                        <button
                          type="button"
                          disabled={count >= 20}
                          aria-label={`Αύξηση ${speechLabel} στο πορτοφόλι`}
                          onClick={() => onAdjustWallet(denom, 1)}
                          className="min-h-[2.75rem] min-w-[2.75rem] rounded-xl border border-[#cbd5e1] bg-[#f2f4ff] text-[1.15rem] font-black text-[var(--brand-dark)] transition hover:bg-[#e1e6ff] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          ＋
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] bg-[#f8faff] px-5 py-4 sm:px-7">
              <div>
                {onClearWallet && (
                  <button
                    type="button"
                    disabled={walletTotal === 0}
                    onClick={onClearWallet}
                    className="min-h-[2.875rem] rounded-xl border border-[var(--line)] bg-white px-5 py-2 text-[0.95rem] font-extrabold text-[var(--ink)] transition hover:border-[var(--warn-border)] hover:bg-[var(--warn-bg)] hover:text-[var(--warn-text)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Άδειασμα
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setQuickAddOpen(false)}
                className="min-h-[2.875rem] rounded-xl bg-[var(--brand)] px-6 py-2 text-[0.98rem] font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
              >
                ✓ Έτοιμο
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
