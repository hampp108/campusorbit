// ============================================================================
// Raw Canonical Dataset Interfaces (matches JSON/CSV & backend models)
// ============================================================================

export interface DatasetUser {
  id: number;
  username: string;
  usn: string;
  password_demo?: string;
  name: string;
  email?: string;
  branch: string;
  semester: number;
  attendance_threshold: number;
  avatarUrl?: string;
}

export interface DatasetSubject {
  id: number;
  code: string;
  name: string;
  color: string;
}

export interface DatasetAttendanceRecord {
  id: number;
  user_id: number;
  subject_id: number;
  attended: number;
  total: number;
}

export interface DatasetAssignmentRecord {
  id: number;
  user_id: number;
  subject_id: number;
  title: string;
  due_date: string;
  status: 'pending' | 'in_progress' | 'completed';
  source_doc: string;
}

export interface DatasetExamRecord {
  id: number;
  user_id: number;
  subject_id: number;
  exam_date: string;
  syllabus: string;
  verified_source?: string;
}

export interface DatasetTimetableRecord {
  id: number;
  user_id: number;
  subject_id: number;
  day: Weekday;
  start_time: string;
  end_time: string;
  room: string;
}

export interface DatasetReminderRecord {
  id: number;
  user_id: number;
  text: string;
  remind_at: string;
  done: 0 | 1;
}

export interface DatasetDocumentRecord {
  id: number;
  name: string;
  doc_type: 'Policy' | 'Notice' | 'Event';
  pages: number;
  chunks: number;
  uploaded_at: string;
}

export interface DatasetEventRecord {
  id: number;
  title: string;
  date: string;
  venue: string;
  category: EventCategory;
  description: string;
}

export interface DatasetAlertRecord {
  id: number;
  user_id: number;
  type: 'attendance' | 'deadline' | 'conflict';
  message: string;
  seen: 0 | 1;
  created_at: string;
}

export interface DatasetChatMessageRecord {
  id: number;
  user_id: number;
  role: 'user' | 'assistant';
  content: string;
  sources_json: string;
  agent: string;
  feedback: string;
  created_at: string;
}

// ============================================================================
// Frontend Domain & Presentation Models
// ============================================================================

export interface Subject {
  id: number;
  code: string;
  name: string;
  color: string;
}

export interface StudentProfile {
  id: string;
  userId: number;
  username: string;
  name: string;
  usn: string;
  department: string;
  semester: string;
  semesterNumber: number;
  attendanceThreshold: number;
  email?: string;
  university?: string;
  avatarUrl: string;
}

export type AssignmentStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';
export type PriorityLevel = 'high' | 'medium' | 'low';

export interface Assignment {
  id: string;
  recordId: number;
  subjectId: number;
  title: string;
  courseCode: string;
  courseName: string;
  subjectColor: string;
  dueDate: string;
  status: AssignmentStatus;
  priority: PriorityLevel;
  sourceDoc: string;
}

export interface ExamNoticeConflict {
  conflictId?: string;
  subjectId: number;
  courseCode: string;
  courseName: string;
  officialDoc: string;
  officialDate: string;
  officialPages: number;
  revisedDoc: string;
  revisedDate: string;
  revisedPages: number;
  newerDoc: string;
  recommendation: string;
  status?: ConflictStatus;
  resolvedDate?: string;
  resolvedDoc?: string;
}

export interface Examination {
  id: string;
  recordId: number;
  subjectId: number;
  courseCode: string;
  courseName: string;
  subjectColor: string;
  date: string;
  syllabus: string;
  syllabusUnits: string[];
  daysRemaining: number;
  verifiedSource?: string;
  conflict?: ExamNoticeConflict;
}

export interface AttendanceSubject {
  id: string;
  recordId: number;
  subjectId: number;
  courseCode: string;
  courseName: string;
  subjectColor: string;
  attended: number;
  total: number;
  requiredPercentage: number;
}

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';

export interface TimetableSlot {
  id: string;
  recordId: number;
  subjectId: number;
  day: Weekday;
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  subjectColor: string;
  room: string;
  isDatasetRecord: boolean;
}

export type DocumentCategory = 'Policy' | 'Notice' | 'Event';

export type DocumentStatus = 'Indexed' | 'Processing' | 'Conflict Flagged';

export interface DocumentChunk {
  id: string;
  page: number;
  section: string;
  text: string;
}

export interface CampusDocument {
  id: string;
  recordId: number;
  title: string;
  fileName: string;
  uploadDate: string;
  category: DocumentCategory;
  status: DocumentStatus;
  pageCount: number;
  chunkCount: number;
  datasetSummary: string;
  verifiedFacts: string[];
  hasConflict?: boolean;
  indexedChunks?: DocumentChunk[];
}

export interface DocumentInsight {
  id: string;
  type: 'Attendance Rule' | 'Deadline' | 'Conflicting Notice' | 'Campus Events';
  title: string;
  detail: string;
  sourceDoc: string;
  dateLabel: string;
  severity: 'info' | 'warning' | 'critical';
  conflictId?: string;
}

export type ConflictStatus = 'open' | 'resolved' | 'flagged_faculty';

export interface ConflictSourceOption {
  label: string;
  fileName: string;
  page: number;
  statedValue: string;
  displayValue: string;
  issuedDate: string;
  excerpt: string;
}

export interface ConflictRecommendation {
  suggestedChoice: 'official' | 'revised';
  summary: string;
  reasoning: string;
  sourceRefs: string[];
  disclaimer: string;
  generatedAt: string;
  doubleChecked?: boolean;
}

export interface DocumentConflict {
  id: string;
  subjectId?: number;
  courseCode: string;
  courseName: string;
  entityType: 'exam' | 'assignment' | 'event';
  title: string;
  description: string;
  status: ConflictStatus;
  officialSource: ConflictSourceOption;
  revisedSource: ConflictSourceOption;
  chosenSource?: 'official' | 'revised' | 'faculty_pending';
  resolvedValue?: string;
  resolvedDisplayValue?: string;
  resolvedDoc?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  recommendation: ConflictRecommendation;
}

export interface ConflictResolutionHistoryItem {
  id: string;
  conflictId: string;
  title: string;
  action: 'Resolved (Official)' | 'Resolved (Revised)' | 'Flagged for Faculty' | 'Reopened';
  chosenDoc: string;
  chosenValue: string;
  actorName: string;
  actorUsn: string;
  timestamp: string;
}

export interface SourceCitation {
  id: string;
  documentTitle: string;
  section: string;
  page: number;
  excerpt: string;
}

export interface AgentActivityStep {
  step: string;
  detail: string;
  status: 'done' | 'active';
}

export interface SuggestedStudyAction {
  title: string;
  date: string;
  courseCode: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  createdAtIso?: string;
  agent?: string;
  feedback?: 'up' | 'down' | '';
  citations?: SourceCitation[];
  agentTrace?: AgentActivityStep[];
  followUps?: string[];
  suggestedTask?: SuggestedStudyAction;
  attachedFile?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  updatedAtIso: string;
  messages: ChatMessage[];
}

export interface StudyTask {
  id: string;
  recordId?: number;
  title: string;
  subjectId?: number;
  courseCode: string;
  courseName: string;
  remindAt: string;
  dateLabel: string;
  timeLabel: string;
  completed: boolean;
  priority: PriorityLevel;
  relationLabel?: string;
  sourceType: 'reminder' | 'exam-prep' | 'custom';
}

export interface SubjectGoal {
  id: string;
  subjectId: number;
  courseCode: string;
  courseName: string;
  subjectColor: string;
  syllabusUnits: string[];
  examDate: string;
  daysRemaining: number;
  pendingAssignmentsCount: number;
}

export type EventCategory = 'Tech' | 'Cultural' | 'Sports';

export interface CampusEvent {
  id: string;
  recordId: number;
  title: string;
  date: string;
  venue: string;
  category: EventCategory;
  description: string;
  imageUrl: string;
  sourceDoc: string;
  registered: boolean;
}

export type NotificationCategory = 'Attendance' | 'Deadline' | 'Conflict';

export interface NotificationItem {
  id: string;
  recordId: number;
  title: string;
  message: string;
  rawType: 'attendance' | 'deadline' | 'conflict';
  category: NotificationCategory;
  timestamp: string;
  createdAt: string;
  read: boolean;
  actionRoute?: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  reducedMotion: boolean;
  highContrast: boolean;
  emailAlerts: boolean;
  attendanceWarnings: boolean;
  examReminders: boolean;
  eventDigests: boolean;
  attendanceThreshold: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

export interface WorkspacePayload {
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
  events: CampusEvent[];
  notifications: NotificationItem[];
  chatThreads: ChatThread[];
  aiMode: 'gemini-rag' | 'demo-rag';
}
