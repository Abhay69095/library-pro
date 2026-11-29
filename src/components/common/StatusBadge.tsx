import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'availability' | 'transaction' | 'payment' | 'student';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, variant = 'transaction' }) => {
  const norm = status.toLowerCase();

  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200';
  let label = status;

  if (variant === 'availability') {
    if (norm === 'available') {
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/20';
      label = 'Available';
    } else if (norm === 'partially') {
      colorClasses = 'bg-blue-50 text-blue-700 border-blue-200 ring-1 ring-blue-500/20';
      label = 'Partially Available';
    } else if (norm === 'unavailable' || norm === 'issued') {
      colorClasses = 'bg-amber-50 text-amber-700 border-amber-200 ring-1 ring-amber-500/20';
      label = 'Out of Stock';
    }
  } else if (variant === 'transaction') {
    if (norm === 'issued') {
      colorClasses = 'bg-blue-50 text-blue-700 border-blue-200 ring-1 ring-blue-500/20';
      label = 'Currently Issued';
    } else if (norm === 'returned') {
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-500/20';
      label = 'Returned';
    } else if (norm === 'overdue') {
      colorClasses = 'bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/20';
      label = 'Overdue';
    }
  } else if (variant === 'payment') {
    if (norm === 'paid') {
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      label = 'Fine Paid';
    } else if (norm === 'unpaid') {
      colorClasses = 'bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-500/20 font-semibold';
      label = 'Fine Unpaid';
    } else if (norm === 'waived') {
      colorClasses = 'bg-purple-50 text-purple-700 border-purple-200';
      label = 'Fine Waived';
    } else {
      colorClasses = 'bg-slate-50 text-slate-500 border-slate-200';
      label = 'No Fine';
    }
  } else if (variant === 'student') {
    if (norm === 'active') {
      colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200';
      label = 'Active';
    } else {
      colorClasses = 'bg-slate-100 text-slate-500 border-slate-200';
      label = 'Inactive';
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${colorClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
};
