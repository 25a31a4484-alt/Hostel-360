import React, { useState } from 'react';
import { Building2, CheckCircle2, AlertCircle, X, Info } from 'lucide-react';

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  const styles =
    toast.type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-100'
      : toast.type === 'error'
      ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-100'
      : 'bg-slate-50 border-slate-200 text-slate-900 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100';

  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-md no-print">
      <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-sm ${styles}`}>
        <Icon className="w-5 h-5 shrink-0 mt-0.5" />
        <p className="text-sm font-medium leading-snug">{toast.message}</p>
        <button
          onClick={onClose}
          className="p-0.5 opacity-70 hover:opacity-100 transition-opacity shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#142B4A] to-[#1E3F6B] text-white/90 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 mb-2 text-[#14B8A6]" />
        {fallbackTitle && <span className="text-xs font-medium px-3 text-center">{fallbackTitle}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function StatusText({ status }: { status: string }) {
  const colorMap: Record<string, string> = {
    Active: 'text-emerald-700 dark:text-emerald-400',
    Paid: 'text-emerald-700 dark:text-emerald-400',
    Resolved: 'text-emerald-700 dark:text-emerald-400',
    Completed: 'text-emerald-700 dark:text-emerald-400',
    Approved: 'text-emerald-700 dark:text-emerald-400',
    Available: 'text-teal-700 dark:text-teal-400',
    Pending: 'text-amber-700 dark:text-amber-400',
    'Under Review': 'text-amber-700 dark:text-amber-400',
    'In Progress': 'text-sky-700 dark:text-sky-400',
    Transferred: 'text-slate-600 dark:text-slate-400',
    Full: 'text-rose-700 dark:text-rose-400',
    Overdue: 'text-rose-700 dark:text-rose-400',
    Escalated: 'text-rose-700 dark:text-rose-400',
    Rejected: 'text-rose-700 dark:text-rose-400',
    Inactive: 'text-slate-500 dark:text-slate-400',
    Maintenance: 'text-amber-700 dark:text-amber-400',
  };
  return (
    <span className={`font-medium whitespace-nowrap ${colorMap[status] || 'text-slate-700 dark:text-slate-300'}`}>
      {status}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string | number;
  subtext?: string;
}) {
  return (
    <div className="bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-[#142B4A] dark:text-white font-mono tabular-nums">
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>}
    </div>
  );
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
