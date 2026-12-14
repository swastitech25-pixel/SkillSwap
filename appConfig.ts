// Single configurable place for the student's roll number displayed in the navbar and landing hero.
const viteEnv = typeof import.meta !== 'undefined' ? (import.meta as { env?: Record<string, string | undefined> }).env : undefined;
const nodeEnv = typeof process !== 'undefined' ? process.env : undefined;

export const STUDENT_ROLL_NUMBER: string =
  viteEnv?.['VITE_STUDENT_ROLL_NUMBER'] ||
  nodeEnv?.['VITE_STUDENT_ROLL_NUMBER'] ||
  '2024CSB1142';

export const APP_CONFIG = {
  appName: 'SkillSwap',
  rollNumber: STUDENT_ROLL_NUMBER,
  startingCredits: 10,
  maxActiveBookings: 3,
  cancellationFullRefundHours: 2,
} as const;
