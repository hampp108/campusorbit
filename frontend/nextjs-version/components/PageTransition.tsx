'use client';

import React from 'react';
import { motion } from 'motion/react';
import { MOTION_DURATION, MOTION_EASE } from './MotionPrimitives';

export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}
    >
      {children}
    </motion.div>
  );
};
