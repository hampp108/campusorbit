import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { Modal } from '../components/Modal';
import { MOTION_EASE, subtleShakeVariants } from '../components/MotionPrimitives';
import { FormInput } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { AuthLayout } from '../layouts/AuthLayout';
import { authService } from '../services/authService';

const DEMO_STUDENTS = [
  { usn: '1NT24CS084', name: 'Riya Sharma', meta: 'CS · Sem 5' },
  { usn: '1NT24EC042', name: 'Aarav Kulkarni', meta: 'EC · Sem 3' },
  { usn: '1NT24IS019', name: 'Meera Nair', meta: 'IS · Sem 7' },
] as const;

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithWorkspace, addToast } = useApp();

  const [usn, setUsn] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ usn?: string; password?: string }>({});

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState('');

  const validate = () => {
    const errors: { usn?: string; password?: string } = {};
    const cleanUsn = usn.trim();
    if (!cleanUsn) {
      errors.usn = 'Enter your University Seat Number (USN).';
    } else if (cleanUsn.length < 5 || !/^[a-zA-Z0-9-]+$/.test(cleanUsn)) {
      errors.usn = 'Enter a valid alphanumeric USN (e.g., 1NT24CS084).';
    }

    if (!password) {
      errors.password = 'Enter your password.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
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
      const response = await authService.login({
        usn,
        password,
        rememberMe,
      });
      setSucceeded(true);
      loginWithWorkspace(response);
      setTimeout(() => {
        navigate('/dashboard');
      }, 220);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Invalid USN or password. Please verify your credentials.';
      setFormError(message);
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = async (demoUsn = '1NT24CS084') => {
    setLoading(true);
    setFormError('');
    setUsn(demoUsn);
    setPassword('demo123');
    try {
      const response = await authService.login({
        usn: demoUsn,
        password: 'demo123',
        rememberMe,
      });
      setSucceeded(true);
      loginWithWorkspace(response);
      setTimeout(() => {
        navigate('/dashboard');
      }, 220);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to enter demo workspace.'
      );
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetError('Enter a valid college email address.');
      return;
    }
    setResetError('');
    setForgotOpen(false);
    addToast({
      type: 'info',
      title: 'Demo password reset preview',
      description: `Demo accounts all use password "demo123". In production, a reset link would be sent to ${resetEmail}.`,
    });
    setResetEmail('');
  };

  return (
    <AuthLayout>
      <motion.div
        key={shakeKey}
        variants={subtleShakeVariants}
        initial="idle"
        animate={shakeKey > 0 ? 'shake' : 'idle'}
        className="rounded-2xl border border-white/15 bg-[rgba(21,25,32,0.75)] backdrop-blur-md p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
      >
        <div className="mb-6">
          <p className="text-eyebrow text-[#FF8A00] mb-2">
            USN Academic Access
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
            Welcome <span className="italic text-[#FF8A00]">Back</span>
          </h1>
          <p className="text-sm text-[#C7CCD6] mt-2 leading-relaxed">
            Sign in with your University Seat Number (USN) to enter CampusOrbit.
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
              className="mb-5 rounded-lg border border-[#E94F4F]/50 bg-[#E94F4F]/15 px-4 py-3 text-xs font-medium text-[#FCA5A5]"
            >
              {formError}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormInput
            variant="darkGlass"
            label="USN (University Seat Number)"
            type="text"
            autoComplete="username"
            placeholder="e.g. 1NT24CS084"
            value={usn}
            onChange={(e) => {
              setUsn(e.target.value.toUpperCase());
              if (fieldErrors.usn) setFieldErrors((prev) => ({ ...prev, usn: undefined }));
            }}
            error={fieldErrors.usn}
            className="font-mono uppercase"
          />

          <FormInput
            variant="darkGlass"
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password (demo: demo123)"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            error={fieldErrors.password}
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

          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#D1D5DB] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-[#0B0D10] accent-[#FF8A00]"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-xs font-medium text-[#FF8A00] hover:text-[#F4B740] hover:underline transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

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
                <span>Access Granted</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </PrimaryButton>
        </form>

        <div className="my-5 flex items-center gap-3 text-meta text-[#9CA3AF]">
          <div className="h-px flex-1 bg-white/12" />
          <span>Demo Access</span>
          <div className="h-px flex-1 bg-white/12" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleDemoAccess('1NT24CS084')}
            disabled={loading || succeeded}
            className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-dashed border-[#FF8A00]/60 bg-[#FF8A00]/12 hover:bg-[#FF8A00]/20 hover:border-[#FF8A00] hover:-translate-y-0.5 active:translate-y-0 text-xs font-medium text-[#FF8A00] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer disabled:opacity-55"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Enter Demo Workspace (USN: 1NT24CS084)</span>
          </button>

          <div className="rounded-lg border border-white/10 bg-[#0B0D10]/55 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#9CA3AF] mb-2">
              <span>Quick-switch seeded students</span>
              <span className="font-mono text-white/80">Pass: demo123</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DEMO_STUDENTS.map((s) => (
                <button
                  key={s.usn}
                  type="button"
                  disabled={loading || succeeded}
                  onClick={() => handleDemoAccess(s.usn)}
                  className="text-left rounded-md border border-white/10 bg-white/[0.03] hover:border-[#FF8A00]/65 hover:bg-[#FF8A00]/10 px-2 py-1.5 transition-colors cursor-pointer"
                >
                  <div className="font-mono text-[10px] font-semibold text-[#FF8A00] truncate">
                    {s.usn}
                  </div>
                  <div className="text-[11px] text-white font-medium truncate">
                    {s.name.split(' ')[0]}
                  </div>
                  <div className="text-[10px] text-[#9CA3AF] truncate">{s.meta}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="text-center text-meta text-[#C7CCD6] mt-5">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-[#FF8A00] hover:text-[#F4B740] hover:underline">
            Create an account
          </Link>
        </p>
      </motion.div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password (Demo)"
        description="Demo preview: all seeded student accounts use password demo123. Enter your college email to simulate a reset request."
        tone="darkGlass"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <FormInput
            variant="darkGlass"
            label="College Email"
            type="email"
            placeholder="name@campusorbit.edu"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            error={resetError}
          />
          <div className="flex justify-end gap-3">
            <SecondaryButton
              type="button"
              onClick={() => setForgotOpen(false)}
              className="!bg-white/[0.04] !border-white/15 !text-white hover:!bg-white/[0.08]"
            >
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit">Send Demo Reset Preview</PrimaryButton>
          </div>
        </form>
      </Modal>
    </AuthLayout>
  );
};
