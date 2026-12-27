import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b swiss-hairline">
      <div className="min-w-0">
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-[var(--ink-muted)] max-w-2xl">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{action}</div>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  meta,
  accent = false,
}: {
  label: string;
  value: string;
  meta?: string;
  accent?: boolean;
}) {
  return (
    <div className="neu-surface-sm rounded-xl p-5 flex flex-col justify-between min-h-[108px]">
      <div className="text-xs font-medium text-[var(--ink-muted)] tracking-wide">{label}</div>
      <div
        className={`mt-2 text-2xl font-semibold font-mono-num tracking-tight ${
          accent ? 'text-[var(--accent)]' : 'text-[var(--ink-primary)]'
        }`}
      >
        {value}
      </div>
      {meta && (
        <div className="mt-1.5 text-xs text-[var(--ink-muted)] font-mono-num truncate">{meta}</div>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 no-print"
      onClick={onClose}
    >
      <div
        className={`neu-surface rounded-2xl w-full ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        } max-h-[90vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b swiss-hairline">
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-[var(--ink-secondary)]">{label}</span>
      {children}
    </label>
  );
}

export function ConfirmDeleteButton({
  onConfirm,
  label = 'Удалить',
  confirmLabel = 'Точно?',
}: {
  onConfirm: () => void;
  label?: string;
  confirmLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          onConfirm();
          setArmed(false);
        } else {
          setArmed(true);
        }
      }}
      className={`text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
        armed
          ? 'bg-red-600 text-white'
          : 'text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400'
      }`}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

export function EmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="neu-surface-sm rounded-xl py-14 px-6 text-center">
      <p className="text-sm text-[var(--ink-muted)]">{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 swiss-btn-primary px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ProgressBar({ value, critical = false }: { value: number; critical?: boolean }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="w-full h-2 rounded-full neu-inset overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          critical
            ? 'bg-[var(--accent)]'
            : clamped >= 100
              ? 'bg-emerald-600 dark:bg-emerald-500'
              : 'bg-[var(--ink-primary)]'
        }`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
