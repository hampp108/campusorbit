import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Home,
  Info,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  PieChart,
  Rocket,
  Settings,
  User,
  Workflow,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { ConfirmationDialog } from './Modal';
import { MOTION_EASE } from './MotionPrimitives';
import { StudentAvatar } from './StudentAvatar';

export interface NavItemConfig {
  id: string;
  label: string;
  icon: React.ElementType;
  path?: string;
  sectionId?: string;
  badgeCount?: number;
  highlight?: boolean;
}

interface SidebarProps {
  mode: 'public' | 'authenticated';
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSection?: string;
  onSelectSection?: (sectionId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mode,
  collapsed,
  onToggleCollapse,
  activeSection = 'home',
  onSelectSection,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadCount, logout, user, setProfileModalOpen } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [hasMoreNavBelow, setHasMoreNavBelow] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const updateScrollCue = () => {
      const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
      setHasMoreNavBelow(remaining > 6);
    };
    updateScrollCue();
    el.addEventListener('scroll', updateScrollCue, { passive: true });
    window.addEventListener('resize', updateScrollCue);
    return () => {
      el.removeEventListener('scroll', updateScrollCue);
      window.removeEventListener('resize', updateScrollCue);
    };
  }, [collapsed, mode]);

  const publicItems: NavItemConfig[] = [
    { id: 'home', label: 'Home', icon: Home, sectionId: 'home' },
    { id: 'features', label: 'Features', icon: Layers, sectionId: 'features' },
    { id: 'how-it-works', label: 'How It Works', icon: Workflow, sectionId: 'how-it-works' },
    { id: 'ai-agents', label: 'AI Agents', icon: Cpu, sectionId: 'ai-agents' },
    { id: 'about', label: 'About', icon: Info, sectionId: 'about' },
    { id: 'login', label: 'Login', icon: LogIn, path: '/login' },
    { id: 'get-started', label: 'Get Started', icon: Rocket, path: '/signup', highlight: true },
  ];

  const authMainItems: NavItemConfig[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { id: 'chat', label: 'AI Assistant', icon: MessageSquare, path: '/chat' },
    { id: 'documents', label: 'Documents', icon: FileText, path: '/documents' },
    { id: 'planner', label: 'Study Planner', icon: BookOpen, path: '/planner' },
    { id: 'timetable', label: 'Timetable', icon: Calendar, path: '/timetable' },
    { id: 'attendance', label: 'Attendance', icon: PieChart, path: '/attendance' },
    { id: 'events', label: 'Campus Events', icon: CalendarDays, path: '/events' },
  ];

  const authBottomItems: NavItemConfig[] = [
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      path: '/notifications',
      badgeCount: unreadCount,
    },
    { id: 'profile', label: 'Profile', icon: User, path: '/profile' },
    { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
  ];

  const handleItemClick = (item: NavItemConfig) => {
    setMobileOpen(false);
    if (item.path) {
      navigate(item.path);
      return;
    }
    if (item.sectionId) {
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => {
          onSelectSection?.(item.sectionId!);
        }, 80);
      } else {
        onSelectSection?.(item.sectionId);
      }
    }
  };

  const isItemActive = (item: NavItemConfig): boolean => {
    if (mode === 'public') {
      if (item.path) return location.pathname === item.path;
      return location.pathname === '/' && activeSection === item.sectionId;
    }
    return item.path ? location.pathname === item.path : false;
  };

  const renderNavButton = (item: NavItemConfig, isMobile = false) => {
    const active = isItemActive(item);
    const Icon = item.icon;
    const isCollapsed = collapsed && !isMobile;

    return (
      <div key={item.id} className="relative group">
        <button
          type="button"
          onClick={() => handleItemClick(item)}
          aria-current={active ? 'page' : undefined}
          className={`relative font-sans-ui w-full flex items-center gap-3 rounded-lg min-h-[38px] px-3 py-1.5 text-[13.5px] font-medium tracking-[0.01em] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00] ${
            item.highlight
              ? 'bg-[#FF8A00] hover:bg-[#FF6A2A] text-white shadow-[0_4px_14px_rgba(255,138,0,0.22)] hover:-translate-y-0.5 transition-all'
              : active
              ? 'text-white'
              : 'text-[#B4B9C4] hover:text-white hover:bg-white/[0.06]'
          } ${isCollapsed ? 'justify-center px-0' : ''}`}
        >
          {active && !item.highlight && (
            <motion.span
              layoutId={isMobile ? 'sidebar-active-mobile' : `sidebar-active-${mode}`}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              aria-hidden="true"
              className="absolute inset-0 rounded-lg bg-[#15181D] border border-[#FF8A00]/55 shadow-[0_0_16px_rgba(255,138,0,0.14)]"
            />
          )}

          <Icon
            className={`relative z-10 w-[17px] h-[17px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
              item.highlight
                ? 'text-white'
                : active
                ? 'text-[#FF8A00]'
                : 'text-[#9CA3AF] group-hover:text-[#FF8A00]'
            }`}
            aria-hidden="true"
          />
          {!isCollapsed && <span className="relative z-10 truncate">{item.label}</span>}
          {!isCollapsed && typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
            <span className="relative z-10 ml-auto font-mono-tabular text-[11px] font-semibold text-[#FF8A00]">
              {item.badgeCount}
            </span>
          )}
        </button>

        {isCollapsed && (
          <div
            role="tooltip"
            className="pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 px-2.5 py-1.5 rounded-md bg-[#15181D] border border-[#2C313D] text-xs font-medium text-white whitespace-nowrap shadow-lg"
          >
            {item.label}
            {typeof item.badgeCount === 'number' && item.badgeCount > 0
              ? ` (${item.badgeCount})`
              : ''}
          </div>
        )}
      </div>
    );
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full bg-[#0B0D10] text-white border-r border-[#1C2029] select-none">
        {/* Top Brand + Collapse Control */}
        <div
          className={`flex items-center h-14 px-4 border-b border-[#1C2029] shrink-0 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate(mode === 'authenticated' ? '/dashboard' : '/');
            }}
            className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
            aria-label="Go to CampusOrbit home"
          >
            <BrandLogo compact={isCollapsed} />
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {isCollapsed && !isMobile && (
          <div className="flex flex-col items-center gap-2 py-2.5 border-b border-[#1F232C] shrink-0">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {mode === 'authenticated' && (
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                aria-label="Edit profile photo"
                title={`${user.name} · Click to change photo`}
                className="relative rounded-full ring-1 ring-white/15 hover:ring-[#FF8A00] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
              >
                <StudentAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  sizeClass="w-8 h-8"
                  textSizeClass="text-[11px]"
                />
              </button>
            )}
          </div>
        )}

        {/* Authenticated User Identity Strip (Clickable to edit profile & photo) */}
        {mode === 'authenticated' && !isCollapsed && (
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setProfileModalOpen(true);
            }}
            aria-label={`Edit profile photo and details for ${user.name}`}
            className="w-full text-left px-3.5 py-2.5 border-b border-[#1F232C] hover:bg-white/[0.04] transition-colors flex items-center gap-3 group shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <div className="relative shrink-0">
              <StudentAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                sizeClass="w-9 h-9"
                textSizeClass="text-xs"
                className="ring-1 ring-white/15 group-hover:ring-[#FF8A00]/75 transition-all"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#15181D] border border-white/20 flex items-center justify-center text-[#FF8A00] opacity-85 group-hover:opacity-100"
              >
                <Camera className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="font-mono-tabular text-[11px] text-[#FF8A00] mt-0.5 truncate">
                {user.usn} · {user.department.split(' ')[0]}
              </div>
            </div>
          </button>
        )}

        {/* Navigation Links with Scroll Cue */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <nav
            ref={!isMobile ? navRef : undefined}
            aria-label={mode === 'public' ? 'Public navigation' : 'Application navigation'}
            className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1"
          >
            {mode === 'public' ? (
              <>
                <div className="space-y-1">
                  {publicItems.slice(0, 5).map((item) => renderNavButton(item, isMobile))}
                </div>
                <div className="my-3 border-t border-[#1F232C]" />
                <div className="space-y-1">
                  {publicItems.slice(5).map((item) => renderNavButton(item, isMobile))}
                </div>
              </>
            ) : (
              <div className="space-y-1">
                {authMainItems.map((item) => renderNavButton(item, isMobile))}
              </div>
            )}
          </nav>

          {!isMobile && hasMoreNavBelow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 inset-x-0 h-7 bg-gradient-to-t from-[#0B0D10] to-transparent flex items-end justify-center pb-0.5"
            >
              <ChevronDown className="w-3.5 h-3.5 text-[#FF8A00]/80" />
            </div>
          )}
        </div>

        {/* Bottom Section for Authenticated App (Always visible) */}
        {mode === 'authenticated' && (
          <div className="px-3 py-2.5 border-t border-[#1F232C] space-y-1 shrink-0 bg-[#0B0D10]">
            {authBottomItems.map((item) => renderNavButton(item, isMobile))}
            <div className="relative group">
              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className={`w-full flex items-center gap-3 rounded-lg min-h-[38px] px-3 py-1.5 text-[13.5px] font-medium text-[#B3B8C4] hover:text-[#E94F4F] hover:bg-[#E94F4F]/10 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00] ${
                  isCollapsed ? 'justify-center px-0' : ''
                }`}
              >
                <LogOut className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />
                {!isCollapsed && <span>Logout</span>}
              </button>
              {isCollapsed && (
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 px-2.5 py-1.5 rounded-md bg-[#171A21] border border-[#2C313D] text-xs font-medium text-white whitespace-nowrap shadow-lg"
                >
                  Logout
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Compact Top Header Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-[#0B0D10]/95 backdrop-blur-md border-b border-[#1C2029] px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(mode === 'authenticated' ? '/dashboard' : '/')}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00] rounded-md"
          aria-label="CampusOrbit home"
        >
          <BrandLogo />
        </button>

        <div className="flex items-center gap-2">
          {mode === 'authenticated' && (
            <>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                aria-label="Edit profile photo"
                className="p-0.5 rounded-full border border-white/15 hover:border-[#FF8A00] cursor-pointer"
              >
                <StudentAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  sizeClass="w-7 h-7"
                  textSizeClass="text-[10px]"
                />
              </button>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                aria-label="Notifications"
                className="relative p-2.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 font-mono-tabular text-[10px] font-bold text-[#FF8A00]">
                    {unreadCount}
                  </span>
                )}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="p-2.5 rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-Out Drawer with Animated Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden fixed inset-0 z-50 flex bg-black/70 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="w-72 max-w-[85vw] h-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Fixed Vertical Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 bottom-0 z-30 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      <ConfirmationDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={async () => {
          await logout();
          navigate('/login');
        }}
        title="Sign out of CampusOrbit?"
        message={`You will be signed out of ${user.name}'s workspace (${user.usn}) and returned to the login screen.`}
        confirmLabel="Sign Out"
      />
    </>
  );
};
