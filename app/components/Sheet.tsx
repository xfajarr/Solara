import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

type SheetProps = { onClose: () => void; labelledBy: string; className?: string; locked?: boolean; children: ReactNode };

export function Sheet({ onClose, labelledBy, className, locked, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    }
  }, []);

  return (
    <dialog
      ref={ref}
      className={"menu " + (className || "")}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={(event) => { if (locked) event.preventDefault(); }}
      onClick={(event) => { if (event.target === event.currentTarget && !locked) onClose(); }}
    >
      {children}
    </dialog>
  );
}

export function SheetHead({ id, title, onClose }: { id: string; title: string; onClose?: () => void }) {
  return (
    <div className="menu__head">
      <h2 className="menu__title" id={id}>{title}</h2>
      {onClose && (
        <button className="icon-btn" type="button" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </div>
  );
}
