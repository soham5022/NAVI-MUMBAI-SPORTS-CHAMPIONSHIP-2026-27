import React from 'react';

interface LiveBadgeProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}

export const LiveBadge: React.FC<LiveBadgeProps> = ({
  size = 'md',
  className = '',
  label = 'LIVE',
}) => {
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1.5 font-black tracking-wider',
    md: 'text-xs px-2.5 py-1 gap-2 font-black tracking-widest',
    lg: 'text-sm px-3.5 py-1.5 gap-2.5 font-black tracking-widest',
  };

  const dotSizes = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
    lg: 'w-2.5 h-2.5',
  };

  return (
    <span
      className={`inline-flex items-center rounded bg-[#FB0102] text-white shadow-red-subtle uppercase italic font-condensed ${sizeClasses[size]} ${className}`}
    >
      <span className="relative flex">
        <span
          className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75`}
        />
        <span
          className={`relative inline-flex rounded-full bg-white ${dotSizes[size]}`}
        />
      </span>
      {label}
    </span>
  );
};
