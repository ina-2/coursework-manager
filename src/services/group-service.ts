import type { GroupTask } from "@/types/coursework";

export function createGroupTask(input: Omit<GroupTask, "id" | "progressByUserId">): GroupTask {
  return {
    ...input,
    id: crypto.randomUUID(),
    progressByUserId: Object.fromEntries(input.assigneeIds.map((id) => [id, 0])),
  };
}

export function averageProgress(task: GroupTask) {
  if (!task.assigneeIds.length) return 0;
  const total = task.assigneeIds.reduce((sum, id) => sum + (task.progressByUserId[id] ?? 0), 0);
  return Math.round(total / task.assigneeIds.length);
}

export function tasksForCalendar(tasks: GroupTask[], scope: "all" | "personal" | string, userId: string) {
  if (scope === "personal") return [];
  if (scope === "all") return tasks.filter((task) => task.assigneeIds.includes(userId));
  return tasks.filter((task) => task.groupId === scope);
}
