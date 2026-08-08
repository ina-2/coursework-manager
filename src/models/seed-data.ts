import type { CalendarEvent, Course, CourseworkTask, GroupTask, StudyGroup, UserProfile } from "@/types/coursework";

export const courses: Course[] = [
  {
    id: "data-science",
    name: "データサイエンス概論",
    shortName: "DS",
    color: "#337a69",
    softColor: "#dff1eb",
    room: "3号館 301",
    schedule: "月曜 2限",
    memberIds: ["stu-inagaki-01", "stu-aoki-02", "stu-kato-03", "stu-mori-04"],
  },
  {
    id: "web-design",
    name: "Webデザイン演習",
    shortName: "WD",
    color: "#d27956",
    softColor: "#f9e9df",
    room: "情報演習室 B",
    schedule: "火曜 3限",
    memberIds: ["stu-inagaki-01", "stu-aoki-02", "stu-kato-03"],
  },
  {
    id: "economics",
    name: "ミクロ経済学",
    shortName: "ME",
    color: "#687cb0",
    softColor: "#e7eaf6",
    room: "講義棟 204",
    schedule: "木曜 1限",
    memberIds: ["stu-inagaki-01", "stu-kato-03"],
  },
  {
    id: "english",
    name: "Academic English",
    shortName: "AE",
    color: "#a06992",
    softColor: "#f2e5ef",
    room: "2号館 105",
    schedule: "金曜 2限",
    memberIds: ["stu-inagaki-01", "stu-mori-04"],
  },
];

export const initialTasks: CourseworkTask[] = [
  {
    id: "task-1",
    title: "回帰分析レポート",
    courseId: "data-science",
    dueAt: "2026-08-10T23:59",
    priority: "high",
    score: 82,
    maxScore: 100,
    status: "todo",
    note: "考察を800字以上でまとめる",
    createdAt: "2026-08-01T09:00:00.000Z",
  },
  {
    id: "task-2",
    title: "ポートフォリオサイト制作",
    courseId: "web-design",
    dueAt: "2026-08-13T17:00",
    priority: "high",
    maxScore: 50,
    status: "todo",
    note: "レスポンシブ対応を含む",
    createdAt: "2026-08-02T09:00:00.000Z",
  },
  {
    id: "task-3",
    title: "第6章 練習問題",
    courseId: "economics",
    dueAt: "2026-08-16T12:00",
    priority: "medium",
    maxScore: 20,
    status: "todo",
    createdAt: "2026-08-03T09:00:00.000Z",
  },
  {
    id: "task-4",
    title: "Presentation outline",
    courseId: "english",
    dueAt: "2026-08-20T15:00",
    priority: "low",
    maxScore: 30,
    status: "todo",
    createdAt: "2026-08-04T09:00:00.000Z",
  },
  {
    id: "task-5",
    title: "散布図の読み取り課題",
    courseId: "data-science",
    dueAt: "2026-08-06T23:59",
    priority: "medium",
    score: 18,
    maxScore: 20,
    status: "submitted",
    createdAt: "2026-07-28T09:00:00.000Z",
  },
];

export const calendarEvents: CalendarEvent[] = [
  { id: "event-1", title: "データサイエンス概論", courseId: "data-science", startsAt: "2026-08-10T10:40", endsAt: "2026-08-10T12:10", location: "3号館 301" },
  { id: "event-2", title: "Webデザイン演習", courseId: "web-design", startsAt: "2026-08-11T13:00", endsAt: "2026-08-11T14:30", location: "情報演習室 B" },
  { id: "event-3", title: "ミクロ経済学", courseId: "economics", startsAt: "2026-08-13T09:00", endsAt: "2026-08-13T10:30", location: "講義棟 204" },
  { id: "event-4", title: "Academic English", courseId: "english", startsAt: "2026-08-14T10:40", endsAt: "2026-08-14T12:10", location: "2号館 105" },
];

export const users: UserProfile[] = [
  { id: "stu-inagaki-01", name: "稲垣 俊介", role: "student", avatarUrl: "/avatars/student.svg", bio: "Web開発とデータ分析を勉強しています。" },
  { id: "tch-sato-01", name: "佐藤 美咲", role: "teacher", avatarUrl: "/avatars/teacher.svg", bio: "情報科学科でWebデザインを担当しています。" },
  { id: "stu-aoki-02", name: "青木 葵", role: "student", avatarUrl: "/avatars/member-a.svg", bio: "UIデザインが好きです。" },
  { id: "stu-kato-03", name: "加藤 蓮", role: "student", avatarUrl: "/avatars/member-b.svg", bio: "統計とプログラミングを学習中です。" },
  { id: "stu-mori-04", name: "森 結衣", role: "student", avatarUrl: "/avatars/member-c.svg", bio: "英語プレゼンを頑張っています。" },
];

export const initialGroups: StudyGroup[] = [
  { id: "group-web-a", name: "Web制作 Aチーム", courseId: "web-design", color: "#d27956", memberIds: ["stu-inagaki-01", "stu-aoki-02", "stu-kato-03"] },
  { id: "group-data-b", name: "分析演習 Bチーム", courseId: "data-science", color: "#337a69", memberIds: ["stu-inagaki-01", "stu-mori-04"] },
];

export const initialGroupTasks: GroupTask[] = [
  { id: "group-task-1", groupId: "group-web-a", title: "トップページ実装", dueAt: "2026-08-12T18:00", assigneeIds: ["stu-inagaki-01", "stu-aoki-02"], progressByUserId: { "stu-inagaki-01": 65, "stu-aoki-02": 80 } },
  { id: "group-task-2", groupId: "group-web-a", title: "ユーザーテスト", dueAt: "2026-08-18T17:00", assigneeIds: ["stu-aoki-02", "stu-kato-03"], progressByUserId: { "stu-aoki-02": 40, "stu-kato-03": 25 } },
  { id: "group-task-3", groupId: "group-data-b", title: "分析データの前処理", dueAt: "2026-08-15T20:00", assigneeIds: ["stu-inagaki-01", "stu-mori-04"], progressByUserId: { "stu-inagaki-01": 50, "stu-mori-04": 70 } },
];
