import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  GraduationCap,
  Lock,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  Achievement,
  Booking,
  CreditLedgerEntry,
  LeaderboardEntry,
  Member,
  MemberAnalytics,
  RecommendationItem,
  SkillCategory,
  SkillOffer,
  ThemeMode,
  UserPreferences,
} from '../types/skillswap.ts';
import { STUDENT_ROLL_NUMBER } from '../config/appConfig.ts';
import { downloadCreditLedgerCsv } from '../lib/csvExport.ts';
import { formatUserDate, formatUserTime } from '../lib/dateFormat.ts';
import { Avatar } from './Avatar.tsx';
import type { NavTab } from './AINavigator.tsx';

interface DashboardHomeViewProps {
  currentMember: Member;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: CreditLedgerEntry[];
  achievements: Achievement[];
  analytics: MemberAnalytics;
  recommendations: RecommendationItem[];
  leaderboard: LeaderboardEntry[];
  theme: ThemeMode;
  preferences?: UserPreferences;
  onNavigate: (tab: NavTab) => void;
  onExploreCategory: (category: SkillCategory) => void;
  onViewDetails: (offer: SkillOffer) => void;
  onBookOffer: (offer: SkillOffer) => void;
  onExportNotice?: (type: 'success' | 'info' | 'error', title: string, message?: string) => void;
}

const ALL_BADGE_KEYS = [
  { key: 'first_taught', title: 'First Lesson Taught' },
  { key: 'first_learned', title: 'First Lesson Learned' },
  { key: 'five_sessions', title: '5 Sessions Completed' },
  { key: 'ten_sessions', title: '10 Sessions Completed' },
  { key: 'top_mentor', title: 'Top Mentor' },
  { key: 'skill_explorer', title: 'Skill Explorer' },
];

export function DashboardHomeView({
  currentMember,
  members,
  offers,
  bookings,
  ledger,
  achievements,
  analytics,
  recommendations,
  leaderboard,
  theme,
  preferences,
  onNavigate,
  onExploreCategory,
  onViewDetails,
  onBookOffer,
  onExportNotice,
}: DashboardHomeViewProps) {
  const [img1Failed, setImg1Failed] = useState(false);
  const [img2Failed, setImg2Failed] = useState(false);
  const [img3Failed, setImg3Failed] = useState(false);

  const isDark = theme === 'dark';

  // Verified live platform statistics derived strictly from backend records
  const totalSkills = offers.length;
  const totalCompletedSessions = useMemo(
    () => leaderboard.reduce((sum, entry) => sum + entry.completed_sessions, 0),
    [leaderboard],
  );
  const activeMentorsCount = useMemo(
    () => members.filter((m) => offers.some((o) => o.mentor_id === m.id)).length,
    [members, offers],
  );

  const featuredOffers = useMemo(() => {
    return [...offers]
      .filter((o) => o.available_slots_count > 0)
      .sort((a, b) => b.avg_rating - a.avg_rating || b.review_count - a.review_count)
      .slice(0, 3);
  }, [offers]);

  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<SkillCategory, number>();
    for (const o of offers) {
      counts.set(o.category, (counts.get(o.category) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [offers]);

  const upcomingLearnerBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.learner_id === currentMember.id && b.status === 'Booked')
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()),
    [bookings, currentMember.id],
  );

  const readyMentorSessions = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.mentor_id === currentMember.id &&
          b.status === 'Booked' &&
          new Date(b.start_time).getTime() <= Date.now(),
      ),
    [bookings, currentMember.id],
  );

  const unlockedBadgeKeys = useMemo(
    () => new Set(achievements.map((a) => a.badge_key)),
    [achievements],
  );

  const spotlightOffer = featuredOffers[0] ?? offers[0];

  return (
    <div className="space-y-12">
      {/* =====================================================================
          1. EDITORIAL STARTUP LANDING HERO
         ===================================================================== */}
      <section className="relative rounded-3xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-6 sm:p-10 lg:p-12 items-center">
          {/* Hero Narrative & Actions */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-mono-tabular font-semibold text-[#D96B43]">
                ID {currentMember.roll_number || STUDENT_ROLL_NUMBER}
              </span>
              <span className="text-[#66645E] dark:text-[#A6A39B]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#66645E] dark:text-[#A6A39B] font-medium">
                Peer-to-Peer Time-Credit Exchange
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl xl:text-[2.85rem] font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC] leading-[1.12] [text-wrap:balance]">
              Learn directly from peers. Pay with your time, not tuition.
            </h1>

            <p className="text-sm sm:text-base text-[#66645E] dark:text-[#A6A39B] leading-relaxed max-w-xl">
              SkillSwap connects university students to trade 30 and 60-minute workshops using verified virtual time credits. Teach what you already know to earn credits, then spend them learning something new.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white shadow-sm transition-all hover:-translate-y-0.5 whitespace-nowrap"
              >
                Explore Skills
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mentor')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl border border-[#D96B43]/50 text-[#D96B43] hover:bg-[#D96B43]/8 transition-all hover:-translate-y-0.5 whitespace-nowrap"
              >
                <GraduationCap className="h-4 w-4" />
                Become a Mentor
              </button>
            </div>

            {/* Live Verified Platform Metrics */}
            <div className="pt-6 border-t border-[#E6E2D8] dark:border-[#2E3431] grid grid-cols-3 gap-4 sm:gap-6">
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {totalSkills}
                </p>
                <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Live Skill Offers
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                  {totalCompletedSessions}
                </p>
                <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Completed Sessions
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#D96B43]">
                  {activeMentorsCount}
                </p>
                <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                  Active Mentors
                </p>
              </div>
            </div>
          </div>

          {/* Visual Editorial Photo Composition */}
          <div className="lg:col-span-6 relative">
            <div className="grid grid-cols-12 gap-3 sm:gap-4 items-stretch">
              <div className="col-span-7 flex flex-col gap-3 sm:gap-4">
                <div className="relative rounded-2xl overflow-hidden border border-[#E6E2D8] dark:border-[#2E3431] bg-[#F2EFE9] dark:bg-[#242927] aspect-[4/3]">
                  {!img1Failed ? (
                    <img
                      src="/src/assets/images/hero_students_collaborating_1797239195398.jpg"
                      alt="Students collaborating over design and code at a campus studio table"
                      referrerPolicy="no-referrer"
                      onError={() => setImg1Failed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#66645E]">
                      Peer Workshop Studio
                    </div>
                  )}
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-[#E6E2D8] dark:border-[#2E3431] bg-[#F2EFE9] dark:bg-[#242927] aspect-[16/10]">
                  {!img3Failed ? (
                    <img
                      src="/src/assets/images/hero_creative_craft_1797239195163.jpg"
                      alt="Student practicing acoustic guitar fingerpicking alongside online lesson notes"
                      referrerPolicy="no-referrer"
                      onError={() => setImg3Failed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#66645E]">
                      Creative Craft Exchange
                    </div>
                  )}
                </div>
              </div>

              <div className="col-span-5 relative rounded-2xl overflow-hidden border border-[#E6E2D8] dark:border-[#2E3431] bg-[#F2EFE9] dark:bg-[#242927] min-h-[260px]">
                {!img2Failed ? (
                  <img
                    src="/src/assets/images/hero_mentor_session_1797239195559.jpg"
                    alt="Peer mentor explaining system architecture and math models on a notebook"
                    referrerPolicy="no-referrer"
                    onError={() => setImg2Failed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#66645E]">
                    1-on-1 Mentoring
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                {spotlightOffer && (
                  <button
                    type="button"
                    onClick={() => onViewDetails(spotlightOffer)}
                    className="absolute bottom-3 left-3 right-3 text-left rounded-xl bg-white/95 dark:bg-[#1C201E]/95 backdrop-blur-sm p-3 border border-white/20 hover:scale-[1.01] transition-transform"
                  >
                    <p className="text-[10px] font-semibold text-[#D96B43] truncate">
                      Featured · {spotlightOffer.category}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                      {spotlightOffer.title}
                    </p>
                    <p className="mt-1 font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B] flex items-center justify-between">
                      <span>{spotlightOffer.mentor_name}</span>
                      <span className="font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                        {spotlightOffer.credit_cost} cr
                      </span>
                    </p>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Category Quick-Discovery Strip */}
        <div className="border-t border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716]/60 px-6 sm:px-10 py-3.5 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-semibold text-[#66645E] dark:text-[#A6A39B] shrink-0 mr-2">
            Explore Disciplines:
          </span>
          {categoriesWithCounts.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => onExploreCategory(cat)}
              className="px-3 py-1.5 rounded-lg border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] text-xs font-medium text-[#1C1C1A] dark:text-[#F3F1EC] hover:border-[#1E3F35] dark:hover:border-[#5FA88E] transition-colors whitespace-nowrap shrink-0"
            >
              {cat}{' '}
              <span className="font-mono-tabular text-[#66645E] dark:text-[#A6A39B]">
                ({count})
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* =====================================================================
          2. FEATURED SKILLS & TOP MENTORS DISCOVERY BAND
         ===================================================================== */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#D96B43]">Curated Workshops</p>
              <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Featured Skills on Campus
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
            >
              View all {totalSkills} skills
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredOffers.map((offer) => {
              const isOwn = offer.mentor_id === currentMember.id;
              return (
                <article
                  key={offer.id}
                  className="group rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 flex flex-col justify-between gap-4 shadow-editorial hover:-translate-y-0.5 hover:border-[#1E3F35]/50 dark:hover:border-[#5FA88E]/50 transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
                      <span className="truncate">{offer.category}</span>
                      <span className="font-mono-tabular inline-flex items-center gap-1 text-[#1C1C1A] dark:text-[#F3F1EC] shrink-0">
                        <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                        {offer.review_count > 0 ? offer.avg_rating.toFixed(1) : 'New'}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] leading-snug line-clamp-2">
                      {offer.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#66645E] dark:text-[#A6A39B] line-clamp-2 leading-relaxed">
                      {offer.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#E6E2D8] dark:border-[#2E3431]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar
                          src={offer.mentor_avatar}
                          name={offer.mentor_name ?? 'Mentor'}
                          size="xs"
                        />
                        <span className="text-xs font-medium text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                          {offer.mentor_name}
                        </span>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] shrink-0">
                        {offer.credit_cost} cr · {offer.duration_minutes}m
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewDetails(offer)}
                        className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927]"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={isOwn}
                        onClick={() => onBookOffer(offer)}
                        className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] text-white disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {isOwn ? 'Your Offer' : 'Book'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Top Mentors Showcase Card */}
        <div className="xl:col-span-4 rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#D96B43]">Community Leaders</p>
              <h2 className="font-display text-xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Top Peer Mentors
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
            >
              Leaderboard
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
            {leaderboard.slice(0, 4).map((mentor) => (
              <div key={mentor.member_id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono-tabular text-xs font-bold w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 ${
                      mentor.rank === 1
                        ? 'bg-[#D96B43] text-white'
                        : 'bg-[#F2EFE9] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]'
                    }`}
                  >
                    {mentor.rank}
                  </span>
                  <Avatar src={mentor.avatar_url} name={mentor.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                      {mentor.name}
                    </p>
                    <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                      {mentor.completed_sessions} sessions · {mentor.teaching_hours} hrs
                    </p>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] inline-flex items-center gap-1 shrink-0">
                  <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                  {mentor.review_count > 0 ? mentor.avg_rating.toFixed(1) : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. PERSONAL STUDENT DASHBOARD BENTO GRID
         ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-4">
          <div className="flex items-center gap-3.5">
            <Avatar src={currentMember.avatar_url} name={currentMember.name} size="lg" />
            <div>
              <p className="text-xs font-medium text-[#66645E] dark:text-[#A6A39B]">
                Active Student Workspace
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                Welcome back, {currentMember.name}
              </h2>
            </div>
          </div>

          {readyMentorSessions.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#D96B43] hover:bg-[#C35B35] text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Clock className="h-3.5 w-3.5" />
              {readyMentorSessions.length} session ready to mark completed (+{readyMentorSessions[0].credit_cost} cr)
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Balanced 12-Column Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Wallet Card + Learning Activity Chart + Recommended Skills */}
          <div className="lg:col-span-7 space-y-6">
            {/* Editorial Deep Sage Credit Wallet Card */}
            <div className="rounded-2xl bg-[#1E3F35] dark:bg-[#1E3B32] text-white p-6 sm:p-7 shadow-editorial border border-white/10">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-white/75 flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5 text-[#E47E58]" />
                    Time-Credit Wallet
                  </p>
                  <p className="mt-2 font-mono-tabular text-4xl sm:text-5xl font-semibold tracking-tight">
                    {currentMember.balance}{' '}
                    <span className="text-lg font-normal text-white/75">credits</span>
                  </p>
                  <p className="mt-1.5 text-xs text-white/70">
                    10 base + ({currentMember.balance - 10 >= 0 ? `+${currentMember.balance - 10}` : currentMember.balance - 10} net ledger sum)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('wallet')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-white text-[#1E3F35] hover:bg-[#FAF8F5] transition-colors whitespace-nowrap"
                  >
                    Open Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const { filename, count } = downloadCreditLedgerCsv(ledger);
                        if (count === 0) {
                          onExportNotice?.(
                            'info',
                            'Empty Ledger CSV Downloaded',
                            `No ledger entries found. Downloaded ${filename} with column headers.`,
                          );
                        } else {
                          onExportNotice?.(
                            'success',
                            'Ledger Exported (CSV)',
                            `Downloaded ${filename} with ${count} transaction${count === 1 ? '' : 's'}.`,
                          );
                        }
                      } catch (err) {
                        const msg = err instanceof Error ? err.message : 'Unable to generate CSV file.';
                        onExportNotice?.('error', 'Export Failed', msg);
                      }
                    }}
                    title="Export Ledger CSV"
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-white/70 flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5 text-[#86EFAC]" /> Earned
                  </p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold">
                    +{analytics.credits_earned} cr
                  </p>
                </div>
                <div>
                  <p className="text-white/70 flex items-center gap-1">
                    <TrendingDown className="h-3.5 w-3.5 text-[#E47E58]" /> Spent
                  </p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold">
                    -{analytics.credits_spent} cr
                  </p>
                </div>
                <div>
                  <p className="text-white/70">Refunded</p>
                  <p className="mt-1 font-mono-tabular text-lg font-semibold">
                    +{analytics.credits_refunded} cr
                  </p>
                </div>
              </div>
            </div>

            {/* Learning & Teaching Activity Chart */}
            <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Learning & Teaching Activity
                  </h3>
                  <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                    {analytics.teaching_hours} teaching hrs · {analytics.learning_hours} learning hrs completed
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
                >
                  Full Analytics
                </button>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthly_activity}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#2E3431' : '#E6E2D8'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      stroke={isDark ? '#A6A39B' : '#66645E'}
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      stroke={isDark ? '#A6A39B' : '#66645E'}
                      fontSize={12}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#1C201E' : '#FFFFFF',
                        borderColor: isDark ? '#2E3431' : '#E6E2D8',
                        color: isDark ? '#F3F1EC' : '#1C1C1A',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="teaching"
                      name="Taught"
                      fill={isDark ? '#5FA88E' : '#1E3F35'}
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar dataKey="learning" name="Learned" fill="#D96B43" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recommended Skills */}
            <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Recommended for You
                  </h3>
                  <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                    Based on your interests, booking history, and {currentMember.balance}-credit balance
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
                >
                  Browse All
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {recommendations.slice(0, 4).map(({ offer, reason }) => (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-[11px] font-medium text-[#D96B43] truncate">{reason}</p>
                      <h4 className="mt-1 text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] line-clamp-1">
                        {offer.title}
                      </h4>
                      <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
                        {offer.mentor_name} · {offer.duration_minutes}m
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E6E2D8] dark:border-[#2E3431]">
                      <span className="font-mono-tabular text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                        {offer.credit_cost} cr
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewDetails(offer)}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] bg-white dark:bg-[#1C201E]"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookOffer(offer)}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[#1E3F35] text-white dark:bg-[#2A584A]"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Weekly Goal + Upcoming Sessions + Recent Transactions + Achievement Badges */}
          <div className="lg:col-span-5 space-y-6">
            {/* Personalized Weekly Learning Goal Card */}
            {preferences && (
              <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      Weekly Learning Goal
                    </h3>
                    <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                      {preferences.preferred_categories.length > 0
                        ? `Focus: ${preferences.preferred_categories.slice(0, 3).join(', ')}`
                        : 'Select focus categories in Settings'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="text-xs font-semibold text-[#D96B43] hover:underline whitespace-nowrap"
                  >
                    Adjust Goals
                  </button>
                </div>

                {(() => {
                  const goal = Math.max(1, preferences.weekly_goal_sessions);
                  const activeOrDoneCount =
                    upcomingLearnerBookings.length + analytics.learning_sessions;
                  const pct = Math.min(100, Math.round((activeOrDoneCount / goal) * 100));
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono-tabular">
                        <span className="text-[#1C1C1A] dark:text-[#F3F1EC] font-semibold">
                          {activeOrDoneCount} / {goal} sessions
                        </span>
                        <span className="text-[#1E3F35] dark:text-[#5FA88E] font-semibold">
                          {pct}% of goal
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2EFE9] dark:bg-[#242927]">
                        <div
                          className="h-full rounded-full bg-[#1E3F35] dark:bg-[#5FA88E] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                        {preferences.favorite_offer_ids.length} saved favourite
                        {preferences.favorite_offer_ids.length === 1 ? '' : 's'} ·{' '}
                        {preferences.preferred_availability.length > 0
                          ? preferences.preferred_availability[0]
                          : 'Flexible schedule'}
                      </p>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Upcoming Sessions */}
            <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Upcoming Learning Sessions
                  </h3>
                  <p className="text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                    {upcomingLearnerBookings.length} / 3 active booking slots used
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
                >
                  My Sessions
                </button>
              </div>

              {upcomingLearnerBookings.length === 0 ? (
                <div className="rounded-xl bg-[#FAF8F5] dark:bg-[#141716] border border-[#E6E2D8] dark:border-[#2E3431] p-5 text-center space-y-2.5">
                  <Calendar className="h-6 w-6 text-[#1E3F35] dark:text-[#5FA88E] mx-auto opacity-75" />
                  <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                    You have no upcoming booked learning sessions.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('marketplace')}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3F35] text-white dark:bg-[#2A584A]"
                  >
                    Book a Workshop
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
                  {upcomingLearnerBookings.map((b) => (
                    <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                          {b.id} · {formatUserDate(b.start_time, preferences)}{' '}
                          {formatUserTime(b.start_time, preferences)}
                        </p>
                        <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                          {b.skill_title}
                        </p>
                        <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                          with {b.mentor_name}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] shrink-0">
                        {b.credit_cost} cr
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Transactions */}
            <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                  Recent Transactions
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('wallet')}
                  className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
                >
                  Full Ledger
                </button>
              </div>

              {ledger.length === 0 ? (
                <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                  No credit transactions recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
                  {ledger.slice(0, 5).map((tx) => {
                    const pos = tx.amount > 0;
                    return (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                            {tx.description}
                          </p>
                          <p className="font-mono-tabular text-[11px] text-[#66645E] dark:text-[#A6A39B]">
                            {tx.id} · {tx.type}
                          </p>
                        </div>
                        <span
                          className={`font-mono-tabular font-semibold shrink-0 ${
                            pos ? 'text-[#1E3F35] dark:text-[#5FA88E]' : 'text-[#D96B43]'
                          }`}
                        >
                          {pos ? `+${tx.amount}` : tx.amount} cr
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Achievement Badges */}
            <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6 shadow-editorial space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                    Achievement Badges
                  </h3>
                  <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                    {achievements.length} of {ALL_BADGE_KEYS.length} unlocked
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
                >
                  View Profile
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {ALL_BADGE_KEYS.map((badge) => {
                  const unlocked = unlockedBadgeKeys.has(badge.key);
                  return (
                    <div
                      key={badge.key}
                      className={`rounded-xl border px-3 py-2.5 flex items-center gap-2.5 text-xs ${
                        unlocked
                          ? 'border-[#1E3F35]/35 bg-[#FAF8F5] dark:border-[#5FA88E]/40 dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]'
                          : 'border-[#E6E2D8] dark:border-[#2E3431] opacity-55 text-[#66645E] dark:text-[#A6A39B]'
                      }`}
                    >
                      {unlocked ? (
                        <Award className="h-4 w-4 text-[#D96B43] shrink-0" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="font-medium leading-tight truncate">{badge.title}</span>
                      {unlocked && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3F35] dark:text-[#5FA88E] ml-auto shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
