import type { CertificateRecord } from "@shared/api";

export interface QuizAttemptRecord {
  quizId: string;
  quizTitle: string;
  category: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  timeTakenSec: number;
  completedAt: string;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCompletedLessons(userId: string, courseId: string): string[] {
  if (!userId || !courseId) return [];
  return safeReadJson<string[]>(`completedLessons_${userId}_${courseId}`, []);
}

export function setCompletedLessons(
  userId: string,
  courseId: string,
  lessonIds: string[],
): void {
  if (!userId || !courseId) return;
  safeWriteJson(`completedLessons_${userId}_${courseId}`, lessonIds);
  recordStudyActivity(userId);
}

export function getCourseProgressPercent(
  userId: string,
  courseId: string,
  totalLessons: number,
): number {
  if (!userId || !courseId || totalLessons <= 0) return 0;
  const completed = getCompletedLessons(userId, courseId).length;
  return Math.min(100, Math.round((completed / totalLessons) * 100));
}

export function getQuizResults(userId: string): QuizAttemptRecord[] {
  if (!userId) return [];
  return safeReadJson<QuizAttemptRecord[]>(`quizResults_${userId}`, []);
}

export function saveQuizResult(
  userId: string,
  attempt: QuizAttemptRecord,
): void {
  if (!userId) return;
  const existing = getQuizResults(userId);
  const updated = [attempt, ...existing].slice(0, 100);
  safeWriteJson(`quizResults_${userId}`, updated);
  recordStudyActivity(userId);
}

export function recordStudyActivity(userId: string): void {
  if (!userId) return;
  const today = new Date().toISOString().slice(0, 10);
  const days = safeReadJson<string[]>(`studyDays_${userId}`, []);
  if (!days.includes(today)) {
    const updated = [...days, today].sort().slice(-365);
    safeWriteJson(`studyDays_${userId}`, updated);
  }
}

export function getStudyStreak(userId: string): number {
  if (!userId) return 0;
  const days = safeReadJson<string[]>(`studyDays_${userId}`, []);
  if (days.length === 0) return 0;

  const daySet = new Set(days);
  let streak = 0;
  const cursor = new Date();
  // Allow streak starting today or yesterday
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!daySet.has(todayStr)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (daySet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function saveLocalCertificate(record: CertificateRecord): void {
  const registry = safeReadJson<Record<string, CertificateRecord>>(
    "issuedCertificates",
    {},
  );
  registry[record.credentialId.toUpperCase()] = record;
  safeWriteJson("issuedCertificates", registry);
}

export function findLocalCertificate(
  credentialId: string,
): CertificateRecord | null {
  const normalized = credentialId.trim().toUpperCase();
  if (!normalized) return null;
  const registry = safeReadJson<Record<string, CertificateRecord>>(
    "issuedCertificates",
    {},
  );
  return registry[normalized] || null;
}
