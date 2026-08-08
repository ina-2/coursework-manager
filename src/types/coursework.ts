export type TaskStatus = "todo" | "submitted";
export type TaskPriority = "high" | "medium" | "low";

export type Course = {
  id: string;
  name: string;
  shortName: string;
  color: string;
  softColor: string;
  room: string;
  schedule: string;
};

export type CourseworkTask = {
  id: string;
  title: string;
  courseId: string;
  dueAt: string;
  priority: TaskPriority;
  status: TaskStatus;
  note?: string;
  submissionText?: string;
  submittedAt?: string;
  createdAt: string;
};

export type TaskDraft = Pick<
  CourseworkTask,
  "title" | "courseId" | "dueAt" | "priority" | "note"
>;

export type CalendarEvent = {
  id: string;
  title: string;
  courseId: string;
  startsAt: string;
  endsAt: string;
  location: string;
};
