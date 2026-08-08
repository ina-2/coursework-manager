import type { Course, CourseworkTask, TaskDraft } from "@/types/coursework";

export function createTask(draft: TaskDraft): CourseworkTask {
  return {
    ...draft,
    id: crypto.randomUUID(),
    status: "todo",
    createdAt: new Date().toISOString(),
  };
}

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

export function getDaysUntil(dueAt: string, now = new Date("2026-08-08T00:00:00+09:00")) {
  const diff = parseTaskDate(dueAt).getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatDueDate(dueAt: string) {
  const date = parseTaskDate(dueAt);
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
