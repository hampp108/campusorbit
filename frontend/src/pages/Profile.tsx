import React from 'react';
import {
  BookOpen,
  Building2,
  Camera,
  Edit3,
  Hash,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PrimaryButton } from '../components/Button';
import { AnimatedCounter, FadeSlideUp } from '../components/MotionPrimitives';
import { PageHeader } from '../components/PageHeader';
import { StudentAvatar } from '../components/StudentAvatar';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { calculateAttendancePercentage } from '../utils/attendance';

export const Profile: React.FC = () => {
  const { user, setProfileModalOpen, attendance, assignments } = useApp();

  const completedAssignmentsCount = assignments.filter((a) => a.status === 'completed').length;

  return (
    <DashboardLayout>
      <PageHeader
        title="Academic Profile"
        subtitle={`${user.name} · USN: ${user.usn} · ${user.department} (${user.semester})`}
        action={
          <PrimaryButton size="sm" onClick={() => setProfileModalOpen(true)}>
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Edit Profile</span>
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <FadeSlideUp className="lg:col-span-5">
          <section className="h-full rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <div className="flex items-center gap-4 pb-6 mb-6 border-b border-[#E6E2D8] dark:border-[#242933]">
              <div className="relative shrink-0 group">
                <StudentAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  sizeClass="w-20 h-20"
                  roundedClass="rounded-xl"
                  textSizeClass="text-2xl"
                  className="border border-[#E6E2D8] dark:border-[#242933]"
                />
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  aria-label="Edit profile photo"
                  title="Change profile photo"
                  className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#FF8A00] hover:bg-[#FF6A2A] text-white border-2 border-white dark:border-[#15181D] flex items-center justify-center shadow-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A00]"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold text-[#171717] dark:text-[#F8F6F0] truncate">
                  {user.name}
                </h2>
                <p className="font-mono-tabular text-sm text-[#FF8A00] font-semibold mt-0.5">
                  USN: {user.usn}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-1">
                  Account: {user.username}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Student Account
                  </div>
                  <div className="font-mono font-semibold text-[#171717] dark:text-white">
                    {user.username} (ID #{user.userId})
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Hash className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    USN (University Seat Number)
                  </div>
                  <div className="font-mono-tabular font-semibold text-[#171717] dark:text-white">
                    {user.usn}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Branch</div>
                  <div className="font-medium text-[#171717] dark:text-white">{user.department}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Current Semester</div>
                  <div className="font-medium text-[#171717] dark:text-white">{user.semester}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Attendance Threshold
                  </div>
                  <div className="font-mono-tabular font-semibold text-[#171717] dark:text-white">
                    {user.attendanceThreshold}% minimum required
                  </div>
                </div>
              </div>

              {user.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#FF8A00] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">Contact Email</div>
                    <div className="font-medium text-[#171717] dark:text-white truncate">
                      {user.email}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </FadeSlideUp>

        <FadeSlideUp delay={0.06} className="lg:col-span-7">
          <section className="h-full rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] p-6">
            <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0] mb-4">
              Enrolled Subjects ({attendance.length})
            </h2>
            <div className="divide-y divide-[#E6E2D8] dark:divide-[#242933]">
              {attendance.map((sub) => {
                const pct = calculateAttendancePercentage(sub.attended, sub.total);
                const below = pct < sub.requiredPercentage;
                return (
                  <div
                    key={sub.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex items-center gap-3">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sub.subjectColor }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#171717] dark:text-[#F8F6F0] truncate">
                          {sub.courseCode} · {sub.courseName}
                        </div>
                        <div className="font-mono-tabular text-xs text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                          {sub.attended} / {sub.total} classes attended
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-xs font-semibold shrink-0 ${
                        below ? 'text-[#E94F4F]' : 'text-[#2E9B6B]'
                      }`}
                    >
                      {pct.toFixed(2)}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-5 border-t border-[#E6E2D8] dark:border-[#242933] grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-[#F8F6F0] dark:bg-[#111318] p-4">
                <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Completed Assignments
                </div>
                <div className="font-display text-3xl font-semibold tabular-nums mt-1 text-[#171717] dark:text-white">
                  <AnimatedCounter value={completedAssignmentsCount} /> / {assignments.length}
                </div>
              </div>
              <div className="rounded-lg bg-[#F8F6F0] dark:bg-[#111318] p-4">
                <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Attendance Threshold
                </div>
                <div className="font-display text-3xl font-semibold text-[#FF8A00] mt-1 tabular-nums">
                  {user.attendanceThreshold}%
                </div>
              </div>
            </div>
          </section>
        </FadeSlideUp>
      </div>
    </DashboardLayout>
  );
};
