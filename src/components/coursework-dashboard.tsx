"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { calendarEvents, courses, initialTasks } from "@/models/seed-data";
import { taskRepository } from "@/repositories/task-repository";
import { createTask, filterTasks, formatDueDate, getDaysUntil, sortByDueDate } from "@/services/coursework-service";
import type { CourseworkTask, TaskDraft } from "@/types/coursework";
import { ArrowIcon, BellIcon, BookIcon, CalendarIcon, CheckIcon, ClockIcon, CloseIcon, GridIcon, MenuIcon, PlusIcon, SearchIcon, TrashIcon } from "./icons";
import styles from "./coursework-dashboard.module.css";

type View = "dashboard" | "tasks" | "courses" | "calendar" | "teacher" | "submission";
type StatusFilter = "all" | "todo" | "submitted";

const navItems: { id: Exclude<View, "submission">; label: string; icon: typeof GridIcon }[] = [
  { id: "dashboard", label: "ホーム", icon: GridIcon },
  { id: "tasks", label: "課題", icon: CheckIcon },
  { id: "courses", label: "授業", icon: BookIcon },
  { id: "calendar", label: "カレンダー", icon: CalendarIcon },
  { id: "teacher", label: "課題を出す", icon: PlusIcon },
];

const emptyDraft: TaskDraft = { title: "", courseId: courses[0].id, dueAt: "2026-08-15T23:59", priority: "medium", note: "" };

function dueLabel(task: CourseworkTask) {
  if (task.status === "submitted") return "提出済み";
  const days = getDaysUntil(task.dueAt);
  if (days < 0) return `${Math.abs(days)}日超過`;
  if (days === 0) return "今日まで";
  if (days === 1) return "明日まで";
  return `あと${days}日`;
}

export function CourseworkDashboard() {
  const [tasks, setTasks] = useState(initialTasks);
  const [view, setView] = useState<View>("dashboard");
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todo");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [submissionText, setSubmissionText] = useState("");
  const [teacherNotice, setTeacherNotice] = useState("");
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTasks(taskRepository.load(initialTasks));
    setIsReady(true);
  }, []);

  useEffect(() => {
    if (isReady) taskRepository.save(tasks);
  }, [tasks, isReady]);

  const visibleTasks = useMemo(() => filterTasks(tasks, courses, query, courseFilter, statusFilter), [tasks, query, courseFilter, statusFilter]);
  const todoTasks = sortByDueDate(tasks.filter((task) => task.status === "todo"));
  const submittedCount = tasks.filter((task) => task.status === "submitted").length;
  const progress = tasks.length ? Math.round((submittedCount / tasks.length) * 100) : 0;
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);

  function updateTask(id: string, patch: Partial<CourseworkTask>) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, ...patch } : task));
  }

  function publishTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim()) return;
    const task = createTask({ ...draft, title: draft.title.trim() });
    setTasks((current) => [task, ...current]);
    setDraft(emptyDraft);
    setTeacherNotice(`「${task.title}」を学生に公開し、カレンダーへ反映しました。`);
  }

  function openSubmission(task: CourseworkTask) {
    setSelectedTaskId(task.id);
    setSubmissionText(task.submissionText ?? "");
    setView("submission");
    setIsMenuOpen(false);
  }

  function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTask) return;
    updateTask(selectedTask.id, { status: "submitted", submissionText: submissionText.trim(), submittedAt: new Date().toISOString() });
  }

  function changeView(nextView: View) {
    setView(nextView);
    setIsMenuOpen(false);
    setTeacherNotice("");
    if (nextView === "tasks") setStatusFilter("todo");
  }

  const pageTitle = {
    dashboard: "おはようございます、俊介さん",
    tasks: "課題一覧",
    courses: "授業一覧",
    calendar: "カレンダー",
    teacher: "課題を出す",
    submission: "課題を提出する",
  }[view];

  return (
    <div className={styles.appShell}>
      <header className={styles.globalHeader}>
        <button className={styles.menuButton} onClick={() => setIsMenuOpen(true)} aria-label="メニューを開く"><MenuIcon /></button>
        <button className={styles.headerBrand} onClick={() => changeView("dashboard")}><span className={styles.brandMark}><span /></span><span>Campus<span>Flow</span></span></button>
        <nav className={`${styles.topNav} ${isMenuOpen ? styles.topNavOpen : ""}`} aria-label="メインメニュー">
          <button className={styles.mobileClose} onClick={() => setIsMenuOpen(false)} aria-label="メニューを閉じる"><CloseIcon /></button>
          {navItems.map((item) => { const Icon = item.icon; return <button key={item.id} className={view === item.id || (view === "submission" && item.id === "tasks") ? styles.activeTopNav : ""} onClick={() => changeView(item.id)}><Icon />{item.label}{item.id === "tasks" && todoTasks.length > 0 && <span>{todoTasks.length}</span>}</button>; })}
        </nav>
        <label className={styles.headerSearch}><SearchIcon /><input value={query} onChange={(event) => setQuery(event.target.value)} onFocus={() => view !== "tasks" && changeView("tasks")} placeholder="課題を検索..." /></label>
        <button className={styles.iconButton} aria-label="通知"><BellIcon /><span /></button>
        <div className={styles.headerAvatar}>SI</div>
      </header>

      {isMenuOpen && <button className={styles.backdrop} onClick={() => setIsMenuOpen(false)} aria-label="メニューを閉じる" />}

      <div className={styles.workspace}>
        <aside className={styles.utilitySidebar}>
          <div className={styles.profileCard}><div className={styles.avatar}>SI</div><div><strong>稲垣 俊介</strong><span>学生アカウント</span></div></div>
          <section><span className={styles.sidebarLabel}>TODAY</span><h2>今日の予定</h2><div className={styles.noSchedule}><CalendarIcon /><p>今日は授業がありません</p></div></section>
          <section><span className={styles.sidebarLabel}>UP NEXT</span><h2>次の締切</h2>{todoTasks.slice(0, 2).map((task) => { const course = courses.find((item) => item.id === task.courseId)!; return <button className={styles.sideTask} key={task.id} onClick={() => openSubmission(task)}><span style={{ background: course.color }} /><div><strong>{task.title}</strong><small>{dueLabel(task)}</small></div><ArrowIcon /></button>; })}</section>
          <div className={styles.sidebarSlot}><PlusIcon /><span>補助機能を追加できるスペース</span></div>
        </aside>

        <main className={styles.main}>
          <div className={styles.content}>
            <div className={styles.pageHeading}><div><p>{view === "dashboard" ? "2026年8月8日 土曜日" : "CampusFlow"}</p><h1>{pageTitle}</h1>{view === "dashboard" && <span>今日も少しずつ進めていきましょう。</span>}</div>{view === "tasks" && <button className={styles.secondaryAdd} onClick={() => changeView("teacher")}><PlusIcon />課題を作成</button>}</div>

            {view === "dashboard" && <DashboardOverview tasks={tasks} todoTasks={todoTasks} progress={progress} onViewTasks={() => changeView("tasks")} onOpenTask={openSubmission} />}
            {view === "tasks" && <TaskList tasks={visibleTasks} query={query} courseFilter={courseFilter} statusFilter={statusFilter} onCourseFilter={setCourseFilter} onStatusFilter={setStatusFilter} onOpen={openSubmission} onDelete={(id) => setTasks((current) => current.filter((task) => task.id !== id))} />}
            {view === "courses" && <CourseList tasks={tasks} onSelect={(id) => { setCourseFilter(id); changeView("tasks"); }} />}
            {view === "calendar" && <CalendarView tasks={tasks} onOpenTask={openSubmission} />}
            {view === "teacher" && <TeacherAssignmentForm draft={draft} notice={teacherNotice} onDraft={setDraft} onSubmit={publishTask} />}
            {view === "submission" && selectedTask && <SubmissionView task={selectedTask} text={submissionText} onText={setSubmissionText} onSubmit={submitAssignment} onBack={() => changeView("tasks")} />}
          </div>
        </main>
      </div>
    </div>
  );
}

function DashboardOverview({ tasks, todoTasks, progress, onViewTasks, onOpenTask }: { tasks: CourseworkTask[]; todoTasks: CourseworkTask[]; progress: number; onViewTasks: () => void; onOpenTask: (task: CourseworkTask) => void }) {
  const urgent = todoTasks.filter((task) => getDaysUntil(task.dueAt) <= 7);
  return <><section className={styles.statGrid}>
    <div className={styles.statCard}><span className={styles.statIconGreen}><CheckIcon /></span><div><p>未提出の課題</p><strong>{todoTasks.length}<small>件</small></strong><span>うち{urgent.length}件が7日以内</span></div></div>
    <div className={styles.statCard}><span className={styles.statIconOrange}><ClockIcon /></span><div><p>今週の締切</p><strong>{urgent.length}<small>件</small></strong><span>早めに取りかかろう</span></div></div>
    <div className={styles.statCard}><span className={styles.statIconBlue}><BookIcon /></span><div><p>履修中の授業</p><strong>{courses.length}<small>科目</small></strong><span>今学期</span></div></div>
    <div className={`${styles.statCard} ${styles.progressCard}`}><div><p>課題の進捗</p><strong>{progress}<small>%</small></strong><span>{tasks.filter((task) => task.status === "submitted").length} / {tasks.length} 完了</span></div><div className={styles.progressRing} style={{ "--progress": `${progress * 3.6}deg` } as React.CSSProperties}><span /></div></div>
  </section><section className={styles.dashboardGrid}><div className={styles.panel}><div className={styles.panelHeader}><div><span className={styles.eyebrow}>UP NEXT</span><h2>締切が近い課題</h2></div><button onClick={onViewTasks}>すべて見る<ArrowIcon /></button></div><div>{todoTasks.slice(0, 4).map((task) => <TaskRow key={task.id} task={task} onOpen={() => onOpenTask(task)} />)}</div></div><div className={styles.panel}><div className={styles.panelHeader}><div><span className={styles.eyebrow}>WORKFLOW</span><h2>提出までの流れ</h2></div></div><div className={styles.workflow}><span>1</span><div><strong>課題を確認</strong><p>期限と提出内容を確認します</p></div><span>2</span><div><strong>提出内容を入力</strong><p>一覧やカレンダーから開けます</p></div><span>3</span><div><strong>提出完了</strong><p>進捗にすぐ反映されます</p></div></div></div></section></>;
}

function TaskRow({ task, onOpen, onDelete }: { task: CourseworkTask; onOpen: () => void; onDelete?: () => void }) {
  const course = courses.find((item) => item.id === task.courseId)!;
  return <article className={`${styles.fullTask} ${task.status === "submitted" ? styles.completedTask : ""}`}><button className={styles.taskOpenArea} onClick={onOpen}><span className={styles.coursePill} style={{ color: course.color, background: course.softColor }}>{course.shortName}</span><div className={styles.taskText}><strong>{task.title}</strong><span>{course.name}{task.note ? ` ・ ${task.note}` : ""}</span></div><span className={`${styles.priority} ${styles[task.priority]}`}>{task.priority === "high" ? "優先度 高" : task.priority === "medium" ? "優先度 中" : "優先度 低"}</span><div className={styles.dueDate}><strong className={getDaysUntil(task.dueAt) <= 2 && task.status === "todo" ? styles.urgent : ""}>{dueLabel(task)}</strong><span>{formatDueDate(task.dueAt)}</span></div><ArrowIcon /></button>{onDelete && <button className={styles.deleteButton} onClick={onDelete} aria-label={`${task.title}を削除`}><TrashIcon /></button>}</article>;
}

function TaskList({ tasks, query, courseFilter, statusFilter, onCourseFilter, onStatusFilter, onOpen, onDelete }: { tasks: CourseworkTask[]; query: string; courseFilter: string; statusFilter: StatusFilter; onCourseFilter: (value: string) => void; onStatusFilter: (value: StatusFilter) => void; onOpen: (task: CourseworkTask) => void; onDelete: (id: string) => void }) {
  return <section className={styles.panel}><div className={styles.filters}><div className={styles.segmented}>{([['todo','未提出'],['submitted','提出済み'],['all','すべて']] as const).map(([value, label]) => <button key={value} className={statusFilter === value ? styles.activeSegment : ""} onClick={() => onStatusFilter(value)}>{label}</button>)}</div><select aria-label="授業で絞り込む" value={courseFilter} onChange={(event) => onCourseFilter(event.target.value)}><option value="all">すべての授業</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select></div>{tasks.length ? <div>{tasks.map((task) => <TaskRow key={task.id} task={task} onOpen={() => onOpen(task)} onDelete={() => onDelete(task.id)} />)}</div> : <div className={styles.emptyState}><SearchIcon /><h3>該当する課題がありません</h3><p>{query ? `「${query}」に一致する課題は見つかりませんでした。` : "条件を変えるか、新しい課題を追加してください。"}</p></div>}</section>;
}

function CourseList({ tasks, onSelect }: { tasks: CourseworkTask[]; onSelect: (id: string) => void }) {
  return <section className={styles.courseGrid}>{courses.map((course) => { const count = tasks.filter((task) => task.courseId === course.id && task.status === "todo").length; return <button key={course.id} className={styles.courseCard} onClick={() => onSelect(course.id)}><div className={styles.courseTop} style={{ background: course.softColor }}><span style={{ background: course.color }}>{course.shortName}</span><ArrowIcon /></div><div className={styles.courseBody}><h2>{course.name}</h2><p><ClockIcon />{course.schedule}</p><p><BookIcon />{course.room}</p><div><span>{count}件の未提出課題</span><strong>課題を見る <ArrowIcon /></strong></div></div></button>; })}</section>;
}

function CalendarView({ tasks, onOpenTask }: { tasks: CourseworkTask[]; onOpenTask: (task: CourseworkTask) => void }) {
  const [selectedDay, setSelectedDay] = useState(8);
  const days = Array.from({ length: 35 }, (_, index) => index - 4);
  const selectedTasks = tasks.filter((task) => Number(task.dueAt.slice(5, 7)) === 8 && Number(task.dueAt.slice(8, 10)) === selectedDay);
  const selectedEvents = calendarEvents.filter((event) => Number(event.startsAt.slice(5, 7)) === 8 && Number(event.startsAt.slice(8, 10)) === selectedDay);
  return <div className={styles.calendarLayout}><section className={styles.panel}><div className={styles.calendarHeader}><button aria-label="前月">‹</button><h2>2026年 8月</h2><button aria-label="翌月">›</button></div><div className={styles.calendarGrid}>{["日", "月", "火", "水", "木", "金", "土"].map((day) => <strong key={day}>{day}</strong>)}{days.map((day, index) => { const valid = day >= 1 && day <= 31; const dayTasks = valid ? tasks.filter((task) => Number(task.dueAt.slice(5, 7)) === 8 && Number(task.dueAt.slice(8, 10)) === day) : []; const dayEvents = valid ? calendarEvents.filter((event) => Number(event.startsAt.slice(8, 10)) === day) : []; return <button key={index} disabled={!valid} className={`${!valid ? styles.outsideDay : ""} ${day === 8 ? styles.today : ""} ${day === selectedDay ? styles.selectedDay : ""}`} onClick={() => valid && setSelectedDay(day)}><span>{valid ? day : day <= 0 ? 31 + day : day - 31}</span>{dayTasks.slice(0, 2).map((task) => { const course = courses.find((item) => item.id === task.courseId)!; return <small key={task.id} style={{ borderColor: course.color, background: course.softColor }}>{task.title}</small>; })}{dayEvents.slice(0, 1).map((event) => <small key={event.id} className={styles.eventChip}>{event.startsAt.slice(11)} {event.title}</small>)}</button>; })}</div></section><aside className={styles.dayPanel}><span className={styles.eyebrow}>AUGUST 2026</span><h2>8月{selectedDay}日の予定</h2>{selectedTasks.length === 0 && selectedEvents.length === 0 && <div className={styles.dayEmpty}><CalendarIcon /><p>予定はありません</p></div>}{selectedTasks.map((task) => { const course = courses.find((item) => item.id === task.courseId)!; return <button className={styles.dayItem} key={task.id} onClick={() => onOpenTask(task)}><span style={{ background: course.color }} /><div><small>課題・{task.dueAt.slice(11)}</small><strong>{task.title}</strong><p>クリックして提出画面へ</p></div><ArrowIcon /></button>; })}{selectedEvents.map((event) => { const course = courses.find((item) => item.id === event.courseId)!; return <div className={styles.dayItem} key={event.id}><span style={{ background: course.color }} /><div><small>授業・{event.startsAt.slice(11)}–{event.endsAt.slice(11)}</small><strong>{event.title}</strong><p>{event.location}</p></div></div>; })}</aside></div>;
}

function TeacherAssignmentForm({ draft, notice, onDraft, onSubmit }: { draft: TaskDraft; notice: string; onDraft: (draft: TaskDraft) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const course = courses.find((item) => item.id === draft.courseId)!;
  return <div className={styles.formLayout}><form className={`${styles.panel} ${styles.teacherForm}`} onSubmit={onSubmit}><div className={styles.formTitle}><span className={styles.eyebrow}>TEACHER VIEW</span><h2>新しい課題を作成</h2><p>公開すると、学生の課題一覧とカレンダーへすぐに反映されます。</p></div>{notice && <div className={styles.successNotice}><CheckIcon />{notice}</div>}<label>課題名<input required value={draft.title} onChange={(event) => onDraft({ ...draft, title: event.target.value })} placeholder="例：第7章 データ分析レポート" /></label><label>授業<select value={draft.courseId} onChange={(event) => onDraft({ ...draft, courseId: event.target.value })}>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className={styles.formRow}><label>提出期限<input type="datetime-local" required value={draft.dueAt} onChange={(event) => onDraft({ ...draft, dueAt: event.target.value })} /></label><label>優先度<select value={draft.priority} onChange={(event) => onDraft({ ...draft, priority: event.target.value as TaskDraft["priority"] })}><option value="high">高</option><option value="medium">中</option><option value="low">低</option></select></label></div><label>課題の説明<textarea rows={5} value={draft.note} onChange={(event) => onDraft({ ...draft, note: event.target.value })} placeholder="提出内容、注意事項、評価基準などを入力" /></label><div className={styles.publishActions}><span>公開先：履修中の学生 32名</span><button type="submit"><PlusIcon />課題を公開する</button></div></form><aside className={styles.previewCard}><span className={styles.eyebrow}>STUDENT PREVIEW</span><h3>学生からの見え方</h3><div className={styles.previewCourse} style={{ background: course.softColor, color: course.color }}>{course.shortName}</div><strong>{draft.title || "課題名がここに表示されます"}</strong><p>{course.name}</p><div><ClockIcon /><span>{draft.dueAt ? formatDueDate(draft.dueAt) : "提出期限を設定"}</span></div><small>{draft.note || "課題の説明がここに表示されます。"}</small></aside></div>;
}

function SubmissionView({ task, text, onText, onSubmit, onBack }: { task: CourseworkTask; text: string; onText: (text: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onBack: () => void }) {
  const course = courses.find((item) => item.id === task.courseId)!;
  return <div className={styles.submissionLayout}><section className={styles.assignmentDetail}><button className={styles.backLink} onClick={onBack}>‹ 課題一覧へ戻る</button><div className={styles.detailCourse}><span style={{ color: course.color, background: course.softColor }}>{course.shortName}</span><div><small>{course.name}</small><p>{course.schedule} ・ {course.room}</p></div></div><h2>{task.title}</h2><div className={styles.deadlineBox}><ClockIcon /><div><small>提出期限</small><strong>{formatDueDate(task.dueAt)}</strong></div><span className={getDaysUntil(task.dueAt) <= 2 ? styles.urgent : ""}>{dueLabel(task)}</span></div><h3>課題内容</h3><p className={styles.assignmentNote}>{task.note || "課題の指示に従って提出してください。"}</p></section><form className={styles.submissionForm} onSubmit={onSubmit}><span className={styles.eyebrow}>STUDENT VIEW</span><h2>提出内容</h2>{task.status === "submitted" && <div className={styles.successNotice}><CheckIcon />この課題は提出済みです。再提出すると内容が更新されます。</div>}<label>回答・コメント<textarea required rows={8} value={text} onChange={(event) => onText(event.target.value)} placeholder="回答や担当教員へのコメントを入力してください" /></label><label className={styles.fileDrop}><input type="file" /><PlusIcon /><strong>ファイルを追加</strong><span>PDF、Word、画像ファイル（最大10MB）</span></label><div className={styles.submitActions}><span>提出後も期限までは再提出できます</span><button type="submit"><CheckIcon />{task.status === "submitted" ? "再提出する" : "課題を提出する"}</button></div></form></div>;
}
