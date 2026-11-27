'use client';

import React, { useState } from 'react';
import { PageTransition } from '../components/PageTransition';
import { Sidebar } from '../components/Sidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F6F0] dark:bg-[#0B0D10] text-[#171717] dark:text-[#F8F6F0]">
      <Sidebar
        mode="authenticated"
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <main
        className={`pt-14 lg:pt-0 min-h-screen transition-[padding-left] duration-200 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
          <PageTransition>{children}</PageTransition>
        </div>
      </main>
    </div>
  );
};
