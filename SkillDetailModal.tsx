import { Star, Clock, Coins, Calendar, X, MessageSquare, Heart } from 'lucide-react';
import type { Member, Review, SkillOffer } from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

interface SkillDetailModalProps {
  offer: SkillOffer | null;
  mentor?: Member;
  reviews: Review[];
  currentMemberId: string;
  isFavorite?: boolean;
  onToggleFavorite?: (offerId: string) => void;
  onClose: () => void;
  onOpenBook: (offer: SkillOffer) => void;
}

export function SkillDetailModal({
  offer,
  mentor,
  reviews,
  currentMemberId,
  isFavorite = false,
  onToggleFavorite,
  onClose,
  onOpenBook,
}: SkillDetailModalProps) {
  if (!offer) return null;

  const offerReviews = reviews.filter((r) => r.offer_id === offer.id);
  const mentorReviews = reviews.filter((r) => r.mentor_id === offer.mentor_id);
  const isOwnOffer = offer.mentor_id === currentMemberId;
  const isFullyBooked = offer.available_slots_count === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#66645E] dark:text-[#A6A39B]">
              {offer.category} · {offer.difficulty} · Offer {offer.id}
            </p>
            <h2
              id="detail-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]"
            >
              {offer.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(offer.id)}
                aria-pressed={isFavorite}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  isFavorite
                    ? 'border-[#D96B43]/40 bg-[#D96B43]/10 text-[#D96B43]'
                    : 'border-[#E6E2D8] dark:border-[#2E3431] text-[#66645E] hover:text-[#D96B43]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#D96B43]' : ''}`} />
                {isFavorite ? 'Saved' : 'Save'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="p-2 rounded-lg text-[#66645E] hover:text-[#1C1C1A] dark:text-[#A6A39B] dark:hover:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-6 py-5 space-y-6 max-h-[72vh] overflow-y-auto">
          <p className="text-sm leading-relaxed text-[#1C1C1A] dark:text-[#E5E2DC]">
            {offer.description}
          </p>

          {/* Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] p-3">
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">Credit Cost</p>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-[#D96B43]" />
                {offer.credit_cost} cr
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] p-3">
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">Duration</p>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
                {offer.duration_minutes} min
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] p-3">
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">Rating</p>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] flex items-center gap-1.5">
                <Star className="h-4 w-4 text-[#D96B43] fill-[#D96B43]" />
                {offer.review_count > 0 ? offer.avg_rating.toFixed(1) : 'New'} ({offer.review_count})
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] p-3">
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">Open Slots</p>
              <p className="mt-1 font-mono-tabular text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
                {offer.available_slots_count}
              </p>
            </div>
          </div>

          {/* Mentor Profile Section */}
          <div className="rounded-xl bg-[#FAF8F5] dark:bg-[#242927] border border-[#E6E2D8] dark:border-[#2E3431] p-4">
            <div className="flex items-start gap-3.5">
              <Avatar src={offer.mentor_avatar} name={offer.mentor_name ?? 'Mentor'} size="lg" />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    {offer.mentor_name}
                  </h3>
                  <span className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                    {mentorReviews.length} total mentor {mentorReviews.length === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#66645E] dark:text-[#A6A39B]">
                  {mentor?.bio || offer.mentor_bio}
                </p>
                {mentor && mentor.teaching_skills.length > 0 && (
                  <p className="mt-2 text-xs text-[#1C1C1A] dark:text-[#F3F1EC]">
                    <span className="text-[#66645E] dark:text-[#A6A39B]">Teaches: </span>
                    {mentor.teaching_skills.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Reviews */}
          <div>
            <h3 className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] flex items-center gap-2 mb-3">
              <MessageSquare className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
              Learner Reviews ({offerReviews.length})
            </h3>
            {offerReviews.length === 0 ? (
              <p className="text-xs text-[#66645E] dark:text-[#A6A39B] py-3 border-t border-[#E6E2D8] dark:border-[#2E3431]">
                No reviews for this specific workshop yet. Book a session and be the first to share feedback after completion.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431] border-t border-[#E6E2D8] dark:border-[#2E3431]">
                {offerReviews.map((rev) => (
                  <div key={rev.id} className="py-3 flex items-start gap-3">
                    <Avatar src={rev.learner_avatar} name={rev.learner_name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                          {rev.learner_name}
                        </p>
                        <span className="font-mono-tabular text-xs font-medium text-[#D96B43]">
                          {rev.score}/5 ★
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
                        {rev.comment || 'Rated without written feedback.'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#E6E2D8] dark:border-[#2E3431] px-6 py-4 bg-[#FAF8F5] dark:bg-[#141716]">
          <span className="text-xs text-[#66645E] dark:text-[#A6A39B]">
            {isOwnOffer
              ? 'You are the mentor for this skill offer'
              : isFullyBooked
                ? 'Fully Booked — no open time slots remaining'
                : `${offer.available_slots_count} time slot${offer.available_slots_count === 1 ? '' : 's'} available`}
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isOwnOffer || isFullyBooked}
              onClick={() => {
                onClose();
                onOpenBook(offer);
              }}
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              {isOwnOffer ? 'Your Offer' : isFullyBooked ? 'Fully Booked' : 'Book Session'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
