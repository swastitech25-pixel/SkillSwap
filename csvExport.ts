import type { CreditLedgerEntry } from '../types/skillswap.ts';

export const LEDGER_CSV_HEADERS = [
  'Transaction ID',
  'Date & Time',
  'Transaction Type',
  'Booking ID',
  'Description',
  'Amount',
] as const;

export const DEFAULT_LEDGER_FILENAME = 'SkillSwap_Credit_Ledger.csv';

function formatDateTime(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) {
    return isoString;
  }
  const datePart = dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} ${timePart}`;
}

export function escapeCsvCell(value: string | number | null | undefined, sanitizeFormula = false): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (sanitizeFormula && /^[=@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCreditLedgerCsv(entries: CreditLedgerEntry[]): string {
  const safeEntries = Array.isArray(entries) ? entries : [];
  const rows = safeEntries.map((tx) => {
    const signedAmount = tx.amount > 0 ? `+${tx.amount}` : String(tx.amount);
    return [
      escapeCsvCell(tx.id),
      escapeCsvCell(formatDateTime(tx.created_at)),
      escapeCsvCell(tx.type),
      escapeCsvCell(tx.booking_id ?? ''),
      escapeCsvCell(tx.description, true),
      escapeCsvCell(signedAmount),
    ].join(',');
  });

  return [LEDGER_CSV_HEADERS.join(','), ...rows].join('\r\n');
}

export function downloadCreditLedgerCsv(
  entries: CreditLedgerEntry[],
  filename = DEFAULT_LEDGER_FILENAME,
): { filename: string; count: number; csvContent: string } {
  const safeEntries = Array.isArray(entries) ? entries : [];
  const csvContent = buildCreditLedgerCsv(safeEntries);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.setAttribute('download', filename);
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }

  return {
    filename,
    count: safeEntries.length,
    csvContent,
  };
}
