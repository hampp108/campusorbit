import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { SourceCitation as SourceCitationType } from '../types';

interface SourceCitationProps {
  citations: SourceCitationType[];
  onInspectCitation?: (citation: SourceCitationType) => void;
}

export const SourceCitation: React.FC<SourceCitationProps> = ({
  citations,
  onInspectCitation,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-[#E6E2D8] dark:border-[#242933]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mr-1">
          <BookOpen className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
          <span>Sources:</span>
        </span>

        {citations.map((cit) => (
          <button
            key={cit.id}
            type="button"
            onClick={() => {
              if (onInspectCitation) {
                onInspectCitation(cit);
              } else {
                setExpanded((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E6E2D8] dark:border-[#2A303D] bg-[#F8F6F0] dark:bg-[#111318] hover:border-[#FF8A00] text-[11px] font-medium text-[#171717] dark:text-[#E5E7EB] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <FileText className="w-3 h-3 text-[#FF8A00] shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[180px]">{cit.documentTitle}</span>
            <span className="text-[#6B7280] dark:text-[#9CA3AF]">· p.{cit.page}</span>
          </button>
        ))}

        {!onInspectCitation && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="ml-auto inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#171717] dark:hover:text-white cursor-pointer"
          >
            <span>{expanded ? 'Hide quotes' : 'View quotes'}</span>
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}
      </div>

      {!onInspectCitation && expanded && (
        <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {citations.map((cit) => (
            <div
              key={cit.id}
              className="rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] p-3"
            >
              <div className="text-xs font-semibold text-[#171717] dark:text-[#F8F6F0]">
                {cit.documentTitle} · Page {cit.page}
              </div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mb-1">
                {cit.section}
              </div>
              <p className="text-xs text-[#3F3F46] dark:text-[#D4D4D8] leading-relaxed">
                “{cit.excerpt}”
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
