import { createPortal } from 'react-dom';
import { CheckCircle2, CircleAlert, Flame, Info, Sparkles, Trophy, X } from 'lucide-react';
import type { Toast, ToastKind } from '../hooks/useGame';

const ICONS: Record<ToastKind, typeof Sparkles> = {
  reward: Sparkles,
  badge: Trophy,
  quest: CheckCircle2,
  streak: Flame,
  error: CircleAlert,
  info: Info,
};

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.kind] ?? Info;
        return (
          <div key={toast.id} className={`toast toast-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
            <span className="toast-icon">
              <Icon size={18} />
            </span>
            <div className="toast-copy">
              <strong>{toast.title}</strong>
              {toast.detail && <span>{toast.detail}</span>}
            </div>
            <button type="button" className="toast-close" onClick={() => onDismiss(toast.id)} aria-label="Dismiss message">
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
