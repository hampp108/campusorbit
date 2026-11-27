import React, { useMemo, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { SecondaryButton } from '../components/Button';
import { NotificationItem } from '../components/NotificationItem';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { NotificationCategory } from '../types';

const CATEGORIES: Array<'All' | NotificationCategory> = [
  'All',
  'Attendance',
  'Deadline',
  'Conflict',
];

export const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const { user, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } =
    useApp();
  const [filter, setFilter] = useState<'All' | NotificationCategory>('All');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      const catOk = filter === 'All' || item.category === filter;
      const readOk = !unreadOnly || !item.read;
      return catOk && readOk;
    });
  }, [notifications, filter, unreadOnly]);

  return (
    <DashboardLayout>
      <PageHeader
        title="Notification Center"
        subtitle={`${unreadCount} unread alerts for ${user.name} (USN ${user.usn}) across attendance, deadlines, and notice conflicts`}
        action={
          <SecondaryButton
            size="sm"
            onClick={markAllNotificationsRead}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="w-4 h-4" aria-hidden="true" />
            <span>Mark all as read</span>
          </SecondaryButton>
        }
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                filter === cat
                  ? 'bg-[#0B0D10] dark:bg-white text-white dark:text-[#171717]'
                  : 'bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] text-[#3F3F46] dark:text-[#D1D5DB] hover:border-[#FF8A00]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3F3F46] dark:text-[#D1D5DB] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="w-4 h-4 accent-[#FF8A00] rounded"
          />
          <span>Show unread only</span>
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No notifications to show"
          description="You are caught up on alerts in this category."
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onToggleRead={markNotificationRead}
                onOpen={(route) => {
                  if (!item.read) markNotificationRead(item.id);
                  if (route) navigate(route);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </DashboardLayout>
  );
};
