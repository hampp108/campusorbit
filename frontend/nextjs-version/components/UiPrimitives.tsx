'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_EASE } from './MotionPrimitives';
import { OrbitLoader } from './OrbitLoader';

export const LoadingSpinner: React.FC<{ label?: string; size?: 'sm' | 'md' | 'lg' }> = ({
  label,
  size = 'md',
}) => {
  return <OrbitLoader size={size} label={label} />;
};

export const SkeletonLoader: React.FC<{ rows?: number; className?: string }> = ({
  rows = 3,
  className = '',
}) => {
  return (
    <div className={`space-y-3 ${className}`} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-11 w-full rounded-lg bg-[#E7E7E2]/70 dark:bg-[#232730] animate-pulse"
        />
      ))}
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: MOTION_EASE }}
      className="flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-[#E6E2D8] dark:border-[#242933] rounded-xl bg-white dark:bg-[#15181D]"
    >
      <div className="w-11 h-11 rounded-lg bg-[#F8F6F0] dark:bg-[#1C2029] flex items-center justify-center mb-3 text-[#6B7280] dark:text-[#9CA3AF]">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F8F6F0] mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-md mb-5 leading-relaxed">
        {description}
      </p>
      {action}
    </motion.div>
  );
};

export const SearchBar: React.FC<{
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}> = ({ value, onChange, placeholder = 'Search...', className = '', ariaLabel = 'Search' }) => {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search
        className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3.5 pointer-events-none"
        aria-hidden="true"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full min-h-[42px] pl-10 pr-9 py-2 text-sm rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] text-[#171717] dark:text-[#F8F6F0] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.12)] focus:outline-none transition-all duration-150"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 text-[#6B7280] hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: React.ReactNode;
  variant?: 'default' | 'darkGlass';
}

export const FormInput: React.FC<FormInputProps> = ({
  label,
  error,
  hint,
  rightSlot,
  id,
  variant = 'default',
  className = '',
  ...rest
}) => {
  const inputId = id || label.toLowerCase().replace(/\s+/g, '-');
  const isDarkGlass = variant === 'darkGlass';

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className={`block text-[13px] font-medium tracking-[0.01em] ${
          isDarkGlass ? 'text-[#E5E7EB]' : 'text-[#171717] dark:text-[#F8F6F0]'
        }`}
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          className={`w-full min-h-[44px] px-3.5 py-2 text-sm rounded-lg border transition-all duration-150 focus:outline-none ${
            isDarkGlass
              ? `bg-[#0B0D10]/70 text-white placeholder:text-[#8E96A4] ${
                  error
                    ? 'border-[#E94F4F] focus:border-[#E94F4F] focus:shadow-[0_0_0_3px_rgba(233,79,79,0.16)]'
                    : 'border-white/12 hover:border-white/22 focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.16)]'
                }`
              : `bg-white dark:bg-[#15181D] text-[#171717] dark:text-[#F8F6F0] placeholder:text-[#6B7280] dark:placeholder:text-[#9CA3AF] ${
                  error
                    ? 'border-[#E94F4F] focus:border-[#E94F4F] focus:shadow-[0_0_0_3px_rgba(233,79,79,0.14)]'
                    : 'border-[#E6E2D8] dark:border-[#2A2F3A] focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.12)]'
                }`
          } ${rightSlot ? 'pr-10' : ''} ${className}`}
          {...rest}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-2.5 flex items-center">{rightSlot}</div>
        )}
      </div>
      <AnimatePresence mode="wait">
        {error ? (
          <motion.p
            key="error"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16 }}
            className="text-xs text-[#F87171] font-medium"
          >
            {error}
          </motion.p>
        ) : (
          hint && (
            <p
              className={`text-meta ${
                isDarkGlass ? 'text-[#9CA3AF]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
              }`}
            >
              {hint}
            </p>
          )
        )}
      </AnimatePresence>
    </div>
  );
};

export type SemanticTone = 'success' | 'warning' | 'danger' | 'accent' | 'info' | 'neutral';

export const StatusText: React.FC<{
  tone: SemanticTone;
  label: string;
}> = ({ tone, label }) => {
  const config: Record<SemanticTone, { textClass: string; Icon: React.ElementType }> = {
    success: { textClass: 'text-[#2E9B6B]', Icon: CheckCircle2 },
    warning: { textClass: 'text-[#B7790A] dark:text-[#F4B740]', Icon: Clock },
    danger: { textClass: 'text-[#E94F4F]', Icon: AlertTriangle },
    accent: { textClass: 'text-[#FF8A00]', Icon: Clock },
    info: { textClass: 'text-[#0284C7] dark:text-[#38BDF8]', Icon: Clock },
    neutral: { textClass: 'text-[#6B7280] dark:text-[#9CA3AF]', Icon: CheckCircle2 },
  };

  const { textClass, Icon } = config[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.01em] whitespace-nowrap ${textClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const AttendanceProgressBar: React.FC<{
  percentage: number;
  status: 'healthy' | 'approaching' | 'critical';
  threshold?: number;
}> = ({ percentage, status, threshold = 75 }) => {
  const barColor =
    status === 'healthy'
      ? 'bg-[#2E9B6B]'
      : status === 'approaching'
      ? 'bg-[#F4B740]'
      : 'bg-[#E94F4F]';

  const clamped = Math.min(100, Math.max(0, percentage));

  return (
    <div className="relative w-full h-2.5 rounded-sm bg-[#E6E2D8] dark:bg-[#242933] overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.55, ease: MOTION_EASE }}
        className={`h-full transition-colors duration-300 ${barColor}`}
      />
      <div
        aria-hidden="true"
        title={`${threshold}% required threshold`}
        className="absolute top-0 bottom-0 w-0.5 bg-[#171717]/70 dark:bg-white/75"
        style={{ left: `${Math.min(99, Math.max(1, threshold))}%` }}
      />
    </div>
  );
};
