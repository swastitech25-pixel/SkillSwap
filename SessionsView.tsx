import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Coins,
  Star,
  CheckCircle2,
  XCircle,
  BookOpen,
  AlertTriangle,
} from 'lucide-react';
import type { Booking, Member, UserPreferences } from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';
import { formatUserDate, formatUserTime } from '../lib/dateFormat.ts';

type SessionFilter = 'All' | 'Upcoming' | 'Booked' | 'Completed' | 'Cancelled';

interface SessionsViewProps {
  currentMember: Member;
  bookings: Booking[];
  preferences?: UserPreferences;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onSubmitRating: (bookingId: string, score: number, comment: string) => Promise<void>;
  onGoToMarketplace: () => void;
}

export function SessionsView({
  currentMember,
  bookings,
  preferences,
  onCancelBooking,
  onSubmitRating,
  onGoToMarketplace,
}: SessionsViewProps) {
  const [filter, setFilter] = useState<SessionFilter>('All');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [ratingTarget, setRatingTarget] = useState<Booking | null>(null);
  const [score, setScore] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const learnerBookings = useMemo(
    () => bookings.filter((b) => b.learner_id === currentMember.id),
    [bookings, currentMember.id],
  );

  const filteredBookings = useMemo(() => {
    return learnerBookings.filter((b) => {
      if (filter === 'All') return true;
      if (filter === 'Upcoming') {
        return b.status === 'Booked' && new Date(b.start_time).getTime() > nowMs;
      }
      return b.status === filter;
    });
  }, [learnerBookings, filter, nowMs]);

  const computeRefundPreview = (b: Booking) => {
    const diffMs = new Date(b.start_time).getTime() - nowMs;
    const isFull = diffMs >= 2 * 60 * 60 * 1000;
    const amount = isFull ? b.credit_cost : Math.floor(b.credit_cost * 0.5);
    return {
      isFull,
      amount,
      label: isFull
        ? `100% Refund Available (${amount} cr)`
        : `50% Refund Available (${amount} cr)`,
    };
  };

  const confirmCancel = async () => {
    if (!pendingCancel) return;
    setCancellingId(pendingCancel.id);
    try {
      await onCancelBooking(pendingCancel.id);
      setPendingCancel(null);
    } finally {
      setCancellingId(null);
    }
  };

  const handleRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;
    setSubmittingRating(true);
    try {
      await onSubmitRating(ratingTarget.id, score, comment);
      setRatingTarget(null);
      setComment('');
      setScore(5);
    } finally {
      setSubmittingRating(false);
    }
  };

  const filters: SessionFilter[] = ['All', 'Upcoming', 'Booked', 'Completed', 'Cancelled'];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D96B43]">
            Module 04 · Learning Schedule
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
            My Sessions
          </h1>
          <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Track your booked workshops, live 2-hour refund eligibility, and mentor feedback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F2EFE9] dark:bg-[#1C201E] p-1 rounded-xl border border-[#E6E2D8] dark:border-[#2E3431]">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === f
                  ? 'bg-white dark:bg-[#2A584A] text-[#1C1C1A] dark:text-white shadow-sm'
                  : 'text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-12 text-center shadow-editorial">
          <BookOpen className="h-8 w-8 text-[#1E3F35] dark:text-[#5FA88E] mx-auto opacity-75" />
          <h2 className="mt-3 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            No {filter === 'All' ? '' : filter.toLowerCase()} learning sessions
          </h2>
          <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Explore peer-led sessions in the Skill Marketplace to book your next workshop.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="mt-5 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#1E3F35] text-white hover:bg-[#17322A] dark:bg-[#2A584A] transition-colors"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredBookings.map((booking) => {
            const refundInfo = booking.status === 'Booked' ? computeRefundPreview(booking) : null;

            const statusBadgeClass =
              booking.status === 'Booked'
                ? 'bg-[#1E3F35]/10 text-[#1E3F35] dark:bg-[#2A584A]/35 dark:text-[#A3E4C9]'
                : booking.status === 'Completed'
                  ? 'bg-[#14532D]/12 text-[#14532D] dark:bg-[#14532D]/35 dark:text-[#86EFAC]'
                  : 'bg-[#B43C3C]/10 text-[#B43C3C] dark:bg-[#B43C3C]/25 dark:text-[#F28B82]';

            const StatusIcon =
              booking.status === 'Booked'
                ? Calendar
                : booking.status === 'Completed'
                  ? CheckCircle2
                  : XCircle;

            return (
              <article
                key={booking.id}
                className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-xs font-medium text-[#66645E] dark:text-[#A6A39B]">
                      {booking.id} · {booking.category ?? 'Skill Session'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${statusBadgeClass}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    {booking.skill_title}
                  </h3>

                  <div className="mt-3 flex items-center gap-2.5">
                    <Avatar
                      src={booking.mentor_avatar}
                      name={booking.mentor_name ?? 'Mentor'}
                      size="sm"
                    />
                    <span className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                      Mentor:{' '}
                      <strong className="font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {booking.mentor_name}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5 pt-4 border-t border-[#E6E2D8] dark:border-[#2E3431]">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-[#66645E] dark:text-[#A6A39B]">Date</p>
                      <p className="mt-0.5 font-mono-tabular font-medium text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {formatUserDate(booking.start_time, preferences)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#66645E] dark:text-[#A6A39B]">Time</p>
                      <p className="mt-0.5 font-mono-tabular font-medium text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {formatUserTime(booking.start_time, preferences)}
                        {' – '}
                        {formatUserTime(booking.end_time, preferences)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#66645E] dark:text-[#A6A39B]">Credits / Length</p>
                      <p className="mt-0.5 font-mono-tabular font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {booking.credit_cost} cr · {booking.duration_minutes}m
                      </p>
                    </div>
                  </div>

                  {booking.status === 'Booked' && refundInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] dark:bg-[#242927] px-3.5 py-2.5 border border-[#E6E2D8] dark:border-[#2E3431]">
                      <div className="flex items-center gap-2 text-xs">
                        <Clock className="h-3.5 w-3.5 text-[#D96B43]" />
                        <span
                          className={`font-medium ${
                            refundInfo.isFull
                              ? 'text-[#1E3F35] dark:text-[#5FA88E]'
                              : 'text-[#D96B43]'
                          }`}
                        >
                          {refundInfo.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingCancel(booking)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#B43C3C]/40 text-[#B43C3C] dark:text-[#F28B82] hover:bg-[#B43C3C]/10 transition-colors whitespace-nowrap"
                      >
                        Cancel Session
                      </button>
                    </div>
                  )}

                  {booking.status === 'Cancelled' && (
                    <div className="flex items-center justify-between text-xs rounded-xl bg-[#FAF8F5] dark:bg-[#242927] px-3.5 py-2.5 border border-[#E6E2D8] dark:border-[#2E3431]">
                      <span className="text-[#66645E] dark:text-[#A6A39B]">
                        Refunded to wallet
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#1E3F35] dark:text-[#5FA88E] flex items-center gap-1">
                        <Coins className="h-3.5 w-3.5 text-[#D96B43]" />
                        +{booking.refund_amount ?? 0} cr
                      </span>
                    </div>
                  )}

                  {booking.status === 'Completed' && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] dark:bg-[#242927] px-3.5 py-2.5 border border-[#E6E2D8] dark:border-[#2E3431]">
                      {booking.rating_score ? (
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                            <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                            <span>Rated {booking.rating_score}/5</span>
                          </div>
                          {booking.review_comment && (
                            <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B] truncate">
                              “{booking.review_comment}”
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <span className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                            Session completed — share your feedback
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setRatingTarget(booking);
                              setScore(5);
                              setComment('');
                            }}
                            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3F35] text-white hover:bg-[#17322A] dark:bg-[#2A584A] transition-colors whitespace-nowrap"
                          >
                            Rate Mentor
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pendingCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[#D96B43] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Cancel Session {pendingCancel.id}?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#66645E] dark:text-[#A6A39B]">
                  Cancelling “{pendingCancel.skill_title}” will reopen the slot for other peers. Based on current time:{' '}
                  <strong className="text-[#1C1C1A] dark:text-[#F3F1EC]">
                    {computeRefundPreview(pendingCancel).label}
                  </strong>
                  . Final refund is verified by server timestamp.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingCancel(null)}
                disabled={cancellingId !== null}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancellingId !== null}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#B43C3C] hover:bg-[#993030] text-white disabled:opacity-50"
              >
                {cancellingId ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {ratingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRateSubmit}
            className="w-full max-w-md rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-2xl space-y-5"
          >
            <div>
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                Session {ratingTarget.id} · {ratingTarget.mentor_name}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Rate “{ratingTarget.skill_title}”
              </h3>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-2">
                Rating (1 to 5 Stars)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setScore(val)}
                    aria-label={`Rate ${val} out of 5`}
                    className={`p-2 rounded-xl border transition-colors ${
                      score >= val
                        ? 'border-[#D96B43] bg-[#D96B43]/10 text-[#D96B43]'
                        : 'border-[#E6E2D8] dark:border-[#2E3431] text-[#66645E] dark:text-[#A6A39B]'
                    }`}
                  >
                    <Star className={`h-5 w-5 ${score >= val ? 'fill-[#D96B43]' : ''}`} />
                  </button>
                ))}
                <span className="ml-2 font-mono-tabular text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {score}/5
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="rating-comment"
                className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1.5"
              >
                Written Feedback (Optional)
              </label>
              <textarea
                id="rating-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you learn or appreciate most?"
                className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2.5 text-sm text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                disabled={submittingRating}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingRating}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white disabled:opacity-50"
              >
                {submittingRating ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
