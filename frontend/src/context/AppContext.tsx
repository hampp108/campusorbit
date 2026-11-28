import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService, type AuthResponse } from '../services/authService';
import { chatService } from '../services/chatService';
import { dashboardService } from '../services/dashboardService';
import { documentService } from '../services/documentService';
import type {
  Assignment,
  AttendanceSubject,
  CampusDocument,
  CampusEvent,
  ChatMessage,
  ChatThread,
  ConflictResolutionHistoryItem,
  DocumentCategory,
  DocumentConflict,
  DocumentInsight,
  Examination,
  NotificationItem,
  StudentProfile,
  StudyTask,
  Subject,
  SubjectGoal,
  TimetableSlot,
  ToastMessage,
  UserSettings,
  WorkspacePayload,
} from '../types';

const UI_THEME_KEY = 'campusorbit_ui_theme_v1';

const EMPTY_PROFILE: StudentProfile = {
  id: '',
  userId: 0,
  username: '',
  name: '',
  usn: '',
  department: '',
  semester: '',
  semesterNumber: 1,
  attendanceThreshold: 75,
  email: '',
  university: '',
  avatarUrl: '',
};

const DEFAULT_SETTINGS: UserSettings = {
  theme: (typeof window !== 'undefined' && localStorage.getItem(UI_THEME_KEY) === 'dark') ? 'dark' : 'light',
  reducedMotion: false,
  highContrast: false,
  emailAlerts: true,
  attendanceWarnings: true,
  examReminders: true,
  eventDigests: true,
  attendanceThreshold: 75,
};

function createEmptyWorkspace(user: StudentProfile): WorkspacePayload {
  return {
    user,
    subjects: [],
    settings: { ...DEFAULT_SETTINGS },
    assignments: [],
    examinations: [],
    attendance: [],
    timetable: [],
    documents: [],
    documentInsights: [],
    conflicts: [],
    conflictHistory: [],
    studyTasks: [],
    events: [],
    notifications: [],
    chatThreads: [],
    aiMode: 'demo-rag',
  };
}

interface AppContextValue {
  sessionLoading: boolean;
  isAuthenticated: boolean;
  aiMode: 'gemini-rag' | 'demo-rag';
  user: StudentProfile;
  subjects: Subject[];
  settings: UserSettings;
  assignments: Assignment[];
  examinations: Examination[];
  attendance: AttendanceSubject[];
  timetable: TimetableSlot[];
  documents: CampusDocument[];
  documentInsights: DocumentInsight[];
  conflicts: DocumentConflict[];
  conflictHistory: ConflictResolutionHistoryItem[];
  studyTasks: StudyTask[];
  subjectGoals: SubjectGoal[];
  events: CampusEvent[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
  unreadCount: number;
  toasts: ToastMessage[];
  profileModalOpen: boolean;
  setProfileModalOpen: (open: boolean) => void;
  loginWithWorkspace: (auth: AuthResponse) => void;
  logout: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  updateProfile: (updated: Partial<StudentProfile>) => Promise<void>;
  uploadProfilePhoto: (dataUrl: string) => Promise<void>;
  removeProfilePhoto: () => Promise<void>;
  updateSettings: (updated: Partial<UserSettings>) => Promise<void>;
  toggleTheme: () => void;
  toggleAssignmentStatus: (id: string) => Promise<void>;
  toggleStudyTask: (id: string) => Promise<void>;
  addStudyTask: (input: {
    title: string;
    courseCode: string;
    remindAt: string;
    priority?: 'high' | 'medium' | 'low';
  }) => Promise<StudyTask | null>;
  adjustSubjectAttendance: (
    id: string,
    deltaAttended: number,
    deltaTotal: number
  ) => Promise<void>;
  uploadDocument: (file: File, category: DocumentCategory) => Promise<{
    document: CampusDocument;
    newConflicts: DocumentConflict[];
  }>;
  requestConflictRecommendation: (
    conflictId: string,
    doubleCheck?: boolean
  ) => Promise<DocumentConflict>;
  resolveConflict: (
    conflictId: string,
    decision: 'use_official' | 'use_revised' | 'flag_faculty'
  ) => Promise<void>;
  reopenConflict: (conflictId: string) => Promise<void>;
  setChatThreads: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  createChatThread: (title?: string) => Promise<ChatThread>;
  renameChatThread: (threadId: string, title: string) => Promise<void>;
  deleteChatThread: (threadId: string) => Promise<void>;
  clearChatThread: (threadId: string) => Promise<{
    previousMessages: ChatMessage[];
    previousTitle: string;
  }>;
  restoreChatThread: (
    threadId: string,
    messages: ChatMessage[],
    title?: string
  ) => Promise<void>;
  toggleEventRegistration: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionLoading, setSessionLoading] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [aiMode, setAiMode] = useState<'gemini-rag' | 'demo-rag'>('demo-rag');
  const [user, setUser] = useState<StudentProfile>(EMPTY_PROFILE);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [examinations, setExaminations] = useState<Examination[]>([]);
  const [attendance, setAttendance] = useState<AttendanceSubject[]>([]);
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [documents, setDocuments] = useState<CampusDocument[]>([]);
  const [documentInsights, setDocumentInsights] = useState<DocumentInsight[]>([]);
  const [conflicts, setConflicts] = useState<DocumentConflict[]>([]);
  const [conflictHistory, setConflictHistory] = useState<ConflictResolutionHistoryItem[]>([]);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyWorkspace = useCallback((payload: WorkspacePayload) => {
    setUser(payload.user);
    setSubjects(payload.subjects);
    setSettings(payload.settings);
    setAssignments(payload.assignments);
    setExaminations(payload.examinations);
    setAttendance(payload.attendance);
    setTimetable(payload.timetable);
    setDocuments(payload.documents);
    setDocumentInsights(payload.documentInsights);
    setConflicts(payload.conflicts);
    setConflictHistory(payload.conflictHistory);
    setStudyTasks(payload.studyTasks);
    setEvents(payload.events);
    setNotifications(payload.notifications);
    setChatThreads(payload.chatThreads);
    setAiMode(payload.aiMode);
    setIsAuthenticated(true);
  }, []);

  const clearWorkspace = useCallback(() => {
    setIsAuthenticated(false);
    setUser(EMPTY_PROFILE);
    setSubjects([]);
    setAssignments([]);
    setExaminations([]);
    setAttendance([]);
    setTimetable([]);
    setDocuments([]);
    setDocumentInsights([]);
    setConflicts([]);
    setConflictHistory([]);
    setStudyTasks([]);
    setEvents([]);
    setNotifications([]);
    setChatThreads([]);
    setProfileModalOpen(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrapSession() {
      try {
        const sessionRes = await authService.getSession();
        if (!sessionRes.authenticated) {
          if (!cancelled) clearWorkspace();
          return;
        }
        if (!cancelled && sessionRes.user) {
          const workspace = await dashboardService.fetchWorkspace();
          if (!cancelled) applyWorkspace(workspace);
        }
      } catch {
        if (!cancelled) clearWorkspace();
      } finally {
        if (!cancelled) setSessionLoading(false);
      }
    }
    bootstrapSession();
    return () => {
      cancelled = true;
    };
  }, [applyWorkspace, clearWorkspace]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(UI_THEME_KEY, settings.theme);
    } catch {
      // Ignore storage error
    }

    if (settings.reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }

    if (settings.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
  }, [settings]);

  const subjectGoals: SubjectGoal[] = useMemo(() => {
    return subjects.map((sub) => {
      const exam = examinations.find((e) => e.subjectId === sub.id);
      const pendingCount = assignments.filter(
        (a) => a.subjectId === sub.id && a.status !== 'completed'
      ).length;
      return {
        id: `goal-${sub.id}`,
        subjectId: sub.id,
        courseCode: sub.code,
        courseName: sub.name,
        subjectColor: sub.color,
        syllabusUnits: exam?.syllabusUnits || ['Core Modules'],
        examDate: exam?.date || '2026-12-15',
        daysRemaining: exam?.daysRemaining ?? 14,
        pendingAssignmentsCount: pendingCount,
      };
    });
  }, [subjects, examinations, assignments]);

  const loginWithWorkspace = useCallback(
    (auth: AuthResponse) => {
      applyWorkspace(auth.workspace);
      addToast({
        type: 'success',
        title: `Welcome back, ${auth.user.name.split(' ')[0]}`,
        description: `Signed in as ${auth.user.name} (USN ${auth.user.usn}).`,
      });
    },
    [applyWorkspace, addToast]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session state even if network request fails
    }
    clearWorkspace();
    addToast({
      type: 'info',
      title: 'Signed out',
      description: 'Your CampusOrbit session has been closed.',
    });
  }, [clearWorkspace, addToast]);

  const refreshWorkspace = useCallback(async () => {
    const workspace = await dashboardService.fetchWorkspace();
    applyWorkspace(workspace);
    addToast({
      type: 'success',
      title: 'Workspace refreshed',
      description: 'Your academic data has been updated.',
    });
  }, [applyWorkspace, addToast]);

  const updateProfile = useCallback(
    async (updated: Partial<StudentProfile>) => {
      const res = await dashboardService.updateProfile(updated);
      setUser(res.user);
      setSettings(res.settings);
      setAttendance(res.attendance);
      addToast({
        type: 'success',
        title: 'Profile updated',
        description: 'Your student profile has been saved.',
      });
    },
    [addToast]
  );

  const uploadProfilePhoto = useCallback(
    async (dataUrl: string) => {
      const res = await dashboardService.uploadProfilePhoto(dataUrl);
      setUser(res.user);
      addToast({
        type: 'success',
        title: 'Profile photo updated',
        description: 'Avatar updated across sidebar, header, profile, and chat.',
      });
    },
    [addToast]
  );

  const removeProfilePhoto = useCallback(async () => {
    const res = await dashboardService.removeProfilePhoto();
    setUser(res.user);
    addToast({
      type: 'info',
      title: 'Profile photo removed',
      description: 'Reverted to your initials avatar.',
    });
  }, [addToast]);

  const updateSettings = useCallback(
    async (updated: Partial<UserSettings>) => {
      setSettings((prev) => ({ ...prev, ...updated }));
      if (!isAuthenticated) return;
      try {
        const res = await dashboardService.updateSettings(updated);
        setSettings(res.settings);
        setUser(res.user);
        setAttendance(res.attendance);
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Could not save settings',
          description: err instanceof Error ? err.message : 'Please try again.',
        });
      }
    },
    [isAuthenticated, addToast]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ theme: nextTheme });
  }, [settings.theme, updateSettings]);

  const toggleAssignmentStatus = useCallback(async (id: string) => {
    const res = await dashboardService.toggleAssignment(id);
    setAssignments(res.assignments);
  }, []);

  const toggleStudyTask = useCallback(async (id: string) => {
    const res = await dashboardService.toggleReminder(id);
    setStudyTasks(res.studyTasks);
  }, []);

  const addStudyTask = useCallback(
    async (input: {
      title: string;
      courseCode: string;
      remindAt: string;
      priority?: 'high' | 'medium' | 'low';
    }): Promise<StudyTask | null> => {
      const res = await dashboardService.createReminder(input);
      setStudyTasks(res.studyTasks);
      return res.task;
    },
    []
  );

  const adjustSubjectAttendance = useCallback(
    async (id: string, deltaAttended: number, deltaTotal: number) => {
      const res = await dashboardService.adjustAttendance(id, deltaAttended, deltaTotal);
      setAttendance(res.attendance);
    },
    []
  );

  const uploadDocument = useCallback(
    async (file: File, category: DocumentCategory) => {
      const res = await documentService.uploadDocument(file, category);
      setDocuments(res.documents);
      setDocumentInsights(res.documentInsights);
      setConflicts(res.conflicts);
      setExaminations(res.examinations);
      setNotifications(res.notifications);
      return { document: res.document, newConflicts: res.newConflicts };
    },
    []
  );

  const requestConflictRecommendation = useCallback(
    async (conflictId: string, doubleCheck = false) => {
      const res = await documentService.requestRecommendation(conflictId, doubleCheck);
      setConflicts((prev) =>
        prev.map((c) => (c.id === conflictId ? res.conflict : c))
      );
      return res.conflict;
    },
    []
  );

  const resolveConflict = useCallback(
    async (conflictId: string, decision: 'use_official' | 'use_revised' | 'flag_faculty') => {
      const res = await documentService.resolveConflict(conflictId, decision);
      setConflicts(res.conflicts);
      setConflictHistory(res.conflictHistory);
      setExaminations(res.examinations);
      setDocuments(res.documents);
      setDocumentInsights(res.documentInsights);
      if (res.notifications) {
        setNotifications(res.notifications);
      }
    },
    []
  );

  const reopenConflict = useCallback(async (conflictId: string) => {
    const res = await documentService.reopenConflict(conflictId);
    setConflicts(res.conflicts);
    setConflictHistory(res.conflictHistory);
    setExaminations(res.examinations);
    setDocuments(res.documents);
    setDocumentInsights(res.documentInsights);
  }, []);

  const createChatThread = useCallback(async (title?: string) => {
    const res = await chatService.createThread(title);
    setChatThreads(res.chatThreads);
    return res.thread;
  }, []);

  const renameChatThread = useCallback(async (threadId: string, title: string) => {
    const res = await chatService.renameThread(threadId, title);
    setChatThreads(res.chatThreads);
  }, []);

  const deleteChatThread = useCallback(async (threadId: string) => {
    const res = await chatService.deleteThread(threadId);
    setChatThreads(res.chatThreads);
  }, []);

  const clearChatThread = useCallback(async (threadId: string) => {
    const res = await chatService.clearThread(threadId);
    setChatThreads(res.chatThreads);
    return {
      previousMessages: res.previousMessages,
      previousTitle: res.previousTitle,
    };
  }, []);

  const restoreChatThread = useCallback(
    async (threadId: string, messages: ChatMessage[], title?: string) => {
      const res = await chatService.restoreThread(threadId, messages, title);
      setChatThreads(res.chatThreads);
    },
    []
  );

  const toggleEventRegistration = useCallback(async (id: string) => {
    const res = await dashboardService.toggleEvent(id);
    setEvents(res.events);
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    const res = await dashboardService.toggleNotification(id);
    setNotifications(res.notifications);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const res = await dashboardService.markAllNotificationsRead();
    setNotifications(res.notifications);
    addToast({
      type: 'success',
      title: 'All notifications marked as read',
    });
  }, [addToast]);

  const resetDemoData = useCallback(async () => {
    const workspace = await dashboardService.resetWorkspace();
    applyWorkspace(workspace);
    addToast({
      type: 'info',
      title: 'Workspace reset',
      description: `Restored ${workspace.user.name}'s seeded academic records.`,
    });
  }, [applyWorkspace, addToast]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        sessionLoading,
        isAuthenticated,
        aiMode,
        user,
        subjects,
        settings,
        assignments,
        examinations,
        attendance,
        timetable,
        documents,
        documentInsights,
        conflicts,
        conflictHistory,
        studyTasks,
        subjectGoals,
        events,
        notifications,
        chatThreads,
        unreadCount,
        toasts,
        profileModalOpen,
        setProfileModalOpen,
        loginWithWorkspace,
        logout,
        refreshWorkspace,
        updateProfile,
        uploadProfilePhoto,
        removeProfilePhoto,
        updateSettings,
        toggleTheme,
        toggleAssignmentStatus,
        toggleStudyTask,
        addStudyTask,
        adjustSubjectAttendance,
        uploadDocument,
        requestConflictRecommendation,
        resolveConflict,
        reopenConflict,
        setChatThreads,
        createChatThread,
        renameChatThread,
        deleteChatThread,
        clearChatThread,
        restoreChatThread,
        toggleEventRegistration,
        markNotificationRead,
        markAllNotificationsRead,
        addToast,
        dismissToast,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
