export type TaskStatus = "todo" | "submitted";
export type TaskPriority = "high" | "medium" | "low";
export type UserRole = "student" | "teacher" | "admin";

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
  "title" | "courseId" | "dueAt" | "maxScore" | "note"
>;

export type CalendarEvent = {
  id: string;
  title: string;
  courseId?: string;
  startsAt: string;
  endsAt: string;
  location?: string;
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

export type SubmissionFile = {
  id: string;
  name: string;
  contentType: string;
  size: number;
};

export type TaskSubmission = {
  taskId: string;
  userId: string;
  text: string;
  score?: number;
  submittedAt: string;
  reviewedAt?: string;
  files: SubmissionFile[];
};

type DashboardBase = {
  currentUser: UserProfile;
  courses: Course[];
  groupTasks: GroupTask[];
  friends: UserProfile[];
  submissions: TaskSubmission[];
  calendarEvents: CalendarEvent[];
};

export type StudentDashboardData = DashboardBase & {
  kind: "student";
  users: UserProfile[];
  tasks: CourseworkTask[];
  groups: StudyGroup[];
};

export type TeacherAssignment = Omit<CourseworkTask,"status"|"score"|"submissionText"|"submittedAt"> & {
  submissionCount: number;
  reviewedCount: number;
};

export type TeacherDashboardData = DashboardBase & {
  kind: "teacher";
  students: UserProfile[];
  assignments: TeacherAssignment[];
  managedGroups: StudyGroup[];
};

export type DashboardData = StudentDashboardData | TeacherDashboardData;
