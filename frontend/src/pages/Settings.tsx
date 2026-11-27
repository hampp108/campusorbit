import React, { useState } from 'react';
import { LogOut, Moon, RotateCcw, Server, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { ConfirmationDialog } from '../components/Modal';
import { FadeSlideUp } from '../components/MotionPrimitives';
import { PageHeader } from '../components/PageHeader';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}> = ({ checked, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 cursor-pointer ${
      checked ? 'bg-[#FF8A00]' : 'bg-[#D1D5DB] dark:bg-[#2A2F3A]'
    }`}
  >
    <motion.span
      layout
      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      className={`block w-4 h-4 rounded-full bg-white shadow-sm ${
        checked ? 'ml-6' : 'ml-1'
      }`}
    />
  </button>
);

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, aiMode, settings, updateSettings, logout, resetDemoData, addToast } = useApp();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const toggleSetting = (
    key:
      | 'emailAlerts'
      | 'attendanceWarnings'
      | 'examReminders'
      | 'eventDigests'
      | 'reducedMotion'
      | 'highContrast'
  ) => {
    updateSettings({ [key]: !settings[key] });
    addToast({ type: 'success', title: 'Preference updated' });
  };

  return (
    <DashboardLayout>
      <PageHeader
        title="Settings"
        subtitle={`Preferences for USN ${user.usn} · Theme, notifications, accessibility, and Flask backend status`}
      />

      <div className="max-w-3xl space-y-6">
        <FadeSlideUp>
          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0] mb-1">
              Appearance &amp; Theme
            </h2>
            <p className="text-meta text-[#6B7280] dark:text-[#9CA3AF] mb-5">
              Switch between the clean ivory workspace and cosmic dark mode.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                  settings.theme === 'light'
                    ? 'border-[#FF8A00] bg-[#FFF8F0] shadow-[0_6px_16px_rgba(255,138,0,0.08)]'
                    : 'border-[#E6E2D8] dark:border-[#242933]'
                }`}
              >
                <Sun className="w-5 h-5 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#171717] dark:text-white">
                    Light Mode
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    High-contrast ivory surfaces
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'border-[#FF8A00] bg-[#1C1712] shadow-[0_6px_16px_rgba(255,138,0,0.12)]'
                    : 'border-[#E6E2D8] dark:border-[#242933]'
                }`}
              >
                <Moon className="w-5 h-5 text-[#F4B740] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[#171717] dark:text-white">
                    Dark Mode
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Deep charcoal surfaces with warm accents
                  </div>
                </div>
              </button>
            </div>
          </section>
        </FadeSlideUp>

        <FadeSlideUp delay={0.04}>
          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0] mb-4">
              Notification Preferences
            </h2>
            <div className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
              {[
                {
                  key: 'attendanceWarnings' as const,
                  title: 'Attendance threshold alerts',
                  desc: 'Warn immediately when any course drops below required percentage.',
                },
                {
                  key: 'examReminders' as const,
                  title: 'Examination & circular conflict alerts',
                  desc: 'Highlight exam schedule shifts and overlapping viva notices.',
                },
                {
                  key: 'emailAlerts' as const,
                  title: 'Daily morning email digest',
                  desc: 'Receive your Daily Briefing summary before 8:00 AM.',
                },
                {
                  key: 'eventDigests' as const,
                  title: 'Campus event announcements',
                  desc: 'Notify when hackathons or workshops open registration.',
                },
              ].map((pref) => (
                <div
                  key={pref.key}
                  className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0]">
                      {pref.title}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                      {pref.desc}
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings[pref.key]}
                    onChange={() => toggleSetting(pref.key)}
                    ariaLabel={pref.title}
                  />
                </div>
              ))}
            </div>
          </section>
        </FadeSlideUp>

        <FadeSlideUp delay={0.08}>
          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0] mb-4">
              Accessibility Settings
            </h2>
            <div className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
              <div className="pb-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0]">
                    Reduced Motion
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    Disable transitions and smooth scrolling across the interface.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.reducedMotion}
                  onChange={() => toggleSetting('reducedMotion')}
                  ariaLabel="Reduced Motion"
                />
              </div>

              <div className="pt-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0]">
                    High Contrast Borders
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    Strengthen card borders and muted label legibility.
                  </div>
                </div>
                <ToggleSwitch
                  checked={settings.highContrast}
                  onChange={() => toggleSetting('highContrast')}
                  ariaLabel="High Contrast Borders"
                />
              </div>
            </div>
          </section>
        </FadeSlideUp>

        <FadeSlideUp delay={0.12}>
          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Server className="w-5 h-5 text-[#FF8A00] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F8F6F0]">
                  CampusOrbit Server &amp; RAG Status
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Active Workspace:{' '}
                  <span className="font-mono text-[#171717] dark:text-white">
                    {user.usn} · {aiMode === 'gemini-rag' ? 'Online · Gemini RAG' : 'Online · Demo RAG'}
                  </span>
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E6E2D8] dark:border-[#242933] flex flex-wrap items-center justify-between gap-3">
              <SecondaryButton onClick={resetDemoData}>
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset Workspace Data</span>
              </SecondaryButton>

              <PrimaryButton onClick={() => setConfirmLogout(true)}>
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Logout</span>
              </PrimaryButton>
            </div>
          </section>
        </FadeSlideUp>
      </div>

      <ConfirmationDialog
        open={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={async () => {
          await logout();
          navigate('/login');
        }}
        title="Sign out of CampusOrbit?"
        message="You will be returned to the login screen."
        confirmLabel="Logout"
      />
    </DashboardLayout>
  );
};
