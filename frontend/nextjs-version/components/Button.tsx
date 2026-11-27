'use client';

import React from 'react';
import { OrbitLoader } from './OrbitLoader';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const SIZE_CLASSES = {
  sm: 'px-4 py-1.5 text-xs min-h-[36px]',
  md: 'px-5 py-2.5 text-sm min-h-[42px]',
  lg: 'px-6 py-3 text-sm min-h-[46px]',
};

export const PrimaryButton: React.FC<ButtonProps> = ({
  loading = false,
  fullWidth = false,
  size = 'md',
  className = '',
  disabled,
  children,
  ...rest
}) => {
  return (
    <button
      disabled={disabled || loading}
      className={`font-sans-ui inline-flex items-center justify-center gap-2 font-medium tracking-[0.01em] rounded-lg bg-[#FF8A00] hover:bg-[#FF6A2A] hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(255,138,0,0.32)] active:translate-y-0 active:scale-[0.985] text-white transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none ${
        SIZE_CLASSES[size]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <OrbitLoader size="sm" tone="white" />}
      {children}
    </button>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  loading = false,
  fullWidth = false,
  size = 'md',
  className = '',
  disabled,
  children,
  ...rest
}) => {
  return (
    <button
      disabled={disabled || loading}
      className={`font-sans-ui inline-flex items-center justify-center gap-2 font-medium tracking-[0.01em] rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] hover:bg-[#F8F6F0] dark:hover:bg-[#1E222A] hover:border-[#FF8A00]/45 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] text-[#171717] dark:text-[#F8F6F0] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${
        SIZE_CLASSES[size]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <OrbitLoader size="sm" tone="orange" />}
      {children}
    </button>
  );
};

export const DarkButton: React.FC<ButtonProps> = ({
  loading = false,
  fullWidth = false,
  size = 'md',
  className = '',
  disabled,
  children,
  ...rest
}) => {
  return (
    <button
      disabled={disabled || loading}
      className={`font-sans-ui inline-flex items-center justify-center gap-2 font-medium tracking-[0.01em] rounded-lg bg-[#0B0D10] dark:bg-[#F8F6F0] hover:bg-[#15181D] dark:hover:bg-white hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985] text-white dark:text-[#171717] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        SIZE_CLASSES[size]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <OrbitLoader size="sm" tone="orange" />}
      {children}
    </button>
  );
};
