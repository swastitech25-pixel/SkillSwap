import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock, Star, Edit3, Save, X, Settings } from 'lucide-react';
import type {
  Achievement,
  LeaderboardEntry,
  Member,
  MemberAnalytics,
  Review,
  UserPreferences,
} from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';
import { formatUserDate } from '../lib/dateFormat.ts';

const ALL_BADGE_DEFINITIONS = [
  {
    key: 'first_taught',
    title: 'First Lesson Taught',
    description: 'Complete your first peer mentoring session.',
  },
  {
    key: 'first_learned',
    title: 'First Lesson Learned',
    description: 'Complete your first learning session with a peer mentor.',
  },
  {
    key: 'five_sessions',
    title: '5 Sessions Completed',
    description: 'Reach 5 total completed learning and mentoring sessions.',
  },
  {
    key: 'ten_sessions',
    title: '10 Sessions Completed',
    description: 'Complete 10 peer-to-peer knowledge exchange sessions.',
  },
  {
    key: 'top_mentor',
    title: 'Top Mentor',
    description: 'Maintain a 4.5+ average rating across 2+ completed lessons.',
  },
  {
    key: 'skill_explorer',
    title: 'Skill Explorer',
    description: 'Complete sessions across 3 or more distinct skill categories.',
  },
];

interface ProfileViewProps {
  currentMember: Member;
  members: Member[];
  analytics: MemberAnalytics;
  achievements: Achievement[];
  leaderboard: LeaderboardEntry[];
  reviews: Review[];
  preferences?: UserPreferences;
  onOpenSettings?: () => void;
  onSaveProfile: (updates: {
    bio: string;
    teaching_skills: string[];
    learning_interests: string[];
  }) => Promise<void>;
}

export function ProfileView({
  currentMember,
  members,
  analytics,
  achievements,
  leaderboard,
  reviews,
  preferences,
  onOpenSettings,
  onSaveProfile,
}: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(currentMember.bio);
  const [teachingText, setTeachingText] = useState(currentMember.teaching_skills.join(', '));
  const [interestsText, setInterestsText] = useState(currentMember.learning_interests.join(', '));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBio(currentMember.bio);
    setTeachingText(currentMember.teaching_skills.join(', '));
    setInterestsText(currentMember.learning_interests.join(', '));
    setEditing(false);
  }, [currentMember]);

  const lbEntry = leaderboard.find((l) => l.member_id === currentMember.id);
  const memberReviews = reviews.filter((r) => r.mentor_id === currentMember.id);
  const unlockedMap = new Map(achievements.map((a) => [a.badge_key, a]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        bio: bio.trim(),
        teaching_skills: teachingText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        learning_interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D96B43]">
            Member Identity & Gamification
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
            Member Profile
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="h-3.5 w-3.5 text-[#D96B43]" />
              Account & Settings
            </button>
          )}
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {/* Editorial Cover + Profile Card */}
      <section className="rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
        <div className="h-24 bg-[#1E3F35] dark:bg-[#1E3B32] relative px-6 flex items-end justify-end pb-3">
          <span className="font-mono-tabular text-xs text-white/75">
            Rank #{lbEntry?.rank ?? '—'} · Roll No. {currentMember.roll_number}
          </span>
        </div>

        <div className="px-6 sm:px-8 pb-7 -mt-10 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <Avatar
                src={currentMember.avatar_url}
                name={currentMember.name}
                size="xl"
                className="ring-4 ring-white dark:ring-[#1C201E]"
              />
              <div className="pb-1">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {currentMember.name}
                </h2>
                <p className="font-mono-tabular text-xs text-[#66645E] dark:text-[#A6A39B]">
                  {currentMember.department || 'Campus Member'} · {currentMember.year_of_study || 'Student'} · Joined{' '}
                  {formatUserDate(currentMember.created_at, preferences)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5 text-xs font-mono-tabular pb-1">
              <span className="text-[#1E3F35] dark:text-[#5FA88E] font-semibold">
                {currentMember.balance} credits
              </span>
              <span className="inline-flex items-center gap-1 text-[#1C1C1A] dark:text-[#F3F1EC]">
                <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                {lbEntry && lbEntry.review_count > 0
                  ? `${lbEntry.avg_rating.toFixed(1)} (${lbEntry.review_count})`
                  : 'No ratings yet'}
              </span>
            </div>
          </div>

          <div className="mt-6">
            {editing ? (
              <form
                onSubmit={handleSave}
                className="space-y-4 pt-4 border-t border-[#E6E2D8] dark:border-[#2E3431]"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1">
                    Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2 text-sm text-[#1C1C1A] dark:text-[#F3F1EC]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1">
                      Teaching Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={teachingText}
                      onChange={(e) => setTeachingText(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2 text-sm text-[#1C1C1A] dark:text-[#F3F1EC]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] mb-1">
                      Learning Interests (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={interestsText}
                      onChange={(e) => setInterestsText(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-3.5 py-2 text-sm text-[#1C1C1A] dark:text-[#F3F1EC]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#1E3F35] text-white dark:bg-[#2A584A] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC]"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-[#1C1C1A] dark:text-[#E5E2DC] max-w-3xl">
                  {currentMember.bio}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 mt-4 border-t border-[#E6E2D8] dark:border-[#2E3431] text-xs">
                  <div>
                    <p className="font-semibold text-[#66645E] dark:text-[#A6A39B]">
                      Teaching Skills
                    </p>
                    <p className="mt-1 text-[#1C1C1A] dark:text-[#F3F1EC]">
                      {currentMember.teaching_skills.join(' · ') || 'None added yet'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#66645E] dark:text-[#A6A39B]">
                      Learning Interests
                    </p>
                    <p className="mt-1 text-[#1C1C1A] dark:text-[#F3F1EC]">
                      {currentMember.learning_interests.join(' · ') || 'None added yet'}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 pt-6 border-t border-[#E6E2D8] dark:border-[#2E3431] grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-[#66645E] dark:text-[#A6A39B]">Completed Sessions</p>
              <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                {analytics.total_completed_sessions}
              </p>
            </div>
            <div>
              <p className="text-[#66645E] dark:text-[#A6A39B]">Average Rating</p>
              <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                {lbEntry && lbEntry.review_count > 0 ? `${lbEntry.avg_rating.toFixed(1)}★` : '—'}
              </p>
            </div>
            <div>
              <p className="text-[#66645E] dark:text-[#A6A39B]">Teaching Hours</p>
              <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                {analytics.teaching_hours} hrs
              </p>
            </div>
            <div>
              <p className="text-[#66645E] dark:text-[#A6A39B]">Learning Hours</p>
              <p className="mt-1 font-mono-tabular text-2xl font-semibold text-[#D96B43]">
                {analytics.learning_hours} hrs
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              Achievements & Badges
            </h2>
            <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
              Unlocked automatically when verified session milestones are completed.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
            {achievements.length} / {ALL_BADGE_DEFINITIONS.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ALL_BADGE_DEFINITIONS.map((badge) => {
            const unlocked = unlockedMap.get(badge.key);
            return (
              <div
                key={badge.key}
                className={`rounded-2xl border p-5 transition-colors shadow-editorial ${
                  unlocked
                    ? 'border-[#1E3F35]/40 bg-white dark:border-[#5FA88E]/40 dark:bg-[#1C201E]'
                    : 'border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {unlocked ? (
                      <Award className="h-5 w-5 text-[#D96B43]" />
                    ) : (
                      <Lock className="h-5 w-5 text-[#66645E] dark:text-[#A6A39B]" />
                    )}
                    <h3 className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      {badge.title}
                    </h3>
                  </div>
                  {unlocked && (
                    <CheckCircle2 className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E] shrink-0" />
                  )}
                </div>
                <p className="mt-2 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed">
                  {badge.description}
                </p>
                {unlocked && (
                  <p className="mt-3 font-mono-tabular text-[11px] text-[#1E3F35] dark:text-[#5FA88E]">
                    Unlocked{' '}
                    {new Date(unlocked.unlocked_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Peer Reviews & Campus Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial">
          <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Peer Reviews Received ({memberReviews.length})
          </h2>
          {memberReviews.length === 0 ? (
            <p className="mt-3 text-xs text-[#66645E] dark:text-[#A6A39B]">
              No reviews received yet. Complete a mentoring session so learners can submit feedback.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
              {memberReviews.map((rev) => (
                <div key={rev.id} className="py-3 flex items-start gap-3">
                  <Avatar src={rev.learner_avatar} name={rev.learner_name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                        {rev.learner_name}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#D96B43]">
                        {rev.score}/5 ★
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#66645E] dark:text-[#A6A39B]">
                      {rev.comment || 'Rated without written comment.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial">
          <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Campus Peers ({members.length})
          </h2>
          <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
            Switch active member anytime via the Demo Member Switcher in the top bar.
          </p>
          <div className="mt-4 divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={m.avatar_url} name={m.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                      {m.name}
                    </p>
                    <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B] truncate">
                      {m.teaching_skills.slice(0, 2).join(' · ')}
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] shrink-0">
                  {m.balance} cr
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
