import { Star, Trophy, Clock, CheckCircle2, ArrowRight, Medal } from 'lucide-react';
import type { LeaderboardEntry } from '../types/skillswap.ts';
import { Avatar } from './Avatar.tsx';

interface LeaderboardViewProps {
  leaderboard: LeaderboardEntry[];
  currentMemberId: string;
}

export function LeaderboardView({ leaderboard, currentMemberId }: LeaderboardViewProps) {
  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <p className="text-xs font-medium text-[#D96B43]">
          Community Recognition
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
          Top Mentors Leaderboard
        </h1>
        <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
          Ranked dynamically from completed teaching sessions, verified learner ratings, and teaching hours. Cancelled or incomplete sessions are excluded.
        </p>
      </div>

      {/* Top 3 Mentor Podium Cards */}
      {topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {topThree.map((entry) => {
            const isFirst = entry.rank === 1;
            const isCurrent = entry.member_id === currentMemberId;
            return (
              <article
                key={entry.member_id}
                className={`rounded-2xl border p-6 shadow-editorial flex flex-col justify-between gap-5 transition-all ${
                  isFirst
                    ? 'border-[#D96B43]/50 bg-white dark:bg-[#1C201E]'
                    : 'border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono-tabular text-xs font-bold ${
                        isFirst
                          ? 'bg-[#D96B43] text-white'
                          : 'bg-[#F2EFE9] dark:bg-[#242927] text-[#1C1C1A] dark:text-[#F3F1EC]'
                      }`}
                    >
                      {isFirst ? <Trophy className="h-3.5 w-3.5" /> : <Medal className="h-3.5 w-3.5" />}
                      Rank #{entry.rank}
                    </span>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                        Active Member
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-3.5">
                    <Avatar src={entry.avatar_url} name={entry.name} size="lg" />
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                        {entry.name}
                      </h2>
                      <p className="font-mono-tabular text-xs text-[#66645E] dark:text-[#A6A39B]">
                        {entry.review_count > 0
                          ? `${entry.avg_rating.toFixed(2)}★ (${entry.review_count} reviews)`
                          : 'No ratings yet'}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#66645E] dark:text-[#A6A39B] leading-relaxed line-clamp-2">
                    {entry.bio}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E6E2D8] dark:border-[#2E3431] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#66645E] dark:text-[#A6A39B]">Completed</p>
                    <p className="mt-0.5 font-mono-tabular text-base font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                      {entry.completed_sessions} sessions
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#66645E] dark:text-[#A6A39B]">Teaching Time</p>
                    <p className="mt-0.5 font-mono-tabular text-base font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
                      {entry.teaching_hours} hrs
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Full Rankings Table */}
      <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-xs font-semibold text-[#66645E] dark:text-[#A6A39B]">
                <th className="py-3.5 px-5">Rank</th>
                <th className="py-3.5 px-5">Mentor</th>
                <th className="py-3.5 px-5 text-right">Completed Sessions</th>
                <th className="py-3.5 px-5 text-right">Average Rating</th>
                <th className="py-3.5 px-5 text-right">Teaching Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431] text-sm">
              {leaderboard.map((entry) => {
                const isCurrent = entry.member_id === currentMemberId;
                return (
                  <tr
                    key={entry.member_id}
                    className={
                      isCurrent
                        ? 'bg-[#1E3F35]/6 dark:bg-[#2A584A]/20'
                        : 'hover:bg-[#FAF8F5] dark:hover:bg-[#242927]/50'
                    }
                  >
                    <td className="py-4 px-5 font-mono-tabular font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        {entry.rank === 1 && <Trophy className="h-4 w-4 text-[#D96B43]" />}
                        #{entry.rank}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <Avatar src={entry.avatar_url} name={entry.name} size="md" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                            {entry.name} {isCurrent ? '(You)' : ''}
                          </p>
                          <p className="text-xs text-[#66645E] dark:text-[#A6A39B] truncate max-w-md">
                            {entry.bio}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-right font-mono-tabular font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1E3F35] dark:text-[#5FA88E]" />
                        {entry.completed_sessions}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right font-mono-tabular text-[#1C1C1A] dark:text-[#F3F1EC] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
                        {entry.review_count > 0 ? entry.avg_rating.toFixed(2) : '—'}
                        <span className="text-xs text-[#66645E] dark:text-[#A6A39B]">
                          ({entry.review_count})
                        </span>
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right font-mono-tabular font-medium text-[#66645E] dark:text-[#A6A39B] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {entry.teaching_hours} hrs
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface TopMentorsWidgetProps {
  leaderboard: LeaderboardEntry[];
  onViewFull: () => void;
}

export function TopMentorsWidget({ leaderboard, onViewFull }: TopMentorsWidgetProps) {
  return (
    <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Top Mentors
          </h2>
          <p className="text-xs text-[#66645E] dark:text-[#A6A39B]">
            Verified by completed sessions & ratings
          </p>
        </div>
        <button
          type="button"
          onClick={onViewFull}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3F35] dark:text-[#5FA88E] hover:underline whitespace-nowrap"
        >
          Full Leaderboard
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431]">
        {leaderboard.slice(0, 3).map((entry) => (
          <div key={entry.member_id} className="py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono-tabular text-xs font-semibold text-[#D96B43] w-5">
                #{entry.rank}
              </span>
              <Avatar src={entry.avatar_url} name={entry.name} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] truncate">
                  {entry.name}
                </p>
                <p className="text-xs text-[#66645E] dark:text-[#A6A39B] font-mono-tabular">
                  {entry.completed_sessions} sessions · {entry.teaching_hours} hrs
                </p>
              </div>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-[#1C1C1A] dark:text-[#F3F1EC] inline-flex items-center gap-1 shrink-0">
              <Star className="h-3.5 w-3.5 text-[#D96B43] fill-[#D96B43]" />
              {entry.review_count > 0 ? entry.avg_rating.toFixed(1) : 'New'}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
