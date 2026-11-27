'use client';

import React, { useState } from 'react';
import { Sidebar } from '../components/Sidebar';

interface PublicLayoutProps {
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
  children: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({
  activeSection,
  onSelectSection,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <div className="min-h-screen bg-[#0B0D10] text-white">
      <Sidebar
        mode="public"
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
      />

      <main
        className={`pt-14 lg:pt-0 transition-[padding-left] duration-200 ease-out ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        {children}
      </main>
    </div>
  );
};
