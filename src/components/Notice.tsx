import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface NoticeProps {
  variant: 'error' | 'success' | 'info';
  message: string;
}

export function Notice({ variant, message }: NoticeProps) {
  const styles =
    variant === 'error'
      ? 'border-[#4d2222] bg-[#221111] text-[#ff9494]'
      : variant === 'success'
        ? 'border-[#1d4832] bg-[#0e2016] text-[#5ce09e]'
        : 'border-[#2c2c36] bg-[#141418] text-[#e4e4ec]';

  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] leading-snug ${styles}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
      <span>{message}</span>
    </div>
  );
}
