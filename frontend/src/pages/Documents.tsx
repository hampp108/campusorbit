import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  FileUp,
  Flag,
  History,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { ConflictResolutionModal } from '../components/ConflictResolutionModal';
import { MOTION_EASE } from '../components/MotionPrimitives';
import { OrbitLoader } from '../components/OrbitLoader';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, SearchBar, StatusText } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import type { DocumentCategory, DocumentConflict } from '../types';

const CATEGORIES: Array<'All' | DocumentCategory> = ['All', 'Policy', 'Notice', 'Event'];

export const Documents: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    documents,
    documentInsights,
    conflicts,
    conflictHistory,
    uploadDocument,
    reopenConflict,
    addToast,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<'All' | DocumentCategory>('All');
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('Notice');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id || '');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadJustSucceeded, setUploadJustSucceeded] = useState(false);
  const [activeConflict, setActiveConflict] = useState<DocumentConflict | null>(null);
  const [reopeningId, setReopeningId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesCat = selectedCategory === 'All' || doc.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.datasetSummary.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [documents, selectedCategory, searchQuery]);

  const activeDoc =
    documents.find((d) => d.id === selectedDocId) || filteredDocs[0] || documents[0];

  const activeDocConflicts = useMemo(() => {
    if (!activeDoc) return [];
    return conflicts.filter(
      (c) =>
        c.officialSource.fileName === activeDoc.fileName ||
        c.revisedSource.fileName === activeDoc.fileName
    );
  }, [activeDoc, conflicts]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      addToast({
        type: 'warning',
        title: 'PDF files required',
        description: 'Please select a .pdf circular or notice to upload.',
      });
      return;
    }

    setIsUploading(true);
    setUploadJustSucceeded(false);
    try {
      const res = await uploadDocument(file, uploadCategory);
      setSelectedDocId(res.document.id);
      setUploadJustSucceeded(true);
      setTimeout(() => setUploadJustSucceeded(false), 1800);
      if (res.newConflicts.length > 0) {
        addToast({
          type: 'warning',
          title: 'Conflicting notice detected!',
          description: `${res.newConflicts[0].title}. Click "Resolve conflict" to verify.`,
        });
      } else {
        addToast({
          type: 'success',
          title: 'Document indexed',
          description: `${res.document.fileName} indexed (${res.document.chunkCount} chunks) under ${uploadCategory}.`,
        });
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unable to upload PDF.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleReopen = async (conflictId: string) => {
    setReopeningId(conflictId);
    try {
      await reopenConflict(conflictId);
      addToast({
        type: 'info',
        title: 'Conflict reopened',
        description: 'Schedule status restored to unresolved so you can re-verify.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Unable to reopen conflict',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setReopeningId(null);
    }
  };

  return (
    <DashboardLayout>
      <PageHeader
        title="Document Intelligence"
        subtitle={`Indexed circulars for ${user.name} (USN ${user.usn}) · ${documents.length} PDF records · ${conflicts.filter((c) => c.status === 'open').length} open notice conflict(s)`}
      />

      {/* UPLOAD & DOCUMENT INTELLIGENCE TOP ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-7">
        {/* Upload Dropzone */}
        <section className="lg:col-span-5 rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                Upload Campus PDF
              </h2>
              <span className="text-meta text-[#6B7280] dark:text-[#9CA3AF]">PDF Ingestion</span>
            </div>

            <div className="mb-4">
              <label
                htmlFor="upload-category"
                className="block text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] mb-1.5"
              >
                Document type
              </label>
              <select
                id="upload-category"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] text-[#171717] dark:text-white focus:border-[#FF8A00] focus:outline-none"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-7 text-center transition-all duration-200 ${
                isDragging
                  ? 'border-[#FF8A00] bg-[#FF8A00]/10 scale-[1.01] shadow-[0_0_24px_rgba(255,138,0,0.14)]'
                  : 'border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <AnimatePresence mode="wait">
                {isUploading ? (
                  <motion.div
                    key="uploading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-4 space-y-3 flex flex-col items-center"
                  >
                    <OrbitLoader size="md" label="Extracting chunks & checking conflicts..." />
                    <div className="w-48 h-1.5 rounded-full bg-[#E6E2D8] dark:bg-[#242933] overflow-hidden">
                      <motion.div
                        initial={{ width: '10%' }}
                        animate={{ width: '92%' }}
                        transition={{ duration: 0.9, ease: MOTION_EASE }}
                        className="h-full bg-[#FF8A00]"
                      />
                    </div>
                  </motion.div>
                ) : uploadJustSucceeded ? (
                  <motion.div
                    key="uploaded-ok"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-4 flex flex-col items-center gap-2"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#2E9B6B]/15 text-[#2E9B6B] flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-[#2E9B6B]">
                      PDF Indexed &amp; Checked for Conflicts
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="w-11 h-11 rounded-lg bg-[#0B0D10] text-[#FF8A00] flex items-center justify-center mx-auto mb-3">
                      <FileUp className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] mb-1">
                      Drag and drop a PDF notice here
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-4">
                      Extracts text chunks, indexes for AI Assistant, and auto-detects schedule conflicts
                    </p>
                    <PrimaryButton
                      type="button"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose PDF File
                    </PrimaryButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* DOCUMENT INTELLIGENCE INSIGHTS */}
        <section className="lg:col-span-7 rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
              <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                Document Intelligence
              </h2>
            </div>
            <span className="text-meta text-[#6B7280] dark:text-[#9CA3AF]">
              Grounded across {documents.length} PDFs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documentInsights.map((ins, idx) => {
              const linkedConflict = ins.conflictId
                ? conflicts.find((c) => c.id === ins.conflictId)
                : undefined;
              const isResolved = linkedConflict?.status === 'resolved';
              const isFlagged = linkedConflict?.status === 'flagged_faculty';

              return (
                <motion.div
                  key={ins.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: idx * 0.04, ease: MOTION_EASE }}
                  className={`rounded-lg border p-4 flex flex-col justify-between transition-colors ${
                    isResolved
                      ? 'border-[#2E9B6B]/45 bg-[#2E9B6B]/6'
                      : isFlagged
                      ? 'border-[#F4B740]/55 bg-[#F4B740]/8'
                      : ins.severity === 'critical'
                      ? 'border-[#E94F4F]/45 bg-[#E94F4F]/6'
                      : ins.severity === 'warning'
                      ? 'border-[#F4B740]/50 bg-[#F4B740]/8'
                      : 'border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isResolved
                            ? 'text-[#2E9B6B]'
                            : ins.severity === 'critical'
                            ? 'text-[#E94F4F]'
                            : ins.severity === 'warning'
                            ? 'text-[#B7790A] dark:text-[#F4B740]'
                            : 'text-[#FF8A00]'
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : ins.severity === 'critical' ? (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {isResolved ? 'Resolved Notice' : isFlagged ? 'Faculty Review' : ins.type}
                      </span>
                      <span className="font-mono-tabular text-[#6B7280] dark:text-[#9CA3AF]">
                        {ins.dateLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] mb-1">
                      {ins.title}
                    </h3>
                    <p className="text-xs text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed mb-2">
                      {ins.detail}
                    </p>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                      Source: {ins.sourceDoc}
                    </div>
                  </div>

                  {linkedConflict && (
                    <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                      {linkedConflict.status === 'open' ? (
                        <PrimaryButton
                          type="button"
                          size="sm"
                          onClick={() => setActiveConflict(linkedConflict)}
                        >
                          <span>Resolve conflict</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </PrimaryButton>
                      ) : (
                        <>
                          <span className="text-[11px] font-medium text-[#2E9B6B] dark:text-[#6EE7B7]">
                            {linkedConflict.status === 'resolved'
                              ? `Confirmed: ${linkedConflict.resolvedDisplayValue}`
                              : 'Awaiting faculty confirmation'}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveConflict(linkedConflict)}
                              className="text-xs font-medium text-[#FF8A00] hover:underline cursor-pointer"
                            >
                              Review
                            </button>
                            <button
                              type="button"
                              disabled={reopeningId === linkedConflict.id}
                              onClick={() => handleReopen(linkedConflict.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>Undo / Reopen</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>

      {/* CONFLICT RESOLUTION CENTER */}
      {conflicts.length > 0 && (
        <section className="space-y-3 mb-7">
          {conflicts.map((conflict) => {
            const isResolved = conflict.status === 'resolved';
            const isFlagged = conflict.status === 'flagged_faculty';

            return (
              <div
                key={conflict.id}
                className={`rounded-xl border p-5 transition-colors ${
                  isResolved
                    ? 'border-[#2E9B6B]/45 bg-[#2E9B6B]/6'
                    : isFlagged
                    ? 'border-[#F4B740]/50 bg-[#F4B740]/8'
                    : 'border-[#E94F4F]/45 bg-[#E94F4F]/6'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div
                      className={`inline-flex items-center gap-2 text-xs font-semibold ${
                        isResolved
                          ? 'text-[#2E9B6B]'
                          : isFlagged
                          ? 'text-[#B7790A] dark:text-[#F4B740]'
                          : 'text-[#E94F4F]'
                      }`}
                    >
                      {isResolved ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : isFlagged ? (
                        <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {isResolved
                          ? `Resolved · ${conflict.courseCode} ${conflict.courseName}`
                          : isFlagged
                          ? `Flagged for Faculty Confirmation · ${conflict.courseCode} ${conflict.courseName}`
                          : `Conflicting Notice · ${conflict.courseCode} ${conflict.courseName}`}
                      </span>
                    </div>

                    {isResolved ? (
                      <p className="text-sm text-[#171717] dark:text-[#F8F6F0]">
                        Confirmed schedule: <strong>{conflict.resolvedDisplayValue}</strong> (from{' '}
                        <span className="font-mono font-semibold">{conflict.resolvedDoc}</span>). Propagated to Examinations, Study Planner, and AI Assistant.
                      </p>
                    ) : (
                      <p className="text-sm text-[#171717] dark:text-[#F8F6F0]">
                        <span className="font-mono font-semibold">{conflict.officialSource.fileName}</span> lists{' '}
                        <strong>{conflict.officialSource.displayValue}</strong>, whereas{' '}
                        <span className="font-mono font-semibold">{conflict.revisedSource.fileName}</span> lists{' '}
                        <strong>{conflict.revisedSource.displayValue}</strong>.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {conflict.status === 'open' ? (
                      <>
                        <PrimaryButton size="sm" onClick={() => setActiveConflict(conflict)}>
                          <span>Resolve conflict</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </PrimaryButton>
                        <SecondaryButton size="sm" onClick={() => navigate('/chat')}>
                          <span>Ask Assistant</span>
                        </SecondaryButton>
                      </>
                    ) : (
                      <>
                        <SecondaryButton size="sm" onClick={() => setActiveConflict(conflict)}>
                          <span>Compare Sources</span>
                        </SecondaryButton>
                        <SecondaryButton
                          size="sm"
                          loading={reopeningId === conflict.id}
                          onClick={() => handleReopen(conflict.id)}
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Undo / Reopen</span>
                        </SecondaryButton>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* FILTER BAR + SEARCH */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#0B0D10] dark:bg-white text-white dark:text-[#171717]'
                    : 'bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] text-[#3F3F46] dark:text-[#D1D5DB] hover:border-[#FF8A00]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Filter documents by title or filename..."
          className="w-full lg:w-72"
          ariaLabel="Filter uploaded documents"
        />
      </div>

      {/* DOCUMENT LIST + METADATA PREVIEW PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        <section className="lg:col-span-6 space-y-3">
          {filteredDocs.length === 0 ? (
            <EmptyState
              title="No matching documents"
              description="Try clearing your search query or switching document types."
              action={
                <PrimaryButton
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                >
                  Reset Filters
                </PrimaryButton>
              }
            />
          ) : (
            filteredDocs.map((doc) => {
              const selected = activeDoc?.id === doc.id;
              return (
                <motion.button
                  key={doc.id}
                  layout
                  type="button"
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                    selected
                      ? 'border-[#FF8A00] bg-[#FFFBF5] dark:bg-[#1A1612] shadow-[0_6px_18px_rgba(255,138,0,0.08)]'
                      : 'border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] hover:border-[#FF8A00]/65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold text-[#171717] dark:text-[#F8F6F0] truncate">
                        {doc.title}
                      </h3>
                    </div>
                    <StatusText
                      tone={
                        doc.status === 'Conflict Flagged'
                          ? 'danger'
                          : doc.status === 'Processing'
                          ? 'warning'
                          : 'success'
                      }
                      label={doc.status}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <span>{doc.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{doc.uploadDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} · {doc.chunkCount} chunks
                    </span>
                  </div>
                </motion.button>
              );
            })
          )}
        </section>

        {/* PDF Metadata & Indexed Chunks Preview Panel */}
        <section className="lg:col-span-6 rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
          <AnimatePresence mode="wait">
            {activeDoc ? (
              <motion.div
                key={activeDoc.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
              >
                <div className="pb-4 mb-5 border-b border-[#E6E2D8] dark:border-[#242933]">
                  <div className="text-xs font-semibold text-[#FF8A00] mb-1">
                    PDF Metadata &amp; Indexed Chunks · {activeDoc.category}
                  </div>
                  <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                    {activeDoc.title}
                  </h2>
                  <p className="font-mono text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                    {activeDoc.fileName} · {activeDoc.pageCount}{' '}
                    {activeDoc.pageCount === 1 ? 'page' : 'pages'} · {activeDoc.chunkCount} chunks · uploaded{' '}
                    {activeDoc.uploadDate}
                  </p>
                </div>

                {activeDocConflicts.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-lg border p-4 mb-4 text-xs space-y-2 ${
                      c.status === 'resolved'
                        ? 'border-[#2E9B6B]/45 bg-[#2E9B6B]/8'
                        : 'border-[#E94F4F]/45 bg-[#E94F4F]/8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-semibold flex items-center gap-1.5 ${
                          c.status === 'resolved' ? 'text-[#2E9B6B]' : 'text-[#E94F4F]'
                        }`}
                      >
                        {c.status === 'resolved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{c.courseCode} Schedule Comparison</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveConflict(c)}
                        className="font-semibold text-[#FF8A00] hover:underline cursor-pointer"
                      >
                        {c.status === 'open' ? 'Resolve conflict' : 'Inspect'}
                      </button>
                    </div>
                    <div className="text-[#171717] dark:text-[#F8F6F0]">
                      • <strong>{c.officialSource.fileName}:</strong> {c.officialSource.displayValue}
                    </div>
                    <div className="text-[#171717] dark:text-[#F8F6F0]">
                      • <strong>{c.revisedSource.fileName}:</strong> {c.revisedSource.displayValue}
                    </div>
                  </div>
                ))}

                <div className="rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] p-5 mb-5">
                  <div className="text-eyebrow text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                    Document Summary
                  </div>
                  <p className="text-sm text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed mb-4">
                    {activeDoc.datasetSummary}
                  </p>

                  {activeDoc.indexedChunks && activeDoc.indexedChunks.length > 0 && (
                    <div className="mb-4">
                      <div className="text-eyebrow text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                        Indexed ChromaDB Passages ({activeDoc.indexedChunks.length})
                      </div>
                      <div className="space-y-2">
                        {activeDoc.indexedChunks.slice(0, 3).map((chk) => (
                          <div
                            key={chk.id}
                            className="rounded-md border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-3 text-xs"
                          >
                            <div className="font-semibold text-[#FF8A00] mb-0.5">
                              Page {chk.page} · {chk.section}
                            </div>
                            <p className="text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed">
                              “{chk.text}”
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-eyebrow text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                    Verified Dataset &amp; Notice Links
                  </div>
                  <ul className="space-y-2">
                    {activeDoc.verifiedFacts.map((fact, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#171717] dark:text-[#F8F6F0]"
                      >
                        <CheckCircle2
                          className="w-4 h-4 text-[#2E9B6B] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="leading-relaxed">{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] inline-flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Available as retrieval source in AI Assistant</span>
                  </span>
                  <PrimaryButton size="sm" onClick={() => navigate('/chat')}>
                    <span>Ask CampusOrbit About This PDF</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </PrimaryButton>
                </div>
              </motion.div>
            ) : (
              <EmptyState
                title="Select a document"
                description="Click any document from the list to inspect its metadata and indexed passages."
              />
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* CONFLICT RESOLUTION HISTORY LOG */}
      <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
            <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
              Conflict Resolution History
            </h2>
          </div>
          <span className="text-meta text-[#6B7280] dark:text-[#9CA3AF]">
            {conflictHistory.length} recorded decision{conflictHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        {conflictHistory.length === 0 ? (
          <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            No conflicts have been resolved or flagged yet. Use &ldquo;Resolve conflict&rdquo; on any conflicting notice above to record a verified decision.
          </p>
        ) : (
          <div className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
            {conflictHistory.map((item) => (
              <div
                key={item.id}
                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#171717] dark:text-[#F8F6F0]">
                    {item.action} · {item.title}
                  </div>
                  <div className="text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                    Selected: <span className="font-mono text-[#171717] dark:text-white">{item.chosenDoc}</span> ({item.chosenValue}) · by {item.actorName} ({item.actorUsn})
                  </div>
                </div>
                <span className="font-mono-tabular text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConflictResolutionModal
        conflict={activeConflict}
        open={Boolean(activeConflict)}
        onClose={() => setActiveConflict(null)}
      />
    </DashboardLayout>
  );
};
