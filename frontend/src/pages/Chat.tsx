import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckSquare,
  Compass,
  Copy,
  Cpu,
  Edit2,
  FileText,
  GraduationCap,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmationDialog, Modal } from '../components/Modal';
import { MOTION_EASE, prefersReducedMotion } from '../components/MotionPrimitives';
import { OrbitLoader } from '../components/OrbitLoader';
import { PageHeader } from '../components/PageHeader';
import { SourceCitation } from '../components/SourceCitation';
import { StudentAvatar } from '../components/StudentAvatar';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { chatService } from '../services/chatService';
import type {
  ChatMessage,
  ChatThread,
  SourceCitation as SourceCitationType,
} from '../types';

function formatRelativeTime(iso?: string, fallback = 'Just now'): string {
  if (!iso) return fallback;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return fallback;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function getDateGroup(iso?: string): 'Today' | 'Yesterday' | 'Earlier' {
  if (!iso) return 'Today';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Today';
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 24 * 60 * 60 * 1000;
  const target = dt.getTime();
  if (target >= startToday) return 'Today';
  if (target >= startYesterday) return 'Yesterday';
  return 'Earlier';
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#171717] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#E6E2D8]/70 dark:bg-[#242933] font-mono text-xs text-[#171717] dark:text-white"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const MarkdownContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const headerCells = line
        .split('|')
        .filter((c) => c.trim() !== '')
        .map((c) => c.trim());
      i += 2;
      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(
          lines[i]
            .trim()
            .split('|')
            .filter((c) => c.trim() !== '')
            .map((c) => c.trim())
        );
        i++;
      }

      blocks.push(
        <div
          key={`tbl-${i}`}
          className="my-3 overflow-x-auto rounded-lg border border-[#E6E2D8] dark:border-[#242933]"
        >
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-[#F8F6F0] dark:bg-[#111318] border-b border-[#E6E2D8] dark:border-[#242933]">
              <tr>
                {headerCells.map((h, idx) => (
                  <th
                    key={idx}
                    className="px-3 py-2 font-semibold text-[#171717] dark:text-white whitespace-nowrap"
                  >
                    {renderInlineFormatting(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-[#3F3F46] dark:text-[#D1D5DB] tabular-nums"
                    >
                      {renderInlineFormatting(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.startsWith('#### ')) {
      blocks.push(
        <h4
          key={`h4-${i}`}
          className="font-display text-lg font-semibold text-[#171717] dark:text-white mt-3.5 mb-1.5"
        >
          {renderInlineFormatting(line.slice(5))}
        </h4>
      );
      i++;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${i}`}
          className="font-display text-xl font-semibold text-[#171717] dark:text-white mt-1.5 mb-2"
        >
          {renderInlineFormatting(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    if (/^\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="list-decimal pl-5 space-y-1.5 my-2 text-sm text-[#3F3F46] dark:text-[#D1D5DB]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className="list-disc pl-5 space-y-1.5 my-2 text-sm text-[#3F3F46] dark:text-[#D1D5DB]"
        >
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (line.startsWith('> ')) {
      blocks.push(
        <p
          key={`bq-${i}`}
          className="my-2 px-3 py-2 rounded-lg bg-[#F8F6F0] dark:bg-[#111318] border-l-2 border-[#FF8A00] text-xs sm:text-sm text-[#3F3F46] dark:text-[#D1D5DB]"
        >
          {renderInlineFormatting(line.slice(2))}
        </p>
      );
      i++;
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="text-sm text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed my-2">
        {renderInlineFormatting(line)}
      </p>
    );
    i++;
  }

  return <div>{blocks}</div>;
};

export const Chat: React.FC = () => {
  const {
    user,
    aiMode,
    subjects,
    conflicts,
    chatThreads,
    setChatThreads,
    createChatThread,
    renameChatThread,
    deleteChatThread,
    clearChatThread,
    restoreChatThread,
    uploadDocument,
    addStudyTask,
    addToast,
  } = useApp();

  const [activeThreadId, setActiveThreadId] = useState<string>(chatThreads[0]?.id || '');
  const [threadSearch, setThreadSearch] = useState('');
  const [sidebarOpenDesktop, setSidebarOpenDesktop] = useState(true);
  const [mobileThreadsOpen, setMobileThreadsOpen] = useState(false);

  const [renamingThreadId, setRenamingThreadId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [threadPendingDelete, setThreadPendingDelete] = useState<ChatThread | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    threadId: string;
    messages: ChatMessage[];
    title: string;
  } | null>(null);

  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<string | undefined>(undefined);
  const [attachingPdf, setAttachingPdf] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [addedTaskMsgIds, setAddedTaskMsgIds] = useState<Record<string, boolean>>({});
  const [inspectedCitation, setInspectedCitation] = useState<SourceCitationType | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const threadSearchRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Ensure activeThreadId always points to a valid thread
  useEffect(() => {
    if (chatThreads.length === 0) return;
    if (!chatThreads.some((t) => t.id === activeThreadId)) {
      setActiveThreadId(chatThreads[0].id);
    }
  }, [chatThreads, activeThreadId]);

  const activeThread: ChatThread =
    chatThreads.find((t) => t.id === activeThreadId) ||
    chatThreads[0] || {
      id: 'thr-fallback',
      title: 'New academic query',
      updatedAt: 'Just now',
      updatedAtIso: new Date().toISOString(),
      messages: [],
    };

  // Auto-scroll when messages update or streaming progresses
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [activeThread.messages.length, streamingContent, isStreaming]);

  // Auto-resize multiline textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  // Keyboard shortcuts: / focuses composer, Ctrl/Cmd+K focuses thread search, Esc closes drawers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedCitation(null);
        setMobileThreadsOpen(false);
        setRenamingThreadId(null);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSidebarOpenDesktop(true);
        setMobileThreadsOpen(true);
        setTimeout(() => threadSearchRef.current?.focus(), 40);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (
        e.key === '/' &&
        tag !== 'input' &&
        tag !== 'textarea' &&
        tag !== 'select'
      ) {
        e.preventDefault();
        textareaRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Personalized starter prompts grouped by category
  const starterCategories = useMemo(() => {
    const primarySubject = subjects[0]?.code || 'CS501';
    const primaryName = subjects[0]?.name.split(' ')[0] || 'Core';
    const activeConflict = conflicts[0];

    return [
      {
        category: 'Attendance',
        icon: PieChart,
        prompts: [
          'What is the minimum attendance required?',
          'Show my attendance percentage breakdown.',
        ],
      },
      {
        category: 'Exams',
        icon: GraduationCap,
        prompts: [
          activeConflict
            ? `What is the ${activeConflict.courseCode} exam date?`
            : `When is my ${primarySubject} ${primaryName} exam?`,
          'Show all my upcoming exams.',
        ],
      },
      {
        category: 'Assignments',
        icon: CheckSquare,
        prompts: [
          'Which assignments are due soon?',
          `Create a study plan for ${primarySubject}.`,
        ],
      },
      {
        category: 'Timetable',
        icon: Calendar,
        prompts: [
          'Show my Friday timetable.',
          'What classes do I have on Monday?',
        ],
      },
      {
        category: 'Campus',
        icon: Compass,
        prompts: [
          'What campus events are coming up?',
        ],
      },
    ];
  }, [subjects, conflicts]);

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return chatThreads;
    return chatThreads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chatThreads, threadSearch]);

  const groupedThreads = useMemo(() => {
    const groups: Record<'Today' | 'Yesterday' | 'Earlier', ChatThread[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    for (const t of filteredThreads) {
      groups[getDateGroup(t.updatedAtIso)].push(t);
    }
    return groups;
  }, [filteredThreads]);

  const handleNewConversation = async () => {
    try {
      const created = await createChatThread('New academic query');
      setActiveThreadId(created.id);
      setInput('');
      setAttachedFile(undefined);
      setChatError(null);
      setUndoSnapshot(null);
      setMobileThreadsOpen(false);
      setTimeout(() => textareaRef.current?.focus(), 40);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not start thread',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleClearConfirm = async () => {
    try {
      const res = await clearChatThread(activeThread.id);
      if (res.previousMessages.length > 0) {
        setUndoSnapshot({
          threadId: activeThread.id,
          messages: res.previousMessages,
          title: res.previousTitle,
        });
      }
      setChatError(null);
      addToast({
        type: 'info',
        title: 'Conversation cleared',
        description: 'Use Undo in the toolbar to restore messages if needed.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Clear failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleUndoClear = async () => {
    if (!undoSnapshot) return;
    try {
      await restoreChatThread(
        undoSnapshot.threadId,
        undoSnapshot.messages,
        undoSnapshot.title
      );
      setActiveThreadId(undoSnapshot.threadId);
      setUndoSnapshot(null);
      addToast({ type: 'success', title: 'Conversation restored' });
    } catch {
      addToast({ type: 'error', title: 'Unable to restore thread' });
    }
  };

  const handleDeleteThread = async (thr: ChatThread) => {
    try {
      await deleteChatThread(thr.id);
      addToast({ type: 'info', title: 'Conversation deleted' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleSaveRename = async (threadId: string) => {
    const clean = renameValue.trim();
    setRenamingThreadId(null);
    if (!clean) return;
    try {
      await renameChatThread(threadId, clean);
    } catch {
      addToast({ type: 'error', title: 'Rename failed' });
    }
  };

  const handleAttachPdf = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      addToast({
        type: 'warning',
        title: 'PDF required',
        description: 'Attach a .pdf document so CampusOrbit can index its text.',
      });
      return;
    }
    setAttachingPdf(true);
    try {
      const res = await uploadDocument(file, 'Notice');
      setAttachedFile(res.document.fileName);
      addToast({
        type: 'success',
        title: 'PDF attached & indexed',
        description: `${res.document.fileName} (${res.document.chunkCount} chunks) is ready for Q&A.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Attachment failed',
        description: err instanceof Error ? err.message : 'Unable to upload PDF.',
      });
    } finally {
      setAttachingPdf(false);
    }
  };

  const sendPrompt = async (promptText: string, isRetry = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    setChatError(null);
    setLastFailedPrompt(null);
    setUndoSnapshot(null);

    let targetThreadId = activeThread.id;
    if (!targetThreadId || targetThreadId === 'thr-fallback') {
      const created = await createChatThread(trimmed.slice(0, 44));
      targetThreadId = created.id;
      setActiveThreadId(created.id);
    }

    const usedFile = attachedFile;
    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `msg-local-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAtIso: new Date().toISOString(),
        attachedFile: usedFile,
      };
      const nextTitle =
        activeThread.messages.length === 0 || activeThread.title === 'New academic query'
          ? trimmed.slice(0, 44) + (trimmed.length > 44 ? '...' : '')
          : activeThread.title;

      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                title: nextTitle,
                updatedAt: 'Just now',
                updatedAtIso: new Date().toISOString(),
                messages: [...t.messages, userMsg],
              }
            : t
        )
      );
      setInput('');
      setAttachedFile(undefined);
    }

    setIsStreaming(true);
    setStreamingContent('');

    await chatService.streamMessage(
      {
        threadId: targetThreadId,
        message: trimmed,
        attachedFile: usedFile,
      },
      {
        onChunk: (chunkText) => {
          setStreamingContent((prev) => prev + chunkText);
        },
        onDone: ({ thread }) => {
          setChatThreads((prev) =>
            prev.map((t) => (t.id === thread.id ? thread : t))
          );
          setStreamingContent('');
          setIsStreaming(false);
        },
        onError: (errMsg) => {
          setChatError(errMsg);
          setLastFailedPrompt(trimmed);
          setStreamingContent('');
          setIsStreaming(false);
        },
      }
    );
  };

  const handleRegenerate = async (assistantMessage: ChatMessage, idx: number) => {
    const precedingUser = [...activeThread.messages]
      .slice(0, idx)
      .reverse()
      .find((m) => m.role === 'user');
    if (!precedingUser || isStreaming) return;

    setChatError(null);
    setIsStreaming(true);
    setStreamingContent('');

    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, messages: t.messages.slice(0, idx) }
          : t
      )
    );

    await chatService.streamMessage(
      {
        threadId: activeThread.id,
        message: precedingUser.content,
        attachedFile: precedingUser.attachedFile,
        regenerateFromMessageId: assistantMessage.id,
      },
      {
        onChunk: (chunkText) => {
          setStreamingContent((prev) => prev + chunkText);
        },
        onDone: ({ thread }) => {
          setChatThreads((prev) =>
            prev.map((t) => (t.id === thread.id ? thread : t))
          );
          setStreamingContent('');
          setIsStreaming(false);
          addToast({ type: 'success', title: 'Response regenerated' });
        },
        onError: (errMsg) => {
          setChatError(errMsg);
          setStreamingContent('');
          setIsStreaming(false);
        },
      }
    );
  };

  const handleFeedback = async (msg: ChatMessage, vote: 'up' | 'down') => {
    const nextVote = msg.feedback === vote ? '' : vote;
    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msg.id ? { ...m, feedback: nextVote } : m
              ),
            }
          : t
      )
    );
    try {
      await chatService.submitFeedback(activeThread.id, msg.id, nextVote);
    } catch {
      // Non-critical feedback sync
    }
  };

  const handleAddMessageToPlanner = async (msg: ChatMessage) => {
    if (!msg.suggestedTask) return;
    try {
      await addStudyTask({
        title: msg.suggestedTask.title,
        courseCode: msg.suggestedTask.courseCode,
        remindAt: `${msg.suggestedTask.date} 18:00`,
        priority: 'high',
      });
      setAddedTaskMsgIds((prev) => ({ ...prev, [msg.id]: true }));
      addToast({
        type: 'success',
        title: 'Added to Study Planner',
        description: `"${msg.suggestedTask.title}" scheduled for ${msg.suggestedTask.date}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not add reminder',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      addToast({ type: 'error', title: 'Clipboard unavailable' });
    }
  };

  const latestAssistantMsg = useMemo(() => {
    const assistants = activeThread.messages.filter((m) => m.role === 'assistant');
    return assistants[assistants.length - 1];
  }, [activeThread.messages]);

  const statusText =
    aiMode === 'gemini-rag' ? 'Online · Gemini RAG' : 'Online · Demo RAG';

  const renderThreadListContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#0B0D10] text-white">
      <div className="p-3.5 border-b border-[#1F232C] space-y-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNewConversation}
            className="flex-1 min-h-[38px] px-3 py-2 rounded-lg bg-[#FF8A00] hover:bg-[#FF6A2A] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Chat</span>
          </button>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileThreadsOpen(false)}
              aria-label="Close threads drawer"
              className="p-2 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={!isMobile ? threadSearchRef : undefined}
            type="text"
            value={threadSearch}
            onChange={(e) => setThreadSearch(e.target.value)}
            placeholder="Search threads (Ctrl+K)"
            aria-label="Search conversations"
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#242933] bg-[#15181D] text-xs text-white placeholder:text-[#9CA3AF] focus:border-[#FF8A00] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {(['Today', 'Yesterday', 'Earlier'] as const).map((groupLabel) => {
          const items = groupedThreads[groupLabel];
          if (items.length === 0) return null;
          return (
            <div key={groupLabel}>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/45 px-2 mb-1.5">
                {groupLabel}
              </div>
              <div className="space-y-1">
                {items.map((thr) => {
                  const active = thr.id === activeThread.id;
                  const isEditing = renamingThreadId === thr.id;
                  const countLabel =
                    thr.messages.length === 0
                      ? 'Empty thread'
                      : thr.messages.length === 1
                      ? '1 message'
                      : `${thr.messages.length} messages`;

                  return (
                    <div
                      key={thr.id}
                      className={`group relative rounded-lg border transition-colors ${
                        active
                          ? 'border-[#FF8A00]/65 bg-[#15181D] text-white'
                          : 'border-transparent text-white/75 hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveRename(thr.id);
                          }}
                          className="p-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => void handleSaveRename(thr.id)}
                            aria-label="Rename conversation"
                            className="w-full px-2 py-1 rounded bg-[#0B0D10] border border-[#FF8A00] text-xs text-white focus:outline-none"
                          />
                        </form>
                      ) : (
                        <div className="flex items-start justify-between gap-1.5 p-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveThreadId(thr.id);
                              setMobileThreadsOpen(false);
                              setChatError(null);
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
                          >
                            <div className="text-xs font-medium truncate">{thr.title}</div>
                            <div className="text-[11px] text-white/50 mt-0.5 flex items-center gap-1.5">
                              <span>{countLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatRelativeTime(thr.updatedAtIso, thr.updatedAt)}</span>
                            </div>
                          </button>

                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingThreadId(thr.id);
                                setRenameValue(thr.title);
                              }}
                              aria-label={`Rename ${thr.title}`}
                              className="p-1 rounded text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setThreadPendingDelete(thr)}
                              aria-label={`Delete ${thr.title}`}
                              className="p-1 rounded text-white/60 hover:text-[#E94F4F] hover:bg-[#E94F4F]/15 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {filteredThreads.length === 0 && (
          <p className="text-xs text-white/50 text-center py-6">
            No threads match “{threadSearch}”.
          </p>
        )}
      </div>

      <div className="p-3 border-t border-[#1F232C] text-[11px] text-white/55 shrink-0">
        Shortcut: <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono">/</kbd> to type ·{' '}
        <kbd className="px-1 py-0.5 rounded bg-white/10 font-mono">Ctrl+K</kbd> search
      </div>
    </div>
  );

  const msgCountLabel =
    activeThread.messages.length === 0
      ? '0 messages'
      : activeThread.messages.length === 1
      ? '1 message'
      : `${activeThread.messages.length} messages`;

  return (
    <DashboardLayout>
      <PageHeader
        title="AI Academic Assistant"
        subtitle={`${user.name} (${user.usn}) · ${statusText}`}
      />

      {/* FIXED-HEIGHT WORKSPACE CONTAINER (Only message viewport scrolls) */}
      <div className="relative flex rounded-2xl border border-[#E6E2D8] dark:border-[#242933] overflow-hidden bg-white dark:bg-[#15181D] h-[calc(100vh-12.5rem)] min-h-[540px] max-h-[820px]">
        {/* Desktop Collapsible Thread Rail */}
        {sidebarOpenDesktop && (
          <aside className="hidden lg:flex w-72 shrink-0 border-r border-[#242933] flex-col">
            {renderThreadListContent(false)}
          </aside>
        )}

        {/* Mobile Slide-Over Thread Drawer */}
        <AnimatePresence>
          {mobileThreadsOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 z-50 bg-black/65 flex"
              onClick={() => setMobileThreadsOpen(false)}
            >
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
                className="w-72 max-w-[85vw] h-full"
                onClick={(e) => e.stopPropagation()}
              >
                {renderThreadListContent(true)}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Chat Panel */}
        <div className="flex-1 min-w-0 flex flex-col h-full">
          {/* Chat Toolbar */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpenDesktop((p) => !p)}
                aria-label={sidebarOpenDesktop ? 'Collapse thread sidebar' : 'Expand thread sidebar'}
                className="hidden lg:inline-flex p-2 rounded-lg border border-[#E6E2D8] dark:border-[#242933] text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white hover:border-[#FF8A00] transition-colors cursor-pointer"
              >
                {sidebarOpenDesktop ? (
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileThreadsOpen(true)}
                aria-label="Open conversations list"
                className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] text-xs font-medium text-[#171717] dark:text-white cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                <span>Threads ({chatThreads.length})</span>
              </button>

              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#171717] dark:text-white truncate">
                  {activeThread.title}
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  {msgCountLabel} · {formatRelativeTime(activeThread.updatedAtIso, activeThread.updatedAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {undoSnapshot && undoSnapshot.threadId === activeThread.id && (
                <button
                  type="button"
                  onClick={handleUndoClear}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FF8A00]/55 bg-[#FF8A00]/10 text-xs font-semibold text-[#FF8A00] hover:bg-[#FF8A00]/20 transition-colors cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Undo Clear</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                disabled={activeThread.messages.length === 0 || isStreaming}
                aria-label="Clear conversation"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#E94F4F] hover:border-[#E94F4F]/40 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>

          {/* Scrollable Message Viewport */}
          <div
            aria-live="polite"
            className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F8F6F0]/60 dark:bg-[#0B0D10]/60"
          >
            {activeThread.messages.length === 0 && !isStreaming ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: MOTION_EASE }}
                className="py-3 max-w-3xl mx-auto"
              >
                <div className="text-center mb-5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B0D10] text-[#FF8A00] flex items-center justify-center mx-auto mb-2.5 shadow-[0_6px_18px_rgba(255,138,0,0.16)]">
                    <Cpu className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#171717] dark:text-white">
                    Ask <span className="italic text-[#FF8A00]">CampusOrbit</span>
                  </h3>
                  <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                    Personalized academic assistant for {user.name} (USN {user.usn})
                  </p>
                </div>

                {/* Categorized Starter Prompts Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {starterCategories.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <div
                        key={cat.category}
                        className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-3.5 space-y-2"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#FF8A00]">
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{cat.category}</span>
                        </div>
                        <div className="space-y-1.5">
                          {cat.prompts.map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => sendPrompt(prompt)}
                              className="w-full text-left px-2.5 py-2 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0]/70 dark:bg-[#111318] hover:border-[#FF8A00] text-xs font-medium text-[#171717] dark:text-[#E5E7EB] transition-colors cursor-pointer"
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              activeThread.messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLatestAssistant =
                  !isUser && latestAssistantMsg?.id === msg.id && !isStreaming;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Avatar */}
                    <div className="shrink-0 mt-1">
                      {isUser ? (
                        <StudentAvatar
                          name={user.name}
                          avatarUrl={user.avatarUrl}
                          sizeClass="w-8 h-8"
                          textSizeClass="text-[11px]"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#0B0D10] border border-[#242933] flex items-center justify-center">
                          <BrandLogo compact />
                        </div>
                      )}
                    </div>

                    {/* Message Bubble */}
                    <div
                      className={`max-w-3xl rounded-2xl p-4 sm:p-5 ${
                        isUser
                          ? 'bg-[#0B0D10] text-white border border-[#242933]'
                          : 'flex-1 min-w-0 border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-2 text-xs opacity-75">
                        <span className="font-semibold flex items-center gap-2">
                          <span>{isUser ? user.name : 'CampusOrbit'}</span>
                          {!isUser && msg.agent && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F8F6F0] dark:bg-[#111318] border border-[#E6E2D8] dark:border-[#242933] text-[#FF8A00]">
                              {msg.agent}
                            </span>
                          )}
                        </span>
                        <span className="font-mono-tabular text-[11px]">{msg.timestamp}</span>
                      </div>

                      {msg.attachedFile && (
                        <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-xs text-[#F4B740] font-medium">
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Attached: {msg.attachedFile}</span>
                        </div>
                      )}

                      {isUser ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <>
                          <MarkdownContent content={msg.content} />

                          {msg.citations && msg.citations.length > 0 && (
                            <SourceCitation
                              citations={msg.citations}
                              onInspectCitation={(cit) => setInspectedCitation(cit)}
                            />
                          )}

                          {/* Action Bar */}
                          <div className="mt-3.5 pt-3 border-t border-[#E6E2D8] dark:border-[#242933] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.content)}
                                aria-label="Copy answer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#2E9B6B]" aria-hidden="true" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRegenerate(msg, idx)}
                                disabled={isStreaming}
                                aria-label="Regenerate answer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#FF8A00] disabled:opacity-40 transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Regenerate</span>
                              </button>

                              <div className="flex items-center gap-1 border-l border-[#E6E2D8] dark:border-[#242933] pl-3">
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg, 'up')}
                                  aria-label="Helpful response"
                                  aria-pressed={msg.feedback === 'up'}
                                  className={`p-1 rounded transition-colors cursor-pointer ${
                                    msg.feedback === 'up'
                                      ? 'text-[#2E9B6B] bg-[#2E9B6B]/12'
                                      : 'text-[#6B7280] hover:text-[#2E9B6B]'
                                  }`}
                                >
                                  <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleFeedback(msg, 'down')}
                                  aria-label="Needs improvement"
                                  aria-pressed={msg.feedback === 'down'}
                                  className={`p-1 rounded transition-colors cursor-pointer ${
                                    msg.feedback === 'down'
                                      ? 'text-[#E94F4F] bg-[#E94F4F]/12'
                                      : 'text-[#6B7280] hover:text-[#E94F4F]'
                                  }`}
                                >
                                  <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {msg.suggestedTask && (
                              <button
                                type="button"
                                disabled={Boolean(addedTaskMsgIds[msg.id])}
                                onClick={() => handleAddMessageToPlanner(msg)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                  addedTaskMsgIds[msg.id]
                                    ? 'bg-[#2E9B6B]/12 text-[#2E9B6B]'
                                    : 'border border-[#FF8A00]/55 text-[#FF8A00] hover:bg-[#FF8A00]/10'
                                }`}
                              >
                                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {addedTaskMsgIds[msg.id]
                                    ? 'Added to Study Planner'
                                    : 'Add to Study Planner'}
                                </span>
                              </button>
                            )}
                          </div>

                          {/* Follow-up Chips on Latest Assistant Reply */}
                          {isLatestAssistant && msg.followUps && msg.followUps.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-dashed border-[#E6E2D8] dark:border-[#242933] flex flex-wrap gap-2">
                              {msg.followUps.slice(0, 3).map((fu) => (
                                <button
                                  key={fu}
                                  type="button"
                                  onClick={() => sendPrompt(fu)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] hover:border-[#FF8A00] text-xs font-medium text-[#171717] dark:text-[#E5E7EB] transition-colors cursor-pointer"
                                >
                                  {fu}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}

            {/* Live Streaming Assistant Bubble */}
            {isStreaming && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#0B0D10] border border-[#242933] flex items-center justify-center shrink-0 mt-1">
                  <BrandLogo compact />
                </div>
                <div className="flex-1 min-w-0 max-w-3xl rounded-2xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-4 sm:p-5">
                  <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-[#FF8A00]">
                    <span>CampusOrbit</span>
                    <span className="text-[11px] font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                      Streaming grounded answer...
                    </span>
                  </div>
                  {streamingContent ? (
                    <MarkdownContent content={streamingContent} />
                  ) : (
                    <OrbitLoader size="sm" label="Retrieving your records & PDF chunks..." />
                  )}
                </div>
              </div>
            )}

            {/* Error State with Retry Button */}
            {chatError && (
              <div
                role="alert"
                className="rounded-xl border border-[#E94F4F]/45 bg-[#E94F4F]/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#D94343] dark:text-[#FCA5A5]"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{chatError}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => sendPrompt(lastFailedPrompt, true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E94F4F] text-white font-semibold hover:bg-[#DC2626] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Pinned Bottom Multiline Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendPrompt(input);
            }}
            className="p-3.5 sm:p-4 border-t border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] shrink-0"
          >
            {attachedFile && (
              <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] text-xs">
                <FileText className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                <span className="font-medium text-[#171717] dark:text-white truncate max-w-[220px]">
                  {attachedFile}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachedFile(undefined)}
                  aria-label="Remove attached PDF"
                  className="text-[#6B7280] hover:text-[#E94F4F] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleAttachPdf(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={attachingPdf || isStreaming}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach campus PDF circular"
                title="Attach PDF to index & query"
                className="w-10 h-10 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] flex items-center justify-center text-[#6B7280] hover:text-[#FF8A00] hover:border-[#FF8A00]/65 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Paperclip className="w-4 h-4" aria-hidden="true" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendPrompt(input);
                  }
                }}
                placeholder="Ask about your attendance, exams, deadlines, or circulars... (Enter to send, Shift+Enter for newline)"
                aria-label="Chat message input"
                className="flex-1 min-w-0 min-h-[42px] max-h-32 px-3.5 py-2.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] text-sm text-[#171717] dark:text-white placeholder:text-[#6B7280] focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.12)] focus:outline-none resize-none leading-snug"
              />

              <button
                type="submit"
                disabled={!input.trim() || isStreaming}
                aria-label="Send message"
                className="h-[42px] px-4 rounded-lg bg-[#FF8A00] hover:bg-[#FF6A2A] active:scale-95 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              <span>Answers are grounded in your college documents</span>
              <span className="hidden sm:inline">Shift + Enter for new line</span>
            </div>
          </form>
        </div>
      </div>

      {/* Source Passage Modal */}
      <Modal
        open={Boolean(inspectedCitation)}
        onClose={() => setInspectedCitation(null)}
        title={inspectedCitation?.documentTitle || 'Source Passage'}
        description={
          inspectedCitation
            ? `${inspectedCitation.section} · Page ${inspectedCitation.page}`
            : undefined
        }
      >
        {inspectedCitation && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF8A00] mb-2">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Quoted ChromaDB Passage</span>
              </div>
              <p className="text-sm text-[#171717] dark:text-[#F8F6F0] leading-relaxed">
                “{inspectedCitation.excerpt}”
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Clear Thread */}
      <ConfirmationDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearConfirm}
        title="Clear this conversation?"
        message="Messages in this thread will be cleared. You can immediately restore them using the Undo Clear button."
        confirmLabel="Clear Messages"
      />

      {/* Confirm Delete Thread */}
      <ConfirmationDialog
        open={Boolean(threadPendingDelete)}
        onClose={() => setThreadPendingDelete(null)}
        onConfirm={() => {
          if (threadPendingDelete) {
            void handleDeleteThread(threadPendingDelete);
          }
        }}
        title="Delete conversation thread?"
        message={`Are you sure you want to delete "${threadPendingDelete?.title || 'this thread'}"?`}
        confirmLabel="Delete Thread"
      />
    </DashboardLayout>
  );
};
