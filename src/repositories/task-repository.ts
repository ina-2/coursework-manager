import type { CourseworkTask } from "@/types/coursework";

const STORAGE_KEY = "campus-flow-tasks-v1";

export const taskRepository = {
  load(fallback: CourseworkTask[]) {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      const tasks = value ? (JSON.parse(value) as CourseworkTask[]) : fallback;
      return tasks.map((task) => ({ ...task, maxScore: task.maxScore ?? 100 }));
    } catch {
      return fallback;
    }
  },

  save(tasks: CourseworkTask[]) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  },
};
