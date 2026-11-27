'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { AnimatedCounter } from './MotionPrimitives';

interface StatCardProps {
  title: string;
  value: string | number;
  animatedNumber?: number;
  animatedSuffix?: string;
  animatedDecimals?: number;
  subtitle: string;
  icon: LucideIcon;
  tone?: 'orange' | 'amber' | 'green' | 'red' | 'neutral';
  onClick?: () => void;
}

const TONE_MAP = {
  orange: {
    iconWrap: 'bg-[#FF8A00]/12 text-[#FF8A00]',
    subAccent: 'text-[#FF6A2A] dark:text-[#FF8A00]',
  },
  amber: {
    iconWrap: 'bg-[#F4B740]/16 text-[#B7790A] dark:text-[#F4B740]',
    subAccent: 'text-[#B7790A] dark:text-[#F4B740]',
  },
  green: {
    iconWrap: 'bg-[#2E9B6B]/12 text-[#2E9B6B]',
    subAccent: 'text-[#2E9B6B]',
  },
  red: {
    iconWrap: 'bg-[#E94F4F]/12 text-[#E94F4F]',
    subAccent: 'text-[#E94F4F]',
  },
  neutral: {
    iconWrap: 'bg-[#111827]/6 dark:bg-white/10 text-[#111827] dark:text-white',
    subAccent: 'text-[#6B7280] dark:text-[#9CA3AF]',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  animatedNumber,
  animatedSuffix = '',
  animatedDecimals = 0,
  subtitle,
  icon: Icon,
  tone = 'neutral',
  onClick,
}) => {
  const styles = TONE_MAP[tone];
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group text-left w-full h-full rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6 flex flex-col justify-between transition-all duration-200 ${
        onClick
          ? 'hover:border-[#FF8A00]/65 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(255,138,0,0.08)] cursor-pointer'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4 mb-5">
        <span className="text-[13px] font-medium tracking-[0.01em] text-[#6B7280] dark:text-[#9CA3AF] leading-snug">
          {title}
        </span>
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${styles.iconWrap}`}
        >
          <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
        </div>
      </div>
      <div>
        <div className="font-display text-[34px] font-semibold leading-none tabular-nums tracking-tight text-[#171717] dark:text-[#F8F6F0] mb-2">
          {typeof animatedNumber === 'number' ? (
            <AnimatedCounter
              value={animatedNumber}
              decimals={animatedDecimals}
              suffix={animatedSuffix}
            />
          ) : (
            value
          )}
        </div>
        <p className={`text-meta font-medium ${styles.subAccent}`}>{subtitle}</p>
      </div>
    </Wrapper>
  );
};
