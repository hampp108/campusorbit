import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calendar,
  Cpu,
  FileSearch,
  Layers,
  PieChart,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { CosmicEarthVisual } from '../components/CosmicEarthVisual';
import { AnimatedCounter, FadeSlideUp, MOTION_EASE } from '../components/MotionPrimitives';
import { PublicLayout } from '../layouts/PublicLayout';

const FEATURES = [
  {
    num: '01',
    title: 'Document Intelligence & Conflict Detection',
    description:
      'Upload semester exam notices, circulars, and syllabi. CampusOrbit extracts dates, flags overlapping viva or exam slots, and highlights policy exceptions.',
    metric: 'Cross-checks multi-page PDFs in seconds',
    icon: FileSearch,
    span: 'lg:col-span-2',
  },
  {
    num: '02',
    title: 'Citation-Backed AI Assistant',
    description:
      'Ask natural questions about attendance rules, pending labs, or exam venues and receive structured answers linked to exact page excerpts.',
    metric: 'Every answer grounded in campus circulars',
    icon: Cpu,
    span: 'lg:col-span-1',
  },
  {
    num: '03',
    title: 'Deterministic Attendance Guard',
    description:
      'Pure mathematical tracking tells you the exact classes required to cross 75% or how many safe skips remain per course.',
    metric: 'Zero guesswork on exam eligibility',
    icon: PieChart,
    span: 'lg:col-span-1',
  },
  {
    num: '04',
    title: 'Adaptive Study & Exam Planner',
    description:
      'Convert upcoming examination dates and free timetable windows into realistic daily study blocks with progress tracking.',
    metric: 'Aligned with your weekly class schedule',
    icon: BookOpen,
    span: 'lg:col-span-1',
  },
  {
    num: '05',
    title: 'Unified Timetable & Campus Events',
    description:
      'See active lectures, lab rooms, faculty contacts, and hackathon duty-leave events in one distraction-free workspace.',
    metric: 'Monday–Saturday academic grid',
    icon: Calendar,
    span: 'lg:col-span-1',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Ingest Your Campus Context',
    detail:
      'Upload official PDF circulars, examination timetables, and attendance logs—or sync automatically once connected to the Python Flask + ChromaDB backend.',
  },
  {
    step: '02',
    title: 'Specialized Agent Routing',
    detail:
      'Queries are routed across dedicated Policy, Schedule Conflict, Coursework, and Study Planner agents so numeric rules and document facts stay accurate.',
  },
  {
    step: '03',
    title: 'Daily Briefing & Action',
    detail:
      'Start every morning with one crisp briefing showing overdue labs, attendance risk alerts, today’s classes, and upcoming exams.',
  },
];

const AGENTS = [
  {
    name: 'Policy & Regulation Agent',
    role: 'Interprets university attendance thresholds and academic circulars with exact page citations.',
    sampleQuery: 'What is the minimum attendance required?',
    sampleOutcome: 'Cites Attendance_Policy.pdf (Page 1): Minimum attendance requirement is 75%.',
  },
  {
    name: 'Schedule & Conflict Agent',
    role: 'Compares official examination timetables against newer revised notices to catch date changes.',
    sampleQuery: 'What is the CS501 DBMS exam date?',
    sampleOutcome:
      'Flags conflict: Exam_Timetable_Official.pdf (10 Dec 2026) vs newer Exam_Timetable_Revised.pdf (12 Dec 2026).',
  },
  {
    name: 'Study Orchestrator Agent',
    role: 'Synthesizes syllabus units, assignment deadlines, and reminders into prioritized study blocks.',
    sampleQuery: 'Build a revision plan for CS501 DBMS.',
    sampleOutcome: 'Orders SQL Optimization Report (30 Nov) and DBMS normalization prep (07–09 Dec).',
  },
  {
    name: 'Attendance Telemetry Engine',
    role: 'Computes deterministic safe-skip counts and consecutive classes needed per subject.',
    sampleQuery: 'How many CS501 DBMS classes do I need for 75%?',
    sampleOutcome: 'Calculates exact requirement: 6 consecutive classes (72/98 = 73.47% → 78/104 = 75.00%).',
  },
];

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('home');
  const [selectedAgentIdx, setSelectedAgentIdx] = useState(0);

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    const ids = ['home', 'features', 'how-it-works', 'ai-agents', 'about'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 220;
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i]);
        if (el && el.offsetTop <= scrollPos) {
          setActiveSection(ids[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const currentAgent = AGENTS[selectedAgentIdx];

  return (
    <PublicLayout activeSection={activeSection} onSelectSection={scrollToSection}>
      {/* SECTION 1: CINEMATIC EDITORIAL COSMIC HERO */}
      <section
        id="home"
        className="relative min-h-[calc(100vh-3.5rem)] lg:min-h-screen flex flex-col justify-between bg-[#0B0D10] text-white overflow-hidden"
      >
        {/* Animated Rotating Earth, Orbital Rings, Satellites, Particles & Nebula */}
        <CosmicEarthVisual />

        {/* Readability Gradient Scrim behind left editorial column */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0D10]/95 via-[#0B0D10]/76 to-transparent pointer-events-none"
        />

        {/* Top editorial eyebrow bar */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
          className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pt-8 sm:pt-12 flex items-center justify-between gap-6"
        >
          <div className="text-eyebrow text-[#F4B740]">
            THE FUTURE OF YOUR ACADEMIC UNIVERSE
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="hidden sm:inline-flex items-center gap-2 text-xs font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>USN Portal Sign In</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
          </button>
        </motion.div>

        {/* Hero Main Content */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 my-auto py-14 sm:py-16">
          <div className="max-w-2xl">
            <h1 className="heading-hero text-white text-balance mb-7">
              <motion.span
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.06, ease: MOTION_EASE }}
                className="block"
              >
                YOUR CAMPUS.
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.14, ease: MOTION_EASE }}
                className="block"
              >
                YOUR{' '}
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.24, ease: MOTION_EASE }}
                  className="italic font-semibold text-[#FF8A00]"
                >
                  UNIVERSE.
                </motion.span>
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.22, ease: MOTION_EASE }}
              className="text-base sm:text-[17px] text-white/80 leading-[1.7] max-w-xl mb-10"
            >
              Meet CampusOrbit – your intelligent academic companion. Manage your studies,
              understand college documents, track deadlines and experience a smarter campus
              journey, all from one calm, unified platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.3, ease: MOTION_EASE }}
              className="flex flex-wrap items-center gap-4"
            >
              <PrimaryButton
                size="lg"
                onClick={() => navigate('/login')}
                className="px-7"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </PrimaryButton>

              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="font-sans-ui inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-lg border border-white/25 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/40 hover:-translate-y-0.5 active:translate-y-0 text-sm font-medium text-white transition-all duration-150 whitespace-nowrap cursor-pointer"
              >
                Explore Features
              </button>
            </motion.div>
          </div>
        </div>

        {/* Bottom Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.36 }}
          className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t border-white/10 pt-6"
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-meta text-white/75">
            <span>One intelligent companion for your entire academic journey</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="text-[#F4B740]">Built for Flask, Groq &amp; ChromaDB integration</span>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('features')}
            aria-label="Scroll to features"
            className="group inline-flex items-center gap-2 text-xs font-medium text-white/80 hover:text-[#FF8A00] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <span>Scroll to explore</span>
            <ArrowDown
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </motion.div>
      </section>

      {/* SECTION 2: FEATURES BENTO GRID */}
      <section id="features" className="bg-[#F8F6F0] text-[#171717] py-24 sm:py-28 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto">
          <FadeSlideUp
            viewportOnce
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 pb-8 border-b border-[#E6E2D8]"
          >
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-eyebrow text-[#FF8A00] mb-3">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Platform Capabilities</span>
              </div>
              <h2 className="heading-section text-balance">
                Every academic workflow, unified in one{' '}
                <span className="italic text-[#FF8A00]">intelligent</span> workspace.
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#6B7280] max-w-md leading-relaxed">
              Designed for high-stakes semester weeks where missing one revised circular or one
              attendance threshold costs an entire course.
            </p>
          </FadeSlideUp>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.article
                  key={feat.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.055, ease: MOTION_EASE }}
                  className={`group rounded-xl border border-[#E6E2D8] bg-white p-7 sm:p-8 flex flex-col justify-between transition-all duration-200 hover:border-[#FF8A00]/65 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(23,23,23,0.06)] ${feat.span}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="font-mono-tabular text-xs font-semibold text-[#6B7280]">
                        {feat.num}
                      </span>
                      <div className="w-10 h-10 rounded-lg bg-[#F8F6F0] border border-[#E6E2D8] flex items-center justify-center text-[#FF8A00] transition-transform duration-200 group-hover:scale-105">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                    </div>
                    <h3 className="font-display text-2xl font-semibold tracking-tight text-[#171717] mb-3">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-[#3F3F46] leading-relaxed">{feat.description}</p>
                  </div>
                  <div className="mt-7 pt-4 border-t border-[#E6E2D8] text-meta font-medium text-[#6B7280]">
                    {feat.metric}
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: HOW IT WORKS */}
      <section
        id="how-it-works"
        className="bg-white text-[#171717] py-24 sm:py-28 px-6 sm:px-10 border-t border-[#E6E2D8]"
      >
        <div className="max-w-6xl mx-auto">
          <FadeSlideUp viewportOnce className="max-w-2xl mb-14">
            <div className="inline-flex items-center gap-2 text-eyebrow text-[#FF8A00] mb-3">
              <Workflow className="w-3.5 h-3.5" aria-hidden="true" />
              <span>How It Works</span>
            </div>
            <h2 className="heading-section text-balance">
              From scattered PDF circulars to{' '}
              <span className="italic text-[#FF8A00]">clear daily</span> decisions.
            </h2>
          </FadeSlideUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-9">
            {WORKFLOW_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.08, ease: MOTION_EASE }}
                className="pt-7 border-t-2 border-[#171717]"
              >
                <div className="font-mono-tabular text-xs font-semibold tracking-wider text-[#FF8A00] mb-3">
                  STEP {item.step}
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#171717] mb-3">
                  {item.title}
                </h3>
                <p className="text-sm text-[#3F3F46] leading-relaxed">{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: AI AGENTS INTERACTIVE ARCHITECTURE */}
      <section id="ai-agents" className="bg-[#0B0D10] text-white py-24 sm:py-28 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto">
          <FadeSlideUp
            viewportOnce
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 pb-8 border-b border-[#242933]"
          >
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-eyebrow text-[#F4B740] mb-3">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Multi-Agent Intelligence</span>
              </div>
              <h2 className="heading-section text-balance">
                Purpose-built agents that{' '}
                <span className="italic text-[#FF8A00]">verify</span> instead of guessing.
              </h2>
            </div>
            <p className="text-sm text-white/75 max-w-md leading-relaxed">
              Select an agent below to inspect how CampusOrbit separates document RAG retrieval
              from deterministic academic math.
            </p>
          </FadeSlideUp>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 space-y-3">
              {AGENTS.map((agent, index) => {
                const active = index === selectedAgentIdx;
                return (
                  <button
                    key={agent.name}
                    type="button"
                    onClick={() => setSelectedAgentIdx(index)}
                    className={`relative w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-150 cursor-pointer ${
                      active
                        ? 'border-[#FF8A00] text-white shadow-[0_0_20px_rgba(255,138,0,0.14)]'
                        : 'bg-[#111318] border-[#242933] text-white/75 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-agent-active"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl bg-[#15181D]"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="font-display text-xl font-semibold">{agent.name}</span>
                      <span className="font-mono-tabular text-xs text-[#FF8A00]">
                        0{index + 1}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#242933] bg-[#15181D] p-7 sm:p-8 flex flex-col justify-between overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentAgent.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: MOTION_EASE }}
                >
                  <div className="text-eyebrow text-[#F4B740] mb-2">
                    Active Agent Specification
                  </div>
                  <h3 className="font-display text-3xl font-semibold text-white mb-3">
                    {currentAgent.name}
                  </h3>
                  <p className="text-sm sm:text-base text-white/80 leading-relaxed mb-7">
                    {currentAgent.role}
                  </p>

                  <div className="space-y-4 pt-6 border-t border-[#242933]">
                    <div>
                      <div className="text-meta text-white/60 mb-1">Sample Query</div>
                      <p className="text-sm font-medium text-white">“{currentAgent.sampleQuery}”</p>
                    </div>
                    <div>
                      <div className="text-meta text-white/60 mb-1">Verified Outcome</div>
                      <p className="text-sm text-[#2E9B6B] font-semibold">
                        {currentAgent.sampleOutcome}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-8 pt-6 border-t border-[#242933] flex flex-wrap items-center justify-between gap-4">
                <span className="text-meta text-white/65">
                  Interactive preview · Sign in with your USN to launch the workspace
                </span>
                <PrimaryButton size="sm" onClick={() => navigate('/login')}>
                  Try AI Assistant
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: ABOUT & FINAL CONVERSION */}
      <section id="about" className="bg-[#F8F6F0] text-[#171717] py-24 sm:py-28 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <FadeSlideUp viewportOnce className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 text-eyebrow text-[#FF8A00] mb-3">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>About CampusOrbit</span>
            </div>
            <h2 className="heading-section text-balance mb-5">
              Built for students navigating dense academic portals and{' '}
              <span className="italic text-[#FF8A00]">last-minute</span> notices.
            </h2>
            <p className="text-base text-[#3F3F46] leading-relaxed mb-8 max-w-xl">
              CampusOrbit pairs a calm, editorial academic workspace with a decoupled REST service
              layer engineered for Python Flask, SQLite, Groq LLM inference, and ChromaDB vector
              retrieval.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <PrimaryButton size="lg" onClick={() => navigate('/login')}>
                <span>Open USN Portal</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </PrimaryButton>
              <SecondaryButton size="lg" onClick={() => navigate('/signup')}>
                Create Account
              </SecondaryButton>
            </div>
          </FadeSlideUp>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { value: 5, suffix: '', label: 'Core academic modules unified', color: 'text-[#171717]' },
              {
                value: 75,
                suffix: '%',
                label: 'Automated attendance threshold tracking',
                color: 'text-[#FF8A00]',
              },
              {
                value: 100,
                suffix: '%',
                label: 'Deterministic JS math for class skips',
                color: 'text-[#171717]',
              },
              { value: 13, suffix: '', label: 'Flask REST API contracts ready', color: 'text-[#2E9B6B]' },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.32, delay: idx * 0.06, ease: MOTION_EASE }}
                className="rounded-xl border border-[#E6E2D8] bg-white p-6 transition-all duration-200 hover:border-[#FF8A00]/55 hover:-translate-y-0.5"
              >
                <div className={`font-display text-4xl font-semibold tabular-nums mb-1.5 ${stat.color}`}>
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-meta font-medium text-[#6B7280]">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="bg-[#0B0D10] text-white border-t border-[#242933] py-12 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo />
            <p className="text-meta text-white/60">
              Your Campus. Your Universe. · CampusOrbit Academic Companion
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-7 text-xs font-medium text-white/75">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#FF8A00] transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ai-agents')}
              className="hover:text-[#FF8A00] transition-colors cursor-pointer"
            >
              AI Agents
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="hover:text-[#FF8A00] transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="hover:text-[#FF8A00] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </footer>
    </PublicLayout>
  );
};
