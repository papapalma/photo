import React from 'react';

type Props = {
  size?: number; // px
  label?: string;
  className?: string;
};

export function Spinner({ size = 20, label, className = '' }: Props) {
  const s = `${size}px`;
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg
        className="animate-spin"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.1" strokeWidth="4" />
        <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </svg>
      {label ? <span className="text-sm text-gray-600">{label}</span> : null}
    </div>
  );
}

export default Spinner;
