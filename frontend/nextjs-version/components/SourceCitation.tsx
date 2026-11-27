'use client';

import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SourceCitation as SourceCitationType } from '../types';
import { MOTION_EASE } from './MotionPrimitives';

interface SourceCitationProps {
  citations: SourceCitationType[];
}

export const SourceCitation: React.FC<SourceCitationProps> = ({ citations }) => {
  const [expanded, setExpanded] = useState(true);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-4 pt-3.5 border-t border-[#E6E2D8] dark:border-[#242933]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
          <span>Source Citations ({citations.length})</span>
        </span>
        {expanded ? (
          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className="overflow-hidden"
          >
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              {citations.map((cit) => (
                <div
                  key={cit.id}
                  className="rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] p-4 transition-colors hover:border-[#FF8A00]/45"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#171717] dark:text-[#F8F6F0] mb-1">
                    <FileText className="w-3.5 h-3.5 text-[#FF8A00] shrink-0" aria-hidden="true" />
                    <span className="truncate">{cit.documentTitle}</span>
                  </div>
                  <div className="text-meta text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                    {cit.section} · Page {cit.page}
                  </div>
                  <p className="text-xs text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
                    “{cit.excerpt}”
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
