'use client';

import React from 'react';
import { MotionConfig } from 'motion/react';
import { AppProvider } from '../context/AppContext';
import { ToastContainer } from './ToastContainer';

export const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        {children}
        <ToastContainer />
      </AppProvider>
    </MotionConfig>
  );
};
