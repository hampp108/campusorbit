import React, { useEffect, useRef, useState } from 'react';
import { motion, type Variants } from 'motion/react';

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MOTION_DURATION = {
  fast: 0.16,
  base: 0.26,
  slow: 0.42,
};

export const fadeSlideUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  },
};

export const subtleShakeVariants: Variants = {
  idle: { x: 0 },
  shake: {
    x: [0, -6, 6, -4, 4, 0],
    transition: { duration: 0.34, ease: 'easeInOut' },
  },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const classMatch = document.documentElement.classList.contains('reduced-motion');
  return Boolean(mediaMatch || classMatch);
}

interface FadeSlideUpProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  viewportOnce?: boolean;
}

export const FadeSlideUp: React.FC<FadeSlideUpProps> = ({
  children,
  delay = 0,
  className = '',
  viewportOnce = false,
}) => {
  if (viewportOnce) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: MOTION_DURATION.slow, delay, ease: MOTION_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: MOTION_DURATION.base, delay, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  viewportOnce?: boolean;
}

export const StaggerContainer: React.FC<StaggerContainerProps> = ({
  children,
  className = '',
  viewportOnce = false,
}) => {
  if (viewportOnce) {
    return (
      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
};

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly animates a numeric figure toward `value` while keeping tabular-nums alignment
 * and respecting prefers-reduced-motion.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 520,
  className = '',
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevRef = useRef<number>(0);
  const hasMountedRef = useRef<boolean>(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayValue(value);
      prevRef.current = value;
      hasMountedRef.current = true;
      return;
    }

    const startValue = hasMountedRef.current ? prevRef.current : 0;
    hasMountedRef.current = true;
    const diff = value - startValue;

    if (Math.abs(diff) < 0.001) {
      setDisplayValue(value);
      prevRef.current = value;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + diff * eased;
      setDisplayValue(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
        prevRef.current = value;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  const formatted =
    decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue).toString();

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
