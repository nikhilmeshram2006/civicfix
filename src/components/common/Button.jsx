import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#16865C] text-white hover:bg-[#126E4B] focus-visible:ring-[#16865C]/40 shadow-xs',
  secondary:
    'bg-[#E8EDF4] text-[#172033] hover:bg-[#dce3ee] focus-visible:ring-[#172033]/20',
  outline:
    'bg-white text-[#172033] border border-slate-200 hover:bg-slate-50 focus-visible:ring-[#172033]/20',
  ghost:
    'bg-transparent text-[#172033] hover:bg-slate-100 focus-visible:ring-[#172033]/20',
  danger:
    'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500/30',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-sm rounded-xl',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-12 px-6 text-base rounded-2xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
