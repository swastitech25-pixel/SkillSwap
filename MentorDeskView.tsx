import { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Coins,
  Calendar,
  BookMarked,
  GraduationCap,
  Award,
} from 'lucide-react';
import type {
  Booking,
  DifficultyLevel,
  Member,
  SkillCategory,
  SkillOffer,
} from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Design',
  'Mathematics',
  'Languages',
  'Music',
  'Communication',
  'Business',
];

const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function defaultFutureDatetimeLocal(hoursAhead: number): string {
  const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface MentorDeskViewProps {
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  serverTime: string;
  onCreateOffer: (payload: {
    title: string;
    description: string;
    category: SkillCategory;
    difficulty: DifficultyLevel;
    durationMinutes: 30 | 60;
    creditCost: number;
    slotStartTimes: string[];
  }) => Promise<void>;
  onCompleteSession: (bookingId: string) => Promise<void>;
}

export function MentorDeskView({
  currentMember,
  offers,
  bookings,
  serverTime,
  onCreateOffer,
  onCompleteSession,
}: MentorDeskViewProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [slots, setSlots] = useState<string[]>([
    defaultFutureDatetimeLocal(24),
    defaultFutureDatetimeLocal(48),
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const serverNowMs = new Date(serverTime).getTime();

  const mentorOffers = useMemo(
    () => offers.filter((o) => o.mentor_id === currentMember.id),
    [offers, currentMember.id],
  );

  const mentorBookings = useMemo(() => {
    return bookings
      .filter((b) => b.mentor_id === currentMember.id)
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  }, [bookings, currentMember.id]);

  const readyToComplete = useMemo(() => {
    const nowBoundary = Math.max(serverNowMs, Date.now());
    return mentorBookings.filter(
      (b) => b.status === 'Booked' && new Date(b.start_time).getTime() <= nowBoundary,
    );
  }, [mentorBookings, serverNowMs]);

  const completedMentorBookings = useMemo(
    () => mentorBookings.filter((b) => b.status === 'Completed'),
    [mentorBookings],
  );

  const creditsEarnedTeaching = useMemo(
    () => completedMentorBookings.reduce((sum, b) => sum + b.credit_cost, 0),
    [completedMentorBookings],
  );

  const handleAddSlotField = () => {
    setSlots((prev) => [...prev, defaultFutureDatetimeLocal(72 + prev.length * 12)]);
  };

  const handleRemoveSlotField = (idx: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSlotChange = (idx: number, val: string) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? val : s)));
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Skill title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (creditCost < 1 || creditCost > 5 || !Number.isInteger(creditCost)) {
      setFormError('Credit cost must be between 1 and 5.');
      return;
    }
    if (durationMinutes !== 30 && durationMinutes !== 60) {
      setFormError('Duration must be 30 or 60 minutes.');
      return;
    }
    const cleanSlots = slots.map((s) => s.trim()).filter(Boolean);
    if (cleanSlots.length === 0) {
      setFormError('Please provide at least one future time slot.');
      return;
    }

    const isoSlots: string[] = [];
    for (const raw of cleanSlots) {
      const dt = new Date(raw);
      if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now() + 60000) {
        setFormError('Every time slot must be a valid future date and time.');
        return;
      }
      isoSlots.push(dt.toISOString());
    }

    setSubmittingOffer(true);
    try {
      await onCreateOffer({
        title: title.trim(),
        description: description.trim(),
        category,
        difficulty,
        durationMinutes,
        creditCost,
        slotStartTimes: isoSlots,
      });
      setTitle('');
      setDescription('');
      setSlots([defaultFutureDatetimeLocal(24), defaultFutureDatetimeLocal(48)]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create skill offer.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleComplete = async (bookingId: string) => {
    setCompletingId(bookingId);
    try {
      await onCompleteSession(bookingId);
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <p className="text-xs font-medium text-[#D96B43]">
          Module 05 · Teaching Studio
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
          Mentor Desk
        </h1>
        <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
          Publish peer workshops, track upcoming learner bookings, and verify completed sessions to earn credits.
        </p>
      </div>

      {/* Mentor Impact KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Published Offers</span>
            <BookMarked className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            {mentorOffers.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Ready to Complete</span>
            <Clock className="h-4 w-4 text-[#D96B43]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#D96B43]">
            {readyToComplete.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Completed Taught</span>
            <GraduationCap className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            {completedMentorBookings.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Teaching Credits</span>
            <Award className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
            +{creditsEarnedTeaching} cr
          </p>
        </div>
      </div>

      {/* Highlighted Ready-for-Completion Spotlight */}
      {readyToComplete.length > 0 && (
        <section className="rounded-2xl border border-[#D96B43]/50 bg-[#D96B43]/8 dark:bg-[#D96B43]/12 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#D96B43]">
                Action Required · Session Start Time Passed
              </p>
              <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Ready for Completion ({readyToComplete.length})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {readyToComplete.map((booking) => (
              <div
                key={booking.id}
                className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={booking.learner_avatar}
                    name={booking.learner_name ?? 'Learner'}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                      {booking.id} · Learner: {booking.learner_name}
                    </p>
                    <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                      {booking.skill_title}
                    </p>
                    <p className="text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                      Started {new Date(booking.start_time).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleComplete(booking.id)}
                  disabled={completingId === booking.id}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {completingId === booking.id
                    ? 'Completing...'
                    : `Mark as Completed (+${booking.credit_cost} cr)`}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Mentor Bookings + Published Offers */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6E2D8] dark:border-[#2E3431] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  All Mentor Bookings
                </h2>
                <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Sorted chronologically by scheduled session start time
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                {mentorBookings.length} total
              </span>
            </div>

            {mentorBookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#66645E] dark:text-[#A6A39B]">
                No peers have booked your workshops yet. Add upcoming time slots or publish a new skill offer.
              </div>
            ) : (
              <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
                {mentorBookings.map((booking) => {
                  const start = new Date(booking.start_time);
                  const hasStarted = start.getTime() <= Math.max(serverNowMs, Date.now());
                  const canComplete = booking.status === 'Booked' && hasStarted;

                  return (
                    <div
                      key={booking.id}
                      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        canComplete
                          ? 'bg-[#D96B43]/5 dark:bg-[#D96B43]/8'
                          : 'hover:bg-[#FAF8F5] dark:hover:bg-[#242927]/50'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <Avatar
                          src={booking.learner_avatar}
                          name={booking.learner_name ?? 'Learner'}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
                            <span className="font-mono-tabular font-medium text-[#1C1C1A] dark:text-[#F3F1EC]">
                              {booking.id}
                            </span>
                            <span>·</span>
                            <span>Learner: {booking.learner_name}</span>
                            <span>·</span>
                            <span
                              className={`font-semibold ${
                                booking.status === 'Booked'
                                  ? 'text-[#1E3F35] dark:text-[#5FA88E]'
                                  : booking.status === 'Completed'
                                    ? 'text-[#14532D] dark:text-[#86EFAC]'
                                    : 'text-[#B43C3C] dark:text-[#F28B82]'
                              }`}
                            >
                              {booking.status}
                            </span>
                          </div>
                          <h3 className="mt-1 text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                            {booking.skill_title}
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}{' '}
                              {start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {booking.duration_minutes}m
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#D96B43] font-semibold">
                              <Coins className="h-3.5 w-3.5" />
                              +{booking.credit_cost} cr
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {booking.status === 'Booked' ? (
                          canComplete ? (
                            <button
                              type="button"
                              onClick={() => handleComplete(booking.id)}
                              disabled={completingId === booking.id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white disabled:opacity-50 transition-colors whitespace-nowrap"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {completingId === booking.id
                                ? 'Completing...'
                                : `Mark as Completed (+${booking.credit_cost} cr)`}
                            </button>
                          ) : (
                            <span className="px-3 py-1.5 text-xs font-medium rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#66645E] dark:text-[#A6A39B] whitespace-nowrap">
                              Starts in future
                            </span>
                          )
                        ) : (
                          <span className="text-xs font-medium text-[#66645E] dark:text-[#A6A39B] whitespace-nowrap">
                            {booking.status === 'Completed' ? 'Reward Credited' : 'Slot Reopened'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Mentor's Own Published Offers */}
          <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6E2D8] dark:border-[#2E3431] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Your Published Offers ({mentorOffers.length})
              </h2>
              <BookMarked className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
            </div>
            {mentorOffers.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#66645E] dark:text-[#A6A39B]">
                You haven’t published any skill offers yet. Use the workshop builder to create one.
              </div>
            ) : (
              <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
                {mentorOffers.map((off) => (
                  <div key={off.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                        {off.category} · {off.difficulty} · {off.id}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                        {off.title}
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-mono-tabular text-xs">
                      <p className="font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                        {off.credit_cost} cr · {off.duration_minutes}m
                      </p>
                      <p className="text-[#66645E] dark:text-[#A6A39B]">
                        {off.available_slots_count} open slots
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Create Skill Offer Studio Form */}
        <section className="xl:col-span-5 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial">
          <p className="text-xs font-medium text-[#D96B43]">Workshop Builder</p>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Add New Skill Offer
          </h2>
          <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
            Share your expertise with campus peers and earn 1 to 5 time credits per session.
          </p>

          <form onSubmit={handleSubmitOffer} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Next.js App Router Deep Dive"
                className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
              />
            </div>

            <div>
              <label
                htmlFor="offer-desc"
                className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="offer-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what learners will build or practice during the session..."
                className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3 py-2.5 text-sm text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-difficulty"
                  className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5"
                >
                  Difficulty
                </label>
                <select
                  id="offer-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3 py-2.5 text-sm text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35]"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5">
                  Duration
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {([30, 60] as const).map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setDurationMinutes(dur)}
                      className={`py-2 text-xs font-semibold rounded-xl border transition-colors ${
                        durationMinutes === dur
                          ? 'border-[#1E3F35] bg-[#1E3F35] text-white dark:bg-[#2A584A] dark:border-[#5FA88E]'
                          : 'border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC]'
                      }`}
                    >
                      {dur} min
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5">
                  Credit Cost (1–5)
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCreditCost(val)}
                      className={`py-2 text-xs font-mono-tabular font-semibold rounded-xl border transition-colors ${
                        creditCost === val
                          ? 'border-[#D96B43] bg-[#D96B43] text-white'
                          : 'border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Future Time Slots */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Available Future Time Slots
                </label>
                <button
                  type="button"
                  onClick={handleAddSlotField}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Slot
                </button>
              </div>
              <div className="space-y-2">
                {slots.map((slotVal, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={slotVal}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      required
                      aria-label={`Time slot ${idx + 1}`}
                      className="flex-1 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3 py-2 text-xs font-mono-tabular text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35]"
                    />
                    {slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSlotField(idx)}
                        aria-label="Remove slot"
                        className="p-2 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#66645E] hover:text-[#B43C3C] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[#B43C3C]/40 bg-[#B43C3C]/10 px-3.5 py-2.5 text-xs font-medium text-[#B43C3C] dark:text-[#F28B82]"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submittingOffer}
              className="w-full py-3 text-sm font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white disabled:opacity-50 transition-colors"
            >
              {submittingOffer ? 'Publishing Skill Offer...' : 'Publish Skill Offer'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
