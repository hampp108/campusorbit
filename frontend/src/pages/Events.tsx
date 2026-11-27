import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, FileText, MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { Modal } from '../components/Modal';
import { MOTION_EASE } from '../components/MotionPrimitives';
import { PageHeader } from '../components/PageHeader';
import { SafeImage } from '../components/SafeImage';
import { EmptyState, SearchBar } from '../components/UiPrimitives';
import { useApp } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { CampusEvent, EventCategory } from '../types';
import { formatDisplayDate } from '../utils/datasetAdapter';

const EVENT_CATEGORIES: Array<'All' | EventCategory> = ['All', 'Tech', 'Cultural', 'Sports'];

export const Events: React.FC = () => {
  const { user, events, toggleEventRegistration, addToast } = useApp();
  const [selectedCat, setSelectedCat] = useState<'All' | EventCategory>('All');
  const [query, setQuery] = useState('');
  const [detailEvent, setDetailEvent] = useState<CampusEvent | null>(null);

  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      const catMatch = selectedCat === 'All' || evt.category === selectedCat;
      const q = query.trim().toLowerCase();
      const qMatch =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.description.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [events, selectedCat, query]);

  const handleRegister = (evt: CampusEvent) => {
    toggleEventRegistration(evt.id);
    addToast({
      type: evt.registered ? 'info' : 'success',
      title: evt.registered ? 'Registration cancelled' : `Registered (USN ${user.usn})`,
      description: evt.title,
    });
  };

  return (
    <DashboardLayout>
      <PageHeader
        title="Campus Events"
        subtitle={`December campus events for ${user.name} (USN ${user.usn}) · ${events.length} scheduled events`}
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                selectedCat === cat
                  ? 'bg-[#0B0D10] dark:bg-white text-white dark:text-[#171717]'
                  : 'bg-white dark:bg-[#15181D] border border-[#E6E2D8] dark:border-[#242933] text-[#3F3F46] dark:text-[#D1D5DB] hover:border-[#FF8A00]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search events or venues..."
          className="w-full lg:w-72"
          ariaLabel="Search campus events"
        />
      </div>

      {filteredEvents.length === 0 ? (
        <EmptyState
          title="No campus events match your filter"
          description="Try resetting your category filter or search term."
          action={
            <PrimaryButton
              size="sm"
              onClick={() => {
                setSelectedCat('All');
                setQuery('');
              }}
            >
              Show All Events
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AnimatePresence>
            {filteredEvents.map((evt, idx) => (
              <motion.article
                key={evt.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.2), ease: MOTION_EASE }}
                className="group rounded-xl border border-[#E6E2D8] dark:border-[#242933] bg-white dark:bg-[#15181D] overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-[#FF8A00]/65 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(23,23,23,0.06)]"
              >
                <div>
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#0B0D10]">
                    <SafeImage
                      src={evt.imageUrl}
                      alt={evt.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      fallbackLabel={evt.category}
                    />
                  </div>

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] mb-2">
                      <span className="font-semibold text-[#FF8A00]">{evt.category}</span>
                      <span className="font-mono-tabular">{formatDisplayDate(evt.date)}</span>
                    </div>

                    <h2 className="heading-card text-[#171717] dark:text-[#F8F6F0] mb-2">
                      {evt.title}
                    </h2>

                    <p className="text-sm text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed mb-4">
                      {evt.description}
                    </p>

                    <div className="space-y-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#FF8A00] shrink-0" aria-hidden="true" />
                        <span>{formatDisplayDate(evt.date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{evt.venue}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-5 pt-3.5 border-t border-[#E6E2D8] dark:border-[#242933] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setDetailEvent(evt)}
                    className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#171717] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    View details
                  </button>

                  {evt.registered ? (
                    <SecondaryButton size="sm" onClick={() => handleRegister(evt)}>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E9B6B]" aria-hidden="true" />
                      <span>Registered</span>
                    </SecondaryButton>
                  ) : (
                    <PrimaryButton size="sm" onClick={() => handleRegister(evt)}>
                      Register
                    </PrimaryButton>
                  )}
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal
        open={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent?.title || ''}
        description={detailEvent ? `${detailEvent.category} · ${formatDisplayDate(detailEvent.date)}` : ''}
      >
        {detailEvent && (
          <div className="space-y-4">
            <p className="text-sm text-[#3F3F46] dark:text-[#D1D5DB] leading-relaxed">
              {detailEvent.description}
            </p>
            <div className="rounded-lg bg-[#F8F6F0] dark:bg-[#111318] border border-[#E6E2D8] dark:border-[#242933] p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                <span>{formatDisplayDate(detailEvent.date)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                <span>{detailEvent.venue}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#FF8A00]" aria-hidden="true" />
                <span>Source: {detailEvent.sourceDoc}</span>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <SecondaryButton onClick={() => setDetailEvent(null)}>Close</SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  const current = events.find((e) => e.id === detailEvent.id) || detailEvent;
                  handleRegister(current);
                  setDetailEvent(null);
                }}
              >
                {detailEvent.registered ? 'Cancel Registration' : 'Confirm Registration'}
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};
