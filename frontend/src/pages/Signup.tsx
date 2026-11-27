import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { PrimaryButton } from '../components/Button';
import { MOTION_EASE, subtleShakeVariants } from '../components/MotionPrimitives';
import { FormInput } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { authService } from '../services/authService';

const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Information Science',
];

const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const Signup: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithWorkspace } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [usn, setUsn] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [semester, setSemester] = useState('Semester 5');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [formError, setFormError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid college email address.';
    }
    if (usn.trim().length < 5 || !/^[a-zA-Z0-9-]+$/.test(usn.trim())) {
      next.usn = 'Enter a valid alphanumeric USN (e.g., 1NT24CS099).';
    }
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) {
      setShakeKey((k) => k + 1);
      return;
    }

    setLoading(true);
    try {
      const response = await authService.signup({
        name,
        email,
        usn,
        department,
        semester,
        password,
      });
      setSucceeded(true);
      loginWithWorkspace(response);
      setTimeout(() => {
        navigate('/dashboard');
      }, 220);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to create student account.'
      );
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout subtitle="Create your CampusOrbit workspace with your USN to unify documents, attendance, and study schedules.">
      <motion.div
        key={shakeKey}
        variants={subtleShakeVariants}
        initial="idle"
        animate={shakeKey > 0 ? 'shake' : 'idle'}
        className="rounded-2xl border border-white/15 bg-[rgba(21,25,32,0.75)] backdrop-blur-md p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
      >
        <div className="mb-5">
          <p className="text-eyebrow text-[#FF8A00] mb-2">
            USN Onboarding
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            Create Your <span className="italic text-[#FF8A00]">Account</span>
          </h1>
          <p className="text-sm text-[#C7CCD6] mt-1.5 leading-relaxed">
            Register your academic profile using your University Seat Number.
          </p>
        </div>

        <AnimatePresence>
          {formError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: MOTION_EASE }}
              className="mb-4 rounded-lg border border-[#E94F4F]/50 bg-[#E94F4F]/15 px-4 py-3 text-xs font-medium text-[#FCA5A5]"
            >
              {formError}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormInput
            variant="darkGlass"
            label="Full name"
            type="text"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              variant="darkGlass"
              label="College email"
              type="email"
              placeholder="name@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
            <FormInput
              variant="darkGlass"
              label="USN (University Seat Number)"
              type="text"
              placeholder="1NT24CS099"
              value={usn}
              onChange={(e) => setUsn(e.target.value.toUpperCase())}
              error={errors.usn}
              className="font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="signup-department"
                className="block text-[13px] font-medium tracking-[0.01em] text-[#E5E7EB]"
              >
                Department
              </label>
              <select
                id="signup-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-white/12 bg-[#0B0D10]/70 text-white focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.16)] focus:outline-none transition-all duration-150"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept} className="bg-[#15181D] text-white">
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="signup-semester"
                className="block text-[13px] font-medium tracking-[0.01em] text-[#E5E7EB]"
              >
                Semester
              </label>
              <select
                id="signup-semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-white/12 bg-[#0B0D10]/70 text-white focus:border-[#FF8A00] focus:shadow-[0_0_0_3px_rgba(255,138,0,0.16)] focus:outline-none transition-all duration-150"
              >
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem} className="bg-[#15181D] text-white">
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <FormInput
            variant="darkGlass"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Minimum 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="p-1.5 text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showPassword ? 'eye-off' : 'eye'}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.12 }}
                    className="inline-flex"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>
            }
          />

          <FormInput
            variant="darkGlass"
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
          />

          <PrimaryButton
            type="submit"
            fullWidth
            size="lg"
            loading={loading}
            disabled={succeeded}
            className={`mt-2 ${succeeded ? '!bg-[#2E9B6B] shadow-[0_8px_24px_rgba(46,155,107,0.3)]' : ''}`}
          >
            {succeeded ? (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Workspace Ready</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </PrimaryButton>
        </form>

        <p className="text-center text-meta text-[#C7CCD6] mt-5">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#FF8A00] hover:text-[#F4B740] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
};
