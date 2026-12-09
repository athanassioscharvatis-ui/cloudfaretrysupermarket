import { useEffect, useRef } from 'react';

interface RestartModalProps {
  open: boolean;
  completed?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RestartModal({
  open,
  completed = false,
  onCancel,
  onConfirm,
}: RestartModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="restartTitle"
      className="m-auto w-[min(27.5rem,calc(100%-2rem))] rounded-[1.125rem] border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-[0_18px_50px_rgba(38,49,88,0.18)] backdrop:bg-slate-900/55"
    >
      <h2 id="restartTitle" className="mb-2 text-[1.45rem] font-black">
        Νέα αγορά;
      </h2>
      <p className="mb-6 text-[1rem] text-[var(--muted)]">
        {completed
          ? 'Θέλεις να ξεκινήσεις μια νέα αγορά από την αρχή;'
          : 'Η πρόοδός σου θα χαθεί. Θέλεις να ξεκινήσεις από την αρχή;'}
      </p>
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[2.875rem] rounded-xl bg-[#f0f2f8] px-5 py-2.5 text-[0.95rem] font-black text-[var(--ink)] transition hover:bg-[#e5e8f0]"
        >
          {completed ? 'Όχι, μείνε εδώ' : 'Όχι, συνέχισε'}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[2.875rem] rounded-xl bg-[var(--brand)] px-5 py-2.5 text-[0.95rem] font-black text-white shadow-[0_7px_15px_rgba(66,99,235,0.2)] transition hover:bg-[var(--brand-dark)]"
        >
          Ναι, νέα αγορά
        </button>
      </div>
    </dialog>
  );
}
