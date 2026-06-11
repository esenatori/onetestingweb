import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDuration, intervalToDuration } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const dur = intervalToDuration({ start: 0, end: ms });
  return formatDuration(dur, { format: ["minutes", "seconds"] });
}

export function calcPassRate(passed: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((passed / total) * 100);
}

export function generateApiKey(): { key: string; prefix: string } {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = `otk_${Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}`;
  return { key, prefix: key.slice(0, 12) };
}

export function paginate<T>(
  items: T[],
  page: number,
  perPage: number,
): { items: T[]; total: number; pages: number } {
  const total = items.length;
  const pages = Math.ceil(total / perPage);
  const start = (page - 1) * perPage;
  return { items: items.slice(start, start + perPage), total, pages };
}

export const EXECUTION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
