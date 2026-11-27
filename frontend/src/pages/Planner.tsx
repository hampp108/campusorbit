import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { MOTION_EASE } from '../components/MotionPrimitives';
import { OrbitLoader } from '../components/OrbitLoader';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, StatusText } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { StudyTask } from '../types';
import { formatDisplayDate } from '../utils/datasetAdapter';

export const Planner: React.FC = () => {
  const {
    user,
    subjects,
    studyTasks,
    subjectGoals,
    examinations,
    assignments,
    toggleStudyTask,
    addStudyTask,
    toggleAssignmentStatus,
    addToast,
  } = useApp();

  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [aiPrompt, setAiPrompt] = useState(
    `Generate a study plan for my upcoming ${subjects[0]?.code || ''} examination.`
  );
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [generatedPreview, setGeneratedPreview] = useState<StudyTask[] | null>(null);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubjectId, setNewTaskSubjectId] = useState<number>(subjects[0]?.id || 1);
  const [newTaskDate, setNewTaskDate] = useState('2026-11-28');

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'pending') return studyTasks.filter((t) => !t.completed);
    if (taskFilter === 'completed') return studyTasks.filter((t) => t.completed);
    return studyTasks;
  }, [studyTasks, taskFilter]);

  const completedCount = studyTasks.filter((t) => t.completed).length;

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || generatingPlan) return;
    setGeneratingPlan(true);
    await new Promise((r) => setTimeout(r, 550));

    const q = aiPrompt.toLowerCase();
    const matchedSubject =
      subjects.find(
        (s) => q.includes(s.code.toLowerCase()) || q.includes(s.name.toLowerCase())
      ) ||
      (q.includes('os') || q.includes('operating')
        ? subjects.find((s) => s.code === 'CS502')
        : q.includes('network')
        ? subjects.find((s) => s.code === 'CS503')
        : q.includes('software')
        ? subjects.find((s) => s.code === 'CS504')
        : q.includes('math')
        ? subjects.find((s) => s.code === 'MA501')
        : subjects[0]);

    const matchingExam = examinations.find((ex) => ex.subjectId === matchedSubject?.id);
    const units = matchingExam?.syllabusUnits || [
      'Core concepts',
      'Problem practice',
      'Past paper review',
    ];

    const sampleDates = ['2026-11-28', '2026-12-01', '2026-12-06'];
    const sampleTimes = ['17:00', '18:30', '16:00'];

    const blocks: StudyTask[] = [0, 1, 2].map((idx) => {
      const unitA = units[idx] || units[0];
      const unitB = units[idx + 2];
      const topicTitle = unitB
        ? `Revise ${unitA} & ${unitB}`
        : `Complete revision & practice: ${unitA}`;
      const dateStr = sampleDates[idx];
      const timeStr = sampleTimes[idx];
      return {
        id: `gen-${Date.now()}-${idx + 1}`,
        title: topicTitle,
        subjectId: matchedSubject?.id,
        courseCode: matchedSubject?.code || 'CS501',
        courseName: matchedSubject?.name || 'Database Management Systems',
        remindAt: `${dateStr}T${timeStr}:00`,
        dateLabel: formatDisplayDate(dateStr),
        timeLabel: timeStr,
        completed: false,
        priority: idx === 0 ? 'high' : 'medium',
        relationLabel: matchingExam
          ? `Prep for ${matchingExam.courseCode} exam (${formatDisplayDate(matchingExam.date)})`
          : 'Exam preparation',
        sourceType: 'exam-prep',
      };
    });

    setGeneratedPreview(blocks);
    setGeneratingPlan(false);
  };

  const handleApplyGeneratedPlan = async () => {
    if (!generatedPreview) return;
    for (const blk of generatedPreview) {
      await addStudyTask({
        title: blk.title,
        courseCode: blk.courseCode,
        remindAt: blk.remindAt.replace('T', ' ').slice(0, 16),
        priority: blk.priority,
      });
    }
    const count = generatedPreview.length;
    setGeneratedPreview(null);
    addToast({
      type: 'success',
      title: 'Study schedule added',
      description: `${count} study sessions saved to your planner.`,
    });
  };

  const handleAddCustomTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const subject = subjects.find((s) => s.id === newTaskSubjectId) || subjects[0];
    await addStudyTask({
      title: newTaskTitle.trim(),
      courseCode: subject?.code || 'GEN',
      remindAt: `${newTaskDate} 18:00`,
      priority: 'medium',
    });
    setNewTaskTitle('');
    addToast({ type: 'success', title: 'Study reminder saved' });
  };

  return (
    <DashboardLayout>
      <PageHeader
        title="Study Planner & Reminders"
        subtitle={`Combined reminders, assignments, and examination countdown for ${user.name} (USN ${user.usn})`}
      />

      {/* AI STUDY PLAN GENERATOR */}
      <section className="rounded-2xl bg-[#0B0D10] text-white border border-[#242933] p-6 sm:p-8 mb-8">
        <div className="flex items-center gap-2 text-eyebrow text-[#F4B740] mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
          <span>Study Plan Generator (Demo Dataset Mode)</span>
        </div>
        <h2 className="font-display text-2xl sm:text-[26px] font-semibold leading-tight mb-5">
          Turn an upcoming exam syllabus into structured revision reminders
        </h2>

        <form onSubmit={handleGeneratePlan} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            aria-label="Study plan generation prompt"
            placeholder="e.g., Generate a study plan for CS501 DBMS or CS502 OS."
            className="flex-1 min-h-[44px] px-4 py-2 rounded-lg border border-[#242933] bg-[#15181D] text-sm text-white placeholder:text-white/50 focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.16)] focus:outline-none transition-all duration-150"
          />
          <PrimaryButton type="submit" size="lg" loading={generatingPlan}>
            Generate Plan
          </PrimaryButton>
        </form>

        <AnimatePresence>
          {generatingPlan && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-4"
            >
              <OrbitLoader size="sm" label="Building revision plan from canonical syllabus..." />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {generatedPreview && !generatingPlan && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="mt-5 pt-5 border-t border-[#242933]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="text-xs font-semibold text-[#F4B740]">
                  Generated 3-Session Syllabus Revision Schedule
                </span>
                <div className="flex items-center gap-2">
                  <SecondaryButton
                    size="sm"
                    onClick={() => setGeneratedPreview(null)}
                    className="!bg-[#15181D] !border-[#242933] !text-white hover:!bg-[#1E222A]"
                  >
                    Dismiss
                  </SecondaryButton>
                  <PrimaryButton size="sm" onClick={handleApplyGeneratedPlan}>
                    Add All to My Planner
                  </PrimaryButton>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {generatedPreview.map((blk, idx) => (
                  <motion.div
                    key={blk.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.05, ease: MOTION_EASE }}
                    className="rounded-lg border border-[#242933] bg-[#15181D] p-4"
                  >
                    <div className="text-xs text-[#FF8A00] font-semibold mb-1">
                      {blk.dateLabel} · {blk.timeLabel}
                    </div>
                    <div className="text-sm font-semibold text-white mb-1">{blk.title}</div>
                    <div className="text-xs text-white/65">
                      {blk.courseCode} · {blk.relationLabel}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-7">
        <section className="lg:col-span-7 rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                Study Reminders &amp; Prep Tasks
              </h2>
              <p className="text-meta text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                {completedCount} of {studyTasks.length} reminders completed
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8F6F0] dark:bg-[#111318] self-start sm:self-auto">
              {(['all', 'pending', 'completed'] as const).map((filterKey) => {
                const active = taskFilter === filterKey;
                return (
                  <button
                    key={filterKey}
                    type="button"
                    onClick={() => setTaskFilter(filterKey)}
                    className={`relative px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                      active
                        ? 'text-[#171717] dark:text-white'
                        : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="planner-filter-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-white dark:bg-[#15181D] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{filterKey}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleAddCustomTask} className="flex flex-col sm:flex-row gap-2 mb-5">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a reminder or study task..."
              aria-label="New study task title"
              className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] text-sm text-[#171717] dark:text-white placeholder:text-[#6B7280] focus:border-[#FF8A00] focus:outline-none"
            />
            <select
              value={newTaskSubjectId}
              onChange={(e) => setNewTaskSubjectId(Number(e.target.value))}
              aria-label="Subject code"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] text-xs font-medium text-[#171717] dark:text-white"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={newTaskDate}
              onChange={(e) => setNewTaskDate(e.target.value)}
              aria-label="Reminder date"
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318] text-xs font-medium text-[#171717] dark:text-white"
            />
            <PrimaryButton type="submit" size="sm">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </PrimaryButton>
          </form>

          {filteredTasks.length === 0 ? (
            <EmptyState
              title="No reminders in this view"
              description="Switch tabs or add a new study reminder above."
            />
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {filteredTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: MOTION_EASE }}
                    className="flex items-start justify-between gap-4 p-4 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0]/70 dark:bg-[#111318] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleStudyTask(task.id)}
                        aria-label={`Mark ${task.title} as ${task.completed ? 'pending' : 'completed'}`}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 cursor-pointer ${
                          task.completed
                            ? 'bg-[#2E9B6B] border-[#2E9B6B] text-white'
                            : 'border-[#D1D5DB] dark:border-[#3F3F46] hover:border-[#FF8A00]'
                        }`}
                      >
                        {task.completed && (
                          <motion.span
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.16 }}
                            className="inline-flex"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </motion.span>
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold transition-colors ${
                            task.completed
                              ? 'line-through text-[#6B7280] dark:text-[#9CA3AF]'
                              : 'text-[#171717] dark:text-[#F8F6F0]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                          <span className="font-semibold text-[#FF8A00]">{task.courseCode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.dateLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{task.timeLabel}</span>
                          {task.relationLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{task.relationLabel}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <StatusText
                      tone={
                        task.completed
                          ? 'success'
                          : task.priority === 'high'
                          ? 'danger'
                          : 'warning'
                      }
                      label={task.completed ? 'Done' : task.priority}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <div className="flex items-center gap-2 mb-4">
              <CalendarClock className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
              <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                Examination Countdown ({examinations.length})
              </h2>
            </div>

            <div className="space-y-3">
              {examinations.map((exm) => (
                <div
                  key={exm.id}
                  className={`p-3.5 rounded-lg border ${
                    exm.conflict
                      ? 'border-[#E94F4F]/45 bg-[#E94F4F]/5'
                      : 'border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0] dark:bg-[#111318]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: exm.subjectColor }}
                        aria-hidden="true"
                      />
                      <span>
                        {exm.courseCode} · {exm.courseName}
                      </span>
                    </span>
                    <span className="font-mono-tabular text-xs font-semibold text-[#FF8A00] shrink-0">
                      {exm.daysRemaining} days
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                    Exam date: <span className="font-mono-tabular">{formatDisplayDate(exm.date)}</span>
                  </div>
                  <div className="text-xs text-[#3F3F46] dark:text-[#D1D5DB] mt-1">
                    Syllabus: {exm.syllabus}
                  </div>
                  {exm.conflict && exm.conflict.status === 'resolved' ? (
                    <div className="mt-2 pt-2 border-t border-[#2E9B6B]/25 flex items-start gap-1.5 text-[11px] text-[#2E9B6B] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        Confirmed via {exm.conflict.resolvedDoc || exm.verifiedSource} ({formatDisplayDate(exm.date)})
                      </span>
                    </div>
                  ) : exm.conflict ? (
                    <div className="mt-2 pt-2 border-t border-[#E94F4F]/25 flex items-start gap-1.5 text-[11px] text-[#E94F4F] font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        Notice conflict: {exm.conflict.officialDoc} ({formatDisplayDate(exm.conflict.officialDate)}) vs{' '}
                        {exm.conflict.revisedDoc} ({formatDisplayDate(exm.conflict.revisedDate)}). Resolve on Documents page.
                      </span>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
              <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                Subject Syllabus Coverage
              </h2>
            </div>
            <div className="space-y-4">
              {subjectGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="p-3 rounded-lg border border-[#E6E2D8] dark:border-[#242933] bg-[#F8F6F0]/60 dark:bg-[#111318]"
                >
                  <div className="flex items-center justify-between gap-3 text-xs mb-1">
                    <span className="font-semibold text-[#171717] dark:text-[#F8F6F0] flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: goal.subjectColor }}
                        aria-hidden="true"
                      />
                      <span>
                        {goal.courseCode} · {goal.courseName}
                      </span>
                    </span>
                    <span className="font-mono-tabular text-[#FF8A00] shrink-0">
                      {goal.daysRemaining}d to exam
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    {goal.syllabusUnits.length} syllabus topics · {goal.pendingAssignmentsCount}{' '}
                    active assignment{goal.pendingAssignmentsCount === 1 ? '' : 's'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ASSIGNMENT DEADLINES LIST */}
      <section className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-[#FF8A00]" aria-hidden="true" />
          <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
            Assignment Deadlines ({assignments.length})
          </h2>
        </div>
        <div className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
          {assignments.map((asg) => (
            <div
              key={asg.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => toggleAssignmentStatus(asg.id)}
                  aria-label={`Toggle ${asg.title}`}
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all duration-150 active:scale-90 cursor-pointer ${
                    asg.status === 'completed'
                      ? 'bg-[#2E9B6B] border-[#2E9B6B] text-white'
                      : 'border-[#D1D5DB] dark:border-[#3F3F46] hover:border-[#FF8A00]'
                  }`}
                >
                  {asg.status === 'completed' && (
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <div>
                  <h3
                    className={`text-sm font-semibold transition-colors ${
                      asg.status === 'completed'
                        ? 'line-through text-[#6B7280] dark:text-[#9CA3AF]'
                        : 'text-[#171717] dark:text-[#F8F6F0]'
                    }`}
                  >
                    {asg.title}
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 leading-relaxed">
                    {asg.courseCode} · {asg.courseName} · Source: {asg.sourceDoc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 pl-8 sm:pl-0 shrink-0">
                <span className="font-mono-tabular text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Due {formatDisplayDate(asg.dueDate)}
                </span>
                <StatusText
                  tone={
                    asg.status === 'completed'
                      ? 'success'
                      : asg.status === 'overdue'
                      ? 'danger'
                      : asg.status === 'in_progress'
                      ? 'info'
                      : 'warning'
                  }
                  label={
                    asg.status === 'completed'
                      ? 'Completed'
                      : asg.status === 'overdue'
                      ? 'Overdue'
                      : asg.status === 'in_progress'
                      ? 'In Progress'
                      : 'Pending'
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
};
