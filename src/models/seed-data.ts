import type { CalendarEvent, Course, CourseworkTask } from "@/types/coursework";

export const courses: Course[] = [
  {
    id: "data-science",
    name: "データサイエンス概論",
    shortName: "DS",
    color: "#337a69",
    softColor: "#dff1eb",
    room: "3号館 301",
    schedule: "月曜 2限",
  },
  {
    id: "web-design",
    name: "Webデザイン演習",
    shortName: "WD",
    color: "#d27956",
    softColor: "#f9e9df",
    room: "情報演習室 B",
    schedule: "火曜 3限",
  },
  {
    id: "economics",
    name: "ミクロ経済学",
    shortName: "ME",
    color: "#687cb0",
    softColor: "#e7eaf6",
    room: "講義棟 204",
    schedule: "木曜 1限",
  },
  {
    id: "english",
    name: "Academic English",
    shortName: "AE",
    color: "#a06992",
    softColor: "#f2e5ef",
    room: "2号館 105",
    schedule: "金曜 2限",
  },
];

export const initialTasks: CourseworkTask[] = [
  {
    id: "task-1",
    title: "回帰分析レポート",
    courseId: "data-science",
    dueAt: "2026-08-10T23:59",
    priority: "high",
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
    status: "todo",
    createdAt: "2026-08-03T09:00:00.000Z",
  },
  {
    id: "task-4",
    title: "Presentation outline",
    courseId: "english",
    dueAt: "2026-08-20T15:00",
    priority: "low",
    status: "todo",
    createdAt: "2026-08-04T09:00:00.000Z",
  },
  {
    id: "task-5",
    title: "散布図の読み取り課題",
    courseId: "data-science",
    dueAt: "2026-08-06T23:59",
    priority: "medium",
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
