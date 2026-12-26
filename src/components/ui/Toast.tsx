import { useEffect, useRef } from 'react';
import type { ToastItem } from '../../types/models';
import { Icon } from './Icon';

interface ToastRegionProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  const pausedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const timers = toasts.map((t) =>
      window.setTimeout(() => {
        if (!pausedRef.current.has(t.id)) {
          onDismiss(t.id);
        }
      }, t.tone === 'failed' ? 8000 : 4500),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts, onDismiss]);

  return (
    <>
      <p className="visually-hidden">Screen reader status notifications</p>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {toasts.length > 0 ? toasts[toasts.length - 1].message : ''}
      </div>
      {toasts.length > 0 && (
        <div role="region" aria-label="Notifications" className="toast-region">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`toast-item ${t.tone === 'failed' ? 'toast-item--failed' : ''}`}
              onFocus={() => pausedRef.current.add(t.id)}
              onBlur={() => pausedRef.current.delete(t.id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Icon name={t.tone === 'failed' ? 'alert' : 'check'} size={15} />
                <span>{t.message}</span>
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                style={{ width: 24, minHeight: 24 }}
                aria-label={`Dismiss notification: ${t.message}`}
                onClick={() => onDismiss(t.id)}
              >
                <Icon name="close" size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
