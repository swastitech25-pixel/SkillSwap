import { useMemo, useState } from 'react';
import {
  Download,
  Search,
  ArrowUpDown,
  Wallet,
  TrendingUp,
  TrendingDown,
  RotateCcw,
} from 'lucide-react';
import type {
  CreditLedgerEntry,
  LedgerTransactionType,
  Member,
  MemberAnalytics,
  UserPreferences,
} from '../types/skillswap.ts';
import { downloadCreditLedgerCsv } from '../lib/csvExport.ts';
import { formatUserDate, formatUserTime } from '../lib/dateFormat.ts';

interface WalletViewProps {
  currentMember: Member;
  ledger: CreditLedgerEntry[];
  analytics: MemberAnalytics;
  preferences?: UserPreferences;
  onExportNotice?: (type: 'success' | 'info' | 'error', title: string, message?: string) => void;
}

const TYPES: Array<'All' | LedgerTransactionType> = [
  'All',
  'Booking deduction',
  'Cancellation refund',
  'Teaching reward',
];

export function WalletView({
  currentMember,
  ledger,
  analytics,
  preferences,
  onExportNotice,
}: WalletViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'All' | LedgerTransactionType>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ledger.filter((tx) => {
      if (filterType !== 'All' && tx.type !== filterType) return false;
      if (q) {
        const idMatch = tx.id.toLowerCase().includes(q);
        const descMatch = tx.description.toLowerCase().includes(q);
        const bkMatch = (tx.booking_id ?? '').toLowerCase().includes(q);
        if (!idMatch && !descMatch && !bkMatch) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });

    return list;
  }, [ledger, searchQuery, filterType, sortOrder]);

  const handleExportCsv = () => {
    try {
      const { filename, count } = downloadCreditLedgerCsv(filteredLedger);
      if (count === 0) {
        onExportNotice?.(
          'info',
          'Empty Ledger CSV Downloaded',
          `No transactions matched the active filter. Downloaded ${filename} with column headers.`,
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
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E2D8] dark:border-[#2E3431] pb-5">
        <div>
          <p className="text-xs font-medium text-[#D96B43]">
            Module 02 · Signed Ledger
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1C1A] dark:text-[#F3F1EC]">
            Credit Wallet
          </h1>
          <p className="mt-1.5 text-sm text-[#66645E] dark:text-[#A6A39B]">
            Every member starts with 10 time credits. Balance equals 10 plus the signed sum of all ledger entries.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#1E3F35] hover:bg-[#17322A] dark:bg-[#2A584A] dark:hover:bg-[#336B5A] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Export Ledger (CSV)
        </button>
      </div>

      {/* Signature Hero Wallet Card + KPI Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-2xl bg-[#1E3F35] dark:bg-[#1E3B32] text-white p-6 sm:p-7 shadow-editorial flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-white/75">
            <span>Available Time Credits</span>
            <Wallet className="h-4 w-4 text-[#E47E58]" />
          </div>
          <div className="my-4">
            <p className="font-mono-tabular text-4xl sm:text-5xl font-semibold tracking-tight">
              {currentMember.balance} <span className="text-lg font-normal text-white/75">credits</span>
            </p>
          </div>
          <p className="text-xs text-white/75 border-t border-white/15 pt-3">
            10 starting base + ({currentMember.balance - 10 >= 0 ? `+${currentMember.balance - 10}` : currentMember.balance - 10} net transactions)
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
              <span>Credits Earned</span>
              <TrendingUp className="h-4 w-4 text-[#1E3F35] dark:text-[#5FA88E]" />
            </div>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-[#1E3F35] dark:text-[#5FA88E]">
              +{analytics.credits_earned}
            </p>
            <p className="mt-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
              From completed mentoring
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
              <span>Credits Spent</span>
              <TrendingDown className="h-4 w-4 text-[#D96B43]" />
            </div>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-[#D96B43]">
              -{analytics.credits_spent}
            </p>
            <p className="mt-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
              Across learning bookings
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] p-5 shadow-editorial flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-[#66645E] dark:text-[#A6A39B]">
              <span>Total Refunds</span>
              <RotateCcw className="h-4 w-4 text-[#66645E] dark:text-[#A6A39B]" />
            </div>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-[#1C1C1A] dark:text-[#F3F1EC]">
              +{analytics.credits_refunded}
            </p>
            <p className="mt-2 text-xs text-[#66645E] dark:text-[#A6A39B]">
              Returned via cancellations
            </p>
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <section className="rounded-2xl border border-[#E6E2D8] dark:border-[#2E3431] bg-white dark:bg-[#1C201E] shadow-editorial overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E6E2D8] dark:border-[#2E3431] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  filterType === t
                    ? 'bg-[#1E3F35] text-white dark:bg-[#2A584A]'
                    : 'bg-[#FAF8F5] dark:bg-[#242927] text-[#66645E] dark:text-[#A6A39B] hover:text-[#1C1C1A] dark:hover:text-[#F3F1EC]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#66645E] dark:text-[#A6A39B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, booking, description..."
                aria-label="Search ledger transactions"
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-[#1C1C1A] dark:text-[#F3F1EC] focus:outline-none focus:border-[#1E3F35] dark:focus:border-[#5FA88E]"
              />
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#E6E2D8] dark:border-[#2E3431] text-[#1C1C1A] dark:text-[#F3F1EC] hover:bg-[#F2EFE9] dark:hover:bg-[#242927] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
            </button>
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#66645E] dark:text-[#A6A39B]">
            No ledger transactions match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2D8] dark:border-[#2E3431] bg-[#FAF8F5] dark:bg-[#141716] text-xs font-semibold text-[#66645E] dark:text-[#A6A39B]">
                  <th className="py-3 px-4 whitespace-nowrap">Transaction ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date & Time</th>
                  <th className="py-3 px-4 whitespace-nowrap">Type</th>
                  <th className="py-3 px-4 whitespace-nowrap">Booking ID</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E2D8] dark:divide-[#2E3431] text-xs">
                {filteredLedger.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-[#FAF8F5] dark:hover:bg-[#242927]/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono-tabular font-medium text-[#1C1C1A] dark:text-[#F3F1EC] whitespace-nowrap">
                        {tx.id}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-[#66645E] dark:text-[#A6A39B] whitespace-nowrap">
                        {formatUserDate(tx.created_at, preferences)}{' '}
                        {formatUserTime(tx.created_at, preferences)}
                      </td>
                      <td className="py-3.5 px-4 text-[#1C1C1A] dark:text-[#F3F1EC] whitespace-nowrap">
                        {tx.type}
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-[#66645E] dark:text-[#A6A39B] whitespace-nowrap">
                        {tx.booking_id ?? '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[#1C1C1A] dark:text-[#E5E2DC] min-w-[200px]">
                        {tx.description}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono-tabular font-semibold whitespace-nowrap ${
                          isPositive
                            ? 'text-[#1E3F35] dark:text-[#5FA88E]'
                            : 'text-[#D96B43]'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
