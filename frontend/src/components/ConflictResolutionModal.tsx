import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  FileText,
  Flag,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { DocumentConflict } from '../types';
import { PrimaryButton, SecondaryButton } from './Button';
import { Modal } from './Modal';

interface ConflictResolutionModalProps {
  conflict: DocumentConflict | null;
  open: boolean;
  onClose: () => void;
}

function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const ConflictResolutionModal: React.FC<ConflictResolutionModalProps> = ({
  conflict,
  open,
  onClose,
}) => {
  const { resolveConflict, requestConflictRecommendation, addToast } = useApp();
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [doubleChecking, setDoubleChecking] = useState(false);

  if (!conflict) return null;

  const handleResolve = async (decision: 'use_official' | 'use_revised' | 'flag_faculty') => {
    setSubmitting(decision);
    try {
      await resolveConflict(conflict.id, decision);
      if (decision === 'flag_faculty') {
        addToast({
          type: 'warning',
          title: 'Flagged for faculty confirmation',
          description: `${conflict.courseCode} notice discrepancy marked for department verification.`,
        });
      } else {
        const chosen =
          decision === 'use_official' ? conflict.officialSource : conflict.revisedSource;
        addToast({
          type: 'success',
          title: `${conflict.courseCode} exam date confirmed`,
          description: `Confirmed ${chosen.displayValue} from ${chosen.fileName}. Updated Examinations, Planner & Notifications.`,
        });
      }
      onClose();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Resolution failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(null);
    }
  };

  const handleDoubleCheck = async () => {
    setDoubleChecking(true);
    try {
      await requestConflictRecommendation(conflict.id, true);
      addToast({
        type: 'info',
        title: 'RAG verification refreshed',
        description: 'Re-evaluated ChromaDB chunks and issue dates for both notices.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Double-check failed',
        description: err instanceof Error ? err.message : 'Unable to reach RAG assistant.',
      });
    } finally {
      setDoubleChecking(false);
    }
  };

  const { officialSource, revisedSource, recommendation } = conflict;
  const suggestedIsRevised = recommendation.suggestedChoice === 'revised';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Resolve Conflict · ${conflict.courseCode}`}
      description={`Compare both indexed circulars for ${conflict.courseName} and choose which schedule should be treated as authoritative.`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Side-by-Side Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Official Source */}
          <div
            className={`rounded-xl border p-4 transition-colors ${
              !suggestedIsRevised
                ? 'border-[#FF8A00]/65 bg-[#FF8A00]/[0.04]'
                : 'border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-eyebrow text-[#6B7280] dark:text-[#9CA3AF]">
                {officialSource.label}
              </span>
              {!suggestedIsRevised && (
                <span className="text-[11px] font-semibold text-[#FF8A00]">
                  AI Suggested
                </span>
              )}
            </div>

            <div className="flex items-start gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#FF8A00] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] break-all">
                  {officialSource.fileName}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Page {officialSource.page} · Issued {formatShortDate(officialSource.issuedDate)}
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] p-3 mb-3">
              <div className="text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                Stated Date / Value
              </div>
              <div className="mt-1 flex items-center gap-2 text-base font-semibold font-mono-tabular text-[#171717] dark:text-[#F8F6F0]">
                <Calendar className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
                <span>{officialSource.displayValue}</span>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1">
                Quoted ChromaDB Chunk
              </div>
              <p className="text-xs text-[#374151] dark:text-[#D4D4D8] leading-relaxed italic border-l-2 border-[#E6E2D8] dark:border-[#2E3440] pl-2.5">
                “{officialSource.excerpt}”
              </p>
            </div>
          </div>

          {/* Revised Source */}
          <div
            className={`rounded-xl border p-4 transition-colors ${
              suggestedIsRevised
                ? 'border-[#FF8A00]/65 bg-[#FF8A00]/[0.04]'
                : 'border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-eyebrow text-[#FF8A00]">
                {revisedSource.label}
              </span>
              {suggestedIsRevised && (
                <span className="text-[11px] font-semibold text-[#FF8A00]">
                  AI Suggested
                </span>
              )}
            </div>

            <div className="flex items-start gap-2 mb-3">
              <FileText className="w-4 h-4 text-[#FF8A00] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] break-all">
                  {revisedSource.fileName}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Page {revisedSource.page} · Issued {formatShortDate(revisedSource.issuedDate)}
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] p-3 mb-3">
              <div className="text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                Stated Date / Value
              </div>
              <div className="mt-1 flex items-center gap-2 text-base font-semibold font-mono-tabular text-[#171717] dark:text-[#F8F6F0]">
                <Calendar className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
                <span>{revisedSource.displayValue}</span>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-1">
                Quoted ChromaDB Chunk
              </div>
              <p className="text-xs text-[#374151] dark:text-[#D4D4D8] leading-relaxed italic border-l-2 border-[#FF8A00]/60 pl-2.5">
                “{revisedSource.excerpt}”
              </p>
            </div>
          </div>
        </div>

        {/* RAG Recommendation Panel */}
        <div className="rounded-xl border border-[#F4B740]/45 bg-[#FFFBF2] dark:bg-[#17140D] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#F4B740]">
                RAG Recommendation (Suggestion Only)
              </span>
            </div>
            {recommendation.doubleChecked && (
              <span className="text-[11px] font-medium text-[#2E9B6B]">
                Double-checked across chunks
              </span>
            )}
          </div>

          <p className="text-sm font-medium text-[#171717] dark:text-[#F8F6F0] leading-relaxed">
            {recommendation.summary}
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#D4D4D8] mt-1.5 leading-relaxed">
            {recommendation.reasoning}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            <span>Sources: {recommendation.sourceRefs.join(' · ')}</span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-[#F4B740]" aria-hidden="true" />
              {recommendation.disclaimer}
            </span>
          </div>
        </div>

        {/* 4 Resolution Options */}
        <div className="pt-2 border-t border-[#E6E2D8] dark:border-[#242933] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton
              type="button"
              size="sm"
              loading={doubleChecking}
              disabled={Boolean(submitting)}
              onClick={handleDoubleCheck}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ask AI to double-check</span>
            </SecondaryButton>

            <SecondaryButton
              type="button"
              size="sm"
              loading={submitting === 'flag_faculty'}
              disabled={Boolean(submitting) || doubleChecking}
              onClick={() => handleResolve('flag_faculty')}
            >
              <Flag className="w-3.5 h-3.5 text-[#F4B740]" aria-hidden="true" />
              <span>Flag for faculty confirmation</span>
            </SecondaryButton>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton
              type="button"
              size="sm"
              loading={submitting === 'use_official'}
              disabled={Boolean(submitting) || doubleChecking}
              onClick={() => handleResolve('use_official')}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Use Official ({officialSource.displayValue})</span>
            </SecondaryButton>

            <PrimaryButton
              type="button"
              size="sm"
              loading={submitting === 'use_revised'}
              disabled={Boolean(submitting) || doubleChecking}
              onClick={() => handleResolve('use_revised')}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Use Revised ({revisedSource.displayValue})</span>
            </PrimaryButton>
          </div>
        </div>
      </div>
    </Modal>
  );
};
