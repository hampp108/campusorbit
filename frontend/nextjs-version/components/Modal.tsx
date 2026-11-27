'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PrimaryButton, SecondaryButton } from './Button';
import { MOTION_EASE } from './MotionPrimitives';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  tone?: 'default' | 'darkGlass';
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-lg',
  tone = 'default',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const isDarkGlass = tone === 'darkGlass';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className={`w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl border p-6 sm:p-7 shadow-2xl ${
              isDarkGlass
                ? 'border-white/12 bg-[#15181D]/95 backdrop-blur-xl text-white'
                : 'border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="min-w-0">
                <h2
                  id="modal-title"
                  className={`heading-card ${
                    isDarkGlass ? 'text-white' : 'text-[#171717] dark:text-[#F8F6F0]'
                  }`}
                >
                  {title}
                </h2>
                {description && (
                  <p
                    className={`text-sm mt-1.5 leading-relaxed ${
                      isDarkGlass ? 'text-[#9CA3AF]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 ${
                  isDarkGlass
                    ? 'text-[#9CA3AF] hover:text-white hover:bg-white/10'
                    : 'text-[#6B7280] hover:text-[#171717] dark:hover:text-white hover:bg-[#F8F6F0] dark:hover:bg-[#1E222A]'
                }`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed mb-6">{message}</p>
      <div className="flex items-center justify-end gap-3">
        <SecondaryButton onClick={onClose}>{cancelLabel}</SecondaryButton>
        <PrimaryButton
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </PrimaryButton>
      </div>
    </Modal>
  );
};
