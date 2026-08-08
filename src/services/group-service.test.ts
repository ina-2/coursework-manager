import { describe,expect,it } from "vitest";
import { averageProgress,tasksForCalendar } from "./group-service";
import type { GroupTask } from "@/types/coursework";
const task:GroupTask={id:"t",groupId:"g",title:"共同課題",dueAt:"2026-08-20T18:00",assigneeIds:["u1","u2"],progressByUserId:{u1:20,u2:71}};
describe("group service",()=>{it("rounds average progress",()=>expect(averageProgress(task)).toBe(46));it("shows only own assigned tasks in all scope",()=>expect(tasksForCalendar([task],"all","u2")).toEqual([task]));it("filters a selected group independently of assignment",()=>expect(tasksForCalendar([task],"g","outside")).toEqual([task]));});
