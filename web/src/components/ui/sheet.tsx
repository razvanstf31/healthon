"use client";

import { X } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";

/** Foaia de jos („De ce?”, „Surse”): <dialog> nativ, deci Escape, focus și cititorul de ecran vin de la platformă. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      // Atingerea fundalului închide foaia: fundalul e chiar elementul <dialog>.
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 rounded-full bg-line-strong/50" />
      <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-2">
        <h2 className="text-[22px] font-bold leading-tight">{title}</h2>
        {/* Discul vizibil are 32 px, ca la iOS; ținta de atingere rămâne 48. */}
        <button type="button" onClick={onClose} aria-label="Închide" className="group -mr-2 grid h-touch w-touch shrink-0 place-items-center">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-raised text-fg-muted transition-colors duration-100 group-active:bg-line">
            <X size={16} weight="bold" />
          </span>
        </button>
      </div>
      <div className="overflow-y-auto px-5 pb-8 pt-2">{children}</div>
    </dialog>
  );
}
