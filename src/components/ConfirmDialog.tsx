import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export interface ConfirmOptions {
  title?: string;
  message: string;
  itemName?: string;
  note?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type ConfirmFn = (options: ConfirmOptions | string) => Promise<boolean>;

const ConfirmDialogContext = createContext<ConfirmFn | null>(null);

export const useConfirm = (): ConfirmFn => {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    // Graceful fallback if ever rendered outside provider
    return async () => false;
  }
  return ctx;
};

export const ConfirmDialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    const normalized: ConfirmOptions =
      typeof options === 'string'
        ? { message: options }
        : options;

    return new Promise<boolean>((resolve) => {
      setPending((prev) => {
        // Safely cancel any previously queued dialog before opening a new one
        if (prev) prev.resolve(false);
        return {
          ...normalized,
          resolve
        };
      });
    });
  }, []);

  const handleClose = useCallback((result: boolean) => {
    setPending((prev) => {
      if (prev) prev.resolve(result);
      return null;
    });
  }, []);

  useEffect(() => {
    if (!pending) return;

    // Focus Cancel button by default so accidental Enter never deletes data
    const focusTimer = window.setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pending, handleClose]);

  const variant = pending?.variant || 'danger';
  const isWarning = variant === 'warning';

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}

      {pending && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
          className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => handleClose(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className={`px-5 py-4 flex items-start justify-between gap-3 border-b ${
                isWarning
                  ? 'bg-amber-50 border-amber-200/80'
                  : 'bg-red-50 border-red-200/80'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                    isWarning
                      ? 'bg-amber-500 text-white'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  {isWarning ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3
                    id="confirm-dialog-title"
                    className={`text-sm sm:text-base font-extrabold leading-snug ${
                      isWarning ? 'text-amber-950' : 'text-red-950'
                    }`}
                  >
                    {pending.title || (isWarning ? 'Konfirmasi Tindakan' : 'Yakin Ingin Menghapus Data?')}
                  </h3>
                  <p
                    className={`text-[11px] font-medium mt-0.5 ${
                      isWarning ? 'text-amber-800/80' : 'text-red-800/80'
                    }`}
                  >
                    Mohon periksa kembali sebelum melanjutkan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleClose(false)}
                aria-label="Tutup peringatan"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-3">
              <p
                id="confirm-dialog-desc"
                className="text-sm text-slate-700 leading-relaxed"
              >
                {pending.message}
              </p>

              {pending.itemName && (
                <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 break-words">
                  {pending.itemName}
                </div>
              )}

              <div
                className={`px-3 py-2 rounded-lg text-[11px] font-medium border flex items-start gap-2 ${
                  isWarning
                    ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-900'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {pending.note ||
                    (isWarning
                      ? 'Perubahan ini akan menimpa data yang ada saat ini. Pastikan Anda benar-benar yakin.'
                      : 'Tindakan ini dapat menghilangkan data dari tampilan dan database. Pastikan Anda benar-benar yakin.')}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-xs transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                {pending.cancelLabel || 'Tidak, Batal'}
              </button>
              <button
                type="button"
                onClick={() => handleClose(true)}
                className={`px-4 py-2 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer active:scale-95 focus:outline-none focus:ring-2 ${
                  isWarning
                    ? 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-400'
                    : 'bg-red-600 hover:bg-red-700 focus:ring-red-400'
                }`}
              >
                {isWarning ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{pending.confirmLabel || 'Ya, Hapus'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmDialogContext.Provider>
  );
};
