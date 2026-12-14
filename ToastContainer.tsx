import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E] shrink-0 mt-0.5" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-[#B43C3C] dark:text-[#E57373] shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 text-[#D96B43] shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] px-4 py-3 shadow-lg transition-all"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] leading-snug">
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
