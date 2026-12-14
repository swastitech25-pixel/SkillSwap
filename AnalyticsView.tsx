import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Award, Clock, Coins, CheckCircle2 } from 'lucide-react';
import type { Member, MemberAnalytics, ThemeMode } from '../types/skillswap.ts';

interface AnalyticsViewProps {
  currentMember: Member;
  analytics: MemberAnalytics;
  theme: ThemeMode;
}

export function AnalyticsView({ currentMember, analytics, theme }: AnalyticsViewProps) {
  const isDark = theme === 'dark';
  const axisColor = isDark ? '#A6A39B' : '#66645E';
  const gridColor = isDark ? '#2E3431' : '#E6E2D8';
  const tooltipBg = isDark ? '#1C201E' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2E3431' : '#E6E2D8';
  const tooltipText = isDark ? '#F3F1EC' : '#1C1C1A';

  const teachingVsLearningData = [
    {
      name: 'Sessions',
      Teaching: analytics.teaching_sessions,
      Learning: analytics.learning_sessions,
    },
    {
      name: 'Hours',
      Teaching: analytics.teaching_hours,
      Learning: analytics.learning_hours,
    },
    {
      name: 'Credits',
      Teaching: analytics.credits_earned,
      Learning: analytics.credits_spent,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[#66645E] dark:text-[#A6A39B]">
          Member Performance
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
          Analytics Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#66645E] dark:text-[#A6A39B]">
          Live teaching, learning, and time-credit velocity for {currentMember.name}.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Completed Sessions</span>
            <CheckCircle2 className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            {analytics.total_completed_sessions}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Teaching Hours</span>
            <Clock className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
            {analytics.teaching_hours} hrs
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Learning Hours</span>
            <Clock className="h-4 w-4 text-[#D96B43]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#D96B43]">
            {analytics.learning_hours} hrs
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Credits Earned</span>
            <Coins className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
            +{analytics.credits_earned} cr
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5">
          <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
            <span>Credits Spent</span>
            <Award className="h-4 w-4 text-[#D96B43]" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-[#D96B43]">
            -{analytics.credits_spent} cr
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6">
          <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Monthly Activity
          </h2>
          <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
            Completed teaching vs. learning sessions over recent months
          </p>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthly_activity}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="teaching"
                  name="Taught Sessions"
                  fill={isDark ? '#5FA88E' : '#1E3F35'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="learning"
                  name="Learned Sessions"
                  fill="#D96B43"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6">
          <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
            Teaching vs. Learning Balance
          </h2>
          <p className="mt-0.5 text-xs text-[#66645E] dark:text-[#A6A39B]">
            Side-by-side comparison of sessions, hours, and credit volume
          </p>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teachingVsLearningData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    color: tooltipText,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Teaching"
                  fill={isDark ? '#5FA88E' : '#1E3F35'}
                  radius={[6, 6, 0, 0]}
                />
                <Bar dataKey="Learning" fill="#D96B43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Breakdown */}
      <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-6">
        <h2 className="font-display text-lg font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
          Completed Sessions by Category
        </h2>
        {analytics.category_breakdown.length === 0 ? (
          <p className="mt-3 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Complete your first session to see your category breakdown.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {analytics.category_breakdown.map((item) => (
              <div
                key={item.category}
                className="rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] px-4 py-3 flex items-center justify-between"
              >
                <span className="text-xs font-medium text-[#1C1C1A] dark:text-[#F3F1EC]">
                  {item.category}
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
                  {item.sessions}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
