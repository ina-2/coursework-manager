import type { Course, CourseworkTask } from "@/types/coursework";
import { SCHOOL_TIME_ZONE, tokyoCalendarDayDifference } from "./date-time-service";

export function sortByDueDate(tasks: CourseworkTask[]) {
  return [...tasks].sort(
    (a, b) => parseTaskDate(a.dueAt).getTime() - parseTaskDate(b.dueAt).getTime(),
  );
}

export function parseTaskDate(dueAt: string) {
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/.test(dueAt);
  return new Date(hasTimezone ? dueAt : `${dueAt}:00+09:00`);
}

export function filterTasks(
  tasks: CourseworkTask[],
  courses: Course[],
  query: string,
  courseId: string,
  status: "all" | "todo" | "submitted",
) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ja");

  return sortByDueDate(tasks).filter((task) => {
    const course = courses.find((item) => item.id === task.courseId);
    const matchesQuery =
      !normalizedQuery ||
      task.title.toLocaleLowerCase("ja").includes(normalizedQuery) ||
      course?.name.toLocaleLowerCase("ja").includes(normalizedQuery) ||
      task.note?.toLocaleLowerCase("ja").includes(normalizedQuery);
    const matchesCourse = courseId === "all" || task.courseId === courseId;
    const matchesStatus = status === "all" || task.status === status;
    return Boolean(matchesQuery && matchesCourse && matchesStatus);
  });
}

export function getDaysUntil(dueAt: string, now = new Date()) {
  return tokyoCalendarDayDifference(parseTaskDate(dueAt), now);
}

export function formatDeadlineLabel(dueAt: string, now = new Date()) {
  const due = parseTaskDate(dueAt);
  const days = getDaysUntil(dueAt, now);
  if (now.getTime() > due.getTime()) return days < 0 ? `${Math.abs(days)}日超過` : "期限切れ";
  if (days === 0) return "今日締切";
  if (days === 1) return "明日締切";
  return `あと${days}日`;
}

export function formatDueDate(dueAt: string) {
  const date = parseTaskDate(dueAt);
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: SCHOOL_TIME_ZONE,
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
