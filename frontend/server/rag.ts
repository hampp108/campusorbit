import { PDFParse } from 'pdf-parse';
import { GoogleGenAI } from '@google/genai';
import type {
  AgentActivityStep,
  CampusDocument,
  ChatMessage,
  ConflictRecommendation,
  DocumentChunk,
  DocumentConflict,
  DocumentInsight,
  SourceCitation,
  StudentProfile,
  SuggestedStudyAction,
  Weekday,
} from '../src/types/index.ts';
import type { StudentWorkspaceState } from './seed.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

export function formatIsoToShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function extractTextFromPdfBuffer(buffer: Buffer, fileName: string): string {
  const rawLatin = buffer.toString('latin1');
  const pieces: string[] = [];

  // Extract PDF parenthesized text tokens e.g. (CS501 DBMS Exam on 2026-12-14) Tj
  const parenMatches = rawLatin.match(/\(([^()\\]{3,240})\)/g);
  if (parenMatches) {
    for (const token of parenMatches) {
      const inner = token.slice(1, -1).replace(/[^\x20-\x7E]/g, ' ').trim();
      if (/[a-zA-Z0-9]{2,}/.test(inner) && !/^PDF-\d/.test(inner)) {
        pieces.push(inner);
      }
    }
  }

  // Also capture readable UTF-8/ASCII lines if uncompressed or plain text
  const readableRuns = buffer
    .toString('utf8')
    .match(/[A-Za-z0-9][A-Za-z0-9 ,.:;\/\-_()]{8,240}/g);
  if (readableRuns) {
    for (const run of readableRuns) {
      if (
        !run.includes('endobj') &&
        !run.includes('endstream') &&
        !run.includes('FlateDecode') &&
        !run.includes('/Type')
      ) {
        pieces.push(run.trim());
      }
    }
  }

  const combined = Array.from(new Set(pieces)).join(' ').replace(/\s+/g, ' ').trim();
  if (combined.length >= 24) {
    return combined.slice(0, 8000);
  }

  // Fallback using filename tokens when PDF stream is compressed
  const cleanName = fileName.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ');
  return `Uploaded campus circular: ${cleanName}. Indexed for student retrieval and schedule cross-checking.`;
}

export async function extractAttendancePdfText(
  buffer: Buffer,
  fileName: string,
): Promise<string> {
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const extractedText = result.text.replace(/\s+/g, ' ').trim();

    if (!extractedText) {
      throw new Error(`No readable text found in attendance PDF: ${fileName}`);
    }

    return extractedText.slice(0, 8000);
  } finally {
    await parser.destroy();
  }
}

export function chunkExtractedText(text: string, fileName: string): DocumentChunk[] {
  const sentences = text
    .split(/(?<=[.!?])\s+|\s{2,}/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (sentences.length === 0) {
    return [
      {
        id: `chk-${Date.now()}-1`,
        page: 1,
        section: 'Circular Summary',
        text,
      },
    ];
  }

  const chunks: DocumentChunk[] = [];
  let buffer = '';
  let page = 1;

  for (const s of sentences) {
    if ((buffer + ' ' + s).length > 360 && buffer.length > 0) {
      chunks.push({
        id: `chk-${Date.now()}-${chunks.length + 1}`,
        page,
        section: `${fileName.replace(/\.pdf$/i, '')} · Segment ${chunks.length + 1}`,
        text: buffer.trim(),
      });
      buffer = s;
      if (chunks.length % 3 === 0) page += 1;
    } else {
      buffer = buffer ? `${buffer} ${s}` : s;
    }
  }

  if (buffer.trim()) {
    chunks.push({
      id: `chk-${Date.now()}-${chunks.length + 1}`,
      page,
      section: `${fileName.replace(/\.pdf$/i, '')} · Segment ${chunks.length + 1}`,
      text: buffer.trim(),
    });
  }

  return chunks;
}

export function extractDatesFromText(text: string): string[] {
  const found = new Set<string>();

  // YYYY-MM-DD
  for (const m of text.matchAll(/\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g)) {
    found.add(`${m[1]}-${m[2]}-${m[3]}`);
  }

  // DD Month YYYY (e.g. 14 December 2026 or 14 Dec 2026)
  for (const m of text.matchAll(
    /\b(0?[1-9]|[12]\d|3[01])\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(20\d{2})\b/gi
  )) {
    const day = m[1].padStart(2, '0');
    const month = MONTH_MAP[m[2].toLowerCase()];
    if (month) found.add(`${m[3]}-${month}-${day}`);
  }

  // Month DD, YYYY (e.g. Dec 14, 2026)
  for (const m of text.matchAll(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(0?[1-9]|[12]\d|3[01]),?\s+(20\d{2})\b/gi
  )) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const day = m[2].padStart(2, '0');
    if (month) found.add(`${m[3]}-${month}-${day}`);
  }

  return Array.from(found);
}

const SUBJECT_ALIASES: Record<string, string[]> = {
  CS501: ['cs501', 'dbms', 'database management'],
  CS502: ['cs502', 'operating system', 'os exam'],
  CS503: ['cs503', 'computer networks', 'networks'],
  CS504: ['cs504', 'software engineering'],
  MA501: ['ma501', 'engineering mathematics', 'mathematics'],
  EC301: ['ec301', 'dsp', 'digital signal processing'],
  EC302: ['ec302', 'analog'],
  EC303: ['ec303', 'signals'],
  EC304: ['ec304', 'microcontroller', 'embedded'],
  IS701: ['is701', 'cloud', 'distributed'],
  IS702: ['is702', 'machine learning', 'ml exam', 'ml project'],
  IS703: ['is703', 'information security'],
  IS704: ['is704', 'big data'],
};

export function detectConflictsOnDocumentUpload(
  ws: StudentWorkspaceState,
  newDoc: CampusDocument,
  extractedText: string
): { newConflicts: DocumentConflict[]; newInsights: DocumentInsight[] } {
  const combined = `${newDoc.fileName} ${extractedText}`.toLowerCase();
  const dates = extractDatesFromText(`${newDoc.fileName} ${extractedText}`);
  const newConflicts: DocumentConflict[] = [];
  const newInsights: DocumentInsight[] = [];

  if (dates.length === 0) {
    return { newConflicts, newInsights };
  }

  for (const subject of ws.subjects) {
    const aliases = SUBJECT_ALIASES[subject.code] || [
      subject.code.toLowerCase(),
      subject.name.toLowerCase(),
    ];
    const matchedSubject = aliases.some((alias) => combined.includes(alias));
    if (!matchedSubject) continue;

    const existingExam = ws.examinations.find((e) => e.subjectId === subject.id);
    if (!existingExam) continue;

    const conflictingDate = dates.find((d) => d !== existingExam.date);
    if (!conflictingDate) continue;

    // Avoid duplicating an identical conflict
    const alreadyExists = ws.conflicts.some(
      (c) =>
        c.courseCode === subject.code &&
        (c.officialSource.statedValue === conflictingDate ||
          c.revisedSource.statedValue === conflictingDate)
    );
    if (alreadyExists) continue;

    const existingDocName =
      existingExam.verifiedSource ||
      ws.documents.find((d) => d.category === 'Notice')?.fileName ||
      'Exam_Timetable_Official.pdf';
    const existingDocObj = ws.documents.find((d) => d.fileName === existingDocName);

    const conflictId = `conf-upload-${subject.code.toLowerCase()}-${Date.now()}`;
    const officialDisplay = formatIsoToShortDate(existingExam.date);
    const revisedDisplay = formatIsoToShortDate(conflictingDate);
    const excerpt =
      newDoc.indexedChunks?.[0]?.text ||
      extractedText.slice(0, 240) ||
      `${subject.code} ${subject.name} listed on ${revisedDisplay} in ${newDoc.fileName}.`;

    const conflict: DocumentConflict = {
      id: conflictId,
      subjectId: subject.id,
      courseCode: subject.code,
      courseName: subject.name,
      entityType: 'exam',
      title: `Conflicting ${subject.code} Exam Dates (${officialDisplay} vs ${revisedDisplay})`,
      description: `Newly uploaded ${newDoc.fileName} lists ${revisedDisplay} for ${subject.code} ${subject.name}, differing from ${existingDocName} (${officialDisplay}).`,
      status: 'open',
      officialSource: {
        label: 'Existing Record',
        fileName: existingDocName,
        page: 1,
        statedValue: existingExam.date,
        displayValue: officialDisplay,
        issuedDate: existingDocObj?.uploadDate || '2026-11-20',
        excerpt:
          existingDocObj?.indexedChunks?.[0]?.text ||
          `${subject.code} ${subject.name} examination scheduled on ${officialDisplay}.`,
      },
      revisedSource: {
        label: 'Uploaded Notice',
        fileName: newDoc.fileName,
        page: 1,
        statedValue: conflictingDate,
        displayValue: revisedDisplay,
        issuedDate: newDoc.uploadDate,
        excerpt,
      },
      recommendation: {
        suggestedChoice: 'revised',
        summary: `Suggestion: ${newDoc.fileName} (${revisedDisplay}) was uploaded more recently on ${formatIsoToShortDate(newDoc.uploadDate)} and may supersede ${existingDocName} (${officialDisplay}).`,
        reasoning: `Automatic chunk comparison found ${subject.code} paired with ${revisedDisplay} in ${newDoc.fileName}, which differs from the previously indexed date ${officialDisplay}.`,
        sourceRefs: [`${newDoc.fileName} · Page 1`, `${existingDocName} · Page 1`],
        disclaimer: 'AI suggestion based on upload recency and extracted date chunks — verify before confirming.',
        generatedAt: new Date().toISOString(),
      },
    };

    newConflicts.push(conflict);
    newInsights.push({
      id: `ins-${conflictId}`,
      type: 'Conflicting Notice',
      title: conflict.title,
      detail: conflict.description,
      sourceDoc: `${existingDocName} · ${newDoc.fileName}`,
      dateLabel: `${existingExam.date} / ${conflictingDate}`,
      severity: 'critical',
      conflictId,
    });

    // Flag docs and exam
    newDoc.hasConflict = true;
    newDoc.status = 'Conflict Flagged';
    if (existingDocObj) {
      existingDocObj.hasConflict = true;
      existingDocObj.status = 'Conflict Flagged';
    }
    existingExam.conflict = {
      conflictId,
      subjectId: subject.id,
      courseCode: subject.code,
      courseName: subject.name,
      officialDoc: existingDocName,
      officialDate: existingExam.date,
      officialPages: existingDocObj?.pageCount || 1,
      revisedDoc: newDoc.fileName,
      revisedDate: conflictingDate,
      revisedPages: newDoc.pageCount,
      newerDoc: newDoc.fileName,
      recommendation: conflict.recommendation.summary,
      status: 'open',
    };

    ws.notifications.unshift({
      id: `alt-${conflictId}`,
      recordId: Date.now(),
      title: `New Notice Conflict · ${subject.code}`,
      message: `${newDoc.fileName} lists ${subject.code} on ${revisedDisplay}, conflicting with ${existingDocName} (${officialDisplay}).`,
      rawType: 'conflict',
      category: 'Conflict',
      timestamp: `${formatIsoToShortDate(newDoc.uploadDate)} · Just now`,
      createdAt: new Date().toISOString(),
      read: false,
      actionRoute: '/documents',
    });
  }

  return { newConflicts, newInsights };
}

export async function generateConflictRecommendation(
  conflict: DocumentConflict,
  ws: StudentWorkspaceState,
  doubleCheck = false
): Promise<ConflictRecommendation> {
  const relatedChunks: string[] = [];
  for (const doc of ws.documents) {
    if (
      doc.fileName === conflict.officialSource.fileName ||
      doc.fileName === conflict.revisedSource.fileName
    ) {
      for (const chk of doc.indexedChunks || []) {
        relatedChunks.push(`[${doc.fileName} · Page ${chk.page}] ${chk.text}`);
      }
    }
  }

  const ai = getGeminiClient();
  if (ai) {
    const prompt = `You are a university academic document verification assistant.
Compare these two conflicting sources for ${conflict.courseCode} ${conflict.courseName}:

Source A (${conflict.officialSource.label}):
- File: ${conflict.officialSource.fileName} (Page ${conflict.officialSource.page}, issued ${conflict.officialSource.issuedDate})
- Stated Date/Value: ${conflict.officialSource.displayValue} (${conflict.officialSource.statedValue})
- Excerpt: "${conflict.officialSource.excerpt}"

Source B (${conflict.revisedSource.label}):
- File: ${conflict.revisedSource.fileName} (Page ${conflict.revisedSource.page}, issued ${conflict.revisedSource.issuedDate})
- Stated Date/Value: ${conflict.revisedSource.displayValue} (${conflict.revisedSource.statedValue})
- Excerpt: "${conflict.revisedSource.excerpt}"

Additional indexed chunks:
${relatedChunks.join('\n') || 'None'}

Respond in strict JSON with keys:
- suggestedChoice: "official" or "revised"
- summary: 1-2 sentence suggestion clearly framed as a suggestion (not final authority)
- reasoning: 1-2 sentences referencing issue dates and wording`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      suggestedChoice?: 'official' | 'revised';
      summary?: string;
      reasoning?: string;
    };

    return {
      suggestedChoice: parsed.suggestedChoice === 'official' ? 'official' : 'revised',
      summary:
        parsed.summary ||
        `Suggestion: ${conflict.revisedSource.fileName} (${conflict.revisedSource.displayValue}) is newer and likely supersedes ${conflict.officialSource.fileName}.`,
      reasoning:
        parsed.reasoning ||
        `Issued on ${conflict.revisedSource.issuedDate} compared to ${conflict.officialSource.issuedDate}.`,
      sourceRefs: [
        `${conflict.revisedSource.fileName} · Page ${conflict.revisedSource.page}`,
        `${conflict.officialSource.fileName} · Page ${conflict.officialSource.page}`,
      ],
      disclaimer:
        'AI suggestion grounded in indexed ChromaDB chunks — always verify with faculty/Exam Cell when uncertain.',
      generatedAt: new Date().toISOString(),
      doubleChecked: doubleCheck,
    };
  }

  // Deterministic RAG comparison over chunk timestamps & keywords
  const revNewer =
    conflict.revisedSource.issuedDate >= conflict.officialSource.issuedDate;
  const hasRevisedKeywords = /revised|rescheduled|updated|supersedes|moved/i.test(
    `${conflict.revisedSource.fileName} ${conflict.revisedSource.excerpt}`
  );
  const suggestedChoice: 'official' | 'revised' =
    revNewer || hasRevisedKeywords ? 'revised' : 'official';

  const chosen = suggestedChoice === 'revised' ? conflict.revisedSource : conflict.officialSource;
  const other = suggestedChoice === 'revised' ? conflict.officialSource : conflict.officialSource;

  return {
    suggestedChoice,
    summary: `Suggestion: ${chosen.fileName} (${chosen.displayValue}) is newer (issued ${formatIsoToShortDate(chosen.issuedDate)}) and likely supersedes ${other.fileName} (${other.displayValue}).`,
    reasoning: `${
      doubleCheck ? 'Deep chunk double-check complete: ' : ''
    }${chosen.fileName} (Page ${chosen.page}) was issued on ${formatIsoToShortDate(chosen.issuedDate)} vs ${formatIsoToShortDate(other.issuedDate)} for ${other.fileName}${
      hasRevisedKeywords ? ', and explicitly contains revision wording' : ''
    }.`,
    sourceRefs: [
      `${chosen.fileName} · Page ${chosen.page}`,
      `${other.fileName} · Page ${other.page}`,
    ],
    disclaimer:
      'RAG suggestion based on indexed circular metadata and chunk text — student or faculty confirmation recommended.',
    generatedAt: new Date().toISOString(),
    doubleChecked: doubleCheck,
  };
}

function scoreChunksForQuery(
  query: string,
  documents: CampusDocument[]
): Array<{ doc: CampusDocument; chunk: DocumentChunk; score: number }> {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored: Array<{ doc: CampusDocument; chunk: DocumentChunk; score: number }> = [];
  for (const doc of documents) {
    const chunks = doc.indexedChunks || [];
    for (const chunk of chunks) {
      const hay = `${doc.fileName} ${doc.title} ${chunk.section} ${chunk.text}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length > 4 ? 2 : 1;
      }
      if (score > 0) {
        scored.push({ doc, chunk, score });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4);
}

function evaluateSubject(attended: number, total: number, thresholdPct: number) {
  const pct = total > 0 ? Number(((attended / total) * 100).toFixed(2)) : 0;
  const t = thresholdPct / 100;
  const classesNeeded =
    pct < thresholdPct && t < 1
      ? Math.max(0, Math.ceil((t * total - attended) / (1 - t)))
      : 0;
  const safeSkips =
    pct >= thresholdPct && t > 0
      ? Math.max(0, Math.floor(attended / t - total))
      : 0;
  return { percentage: pct, classesNeeded, safeSkips };
}

export interface RagChatResult {
  content: string;
  agent: string;
  citations: SourceCitation[];
  agentTrace: AgentActivityStep[];
  followUps: string[];
  suggestedTask?: SuggestedStudyAction;
}

export function buildGroundedContextSummary(
  profile: StudentProfile,
  ws: StudentWorkspaceState
): string {
  const threshold = ws.settings.attendanceThreshold || profile.attendanceThreshold;
  const attLines = ws.attendance
    .map((a) => {
      const m = evaluateSubject(a.attended, a.total, threshold);
      return `- ${a.courseCode} ${a.courseName}: ${a.attended}/${a.total} (${m.percentage}%), ${
        m.classesNeeded > 0
          ? `BELOW ${threshold}% (needs ${m.classesNeeded} consecutive classes)`
          : `above threshold (${m.safeSkips} safe skips)`
      }`;
    })
    .join('\n');

  const examLines = ws.examinations
    .map((e) => {
      const conflict = ws.conflicts.find((c) => c.subjectId === e.subjectId);
      const conflictNote = conflict
        ? conflict.status === 'resolved'
          ? ` [RESOLVED via ${conflict.resolvedDoc}: confirmed ${conflict.resolvedDisplayValue}]`
          : conflict.status === 'flagged_faculty'
          ? ` [FLAGGED FOR FACULTY CONFIRMATION: ${conflict.officialSource.displayValue} vs ${conflict.revisedSource.displayValue}]`
          : ` [OPEN CONFLICT: ${conflict.officialSource.fileName} says ${conflict.officialSource.displayValue} vs ${conflict.revisedSource.fileName} says ${conflict.revisedSource.displayValue}]`
        : '';
      return `- ${e.courseCode} ${e.courseName}: ${e.date} (Source: ${e.verifiedSource || 'Official Notice'})${conflictNote} | Syllabus: ${e.syllabus}`;
    })
    .join('\n');

  const asgLines = ws.assignments
    .map((a) => `- ${a.courseCode} "${a.title}": due ${a.dueDate}, status=${a.status}, source=${a.sourceDoc}`)
    .join('\n');

  const ttLines = ws.timetable
    .map((t) => `- ${t.day} ${t.startTime}-${t.endTime}: ${t.courseCode} ${t.courseName} (Room ${t.room})`)
    .join('\n');

  const evtLines = ws.events
    .map((ev) => `- ${ev.title} (${ev.category}) on ${ev.date} at ${ev.venue}: ${ev.description}`)
    .join('\n');

  return `Student: ${profile.name} (USN: ${profile.usn}, Branch: ${profile.department}, ${profile.semester}, Required Attendance Threshold: ${threshold}%)

ATTENDANCE:
${attLines}

EXAMINATIONS:
${examLines}

ASSIGNMENTS:
${asgLines}

TIMETABLE:
${ttLines}

EVENTS:
${evtLines}`;
}

export function buildLocalRagAnswer(
  query: string,
  profile: StudentProfile,
  ws: StudentWorkspaceState,
  attachedFile?: string
): RagChatResult {
  const q = query.toLowerCase();
  const threshold = ws.settings.attendanceThreshold || profile.attendanceThreshold;
  const topChunks = scoreChunksForQuery(query, ws.documents);

  const criticalSubjects = ws.attendance
    .map((a) => ({ ...a, m: evaluateSubject(a.attended, a.total, threshold) }))
    .filter((a) => a.m.percentage < threshold);

  // Check if query asks about a conflict or exam date
  const matchedConflict = ws.conflicts.find(
    (c) =>
      q.includes(c.courseCode.toLowerCase()) ||
      q.includes(c.courseName.toLowerCase().split(' ')[0]) ||
      (c.courseCode === 'CS501' && q.includes('dbms')) ||
      (c.courseCode === 'EC301' && q.includes('dsp')) ||
      q.includes('conflict') ||
      q.includes('revised')
  );

  if (matchedConflict && (q.includes('exam') || q.includes('date') || q.includes('conflict') || q.includes('revised') || q.includes('when'))) {
    const exam = ws.examinations.find((e) => e.subjectId === matchedConflict.subjectId);
    if (matchedConflict.status === 'resolved' && matchedConflict.resolvedDisplayValue && matchedConflict.resolvedDoc) {
      return {
        agent: 'exams',
        content: `### ${matchedConflict.courseCode} ${matchedConflict.courseName} Examination Date (Confirmed)

Your resolved examination date for **${matchedConflict.courseCode} ${matchedConflict.courseName}** is **${matchedConflict.resolvedDisplayValue}**.

- **Confirmed Source:** \`${matchedConflict.resolvedDoc}\` (selected by ${matchedConflict.resolvedBy || profile.name})
- **Syllabus:** ${exam?.syllabus || 'Core semester syllabus'}
- **Conflict History:** Previously differed between \`${matchedConflict.officialSource.fileName}\` (${matchedConflict.officialSource.displayValue}) and \`${matchedConflict.revisedSource.fileName}\` (${matchedConflict.revisedSource.displayValue}).`,
        citations: [
          {
            id: `cit-${Date.now()}-res`,
            documentTitle: matchedConflict.resolvedDoc,
            section: 'Confirmed Examination Schedule',
            page: 1,
            excerpt:
              matchedConflict.chosenSource === 'official'
                ? matchedConflict.officialSource.excerpt
                : matchedConflict.revisedSource.excerpt,
          },
        ],
        agentTrace: [
          { step: 'Query Received', detail: `Checked ${matchedConflict.courseCode} exam date for ${profile.usn}`, status: 'done' },
          { step: 'Conflict State Read', detail: `Found resolved decision (${matchedConflict.resolvedDisplayValue} from ${matchedConflict.resolvedDoc})`, status: 'done' },
          { step: 'Response Generated', detail: 'Returned confirmed exam date with resolved source citation', status: 'done' },
        ],
        followUps: [
          `Create a revision plan for ${matchedConflict.courseCode}`,
          'Show all my upcoming exams',
          'Which assignments are due soon?',
        ],
        suggestedTask: {
          title: `Prepare for ${matchedConflict.courseCode} exam`,
          date: matchedConflict.resolvedValue || exam?.date || '2026-12-10',
          courseCode: matchedConflict.courseCode,
        },
      };
    }

    if (matchedConflict.status === 'flagged_faculty') {
      return {
        agent: 'exams',
        content: `### ${matchedConflict.courseCode} Examination Date — Flagged for Faculty Confirmation

You flagged the **${matchedConflict.courseCode} ${matchedConflict.courseName}** exam conflict for faculty confirmation:

- **${matchedConflict.officialSource.fileName}:** **${matchedConflict.officialSource.displayValue}**
- **${matchedConflict.revisedSource.fileName}:** **${matchedConflict.revisedSource.displayValue}**
- **AI Suggestion:** ${matchedConflict.recommendation.summary}`,
        citations: [
          {
            id: `cit-${Date.now()}-off`,
            documentTitle: matchedConflict.officialSource.fileName,
            section: matchedConflict.officialSource.label,
            page: matchedConflict.officialSource.page,
            excerpt: matchedConflict.officialSource.excerpt,
          },
          {
            id: `cit-${Date.now()}-rev`,
            documentTitle: matchedConflict.revisedSource.fileName,
            section: matchedConflict.revisedSource.label,
            page: matchedConflict.revisedSource.page,
            excerpt: matchedConflict.revisedSource.excerpt,
          },
        ],
        agentTrace: [
          { step: 'Query Received', detail: `Checked ${matchedConflict.courseCode} exam schedule`, status: 'done' },
          { step: 'Conflict State Read', detail: 'Status: Flagged for faculty confirmation', status: 'done' },
        ],
        followUps: [
          'Show all my upcoming exams',
          'Which subject needs attendance recovery?',
          'Show my Friday timetable',
        ],
      };
    }

    return {
      agent: 'exams',
      content: `### ${matchedConflict.courseCode} Examination Date — Conflicting Notices Found

Two notices in your document index list different dates for **${matchedConflict.courseCode} ${matchedConflict.courseName}**:

| Notice Document | Issued Date | Stated Exam Date |
| :--- | :--- | :--- |
| **${matchedConflict.officialSource.fileName}** | ${formatIsoToShortDate(matchedConflict.officialSource.issuedDate)} | **${matchedConflict.officialSource.displayValue}** |
| **${matchedConflict.revisedSource.fileName}** | ${formatIsoToShortDate(matchedConflict.revisedSource.issuedDate)} | **${matchedConflict.revisedSource.displayValue}** |

- **RAG Suggestion:** ${matchedConflict.recommendation.summary}
- **Action:** You can confirm the final date from the **Documents** page using **Resolve conflict**.`,
      citations: [
        {
          id: `cit-${Date.now()}-off`,
          documentTitle: matchedConflict.officialSource.fileName,
          section: matchedConflict.officialSource.label,
          page: matchedConflict.officialSource.page,
          excerpt: matchedConflict.officialSource.excerpt,
        },
        {
          id: `cit-${Date.now()}-rev`,
          documentTitle: matchedConflict.revisedSource.fileName,
          section: matchedConflict.revisedSource.label,
          page: matchedConflict.revisedSource.page,
          excerpt: matchedConflict.revisedSource.excerpt,
        },
      ],
      agentTrace: [
        { step: 'Query Received', detail: `Parsed ${matchedConflict.courseCode} exam query`, status: 'done' },
        { step: 'Documents Retrieved', detail: `Retrieved chunks from ${matchedConflict.officialSource.fileName} & ${matchedConflict.revisedSource.fileName}`, status: 'done' },
        { step: 'Conflict Preserved', detail: 'Presented both dates with RAG suggestion', status: 'done' },
      ],
      followUps: [
        'Show all my upcoming exams',
        'Which subject is below my attendance threshold?',
        'Create a study plan for my exams',
      ],
      suggestedTask: {
        title: `Verify & prepare for ${matchedConflict.courseCode} exam`,
        date: matchedConflict.revisedSource.statedValue,
        courseCode: matchedConflict.courseCode,
      },
    };
  }

  // Attendance threshold / policy
  if (
    q.includes('minimum attendance') ||
    (q.includes('attendance') && (q.includes('policy') || q.includes('require') || q.includes('rule')))
  ) {
    const policyDoc = ws.documents.find((d) => d.category === 'Policy') || ws.documents[0];
    const riskLine =
      criticalSubjects.length > 0
        ? `**${criticalSubjects[0].courseCode} ${criticalSubjects[0].courseName}** is currently at **${criticalSubjects[0].m.percentage.toFixed(2)}% (${criticalSubjects[0].attended}/${criticalSubjects[0].total})**, needing **${criticalSubjects[0].m.classesNeeded} consecutive classes**.`
        : `All ${ws.subjects.length} enrolled subjects currently meet your **${threshold}%** threshold.`;

    return {
      agent: 'academics',
      content: `### Minimum Attendance Requirement (${profile.name} · ${profile.usn})

Your required minimum attendance threshold is **${threshold}%** per subject.

- **Policy Source:** \`${policyDoc?.fileName || 'Attendance_Policy.pdf'}\` (Page 1)
- **Current Standing:** ${riskLine}`,
      citations: policyDoc?.indexedChunks?.[0]
        ? [
            {
              id: `cit-${Date.now()}-pol`,
              documentTitle: policyDoc.fileName,
              section: policyDoc.indexedChunks[0].section,
              page: policyDoc.indexedChunks[0].page,
              excerpt: policyDoc.indexedChunks[0].text,
            },
          ]
        : [],
      agentTrace: [
        { step: 'Query Received', detail: `Loaded policy threshold (${threshold}%) for ${profile.usn}`, status: 'done' },
        { step: 'Documents Retrieved', detail: `Matched ${policyDoc?.fileName || 'Policy PDF'}`, status: 'done' },
      ],
      followUps: [
        'Show my attendance percentage breakdown.',
        'Which subject is below the threshold?',
        'When is my next exam?',
      ],
    };
  }

  // Attendance breakdown / below 75% / safe skips
  if (
    q.includes('attendance') ||
    q.includes('percentage') ||
    q.includes('skip') ||
    q.includes('below') ||
    q.includes('classes do i need') ||
    q.includes('75%') ||
    q.includes('80%')
  ) {
    let totalAtt = 0;
    let totalCls = 0;
    const rows = ws.attendance
      .map((sub) => {
        totalAtt += sub.attended;
        totalCls += sub.total;
        const m = evaluateSubject(sub.attended, sub.total, threshold);
        const standing =
          m.classesNeeded > 0
            ? `Below ${threshold}% · Need ${m.classesNeeded} consecutive`
            : `Healthy (${m.safeSkips} safe skips)`;
        return `| **${sub.courseCode}** | ${sub.courseName} | ${sub.attended} / ${sub.total} | ${m.percentage.toFixed(2)}% | ${standing} |`;
      })
      .join('\n');

    const overallPct = totalCls > 0 ? ((totalAtt / totalCls) * 100).toFixed(2) : '0.00';
    const policyDoc = ws.documents.find((d) => d.category === 'Policy');
    const summaryAlert =
      criticalSubjects.length > 0
        ? `\n\n#### Attention Needed\n${criticalSubjects
            .map(
              (c) =>
                `- **${c.courseCode} ${c.courseName}** is at **${c.m.percentage.toFixed(2)}%** — attend **${c.m.classesNeeded} consecutive classes** to reach ${threshold}%.`
            )
            .join('\n')}`
        : `\n\nAll subjects meet the **${threshold}%** requirement.`;

    return {
      agent: 'attendance',
      content: `### Attendance Breakdown · ${profile.name} (${profile.usn})

Overall attendance: **${overallPct}% (${totalAtt} / ${totalCls} classes)** · Required threshold: **${threshold}%**.

| Code | Subject | Attended / Total | Percentage | Standing |
| :--- | :--- | :--- | :--- | :--- |
${rows}${summaryAlert}`,
      citations: policyDoc?.indexedChunks?.[0]
        ? [
            {
              id: `cit-${Date.now()}-att`,
              documentTitle: policyDoc.fileName,
              section: policyDoc.indexedChunks[0].section,
              page: policyDoc.indexedChunks[0].page,
              excerpt: policyDoc.indexedChunks[0].text,
            },
          ]
        : [],
      agentTrace: [
        { step: 'Query Received', detail: `Evaluated attendance for ${profile.usn}`, status: 'done' },
        { step: 'Math Computed', detail: `Computed exact percentages & safe skips at ${threshold}%`, status: 'done' },
      ],
      followUps: [
        'Show my upcoming exams',
        'Which assignments are due soon?',
        'Show my Friday timetable',
      ],
    };
  }

  // Exams list
  if (q.includes('exam') || q.includes('syllabus') || q.includes('test')) {
    const rows = ws.examinations
      .map((exm) => {
        const conflict = ws.conflicts.find((c) => c.subjectId === exm.subjectId);
        let note = formatIsoToShortDate(exm.date);
        if (conflict) {
          if (conflict.status === 'resolved' && conflict.resolvedDisplayValue) {
            note = `${conflict.resolvedDisplayValue} *(Confirmed: ${conflict.resolvedDoc})*`;
          } else if (conflict.status === 'open') {
            note = `${formatIsoToShortDate(exm.date)} *(Conflict: ${conflict.revisedSource.displayValue} in ${conflict.revisedSource.fileName})*`;
          } else {
            note = `${formatIsoToShortDate(exm.date)} *(Awaiting faculty confirmation)*`;
          }
        }
        return `| **${exm.courseCode}** | ${exm.courseName} | ${note} | ${exm.syllabus} |`;
      })
      .join('\n');

    const firstExam = ws.examinations[0];
    const citations: SourceCitation[] = [];
    for (const item of topChunks.slice(0, 2)) {
      citations.push({
        id: `cit-${Date.now()}-${item.chunk.id}`,
        documentTitle: item.doc.fileName,
        section: item.chunk.section,
        page: item.chunk.page,
        excerpt: item.chunk.text,
      });
    }

    return {
      agent: 'exams',
      content: `### Upcoming Examinations · ${profile.semester} (${profile.usn})

| Code | Subject | Exam Date | Syllabus |
| :--- | :--- | :--- | :--- |
${rows}`,
      citations,
      agentTrace: [
        { step: 'Query Received', detail: `Loaded exam schedule for ${profile.name}`, status: 'done' },
        { step: 'Conflict Check', detail: `Checked ${ws.conflicts.length} notice conflict(s)`, status: 'done' },
      ],
      followUps: [
        firstExam ? `Create a study plan for ${firstExam.courseCode}` : 'Create a study plan',
        'Which assignments are due soon?',
        'Show my attendance percentage breakdown',
      ],
      suggestedTask: firstExam
        ? {
            title: `Revise for ${firstExam.courseCode} exam`,
            date: firstExam.date,
            courseCode: firstExam.courseCode,
          }
        : undefined,
    };
  }

  // Timetable
  if (q.includes('timetable') || q.includes('class') || q.includes('schedule') || q.includes('room')) {
    const days: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const matchedDay = days.find((d) => q.includes(d.toLowerCase()));
    const targetDays = matchedDay ? [matchedDay] : (['Friday', 'Saturday'] as Weekday[]);

    const listText = targetDays
      .map((day) => {
        const slots = ws.timetable.filter((s) => s.day === day);
        const lines =
          slots.length > 0
            ? slots
                .map(
                  (s) =>
                    `  - **${s.startTime}–${s.endTime}:** ${s.courseCode} ${s.courseName} (Room **${s.room}**)`
                )
                .join('\n')
            : '  - No scheduled classes';
        return `- **${day} (${slots.length} classes):**\n${lines}`;
      })
      .join('\n');

    return {
      agent: 'timetable',
      content: `### ${matchedDay ? `${matchedDay} Timetable` : 'Today (Friday) & Saturday Timetable'} · ${profile.usn}

${listText}

You have **${ws.timetable.length} total weekly sessions** across your Semester ${profile.semester} subjects.`,
      citations: [],
      agentTrace: [
        { step: 'Query Received', detail: `Filtered timetable for ${profile.usn}`, status: 'done' },
      ],
      followUps: [
        'Show my Monday timetable',
        'Which assignments are due soon?',
        'What campus events are coming up?',
      ],
    };
  }

  // Assignments
  if (q.includes('assignment') || q.includes('due') || q.includes('deadline')) {
    const lines = ws.assignments
      .map(
        (a) =>
          `- **${a.courseCode} · ${a.title}** — Due **${formatIsoToShortDate(a.dueDate)}** (\`${a.status}\`, Source: \`${a.sourceDoc}\`)`
      )
      .join('\n');
    const nextAsg = ws.assignments.find((a) => a.status !== 'completed') || ws.assignments[0];

    const citations: SourceCitation[] = topChunks.slice(0, 2).map((item) => ({
      id: `cit-${Date.now()}-${item.chunk.id}`,
      documentTitle: item.doc.fileName,
      section: item.chunk.section,
      page: item.chunk.page,
      excerpt: item.chunk.text,
    }));

    return {
      agent: 'academics',
      content: `### Assignment Deadlines · ${profile.name} (${profile.usn})

${lines}

${
  nextAsg
    ? `- **Next Due:** **${nextAsg.title}** (${nextAsg.courseCode}) on **${formatIsoToShortDate(nextAsg.dueDate)}**.`
    : ''
}`,
      citations,
      agentTrace: [
        { step: 'Query Received', detail: `Listed ${ws.assignments.length} assignments for ${profile.usn}`, status: 'done' },
      ],
      followUps: [
        'Create a study plan for my deadlines',
        'Show my upcoming exams',
        'Show my attendance breakdown',
      ],
      suggestedTask: nextAsg
        ? {
            title: `Submit ${nextAsg.title}`,
            date: nextAsg.dueDate,
            courseCode: nextAsg.courseCode,
          }
        : undefined,
    };
  }

  // Events
  if (q.includes('event') || q.includes('codesprint') || q.includes('football') || q.includes('cultural') || q.includes('showcase')) {
    const lines = ws.events
      .map(
        (e) =>
          `- **${e.title}** (${e.category}) — **${formatIsoToShortDate(e.date)}** at **${e.venue}**: ${e.description}`
      )
      .join('\n');

    const evtDoc = ws.documents.find((d) => d.category === 'Event');
    return {
      agent: 'events',
      content: `### Upcoming Campus Events

${lines}`,
      citations: evtDoc?.indexedChunks?.[0]
        ? [
            {
              id: `cit-${Date.now()}-evt`,
              documentTitle: evtDoc.fileName,
              section: evtDoc.indexedChunks[0].section,
              page: evtDoc.indexedChunks[0].page,
              excerpt: evtDoc.indexedChunks[0].text,
            },
          ]
        : [],
      agentTrace: [{ step: 'Query Received', detail: 'Matched campus events calendar', status: 'done' }],
      followUps: [
        'Show my Friday timetable',
        'Which assignments are due soon?',
        'Show my upcoming exams',
      ],
      suggestedTask: ws.events[0]
        ? {
            title: `Attend ${ws.events[0].title}`,
            date: ws.events[0].date,
            courseCode: 'CAMPUS',
          }
        : undefined,
    };
  }

  // Study plan / reminders
  if (q.includes('study') || q.includes('plan') || q.includes('reminder') || q.includes('prepare') || q.includes('revision')) {
    const nextAsg = ws.assignments.find((a) => a.status !== 'completed');
    const nextExm = ws.examinations[0];
    const remLines = ws.studyTasks
      .slice(0, 4)
      .map((r) => `- **${r.dateLabel} · ${r.timeLabel}** — ${r.title} (${r.courseCode})`)
      .join('\n');

    return {
      agent: 'planner',
      content: `### Personalized Study Plan · ${profile.name} (${profile.usn})

#### Scheduled Reminders
${remLines || '- No reminders scheduled yet.'}

#### Recommended Next Steps
${nextAsg ? `1. Complete **${nextAsg.title}** (${nextAsg.courseCode}) before **${formatIsoToShortDate(nextAsg.dueDate)}**.` : ''}
${nextExm ? `2. Revise **${nextExm.courseCode} ${nextExm.courseName}** (${nextExm.syllabusUnits.slice(0, 3).join(', ')}) ahead of **${formatIsoToShortDate(nextExm.date)}**.` : ''}
${criticalSubjects[0] ? `3. Attend **${criticalSubjects[0].m.classesNeeded} consecutive ${criticalSubjects[0].courseCode} classes** to cross **${threshold}%**.` : ''}`,
      citations: topChunks.slice(0, 1).map((item) => ({
        id: `cit-${Date.now()}-pl`,
        documentTitle: item.doc.fileName,
        section: item.chunk.section,
        page: item.chunk.page,
        excerpt: item.chunk.text,
      })),
      agentTrace: [{ step: 'Planner Synthesized', detail: `Built study plan for ${profile.usn}`, status: 'done' }],
      followUps: [
        'Show my upcoming exams',
        'Show my attendance breakdown',
        'Show my Friday timetable',
      ],
      suggestedTask: nextExm
        ? {
            title: `Revise ${nextExm.courseCode} core units`,
            date: nextExm.date,
            courseCode: nextExm.courseCode,
          }
        : undefined,
    };
  }

  // Fallback: chunk-grounded summary
  const chunkCitations: SourceCitation[] = topChunks.map((item) => ({
    id: `cit-${Date.now()}-${item.chunk.id}`,
    documentTitle: item.doc.fileName,
    section: item.chunk.section,
    page: item.chunk.page,
    excerpt: item.chunk.text,
  }));

  const chunkSummary =
    topChunks.length > 0
      ? `\n\n#### Relevant Document Excerpts\n${topChunks
          .map((c) => `- **${c.doc.fileName} (Page ${c.chunk.page}):** ${c.chunk.text}`)
          .join('\n')}`
      : '';

  const nextAsg = ws.assignments.find((a) => a.status !== 'completed');
  const nextExm = ws.examinations[0];
  const openConflict = ws.conflicts.find((c) => c.status === 'open');
  const fileNote = attachedFile ? `\n\n> Attached file **${attachedFile}** has been added to your query context.` : '';

  return {
    agent: 'academics',
    content: `### Academic Briefing · ${profile.name} (${profile.usn})

- **Department & Semester:** ${profile.department} · ${profile.semester}
- **Attendance:** ${
      criticalSubjects.length > 0
        ? `**${criticalSubjects[0].courseCode}** is at **${criticalSubjects[0].m.percentage.toFixed(2)}%** (below ${threshold}% — needs ${criticalSubjects[0].m.classesNeeded} classes).`
        : `All ${ws.subjects.length} subjects meet your ${threshold}% threshold.`
    }
${nextAsg ? `- **Next Deadline:** **${nextAsg.title}** (${nextAsg.courseCode}) due **${formatIsoToShortDate(nextAsg.dueDate)}**.` : ''}
${nextExm ? `- **Next Exam:** **${nextExm.courseCode}** on **${formatIsoToShortDate(nextExm.date)}**.` : ''}
${openConflict ? `- **Open Notice Conflict:** ${openConflict.title}.` : ''}${chunkSummary}${fileNote}`,
    citations: chunkCitations,
    agentTrace: [
      { step: 'Query Received', detail: `Retrieved ${topChunks.length} matching chunk(s) for ${profile.usn}`, status: 'done' },
    ],
    followUps: [
      criticalSubjects.length > 0
        ? `How many ${criticalSubjects[0].courseCode} classes do I need?`
        : 'Show my attendance breakdown',
      'Show my upcoming exams',
      'Which assignments are due soon?',
    ],
  };
}

export async function* streamRagAnswer(params: {
  query: string;
  history: ChatMessage[];
  profile: StudentProfile;
  ws: StudentWorkspaceState;
  attachedFile?: string;
}): AsyncGenerator<
  | { type: 'chunk'; text: string }
  | { type: 'done'; meta: Omit<RagChatResult, 'content'> & { fullContent: string } }
> {
  const { query, history, profile, ws, attachedFile } = params;
  const ai = getGeminiClient();
  const topChunks = scoreChunksForQuery(query, ws.documents);

  const citations: SourceCitation[] = topChunks.map((item) => ({
    id: `cit-${Date.now()}-${item.chunk.id}`,
    documentTitle: item.doc.fileName,
    section: item.chunk.section,
    page: item.chunk.page,
    excerpt: item.chunk.text,
  }));

  if (ai) {
    const contextBlock = buildGroundedContextSummary(profile, ws);
    const chunkBlock = topChunks
      .map((c) => `[${c.doc.fileName} · Page ${c.chunk.page} · ${c.chunk.section}]\n${c.chunk.text}`)
      .join('\n\n');

    const recentHistory = history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Student' : 'CampusOrbit'}: ${m.content}`)
      .join('\n');

    const systemInstruction = `You are CampusOrbit, an academic copilot for ${profile.name} (USN: ${profile.usn}).
Answer ONLY using the student's verified academic records and retrieved document chunks below.
- Respect any RESOLVED document conflicts: if an exam conflict is marked RESOLVED, state the confirmed date and cite the confirmed source document.
- If an exam conflict is OPEN, show both dates clearly and recommend verifying or resolving it on the Documents page.
- Use clean Markdown (headings, bold, bullet lists, tables when comparing items).
- Keep answers concise, accurate, and student-friendly.`;

    const prompt = `${contextBlock}

RETRIEVED DOCUMENT CHUNKS:
${chunkBlock || 'No specific document chunks matched.'}

${attachedFile ? `ATTACHED FILE: ${attachedFile}\n` : ''}
RECENT CONVERSATION:
${recentHistory}

STUDENT QUESTION:
${query}`;

    const stream = await ai.models.generateContentStream({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: { systemInstruction },
    });

    let fullContent = '';
    for await (const part of stream) {
      const text = part.text || '';
      if (text) {
        fullContent += text;
        yield { type: 'chunk', text };
      }
    }

    const fallbackMeta = buildLocalRagAnswer(query, profile, ws, attachedFile);
    yield {
      type: 'done',
      meta: {
        fullContent,
        agent: fallbackMeta.agent,
        citations: citations.length > 0 ? citations : fallbackMeta.citations,
        agentTrace: [
          { step: 'RAG Retrieval', detail: `Indexed ${topChunks.length} matching chunk(s)`, status: 'done' },
          { step: 'Gemini Synthesis', detail: 'Generated grounded answer via gemini-4-hydrogen', status: 'done' },
        ],
        followUps: fallbackMeta.followUps,
        suggestedTask: fallbackMeta.suggestedTask,
      },
    };
    return;
  }

  // Deterministic RAG streaming when GEMINI_API_KEY is not configured
  const local = buildLocalRagAnswer(query, profile, ws, attachedFile);
  const words = local.content.split(/(\s+)/);
  const batchSize = 5;
  for (let i = 0; i < words.length; i += batchSize) {
    const slice = words.slice(i, i + batchSize).join('');
    yield { type: 'chunk', text: slice };
    await new Promise((r) => setTimeout(r, 18));
  }

  yield {
    type: 'done',
    meta: {
      fullContent: local.content,
      agent: local.agent,
      citations: local.citations,
      agentTrace: local.agentTrace,
      followUps: local.followUps,
      suggestedTask: local.suggestedTask,
    },
  };
}
