import {
  DBMS_EXAM_NOTICE_CONFLICT,
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_CHAT_THREADS,
  INITIAL_EVENTS,
  INITIAL_EXAMINATIONS,
  INITIAL_STUDENT_PROFILE,
  INITIAL_STUDY_TASKS,
  INITIAL_TIMETABLE,
} from '../data/mockData';
import {
  AgentActivityStep,
  ChatMessage,
  ChatThread,
  SourceCitation,
  Weekday,
} from '../types';
import { evaluateOverallAttendance, evaluateSubjectAttendance } from '../utils/attendance';
import { formatDisplayDate } from '../utils/datasetAdapter';
import { API_CONFIG, apiRequest } from './api';

export interface ChatResponsePayload {
  content: string;
  agent: string;
  citations: SourceCitation[];
  agentTrace: AgentActivityStep[];
}

function buildDatasetDemoReply(query: string, attachedFile?: string): ChatResponsePayload {
  const q = query.toLowerCase();
  const threshold = INITIAL_STUDENT_PROFILE.attendanceThreshold;

  if (
    (q.includes('dbms') && (q.includes('exam') || q.includes('date') || q.includes('when') || q.includes('conflict') || q.includes('notice'))) ||
    q.includes('conflict') ||
    q.includes('revised')
  ) {
    const dbmsExam = INITIAL_EXAMINATIONS.find((e) => e.courseCode === 'CS501');
    return {
      agent: 'exams',
      content: `### DBMS Examination Date — Conflicting Notices Found (Demo Dataset Mode)

Two examination notices in your document library list different dates for **CS501 Database Management Systems**:

| Notice Document | Document Type | Stated DBMS Exam Date | Status |
| :--- | :--- | :--- | :--- |
| **${DBMS_EXAM_NOTICE_CONFLICT.officialDoc}** | Official Notice (${DBMS_EXAM_NOTICE_CONFLICT.officialPages} pages) | **10 December 2026** | Original official notice (matches \`exams.json\`) |
| **${DBMS_EXAM_NOTICE_CONFLICT.revisedDoc}** | Revised Notice (${DBMS_EXAM_NOTICE_CONFLICT.revisedPages} page) | **12 December 2026** | **Newer revised notice** |

- **What Changed:** The original official notice (\`${DBMS_EXAM_NOTICE_CONFLICT.officialDoc}\`) lists **10 December 2026**, while the newer revised notice (\`${DBMS_EXAM_NOTICE_CONFLICT.revisedDoc}\`) lists **12 December 2026**.
- **Syllabus Covered:** ${dbmsExam?.syllabus || 'ER model; relational algebra; SQL; normalization; transactions'}.
- **Recommendation:** Because **${DBMS_EXAM_NOTICE_CONFLICT.revisedDoc}** is newer, please **verify the latest official schedule** with your Examination Cell / Department before finalizing your exam plan.

> *Demo Dataset Mode: Generated from canonical dataset metadata and notice-conflict records until the Flask + Groq + ChromaDB backend is connected.*`,
      citations: [
        {
          id: `cit-${Date.now()}-official`,
          documentTitle: DBMS_EXAM_NOTICE_CONFLICT.officialDoc,
          section: 'Original Official Schedule',
          page: 1,
          excerpt: 'CS501 Database Management Systems examination listed on 10 December 2026 (matches structured exams.json entry 2026-12-10).',
        },
        {
          id: `cit-${Date.now()}-revised`,
          documentTitle: DBMS_EXAM_NOTICE_CONFLICT.revisedDoc,
          section: 'Newer Revised Schedule',
          page: 1,
          excerpt: 'Revised notice lists CS501 Database Management Systems examination on 12 December 2026. Verify the latest official schedule.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Parsed DBMS exam date & notice conflict query', status: 'done' },
        { step: 'Intent Identified', detail: 'Examination schedule verification & conflict check', status: 'done' },
        { step: 'Agent Selected', detail: 'exams (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Matched Exam_Timetable_Official.pdf (10 Dec) & Exam_Timetable_Revised.pdf (12 Dec)', status: 'done' },
        { step: 'Response Generated', detail: 'Preserved both dates without overwriting and flagged newer notice', status: 'done' },
      ],
    };
  }

  if (
    q.includes('minimum attendance') ||
    (q.includes('attendance') && (q.includes('policy') || q.includes('require') || q.includes('rule')))
  ) {
    return {
      agent: 'academics',
      content: `### Minimum Attendance Requirement

The minimum attendance requirement is **${threshold}%** per subject.

- **Source Document:** \`Attendance_Policy.pdf\` (Page 1)
- **Your Current Risk Subject:** **CS501 Database Management Systems** is at **73.47% (72 / 98)**, which is below the required **${threshold}%** threshold.

> *Demo Dataset Mode: Backed by canonical dataset records and \`Attendance_Policy.pdf\` metadata.*`,
      citations: [
        {
          id: `cit-${Date.now()}-policy`,
          documentTitle: 'Attendance_Policy.pdf',
          section: 'Attendance Eligibility Rule',
          page: 1,
          excerpt: 'The minimum attendance requirement is 75%.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Evaluated attendance policy query', status: 'done' },
        { step: 'Intent Identified', detail: 'Policy threshold retrieval', status: 'done' },
        { step: 'Agent Selected', detail: 'academics (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Matched Attendance_Policy.pdf (Page 1)', status: 'done' },
        { step: 'Response Generated', detail: 'Returned verified 75% threshold with page citation', status: 'done' },
      ],
    };
  }

  if (q.includes('attendance') || q.includes('percentage') || q.includes('skip') || q.includes('dbms')) {
    const overall = evaluateOverallAttendance(INITIAL_ATTENDANCE, threshold);
    const rows = INITIAL_ATTENDANCE.map((sub) => {
      const m = evaluateSubjectAttendance(sub, threshold);
      const standing =
        m.classesNeeded > 0
          ? `Below ${threshold}% — Need ${m.classesNeeded} consecutive classes`
          : `${m.statusLabel} (${m.safeSkips} safe skips)`;
      return `| **${sub.courseCode}** | ${sub.courseName} | ${sub.attended} / ${sub.total} | ${m.percentage.toFixed(2)}% | ${standing} |`;
    }).join('\n');

    return {
      agent: 'attendance',
      content: `### Attendance Standing · ${INITIAL_STUDENT_PROFILE.name} (${INITIAL_STUDENT_PROFILE.usn})

Your overall attendance across all 5 subjects is **${overall.percentage.toFixed(2)}% (${overall.totalAttended} / ${overall.totalClasses} classes)**. Required threshold: **${threshold}%**.

| Code | Subject | Attended / Total | Percentage | Standing |
| :--- | :--- | :--- | :--- | :--- |
${rows}

#### DBMS Warning
- **CS501 Database Management Systems** is at **73.47% (72 / 98)**, below the required **${threshold}%**.
- Attend **6 consecutive classes** (78 / 104 = 75.00%) to satisfy the threshold.

> *Demo Dataset Mode: Computed deterministically from \`attendance.json\` and \`subjects.json\`.*`,
      citations: [
        {
          id: `cit-${Date.now()}-att`,
          documentTitle: 'Attendance_Policy.pdf',
          section: 'Minimum Attendance Threshold',
          page: 1,
          excerpt: 'The minimum attendance requirement is 75%.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Evaluated student attendance ledger request', status: 'done' },
        { step: 'Intent Identified', detail: 'Per-subject percentage & recovery calculation', status: 'done' },
        { step: 'Agent Selected', detail: 'attendance (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Joined attendance.json + subjects.json via subject_id', status: 'done' },
        { step: 'Response Generated', detail: 'Highlighted CS501 DBMS at 73.47% (72/98)', status: 'done' },
      ],
    };
  }

  if (q.includes('exam') || q.includes('syllabus') || q.includes('test')) {
    const rows = INITIAL_EXAMINATIONS.map((exm) => {
      const dateNote =
        exm.courseCode === 'CS501'
          ? `${formatDisplayDate(exm.date)} *(Revised notice: 12 Dec 2026)*`
          : formatDisplayDate(exm.date);
      return `| **${exm.courseCode}** | ${exm.courseName} | ${dateNote} | ${exm.syllabus} |`;
    }).join('\n');

    return {
      agent: 'exams',
      content: `### Upcoming Examinations (Semester 5)

| Code | Subject | Exam Date | Syllabus Topics |
| :--- | :--- | :--- | :--- |
${rows}

#### Important Notice Conflict (CS501 DBMS)
- **\`${DBMS_EXAM_NOTICE_CONFLICT.officialDoc}\`** lists **10 December 2026**.
- **\`${DBMS_EXAM_NOTICE_CONFLICT.revisedDoc}\`** (newer) lists **12 December 2026**.
- Please verify the latest official schedule before the exam week.

> *Demo Dataset Mode: Loaded from \`exams.json\` and notice metadata.*`,
      citations: [
        {
          id: `cit-${Date.now()}-ex-off`,
          documentTitle: DBMS_EXAM_NOTICE_CONFLICT.officialDoc,
          section: 'Examination Schedule',
          page: 1,
          excerpt: 'Official schedule lists CS501 DBMS examination on 10 December 2026.',
        },
        {
          id: `cit-${Date.now()}-ex-rev`,
          documentTitle: DBMS_EXAM_NOTICE_CONFLICT.revisedDoc,
          section: 'Revised Examination Notice',
          page: 1,
          excerpt: 'Newer revised schedule lists CS501 DBMS examination on 12 December 2026.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Parsed examination schedule request', status: 'done' },
        { step: 'Intent Identified', detail: 'Exam date & syllabus retrieval with conflict check', status: 'done' },
        { step: 'Agent Selected', detail: 'exams (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Joined exams.json + subjects.json + both exam PDF notices', status: 'done' },
        { step: 'Response Generated', detail: 'Listed all 5 exams and flagged DBMS date conflict', status: 'done' },
      ],
    };
  }

  if (q.includes('timetable') || q.includes('class') || q.includes('schedule') || q.includes('room')) {
    const days: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const matchedDay = days.find((d) => q.includes(d.toLowerCase()));
    const targetDays = matchedDay ? [matchedDay] : (['Friday', 'Saturday'] as Weekday[]);
    const header = matchedDay ? `${matchedDay} Timetable` : 'Today (Friday) & Upcoming Saturday Timetable';

    const listText = targetDays
      .map((day) => {
        const slots = INITIAL_TIMETABLE.filter((s) => s.day === day);
        const lines = slots
          .map((s) => `  - **${s.startTime}–${s.endTime}:** ${s.courseCode} ${s.courseName} (Room **${s.room}**)`)
          .join('\n');
        return `- **${day} (${slots.length} classes):**\n${lines}`;
      })
      .join('\n');

    return {
      agent: 'timetable',
      content: `### ${header}

${listText}

Across the full week (Monday–Saturday), your canonical timetable has **${INITIAL_TIMETABLE.length} scheduled sessions** across rooms \`C-201\`, \`C-202\`, \`C-203\`, \`Lab-1\`, and \`B-105\`.

> *Demo Dataset Mode: Joined from \`timetable.json\` and \`subjects.json\` via \`subject_id\`.*`,
      citations: [],
      agentTrace: [
        { step: 'Query Received', detail: 'Parsed weekly timetable query', status: 'done' },
        { step: 'Intent Identified', detail: 'Day/room class slot lookup', status: 'done' },
        { step: 'Agent Selected', detail: 'timetable (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: `Filtered ${INITIAL_TIMETABLE.length} canonical timetable entries`, status: 'done' },
        { step: 'Response Generated', detail: 'Formatted scheduled class blocks by subject_id', status: 'done' },
      ],
    };
  }

  if (q.includes('assignment') || q.includes('due') || q.includes('deadline')) {
    const lines = INITIAL_ASSIGNMENTS.map(
      (a) =>
        `- **${a.courseCode} · ${a.title}** — Due **${formatDisplayDate(a.dueDate)}** (Status: \`${a.status}\`, Source: \`${a.sourceDoc}\`)`
    ).join('\n');

    return {
      agent: 'academics',
      content: `### Assignment Deadlines (${INITIAL_ASSIGNMENTS.length} Records)

${lines}

- **Next Immediate Deadline:** **SQL Query Optimization Report** (CS501) due **30 Nov 2026**.

> *Demo Dataset Mode: Loaded from \`assignments.json\` and linked to \`subjects.json\`.*`,
      citations: [
        {
          id: `cit-${Date.now()}-asg`,
          documentTitle: 'Assignment_Notice_01.pdf',
          section: 'Semester 5 Assignment Deadlines',
          page: 1,
          excerpt: 'Source document referenced for all 4 Semester 5 assignments (due 2026-11-30 through 2026-12-12).',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Checked active assignment deadlines', status: 'done' },
        { step: 'Intent Identified', detail: 'Coursework deadline retrieval', status: 'done' },
        { step: 'Agent Selected', detail: 'academics (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Matched Assignment_Notice_01.pdf & assignments.json', status: 'done' },
        { step: 'Response Generated', detail: 'Sorted assignments chronologically by due_date', status: 'done' },
      ],
    };
  }

  if (q.includes('event') || q.includes('codesprint') || q.includes('football') || q.includes('cultural') || q.includes('showcase')) {
    const lines = INITIAL_EVENTS.map(
      (e) =>
        `- **${e.title}** (${e.category}) — **${formatDisplayDate(e.date)}** at **${e.venue}**: ${e.description}`
    ).join('\n');

    return {
      agent: 'events',
      content: `### Upcoming Campus Events (${INITIAL_EVENTS.length} Events)

${lines}

> *Demo Dataset Mode: Loaded from \`events.json\` and \`Campus_Events_December.pdf\` metadata.*`,
      citations: [
        {
          id: `cit-${Date.now()}-evt`,
          documentTitle: 'Campus_Events_December.pdf',
          section: 'December Events Calendar',
          page: 1,
          excerpt: 'Lists CodeSprint 2026, Campus Cultural Evening, Inter-Department Football, and AI Project Showcase.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Parsed campus events query', status: 'done' },
        { step: 'Intent Identified', detail: 'December event discovery', status: 'done' },
        { step: 'Agent Selected', detail: 'events (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Matched 4 records from events.json', status: 'done' },
        { step: 'Response Generated', detail: 'Summarized dates, venues, and categories', status: 'done' },
      ],
    };
  }

  if (q.includes('study') || q.includes('plan') || q.includes('reminder') || q.includes('prepare')) {
    const reminderLines = INITIAL_STUDY_TASKS.map(
      (r) =>
        `- **${r.dateLabel} · ${r.timeLabel}** — ${r.title} (${r.courseCode} · *${r.relationLabel}*)`
    ).join('\n');

    return {
      agent: 'planner',
      content: `### Study Plan & Active Reminders

Built from your canonical **assignments**, **examinations**, and **reminders**:

#### Scheduled Reminders
${reminderLines}

#### Immediate Priorities
1. **29–30 Nov 2026:** Finalize and submit **SQL Query Optimization Report** (CS501).
2. **02 Dec 2026:** Complete **Process Scheduling Worksheet** (CS502).
3. **07–09 Dec 2026:** Revise DBMS normalization and prepare for the **CS501 DBMS Exam** (verify **10 Dec** vs **12 Dec** revised circular).

> *Demo Dataset Mode: Synthesized from \`assignments.json\`, \`exams.json\`, and \`reminders.json\`.*`,
      citations: [
        {
          id: `cit-${Date.now()}-plan`,
          documentTitle: 'Assignment_Notice_01.pdf',
          section: 'Upcoming Deadlines',
          page: 1,
          excerpt: 'SQL Query Optimization Report due 2026-11-30; Process Scheduling Worksheet due 2026-12-02.',
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: 'Requested study planning assistance', status: 'done' },
        { step: 'Intent Identified', detail: 'Deadline & exam preparation synthesis', status: 'done' },
        { step: 'Agent Selected', detail: 'planner (Demo Dataset Mode)', status: 'done' },
        { step: 'Documents Retrieved', detail: 'Combined assignments.json, exams.json, and reminders.json', status: 'done' },
        { step: 'Response Generated', detail: 'Ordered reminders and deadlines chronologically', status: 'done' },
      ],
    };
  }

  const fileNote = attachedFile
    ? `\n\n> **Attached File (${attachedFile}):** Queued for Flask + ChromaDB ingestion when the backend is connected.`
    : '';

  return {
    agent: 'academics',
    content: `### CampusOrbit Academic Summary (Demo Dataset Mode)

Here is your verified status for **${INITIAL_STUDENT_PROFILE.name} (${INITIAL_STUDENT_PROFILE.usn})** on **27 Nov 2026**:

- **DBMS Attendance Alert:** **CS501** is at **73.47% (72 / 98)** — below the **${threshold}%** minimum requirement (**6 consecutive classes** needed).
- **Next Assignment Deadline:** **SQL Query Optimization Report** (CS501) due **30 Nov 2026** (\`Assignment_Notice_01.pdf\`).
- **Exam Notice Conflict:** \`Exam_Timetable_Official.pdf\` lists DBMS on **10 Dec 2026**, while the newer \`Exam_Timetable_Revised.pdf\` lists **12 Dec 2026**.${fileNote}

Try asking: *"What is the DBMS exam date?"*, *"Show my attendance breakdown"*, *"Which assignments are due?"*, *"Show Friday's timetable"*, or *"What campus events are coming up?"*.`,
    citations: [
      {
        id: `cit-${Date.now()}-sum`,
        documentTitle: 'Attendance_Policy.pdf',
        section: 'Minimum Attendance Requirement',
        page: 1,
        excerpt: 'The minimum attendance requirement is 75%.',
      },
    ],
    agentTrace: [
      { step: 'Query Received', detail: 'Analyzed academic companion prompt', status: 'done' },
      { step: 'Intent Identified', detail: 'General workspace briefing', status: 'done' },
      { step: 'Agent Selected', detail: 'academics (Demo Dataset Mode)', status: 'done' },
      { step: 'Documents Retrieved', detail: 'Scanned canonical dataset records & 5 indexed PDFs', status: 'done' },
      { step: 'Response Generated', detail: 'Returned dataset-grounded summary', status: 'done' },
    ],
  };
}

export const chatService = {
  async fetchChatHistory(): Promise<ChatThread[]> {
    const result = await apiRequest<ChatThread[]>(
      API_CONFIG.endpoints.chatHistory,
      { method: 'GET' },
      () => INITIAL_CHAT_THREADS
    );
    return result.data;
  },

  async sendMessage(
    prompt: string,
    history: ChatMessage[],
    attachedFile?: string
  ): Promise<{ reply: ChatResponsePayload; source: 'flask-api' | 'demo-mock' }> {
    const result = await apiRequest<ChatResponsePayload>(
      API_CONFIG.endpoints.chat,
      {
        method: 'POST',
        body: JSON.stringify({
          message: prompt,
          history: history.map((m) => ({
            role: m.role,
            content: m.content,
            agent: m.agent,
            created_at: m.timestamp,
          })),
          attachedFile,
        }),
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 550));
        return buildDatasetDemoReply(prompt, attachedFile);
      }
    );

    return { reply: result.data, source: result.source };
  },
};
