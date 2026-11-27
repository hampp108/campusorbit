import React, { useMemo, useState } from 'react';
import { Bell, Camera, Moon, Search, Settings, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Modal } from './Modal';
import { StudentAvatar } from './StudentAvatar';
import { SearchBar } from './UiPrimitives';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action }) => {
  const navigate = useNavigate();
  const {
    user,
    settings,
    toggleTheme,
    unreadCount,
    assignments,
    documents,
    events,
    setProfileModalOpen,
  } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const items: Array<{ id: string; kind: string; title: string; route: string }> = [];

    assignments.forEach((a) => {
      if (a.title.toLowerCase().includes(q) || a.courseCode.toLowerCase().includes(q)) {
        items.push({ id: a.id, kind: 'Assignment', title: `${a.courseCode} · ${a.title}`, route: '/planner' });
      }
    });
    documents.forEach((d) => {
      if (d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)) {
        items.push({ id: d.id, kind: 'Document', title: d.title, route: '/documents' });
      }
    });
    events.forEach((e) => {
      if (e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)) {
        items.push({ id: e.id, kind: 'Event', title: e.title, route: '/events' });
      }
    });

    return items.slice(0, 8);
  }, [query, assignments, documents, events]);

  return (
    <>
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 mb-8 border-b border-[#E6E2D8] dark:border-[#242933]">
        <div className="min-w-0">
          <h1 className="heading-page text-[#171717] dark:text-[#F8F6F0] text-balance">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-2 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {action}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search campus workspace"
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:border-[#FF8A00]/65 hover:text-[#171717] dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">Search...</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] flex items-center justify-center text-[#3F3F46] dark:text-[#D4D4D8] hover:border-[#FF8A00]/65 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#F4B740]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-10 h-10 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] flex items-center justify-center text-[#3F3F46] dark:text-[#D4D4D8] hover:border-[#FF8A00]/65 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-[#FF8A00] text-white font-mono-tabular text-[10px] font-semibold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Open settings"
            className="w-10 h-10 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] flex items-center justify-center text-[#3F3F46] dark:text-[#D4D4D8] hover:border-[#FF8A00]/65 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            aria-label={`Edit profile and photo for ${user.name} (${user.usn})`}
            title={`${user.name} · USN ${user.usn} — Click to edit profile & photo`}
            className="relative group w-10 h-10 rounded-lg overflow-hidden border border-[#E6E2D8] dark:border-[#242933] hover:border-[#FF8A00] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <StudentAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              sizeClass="w-full h-full"
              roundedClass="rounded-lg"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
            >
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </header>

      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search Campus Workspace"
        description="Find assignments, uploaded PDF notices, or upcoming campus events."
      >
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Try 'DBMS', 'Attendance', 'CodeSprint', or 'CS501'..."
          ariaLabel="Search across campus data"
        />
        <div className="mt-4 space-y-2 max-h-72 overflow-y-auto">
          {!query.trim() ? (
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] py-4 text-center">
              Start typing to search across assignments, circulars, and events.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] py-4 text-center">
              No matching records found for “{query}”.
            </p>
          ) : (
            searchResults.map((res) => (
              <button
                key={`${res.kind}-${res.id}`}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery('');
                  navigate(res.route);
                }}
                className="w-full text-left flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E6E2D8] dark:border-[#242933] hover:border-[#FF8A00] transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium text-[#171717] dark:text-[#F8F6F0] truncate">
                  {res.title}
                </span>
                <span className="text-xs font-medium text-[#FF8A00] shrink-0">{res.kind}</span>
              </button>
            ))
          )}
        </div>
      </Modal>
    </>
  );
};
