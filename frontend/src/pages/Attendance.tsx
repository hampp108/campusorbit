import React, { useEffect, useState } from 'react';
import { HelpCircle, Minus, Plus, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SecondaryButton } from '../components/Button';
import {
  AnimatedCounter,
  FadeSlideUp,
  MOTION_EASE,
  StaggerContainer,
  StaggerItem,
} from '../components/MotionPrimitives';
import { PageHeader } from '../components/PageHeader';
import { AttendanceProgressBar, StatusText } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { dashboardService } from '../services/dashboardService';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  evaluateOverallAttendance,
  evaluateSubjectAttendance,
} from '../utils/attendance';

export const Attendance: React.FC = () => {
  const { user, attendance, settings, updateSettings, adjustSubjectAttendance, resetDemoData, refreshWorkspace } =
    useApp();

  const [thresholdInput, setThresholdInput] = useState(settings.attendanceThreshold);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof dashboardService.previewAttendanceImport>> | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);

  const uploadAttendance = async (file?: File) => {
    if (!file) return;
    setUploadError('');
    setPreview(null);
    setUploadBusy(true);
    try {
      setPreview(await dashboardService.previewAttendanceImport(file));
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploadBusy(false);
    }
  };

  const confirmAttendance = async () => {
    if (!preview) return;
    setUploadBusy(true);
    setUploadError('');
    try {
      await dashboardService.confirmAttendanceImport(preview.token);
      await refreshWorkspace();
      setPreview(null);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'Could not save attendance.');
    } finally {
      setUploadBusy(false);
    }
  };


  useEffect(() => {
    setThresholdInput(settings.attendanceThreshold);
  }, [settings.attendanceThreshold]);

  const handleThresholdChange = (val: number) => {
    setThresholdInput(val);
    void updateSettings({ attendanceThreshold: val });
  };

  const overall = evaluateOverallAttendance(attendance, thresholdInput);

  const chartData = attendance.map((sub) => {
    const metrics = evaluateSubjectAttendance(sub, thresholdInput);
    return {
      code: sub.courseCode,
      name: sub.courseName,
      percentage: metrics.percentage,
      status: metrics.status,
    };
  });

  const barFill = (status: 'healthy' | 'approaching' | 'critical') =>
    status === 'healthy' ? '#2E9B6B' : status === 'approaching' ? '#F4B740' : '#E94F4F';

  return (
    <DashboardLayout>
      <PageHeader
        title="Attendance Analytics"
        subtitle={`Attendance records for ${user.name} (USN ${user.usn}) · Required threshold: ${thresholdInput}%`}
        action={
          <SecondaryButton size="sm" onClick={resetDemoData}>
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Counts</span>
          </SecondaryButton>
        }
      />

      <section className="mb-6 rounded-xl border p-5 bg-white dark:bg-[#15181D]">
        <h2 className="font-semibold mb-2">Upload Your Attendance PDF</h2>
        <p className="text-sm mb-3">Upload your college report for USN {user.usn}. Review the extracted data before saving.</p>
        <input type="file" accept=".pdf,application/pdf" disabled={uploadBusy}
          onChange={(e) => { void uploadAttendance(e.target.files?.[0]); e.target.value = ''; }} />
        {uploadBusy && <p className="mt-2 text-sm">Processing...</p>}
        {uploadError && <p role="alert" className="mt-2 text-sm text-red-600">{uploadError}</p>}
        {preview && <div className="mt-4">
          <h3 className="font-semibold mb-2">Review attendance</h3>
          {preview.preview.map(row => <p key={row.subjectId} className="text-sm py-1">
            {row.subjectName} ({row.subjectCode}): {row.attended}/{row.total}
          </p>)}
          <button type="button" disabled={uploadBusy} onClick={() => void confirmAttendance()}
            className="mt-3 rounded-lg bg-black text-white px-4 py-2 text-sm">
            Confirm and Save
          </button>
        </div>}
      </section>

      {user.usn.startsWith('DEMO') && (
        <section className="mb-5 rounded-xl border border-[#E8C77A] bg-[#FFF8E8] dark:bg-[#2A2418] dark:border-[#6B5528] px-4 py-3">
          <p className="text-sm font-semibold text-[#795817] dark:text-[#F3D58B]">Sample demo attendance</p>
          <p className="text-xs text-[#795817] dark:text-[#E8D7AE] mt-1">
            These illustrative figures are for demonstration only and are not official college records. Upload your own attendance PDF to replace them.
          </p>
        </section>
      )}

      {/* OVERALL ATTENDANCE + SUBJECT CHART */}
      {attendance.length === 0 ? (
        <section className="mb-7 rounded-xl border border-dashed border-[#D6D0C4] dark:border-[#343A46] bg-white dark:bg-[#15181D] p-10 text-center">
          <div className="mx-auto max-w-lg">
            <h2 className="font-display text-2xl font-semibold text-[#171717] dark:text-[#F8F6F0] mb-3">
              No Attendance Data Yet
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
              Your attendance records will appear here after you upload your
              college attendance report and confirm the extracted information.
              No sample attendance figures are being displayed.
            </p>
          </div>
        </section>
      ) : (

      <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-7">
        <FadeSlideUp className="lg:col-span-5">
          <section className="h-full rounded-xl bg-[#0B0D10] text-white border border-[#242933] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-eyebrow text-[#F4B740]">
                  USN {user.usn} · Overall Standing
                </span>
                <StatusText
                  tone={
                    overall.status === 'healthy'
                      ? 'success'
                      : overall.status === 'approaching'
                      ? 'warning'
                      : 'danger'
                  }
                  label={overall.statusLabel}
                />
              </div>

              <div className="flex items-baseline gap-3 mb-2">
                <span className="font-display text-5xl sm:text-[54px] font-semibold leading-none tabular-nums">
                  <AnimatedCounter value={overall.percentage} decimals={2} suffix="%" />
                </span>
                <span className="font-mono-tabular text-sm text-white/70">
                  ({overall.totalAttended} / {overall.totalClasses} classes)
                </span>
              </div>

              <p className="text-xs text-white/75 leading-relaxed mb-6">
                {overall.classesNeeded > 0
                  ? `Attend ${overall.classesNeeded} consecutive classes overall to reach the ${thresholdInput}% requirement.`
                  : `Aggregate safe-skip allowance: ${overall.safeSkips} classes before falling below ${thresholdInput}%.`}
              </p>
            </div>

            <div className="pt-4 border-t border-[#242933]">
              <div className="flex items-center justify-between text-xs mb-2.5">
                <span className="text-white/75">Required Attendance Threshold</span>
                <span className="font-mono-tabular font-semibold text-[#FF8A00]">
                  {thresholdInput}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {[70, 75, 80, 85].map((pct) => {
                  const active = thresholdInput === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleThresholdChange(pct)}
                      className={`relative flex-1 py-2 rounded-md font-mono-tabular text-xs font-medium transition-colors cursor-pointer ${
                        active ? 'text-white' : 'bg-[#15181D] border border-[#242933] text-white/75 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="attendance-threshold-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-[#FF8A00]"
                        />
                      )}
                      <span className="relative z-10">{pct}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </FadeSlideUp>

        <FadeSlideUp delay={0.05} className="lg:col-span-7">
          <section className="h-full rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0]">
                  Subject-Wise Comparison
                </h2>
                <p className="text-meta text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                  Healthy ≥ {thresholdInput + 5}% · Near Threshold {thresholdInput}–
                  {thresholdInput + 4.99}% · Below Required &lt; {thresholdInput}%
                </p>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6E2D8" vertical={false} />
                  <XAxis dataKey="code" tick={{ fill: '#6B7280', fontSize: 12 }} tickLine={false} />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`${Number(value ?? 0).toFixed(2)}%`, 'Attendance']}
                    contentStyle={{
                      backgroundColor: '#0B0D10',
                      borderColor: '#242933',
                      borderRadius: '8px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine y={thresholdInput} stroke="#171717" strokeDasharray="4 4" />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={46}>
                    {chartData.map((entry) => (
                      <Cell key={entry.code} fill={barFill(entry.status)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </FadeSlideUp>
      </div>

      {/* SUBJECT CARDS WITH SKIP-CLASS CALCULATOR & DISTINCT ACTIONS */}
      <section aria-label="Subject-wise attendance details" className="mb-7">
        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {attendance.map((sub) => {
            const metrics = evaluateSubjectAttendance(sub, thresholdInput);
            const tone =
              metrics.status === 'healthy'
                ? 'success'
                : metrics.status === 'approaching'
                ? 'warning'
                : 'danger';

            return (
              <StaggerItem key={sub.id}>
                <article
                  className={`rounded-xl border p-6 transition-all duration-200 hover:-translate-y-0.5 ${
                    metrics.status === 'critical'
                      ? 'border-[#E94F4F]/50 bg-white dark:bg-[#15181D] shadow-[0_6px_22px_rgba(233,79,79,0.06)]'
                      : 'border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#FF8A00] mb-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: sub.subjectColor }}
                          aria-hidden="true"
                        />
                        <span>{sub.courseCode}</span>
                        <span className="text-[#6B7280] dark:text-[#9CA3AF] font-normal">
                          · Req {thresholdInput}%
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F8F6F0] truncate">
                        {sub.courseName}
                      </h3>
                    </div>
                    <StatusText tone={tone} label={metrics.statusLabel} />
                  </div>

                  <div className="flex items-baseline justify-between gap-4 mb-3">
                    <span className="font-display text-4xl font-semibold tabular-nums text-[#171717] dark:text-[#F8F6F0]">
                      <AnimatedCounter
                        value={metrics.percentage}
                        decimals={2}
                        suffix="%"
                        durationMs={340}
                      />
                    </span>
                    <span className="font-mono-tabular text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      {sub.attended} attended / {sub.total} total classes
                    </span>
                  </div>

                  <AttendanceProgressBar
                    percentage={metrics.percentage}
                    status={metrics.status}
                    threshold={thresholdInput}
                  />

                  <div className="mt-5 pt-4 border-t border-[#E6E2D8] dark:border-[#242933] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs">
                      {metrics.classesNeeded > 0 ? (
                        <span className="font-semibold text-[#E94F4F]">
                          Need {metrics.classesNeeded} consecutive classes to reach {thresholdInput}%
                        </span>
                      ) : (
                        <span className="font-semibold text-[#2E9B6B]">
                          Can safely skip {metrics.safeSkips}{' '}
                          {metrics.safeSkips === 1 ? 'class' : 'classes'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustSubjectAttendance(sub.id, 1, 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E9B6B]/12 border border-[#2E9B6B]/40 text-xs font-medium text-[#2E9B6B] hover:bg-[#2E9B6B]/20 active:scale-95 transition-all duration-150 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Attend</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustSubjectAttendance(sub.id, 0, 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E94F4F]/12 border border-[#E94F4F]/40 text-xs font-medium text-[#E94F4F] hover:bg-[#E94F4F]/20 active:scale-95 transition-all duration-150 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Skip</span>
                      </button>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      </>
      )}

      {/* TRANSPARENT CALCULATION EXPLANATION */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.12, ease: MOTION_EASE }}
        className="rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6"
      >
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-[#FF8A00] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#171717] dark:text-[#F8F6F0] mb-1.5">
              How Attendance &amp; Safe-Skip Calculations Work
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed">
              Every percentage (<code className="font-mono">attended / total * 100</code>), recovery
              target, and safe-skip allowance is calculated dynamically from your attended and total
              class counts: Safe skips equal{' '}
              <code className="font-mono text-[#171717] dark:text-white">
                floor(attended / threshold - total)
              </code>
              , while consecutive classes needed equal{' '}
              <code className="font-mono text-[#171717] dark:text-white">
                ceil((threshold * total - attended) / (1 - threshold))
              </code>
              . Changes made with Attend/Skip buttons persist to your student workspace on the server.
            </p>
          </div>
        </div>
      </motion.section>
    </DashboardLayout>
  );
};
