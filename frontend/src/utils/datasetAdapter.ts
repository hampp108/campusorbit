import {
  DBMS_EXAM_NOTICE_CONFLICT,
  DEMO_REFERENCE_DATE,
  DEMO_USER_USN_MAP,
} from '../data/canonicalDataset';
import {
  Assignment,
  AssignmentStatus,
  AttendanceSubject,
  CampusDocument,
  CampusEvent,
  ChatMessage,
  ChatThread,
  DatasetAlertRecord,
  DatasetAssignmentRecord,
  DatasetAttendanceRecord,
  DatasetChatMessageRecord,
  DatasetDocumentRecord,
  DatasetEventRecord,
  DatasetExamRecord,
  DatasetReminderRecord,
  DatasetSubject,
  DatasetTimetableRecord,
  DatasetUser,
  DocumentInsight,
  Examination,
  NotificationCategory,
  NotificationItem,
  PriorityLevel,
  SourceCitation,
  StudentProfile,
  StudyTask,
  Subject,
  SubjectGoal,
  TimetableSlot,
  Weekday,
} from '../types';
import { evaluateOverallAttendance, evaluateSubjectAttendance } from './attendance';

export const ASSETS = {
  heroSpace: '/src/assets/images/hero_cosmic_campus_1795802640849.jpg',
  authCosmic: '/src/assets/images/auth_cosmic_horizon_1795802640503.jpg',
  eventHackathon: '/src/assets/images/event_hackathon_1795802641831.jpg',
  eventSeminar: '/src/assets/images/event_ai_seminar_1795802641740.jpg',
  eventCultural: '/src/assets/images/event_cultural_night_1795802641648.jpg',
  studentAvatar: '/src/assets/images/avatar_student_1795802642559.jpg',
};

// ============================================================================
// Subject Relationship Helpers (Foreign-Key Resolution via subject_id)
// ============================================================================

export function createSubjectLookup(subjects: DatasetSubject[]): Map<number, Subject> {
  const map = new Map<number, Subject>();
  for (const subject of subjects) {
    map.set(subject.id, {
      id: subject.id,
      code: subject.code,
      name: subject.name,
      color: subject.color,
    });
  }
  return map;
}

export function resolveSubjectById(
  subjectLookup: Map<number, Subject>,
  subjectId: number
): Subject {
  return (
    subjectLookup.get(subjectId) ?? {
      id: subjectId,
      code: `SUB-${subjectId}`,
      name: `Subject ${subjectId}`,
      color: '#6b7280',
    }
  );
}

// ============================================================================
// Date & Deadline Utilities
// ============================================================================

export function parseIsoDateOnly(dateStr: string): Date {
  const datePart = dateStr.split('T')[0];
  const [year, month, day] = datePart.split('-').map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function calculateDaysRemaining(
  targetDate: string,
  referenceDate: string = DEMO_REFERENCE_DATE
): number {
  const target = parseIsoDateOnly(targetDate).getTime();
  const ref = parseIsoDateOnly(referenceDate).getTime();
  return Math.round((target - ref) / (1000 * 60 * 60 * 24));
}

export function derivePriorityFromDeadline(
  targetDate: string,
  referenceDate: string = DEMO_REFERENCE_DATE
): PriorityLevel {
  const days = calculateDaysRemaining(targetDate, referenceDate);
  if (days <= 5) return 'high';
  if (days <= 12) return 'medium';
  return 'low';
}

export function formatDisplayDate(dateStr: string): string {
  const d = parseIsoDateOnly(dateStr);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatReminderDateTime(isoDateTime: string): {
  dateLabel: string;
  timeLabel: string;
} {
  const [datePart, timePart = '09:00:00'] = isoDateTime.split('T');
  const [hourStr = '09', minStr = '00'] = timePart.split(':');
  const hour24 = Number(hourStr);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return {
    dateLabel: formatDisplayDate(datePart),
    timeLabel: `${String(hour12).padStart(2, '0')}:${minStr} ${period}`,
  };
}

export function formatAlertTimestamp(isoDateTime: string): string {
  const { dateLabel, timeLabel } = formatReminderDateTime(isoDateTime);
  return `${dateLabel} · ${timeLabel}`;
}

export function getWeekdayFromIsoDate(dateStr: string): Weekday {
  const weekdays: Weekday[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ];
  const d = parseIsoDateOnly(dateStr);
  const utcDay = d.getUTCDay(); // 0=Sun, 1=Mon...6=Sat
  if (utcDay === 0) return 'Monday';
  return weekdays[utcDay - 1] ?? 'Friday';
}

// ============================================================================
// Dataset Mappers
// ============================================================================

export function mapUserToProfile(raw: DatasetUser): StudentProfile {
  const mappedUsn = raw.usn || DEMO_USER_USN_MAP[raw.username] || '';
  return {
    id: `user-${raw.id}`,
    userId: raw.id,
    username: raw.username,
    name: raw.name,
    email: raw.email,
    usn: mappedUsn,
    department: raw.branch,
    semester: `Semester ${raw.semester}`,
    semesterNumber: raw.semester,
    attendanceThreshold: raw.attendance_threshold,
    avatarUrl: raw.avatarUrl ?? ASSETS.studentAvatar,
  };
}

export function mapAttendanceList(
  records: DatasetAttendanceRecord[],
  subjects: DatasetSubject[],
  requiredPercentage: number = 75
): AttendanceSubject[] {
  const lookup = createSubjectLookup(subjects);
  return records.map((rec) => {
    const subject = resolveSubjectById(lookup, rec.subject_id);
    return {
      id: `att-${rec.id}`,
      recordId: rec.id,
      subjectId: rec.subject_id,
      courseCode: subject.code,
      courseName: subject.name,
      subjectColor: subject.color,
      attended: rec.attended,
      total: rec.total,
      requiredPercentage,
    };
  });
}

export function mapAssignmentList(
  records: DatasetAssignmentRecord[],
  subjects: DatasetSubject[],
  referenceDate: string = DEMO_REFERENCE_DATE
): Assignment[] {
  const lookup = createSubjectLookup(subjects);
  return records
    .map((rec) => {
      const subject = resolveSubjectById(lookup, rec.subject_id);
      const daysRemaining = calculateDaysRemaining(rec.due_date, referenceDate);
      const status: AssignmentStatus =
        rec.status !== 'completed' && daysRemaining < 0 ? 'overdue' : rec.status;
      return {
        id: `asg-${rec.id}`,
        recordId: rec.id,
        subjectId: rec.subject_id,
        title: rec.title,
        courseCode: subject.code,
        courseName: subject.name,
        subjectColor: subject.color,
        dueDate: rec.due_date,
        status,
        priority: derivePriorityFromDeadline(rec.due_date, referenceDate),
        sourceDoc: rec.source_doc,
      };
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function mapExamList(
  records: DatasetExamRecord[],
  subjects: DatasetSubject[],
  referenceDate: string = DEMO_REFERENCE_DATE
): Examination[] {
  const lookup = createSubjectLookup(subjects);
  return records
    .map((rec) => {
      const subject = resolveSubjectById(lookup, rec.subject_id);
      const syllabusUnits = rec.syllabus
        .split(';')
        .map((unit) => unit.trim())
        .filter(Boolean);
      const hasDbmsConflict = rec.subject_id === DBMS_EXAM_NOTICE_CONFLICT.subjectId;
      return {
        id: `exm-${rec.id}`,
        recordId: rec.id,
        subjectId: rec.subject_id,
        courseCode: subject.code,
        courseName: subject.name,
        subjectColor: subject.color,
        date: rec.exam_date,
        syllabus: rec.syllabus,
        syllabusUnits,
        daysRemaining: calculateDaysRemaining(rec.exam_date, referenceDate),
        conflict: hasDbmsConflict ? DBMS_EXAM_NOTICE_CONFLICT : undefined,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function mapTimetableList(
  records: DatasetTimetableRecord[],
  subjects: DatasetSubject[]
): TimetableSlot[] {
  const lookup = createSubjectLookup(subjects);
  return records.map((rec) => {
    const subject = resolveSubjectById(lookup, rec.subject_id);
    return {
      id: `tt-${rec.id}`,
      recordId: rec.id,
      subjectId: rec.subject_id,
      day: rec.day,
      startTime: rec.start_time,
      endTime: rec.end_time,
      courseCode: subject.code,
      courseName: subject.name,
      subjectColor: subject.color,
      room: rec.room,
      isDatasetRecord: true,
    };
  });
}

export function mapRemindersToStudyTasks(
  reminders: DatasetReminderRecord[],
  subjects: DatasetSubject[],
  assignments: DatasetAssignmentRecord[],
  exams: DatasetExamRecord[],
  referenceDate: string = DEMO_REFERENCE_DATE
): StudyTask[] {
  const lookup = createSubjectLookup(subjects);

  return reminders
    .map((rem) => {
      const lower = rem.text.toLowerCase();
      const matchedAssignment = assignments.find((a) =>
        lower.includes(a.title.toLowerCase())
      );
      const matchedExam =
        exams.find((ex) => {
          const subj = resolveSubjectById(lookup, ex.subject_id);
          return (
            lower.includes('dbms') && subj.code === 'CS501'
          ) || lower.includes(subj.name.toLowerCase()) || lower.includes(subj.code.toLowerCase());
        }) || undefined;

      const subjectId = matchedAssignment?.subject_id ?? matchedExam?.subject_id ?? 1;
      const subject = resolveSubjectById(lookup, subjectId);
      const { dateLabel, timeLabel } = formatReminderDateTime(rem.remind_at);
      const dateOnly = rem.remind_at.split('T')[0];

      const relationLabel = matchedAssignment
        ? `Linked to assignment due ${matchedAssignment.due_date}`
        : matchedExam
        ? `Exam prep · ${subject.code} (${matchedExam.exam_date})`
        : 'Study reminder';

      return {
        id: `rem-${rem.id}`,
        recordId: rem.id,
        title: rem.text,
        subjectId,
        courseCode: subject.code,
        courseName: subject.name,
        remindAt: rem.remind_at,
        dateLabel,
        timeLabel,
        completed: rem.done === 1,
        priority: derivePriorityFromDeadline(dateOnly, referenceDate),
        relationLabel,
        sourceType: 'reminder' as const,
      };
    })
    .sort((a, b) => a.remindAt.localeCompare(b.remindAt));
}

export function buildSubjectGoalsFromDataset(
  subjects: DatasetSubject[],
  exams: Examination[],
  assignments: Assignment[]
): SubjectGoal[] {
  return subjects.map((subj) => {
    const exam = exams.find((e) => e.subjectId === subj.id);
    const pendingAssignmentsCount = assignments.filter(
      (a) => a.subjectId === subj.id && a.status !== 'completed'
    ).length;

    return {
      id: `sg-${subj.id}`,
      subjectId: subj.id,
      courseCode: subj.code,
      courseName: subj.name,
      subjectColor: subj.color,
      syllabusUnits: exam?.syllabusUnits ?? [],
      examDate: exam?.date ?? '',
      daysRemaining: exam?.daysRemaining ?? 0,
      pendingAssignmentsCount,
    };
  });
}

export function mapDocumentList(records: DatasetDocumentRecord[]): CampusDocument[] {
  const titleMap: Record<string, string> = {
    'Attendance_Policy.pdf': 'Attendance Policy Circular',
    'Exam_Timetable_Official.pdf': 'Official Examination Timetable',
    'Exam_Timetable_Revised.pdf': 'Revised Examination Timetable',
    'Assignment_Notice_01.pdf': 'Semester 5 Assignment Notice 01',
    'Campus_Events_December.pdf': 'December Campus Events Notice',
  };

  const metadataFactsMap: Record<string, { summary: string; facts: string[]; conflict?: boolean }> = {
    'Attendance_Policy.pdf': {
      summary:
        'Policy PDF indexed into 4 chunks. Referenced in dataset chat history for the 75% minimum attendance threshold.',
      facts: [
        'Minimum attendance requirement cited on Page 1: 75%.',
        'Document type: Policy · 2 pages · 4 indexed chunks.',
        'Full raw PDF text preview activates when connected to the Python Flask backend.',
      ],
    },
    'Exam_Timetable_Official.pdf': {
      summary:
        'Official examination notice PDF indexed into 5 chunks. Lists the CS501 DBMS examination date as 10 December 2026.',
      facts: [
        'Official DBMS examination date: 10 December 2026 (matches exams.json record id 1).',
        'Conflict flagged against newer Exam_Timetable_Revised.pdf (12 December 2026).',
        'Document type: Notice · 2 pages · 5 indexed chunks.',
      ],
      conflict: true,
    },
    'Exam_Timetable_Revised.pdf': {
      summary:
        'Newer revised examination notice PDF indexed into 3 chunks. Lists the CS501 DBMS examination date as 12 December 2026.',
      facts: [
        'Revised DBMS examination date: 12 December 2026 (newer than Exam_Timetable_Official.pdf).',
        'Conflict flagged against Exam_Timetable_Official.pdf (10 December 2026). Verify the latest official schedule.',
        'Document type: Notice · 1 page · 3 indexed chunks.',
      ],
      conflict: true,
    },
    'Assignment_Notice_01.pdf': {
      summary:
        'Assignment circular PDF indexed into 4 chunks. Referenced as source_doc for all 4 dataset assignments.',
      facts: [
        'CS501: SQL Query Optimization Report (due 2026-11-30).',
        'CS502: Process Scheduling Worksheet (due 2026-12-02).',
        'CS503: TCP/IP Packet Analysis (due 2026-12-08).',
        'CS504: Software Requirements Document (due 2026-12-12).',
      ],
    },
    'Campus_Events_December.pdf': {
      summary:
        'December campus events circular PDF indexed into 3 chunks covering the 4 scheduled December campus events.',
      facts: [
        'Lists December campus activities across Tech, Cultural, and Sports categories.',
        'Document type: Event · 1 page · 3 indexed chunks.',
        'Full raw PDF text preview activates when connected to the Python Flask backend.',
      ],
    },
  };

  return records.map((doc) => {
    const info = metadataFactsMap[doc.name];
    return {
      id: `doc-${doc.id}`,
      recordId: doc.id,
      title: titleMap[doc.name] || doc.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '),
      fileName: doc.name,
      uploadDate: doc.uploaded_at,
      category: doc.doc_type,
      status: info?.conflict ? 'Conflict Flagged' : 'Indexed',
      pageCount: doc.pages,
      chunkCount: doc.chunks,
      datasetSummary:
        info?.summary ||
        `Document metadata loaded (${doc.pages} pages, ${doc.chunks} chunks). Connect Flask backend for full PDF parsing.`,
      verifiedFacts: info?.facts || [],
      hasConflict: Boolean(info?.conflict),
    };
  });
}

export function buildDocumentInsightsFromDataset(): DocumentInsight[] {
  return [
    {
      id: 'ins-conflict-dbms',
      type: 'Conflicting Notice',
      title: 'Conflicting DBMS Exam Dates Across Two Notices',
      detail:
        'Exam_Timetable_Official.pdf states 10 Dec 2026 for DBMS (CS501), whereas the newer Exam_Timetable_Revised.pdf states 12 Dec 2026. Verify the latest official schedule.',
      sourceDoc: 'Exam_Timetable_Official.pdf · Exam_Timetable_Revised.pdf',
      dateLabel: '2026-12-10 / 2026-12-12',
      severity: 'critical',
    },
    {
      id: 'ins-attendance-policy',
      type: 'Attendance Rule',
      title: 'Minimum 75% Attendance Requirement (DBMS at 73.47%)',
      detail:
        'Attendance_Policy.pdf (Page 1) specifies a 75% minimum requirement. CS501 DBMS is currently 72/98 (73.47%) and needs 6 consecutive classes to reach 75%.',
      sourceDoc: 'Attendance_Policy.pdf (Page 1)',
      dateLabel: '2026-11-27',
      severity: 'warning',
    },
    {
      id: 'ins-assignment-deadline',
      type: 'Deadline',
      title: 'SQL Query Optimization Report Due 30 Nov 2026',
      detail:
        'Assignment_Notice_01.pdf lists 4 upcoming deadlines starting with CS501 SQL Query Optimization Report on 2026-11-30.',
      sourceDoc: 'Assignment_Notice_01.pdf',
      dateLabel: '2026-11-30',
      severity: 'warning',
    },
    {
      id: 'ins-campus-events',
      type: 'Campus Events',
      title: '4 December Campus Events Scheduled',
      detail:
        'Campus_Events_December.pdf covers CodeSprint 2026 (Dec 05), Campus Cultural Evening (Dec 09), Inter-Department Football (Dec 13), and AI Project Showcase (Dec 18).',
      sourceDoc: 'Campus_Events_December.pdf',
      dateLabel: '2026-12-05',
      severity: 'info',
    },
  ];
}

export function mapEventList(records: DatasetEventRecord[]): CampusEvent[] {
  const imageForCategory: Record<CampusEvent['category'], string> = {
    Tech: ASSETS.eventHackathon,
    Cultural: ASSETS.eventCultural,
    Sports: ASSETS.eventSeminar,
  };

  return records
    .map((evt) => ({
      id: `evt-${evt.id}`,
      recordId: evt.id,
      title: evt.title,
      date: evt.date,
      venue: evt.venue,
      category: evt.category,
      description: evt.description,
      imageUrl: imageForCategory[evt.category] || ASSETS.eventHackathon,
      sourceDoc: 'Campus_Events_December.pdf',
      registered: false,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function mapAlertList(records: DatasetAlertRecord[]): NotificationItem[] {
  const categoryMap: Record<DatasetAlertRecord['type'], NotificationCategory> = {
    attendance: 'Attendance',
    deadline: 'Deadline',
    conflict: 'Conflict',
  };

  const titleMap: Record<DatasetAlertRecord['type'], string> = {
    attendance: 'Attendance Warning · CS501 DBMS',
    deadline: 'Upcoming Assignment Deadline',
    conflict: 'Exam Notice Conflict Detected',
  };

  const routeMap: Record<DatasetAlertRecord['type'], string> = {
    attendance: '/attendance',
    deadline: '/planner',
    conflict: '/documents',
  };

  return records.map((alert) => ({
    id: `alt-${alert.id}`,
    recordId: alert.id,
    title: titleMap[alert.type],
    message: alert.message,
    rawType: alert.type,
    category: categoryMap[alert.type],
    timestamp: formatAlertTimestamp(alert.created_at),
    createdAt: alert.created_at,
    read: alert.seen === 1,
    actionRoute: routeMap[alert.type],
  }));
}

function parseSourcesJson(sourcesJson: string): SourceCitation[] {
  try {
    const parsed = JSON.parse(sourcesJson) as Array<{ file?: string; page?: number }>;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.file)
      .map((item, idx) => ({
        id: `cit-ds-${idx + 1}`,
        documentTitle: String(item.file),
        section: 'Dataset Source Citation',
        page: typeof item.page === 'number' ? item.page : 1,
        excerpt:
          item.file === 'Attendance_Policy.pdf'
            ? 'The minimum attendance requirement is 75%.'
            : `Referenced ${item.file} (Page ${item.page ?? 1}).`,
      }));
  } catch {
    return [];
  }
}

export function mapChatHistoryToThreads(records: DatasetChatMessageRecord[]): ChatThread[] {
  if (!records || records.length === 0) return [];

  const messages: ChatMessage[] = records.map((rec) => {
    const { timeLabel } = formatReminderDateTime(rec.created_at);
    const citations = parseSourcesJson(rec.sources_json);
    return {
      id: `msg-${rec.id}`,
      role: rec.role,
      content: rec.content,
      timestamp: timeLabel,
      agent: rec.agent,
      feedback: rec.feedback === 'up' || rec.feedback === 'down' ? rec.feedback : '',
      citations: citations.length > 0 ? citations : undefined,
    };
  });

  const lastMessage = records[records.length - 1];
  const lastTime = formatAlertTimestamp(lastMessage.created_at);

  return [
    {
      id: 'thr-dataset-1',
      title: records[0]?.content || 'Minimum attendance requirement',
      updatedAt: lastTime,
      updatedAtIso: lastMessage.created_at,
      messages,
    },
  ];
}

// ============================================================================
// Dashboard Aggregation Utility
// ============================================================================

export interface DashboardAggregatedMetrics {
  overallAttendance: ReturnType<typeof evaluateOverallAttendance>;
  criticalAttendanceSubjects: Array<
    AttendanceSubject & { metrics: ReturnType<typeof evaluateSubjectAttendance> }
  >;
  pendingAssignments: Assignment[];
  overdueAssignments: Assignment[];
  upcomingExams: Examination[];
  todayWeekday: Weekday;
  todayClasses: TimetableSlot[];
  completedStudyTasks: number;
  totalStudyTasks: number;
  studyCompletionPct: number;
  unreadAlertsCount: number;
  hasExamConflict: boolean;
}

export function aggregateDashboardMetrics(params: {
  attendance: AttendanceSubject[];
  assignments: Assignment[];
  examinations: Examination[];
  timetable: TimetableSlot[];
  studyTasks: StudyTask[];
  notifications: NotificationItem[];
  threshold: number;
  referenceDate?: string;
}): DashboardAggregatedMetrics {
  const {
    attendance,
    assignments,
    examinations,
    timetable,
    studyTasks,
    notifications,
    threshold,
    referenceDate = DEMO_REFERENCE_DATE,
  } = params;

  const overallAttendance = evaluateOverallAttendance(attendance, threshold);
  const criticalAttendanceSubjects = attendance
    .map((s) => ({
      ...s,
      metrics: evaluateSubjectAttendance(s, threshold),
    }))
    .filter((s) => s.metrics.status === 'critical');

  const pendingAssignments = assignments.filter((a) => a.status !== 'completed');
  const overdueAssignments = assignments.filter((a) => a.status === 'overdue');
  const upcomingExams = [...examinations].sort((a, b) => a.date.localeCompare(b.date));
  const todayWeekday = getWeekdayFromIsoDate(referenceDate);
  const todayClasses = timetable
    .filter((slot) => slot.day === todayWeekday)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const completedStudyTasks = studyTasks.filter((t) => t.completed).length;
  const totalStudyTasks = studyTasks.length;
  const studyCompletionPct =
    totalStudyTasks > 0 ? Math.round((completedStudyTasks / totalStudyTasks) * 100) : 0;

  const unreadAlertsCount = notifications.filter((n) => !n.read).length;
  const hasExamConflict = examinations.some((e) => Boolean(e.conflict));

  return {
    overallAttendance,
    criticalAttendanceSubjects,
    pendingAssignments,
    overdueAssignments,
    upcomingExams,
    todayWeekday,
    todayClasses,
    completedStudyTasks,
    totalStudyTasks,
    studyCompletionPct,
    unreadAlertsCount,
    hasExamConflict,
  };
}
