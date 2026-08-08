import type { Course } from "@/types/coursework";

const STORAGE_KEY = "campus-flow-courses-v1";

export const courseRepository = {
  load(fallback: Course[]) {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      const courses = value ? (JSON.parse(value) as Course[]) : fallback;
      return courses.map((course) => ({ ...course, memberIds: course.memberIds ?? [] }));
    } catch {
      return fallback;
    }
  },
  save(courses: Course[]) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  },
};
