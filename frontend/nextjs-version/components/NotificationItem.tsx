'use client';

import React from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  FileWarning,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NotificationItem as NotificationType } from '../types';
import { MOTION_EASE } from './MotionPrimitives';

interface NotificationItemProps {
  item: NotificationType;
  onToggleRead: (id: string) => void;
  onOpen?: (route?: string) => void;
}

const CATEGORY_ICON_MAP: Record<NotificationType['category'], typeof AlertTriangle> = {
  Attendance: AlertTriangle,
  Deadline: Clock,
  Conflict: FileWarning,
};

export const NotificationItem: React.FC<NotificationItemProps> = ({
  item,
  onToggleRead,
  onOpen,
}) => {
  const Icon = CATEGORY_ICON_MAP[item.category] || AlertTriangle;
  const iconTone =
    item.category === 'Conflict' || item.category === 'Attendance'
      ? 'bg-[#E94F4F]/12 text-[#E94F4F]'
      : 'bg-[#F4B740]/16 text-[#B7790A] dark:text-[#F4B740]';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2, ease: MOTION_EASE }}
      className={`flex items-start justify-between gap-4 p-5 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
        item.read
          ? 'border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D]'
          : 'border-[#FF8A00]/45 bg-[#FFFBF5] dark:bg-[#191612] shadow-[0_6px_20px_rgba(255,138,0,0.06)]'
      }`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
          <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-meta text-[#6B7280] dark:text-[#9CA3AF] mb-1">
            <span className="font-semibold text-[#171717] dark:text-[#F8F6F0]">
              {item.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.timestamp}</span>
            {!item.read && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#FF8A00]">Unread</span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-semibold text-[#171717] dark:text-[#F8F6F0]">
            {item.title}
          </h3>
          <p className="text-sm text-[#3F3F46] dark:text-[#D4D4D8] mt-1 leading-relaxed">
            {item.message}
          </p>
          {item.actionRoute && onOpen && (
            <button
              type="button"
              onClick={() => onOpen(item.actionRoute)}
              className="mt-2.5 text-xs font-medium text-[#FF8A00] hover:text-[#FF6A2A] hover:underline cursor-pointer"
            >
              Open related view
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onToggleRead(item.id)}
        title={item.read ? 'Mark as unread' : 'Mark as read'}
        aria-label={item.read ? 'Mark as unread' : 'Mark as read'}
        className={`p-2 rounded-lg border text-xs font-medium shrink-0 transition-all duration-150 active:scale-95 cursor-pointer ${
          item.read
            ? 'border-[#E6E2D8] dark:border-[#242933] text-[#6B7280] hover:text-[#171717] dark:hover:text-white'
            : 'border-[#FF8A00]/40 bg-[#FF8A00]/10 text-[#FF8A00] hover:bg-[#FF8A00]/20'
        }`}
      >
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </motion.div>
  );
};
