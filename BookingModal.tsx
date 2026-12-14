import { useMemo, useState } from 'react';
import { Calendar, Clock, Coins, AlertTriangle, X, CheckCircle2 } from 'lucide-react';
import type { Booking, Member, SkillOffer } from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

interface BookingModalProps {
  offer: SkillOffer | null;
  currentMember: Member;
  activeBookings: Booking[];
  serverTime: string;
  onClose: () => void;
  onConfirmBook: (offerId: string, slotId: string) => Promise<void>;
}

export function BookingModal({
  offer,
  currentMember,
  activeBookings,
  serverTime,
  onClose,
  onConfirmBook,
}: BookingModalProps) {
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nowMs = new Date(serverTime).getTime();

  const futureAvailableSlots = useMemo(() => {
    if (!offer) return [];
    return offer.slots.filter(
      (s) => s.is_available && new Date(s.start_time).getTime() > nowMs,
    );
  }, [offer, nowMs]);

  if (!offer) return null;

  const activeLearnerBookings = activeBookings.filter(
    (b) => b.learner_id === currentMember.id && b.status === 'Booked',
  );

  const isSelfOffer = offer.mentor_id === currentMember.id;
  const insufficientCredits = currentMember.balance < offer.credit_cost;
  const maxLimitReached = activeLearnerBookings.length >= 3;

  const selectedSlot =
    futureAvailableSlots.find((s) => s.id === selectedSlotId) ??
    futureAvailableSlots[0] ??
    null;

  const hasOverlapWithSelected = selectedSlot
    ? activeBookings.some((b) => {
        if (b.status !== 'Booked') return false;
        if (b.learner_id !== currentMember.id && b.mentor_id !== currentMember.id) {
          return false;
        }
        const bStart = new Date(b.start_time).getTime();
        const bEnd = new Date(b.end_time).getTime();
        const sStart = new Date(selectedSlot.start_time).getTime();
        const sEnd = new Date(selectedSlot.end_time).getTime();
        return bStart < sEnd && bEnd > sStart;
      })
    : false;

  const handleSubmit = async () => {
    if (!selectedSlot) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onConfirmBook(offer.id, selectedSlot.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to book session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#66645E] dark:text-[#A6A39B]">
              {offer.category} · {offer.difficulty}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-1 font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]"
            >
              {offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-lg text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Mentor & Cost Summary */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#FAF8F5] dark:bg-[#242927] p-4 border border-[#E6E2D8] dark:border-[#2E3431]">
            <div className="flex items-center gap-3">
              <Avatar src={offer.mentor_avatar} name={offer.mentor_name ?? 'Mentor'} size="md" />
              <div>
                <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {offer.mentor_name}
                </p>
                <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                  {offer.duration_minutes} minutes · Peer Mentor
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">Session Cost</p>
              <p className="font-mono-tabular text-lg font-semibold text-[#1E3F35] dark:text-[#5FA88E] flex items-center justify-end gap-1.5">
                <Coins className="h-4 w-4 text-[#D96B43]" />
                {offer.credit_cost} {offer.credit_cost === 1 ? 'Credit' : 'Credits'}
              </p>
            </div>
          </div>

          {/* Pre-flight status notes */}
          {(isSelfOffer || insufficientCredits || maxLimitReached || hasOverlapWithSelected) && (
            <div className="rounded-xl border border-[#D96B43]/40 bg-[#D96B43]/10 p-3.5 text-xs text-[#1C1C1A] dark:text-[#F3F1EC] flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-[#D96B43] shrink-0 mt-0.5" />
              <div className="space-y-1">
                {isSelfOffer && <p>You cannot book your own skill offer.</p>}
                {!isSelfOffer && insufficientCredits && (
                  <p>
                    Insufficient credits: you currently have{' '}
                    <span className="font-mono-tabular font-semibold">{currentMember.balance}</span>{' '}
                    credits, but this session requires{' '}
                    <span className="font-mono-tabular font-semibold">{offer.credit_cost}</span>.
                  </p>
                )}
                {!isSelfOffer && maxLimitReached && (
                  <p>
                    You already have 3 active Booked sessions (maximum allowed at once). Complete or cancel one first.
                  </p>
                )}
                {!isSelfOffer && hasOverlapWithSelected && (
                  <p>
                    The selected slot overlaps with one of your existing Booked sessions. Please choose another slot.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Available Time Slots */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Select an Available Time Slot
              </label>
              <span className="text-xs text-[#66645E] dark:text-[#A6A39B] tabular-nums">
                {futureAvailableSlots.length} open
              </span>
            </div>

            {futureAvailableSlots.length === 0 ? (
              <div className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] p-5 text-center text-sm text-[#66645E] dark:text-[#A6A39B]">
                All slots for this workshop are currently booked.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {futureAvailableSlots.map((slot) => {
                  const start = new Date(slot.start_time);
                  const end = new Date(slot.end_time);
                  const isSelected = selectedSlot?.id === slot.id;
                  const dateLabel = start.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  });
                  const timeLabel = `${start.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })} – ${end.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}`;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setErrorMsg(null);
                      }}
                      className={`text-left rounded-xl border p-3 transition-all ${
                        isSelected
                          ? 'border-[#1E3F35] bg-[#1E3F35]/8 dark:border-[#5FA88E] dark:bg-[#2A584A]/25'
                          : 'border-[#E6E2D8] dark:border-[#2E3431] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                          <Calendar className="h-3.5 w-3.5 text-[#1E3F35] dark:text-[#5FA88E]" />
                          {dateLabel}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3F35] dark:text-[#5FA88E]" />
                        )}
                      </div>
                      <p className="mt-1 inline-flex items-center gap-1.5 font-mono-tabular text-xs text-[#66645E] dark:text-[#A6A39B]">
                        <Clock className="h-3 w-3" />
                        {timeLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Server validation error feedback */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#B43C3C]/40 bg-[#B43C3C]/10 px-4 py-3 text-xs font-medium text-[#B43C3C] dark:text-[#F28B82]"
            >
              {errorMsg}
            </div>
          )}

          <div className="text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
            Your balance after booking will be{' '}
            <span className="font-mono-tabular font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              {currentMember.balance - offer.credit_cost} credits
            </span>
            . Cancellations 2+ hours before start receive a 100% refund; within 2 hours receive 50% rounded down.
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E6E2D8] dark:border-[#2E3431] px-6 py-4 bg-[#FAF8F5] dark:bg-[#141716]">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !selectedSlot}
            className="px-5 py-2 text-sm font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {submitting ? 'Confirming Booking...' : `Confirm Booking (${offer.credit_cost} cr)`}
          </button>
        </div>
      </div>
    </div>
  );
}
