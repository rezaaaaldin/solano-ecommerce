"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  variant?: "center" | "drawer";
  dark?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Accessible native <dialog> implementing modern-web-guidance (dialog + light-dismiss-a-dialog):
 * - Opens via showModal() for top-layer focus containment & native Esc dismissal
 * - Uses closedby="any" with pointerdown/pointerup coordinate fallback for browsers lacking closedBy
 * - Resets dialog.returnValue on close; no redundant role="dialog" / aria-modal or body overflow locking
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  variant = "center",
  dark = false,
  maxWidthClass = "max-w-lg",
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Light-dismiss coordinate fallback for browsers without HTMLDialogElement.prototype.closedBy
    let cleanupFallback: (() => void) | undefined;
    if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const drawerClasses =
    "m-0 ml-auto h-dvh max-h-dvh w-full max-w-md rounded-none sm:rounded-l-2xl p-0 border-l";
  const centerClasses = `m-auto w-[calc(100%-2rem)] ${maxWidthClass} max-h-[90dvh] rounded-2xl p-0 border`;
  const themeClasses = dark
    ? "bg-[#15161A] text-zinc-100 border-white/10"
    : "bg-white text-[#141416] border-zinc-200";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className={`${variant === "drawer" ? drawerClasses : centerClasses} ${themeClasses} shadow-2xl open:flex flex-col overflow-hidden`}
    >
      <div
        className={`flex items-start justify-between gap-4 px-6 py-4 border-b shrink-0 ${
          dark ? "border-white/10" : "border-zinc-100"
        }`}
      >
        <div>
          <h1 id={titleId} className="text-base font-semibold tracking-tight">
            {title}
          </h1>
          {subtitle ? (
            <p className={`text-xs mt-0.5 ${dark ? "text-zinc-400" : "text-zinc-500"}`}>{subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Tutup dialog"
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
            dark
              ? "text-zinc-400 hover:bg-white/10 hover:text-white"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </dialog>
  );
}
