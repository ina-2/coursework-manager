export type TaskStatus = "todo" | "submitted";
export type TaskPriority = "high" | "medium" | "low";
export type UserRole = "student" | "teacher";

export type Course = {
  id: string;
  name: string;
  shortName: string;
  color: string;
  softColor: string;
  room: string;
  schedule: string;
  memberIds: string[];
};

export type CourseworkTask = {
  id: string;
  title: string;
  courseId: string;
  dueAt: string;
  priority?: TaskPriority;
  score?: number;
  maxScore: number;
  status: TaskStatus;
  note?: string;
  submissionText?: string;
  submittedAt?: string;
  createdAt: string;
};

export type TaskDraft = Pick<
  CourseworkTask,
  "title" | "courseId" | "dueAt" | "score" | "maxScore" | "note"
>;

export type CalendarEvent = {
  id: string;
  title: string;
  courseId: string;
  startsAt: string;
  endsAt: string;
  location: string;
};

export type UserProfile = {
  id: string;
  name: string;
  role: UserRole;
  avatarUrl: string;
  bio: string;
};

export type GroupTask = {
  id: string;
  groupId: string;
  title: string;
  dueAt: string;
  assigneeIds: string[];
  progressByUserId: Record<string, number>;
};

export type StudyGroup = {
  id: string;
  name: string;
  courseId: string;
  color: string;
  memberIds: string[];
};

export type DashboardData = {
  currentUser: UserProfile;
  users: UserProfile[];
  courses: Course[];
  tasks: CourseworkTask[];
  groups: StudyGroup[];
  groupTasks: GroupTask[];
  friends: UserProfile[];
};
