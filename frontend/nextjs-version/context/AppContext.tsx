'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_DOCUMENTS,
  INITIAL_DOCUMENT_INSIGHTS,
  INITIAL_EVENTS,
  INITIAL_EXAMINATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_STUDENT_PROFILE,
  INITIAL_STUDY_TASKS,
  INITIAL_SUBJECTS,
  INITIAL_SUBJECT_GOALS,
  INITIAL_TIMETABLE,
} from '../data/mockData';
import {
  Assignment,
  AttendanceSubject,
  CampusDocument,
  CampusEvent,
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
} from '../types';
import { sanitizeAvatarUrl } from '../utils/datasetAdapter';

const STORAGE_KEY = 'campusorbit_dataset_state_v2';

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  reducedMotion: false,
  highContrast: false,
  emailAlerts: true,
  attendanceWarnings: true,
  examReminders: true,
  eventDigests: true,
  attendanceThreshold: INITIAL_STUDENT_PROFILE.attendanceThreshold,
};

interface PersistedState {
  isAuthenticated: boolean;
  user: StudentProfile;
  settings: UserSettings;
  assignments: Assignment[];
  attendance: AttendanceSubject[];
  documents: CampusDocument[];
  studyTasks: StudyTask[];
  events: CampusEvent[];
  notifications: NotificationItem[];
}

interface AppContextValue {
  isAuthenticated: boolean;
  user: StudentProfile;
  subjects: Subject[];
  settings: UserSettings;
  assignments: Assignment[];
  examinations: Examination[];
  attendance: AttendanceSubject[];
  timetable: TimetableSlot[];
  documents: CampusDocument[];
  documentInsights: DocumentInsight[];
  studyTasks: StudyTask[];
  subjectGoals: SubjectGoal[];
  events: CampusEvent[];
  notifications: NotificationItem[];
  unreadCount: number;
  toasts: ToastMessage[];
  loginSuccess: (profile: StudentProfile) => void;
  logout: () => void;
  updateProfile: (updated: Partial<StudentProfile>) => void;
  updateSettings: (updated: Partial<UserSettings>) => void;
  toggleTheme: () => void;
  toggleAssignmentStatus: (id: string) => void;
  toggleStudyTask: (id: string) => void;
  addStudyTasks: (newTasks: StudyTask[]) => void;
  adjustSubjectAttendance: (id: string, deltaAttended: number, deltaTotal: number) => void;
  addDocument: (doc: CampusDocument) => void;
  toggleEventRegistration: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<StudentProfile>(INITIAL_STUDENT_PROFILE);
  const [subjects] = useState<Subject[]>(INITIAL_SUBJECTS);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [assignments, setAssignments] = useState<Assignment[]>(INITIAL_ASSIGNMENTS);
  const [examinations] = useState<Examination[]>(INITIAL_EXAMINATIONS);
  const [attendance, setAttendance] = useState<AttendanceSubject[]>(INITIAL_ATTENDANCE);
  const [timetable] = useState<TimetableSlot[]>(INITIAL_TIMETABLE);
  const [documents, setDocuments] = useState<CampusDocument[]>(INITIAL_DOCUMENTS);
  const [documentInsights] = useState<DocumentInsight[]>(INITIAL_DOCUMENT_INSIGHTS);
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(INITIAL_STUDY_TASKS);
  const [subjectGoals] = useState<SubjectGoal[]>(INITIAL_SUBJECT_GOALS);
  const [events, setEvents] = useState<CampusEvent[]>(INITIAL_EVENTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const hydratedRef = useRef(false);

  // SSR-safe hydration from localStorage after mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState> & {
          user?: Partial<StudentProfile> & { studentId?: string };
        };
        if (typeof parsed.isAuthenticated === 'boolean') {
          setIsAuthenticated(parsed.isAuthenticated);
        }
        if (parsed.user) {
          setUser({
            ...INITIAL_STUDENT_PROFILE,
            ...parsed.user,
            usn: parsed.user.usn || parsed.user.studentId || INITIAL_STUDENT_PROFILE.usn,
            avatarUrl: sanitizeAvatarUrl(parsed.user.avatarUrl),
          });
        }
        if (parsed.settings) {
          setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        }
        if (parsed.assignments) setAssignments(parsed.assignments);
        if (parsed.attendance) setAttendance(parsed.attendance);
        if (parsed.documents) setDocuments(parsed.documents);
        if (parsed.studyTasks) setStudyTasks(parsed.studyTasks);
        if (parsed.events) setEvents(parsed.events);
        if (parsed.notifications) setNotifications(parsed.notifications);
      }
    } catch {
      // Ignore corrupted storage
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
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

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const payload: PersistedState = {
        isAuthenticated,
        user,
        settings,
        assignments,
        attendance,
        documents,
        studyTasks,
        events,
        notifications,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isAuthenticated,
    user,
    settings,
    assignments,
    attendance,
    documents,
    studyTasks,
    events,
    notifications,
  ]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const loginSuccess = (profile: StudentProfile) => {
    setUser({ ...profile, avatarUrl: sanitizeAvatarUrl(profile.avatarUrl) });
    setIsAuthenticated(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('cc_demo_token', 'demo-session-token');
    }
    addToast({
      type: 'success',
      title: `Welcome back, ${profile.name.split(' ')[0]}`,
      description: `Signed in as ${profile.username} (USN ${profile.usn}).`,
    });
  };

  const logout = () => {
    setIsAuthenticated(false);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('cc_demo_token');
    }
    addToast({
      type: 'info',
      title: 'Signed out',
      description: 'Your demo session has been closed.',
    });
  };

  const updateProfile = (updated: Partial<StudentProfile>) => {
    setUser((prev) => ({
      ...prev,
      ...updated,
      avatarUrl: sanitizeAvatarUrl(updated.avatarUrl ?? prev.avatarUrl),
    }));
    addToast({
      type: 'success',
      title: 'Profile updated',
      description: 'Student details saved locally.',
    });
  };

  const updateSettings = (updated: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const toggleAssignmentStatus = (id: string) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const nextStatus = a.status === 'completed' ? 'pending' : 'completed';
        return { ...a, status: nextStatus };
      })
    );
  };

  const toggleStudyTask = (id: string) => {
    setStudyTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const addStudyTasks = (newTasks: StudyTask[]) => {
    setStudyTasks((prev) => [...newTasks, ...prev]);
  };

  const adjustSubjectAttendance = (id: string, deltaAttended: number, deltaTotal: number) => {
    setAttendance((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextTotal = Math.max(1, item.total + deltaTotal);
        const nextAttended = Math.max(0, Math.min(nextTotal, item.attended + deltaAttended));
        return { ...item, attended: nextAttended, total: nextTotal };
      })
    );
  };

  const addDocument = (doc: CampusDocument) => {
    setDocuments((prev) => [doc, ...prev]);
  };

  const toggleEventRegistration = (id: string) => {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== id) return evt;
        return {
          ...evt,
          registered: !evt.registered,
        };
      })
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast({
      type: 'success',
      title: 'All notifications marked as read',
    });
  };

  const resetDemoData = () => {
    setUser(INITIAL_STUDENT_PROFILE);
    setAssignments(INITIAL_ASSIGNMENTS);
    setAttendance(INITIAL_ATTENDANCE);
    setDocuments(INITIAL_DOCUMENTS);
    setStudyTasks(INITIAL_STUDY_TASKS);
    setEvents(INITIAL_EVENTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettings(DEFAULT_SETTINGS);
    addToast({
      type: 'info',
      title: 'Demo workspace reset',
      description: 'Canonical dataset records restored to default values.',
    });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        user,
        subjects,
        settings,
        assignments,
        examinations,
        attendance,
        timetable,
        documents,
        documentInsights,
        studyTasks,
        subjectGoals,
        events,
        notifications,
        unreadCount,
        toasts,
        loginSuccess,
        logout,
        updateProfile,
        updateSettings,
        toggleTheme,
        toggleAssignmentStatus,
        toggleStudyTask,
        addStudyTasks,
        adjustSubjectAttendance,
        addDocument,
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
