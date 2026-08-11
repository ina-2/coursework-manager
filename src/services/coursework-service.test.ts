import { describe,expect,it } from "vitest";
import { filterTasks,formatDeadlineLabel,getDaysUntil,parseTaskDate,sortByDueDate } from "./coursework-service";
import type { Course,CourseworkTask } from "@/types/coursework";

const course:Course={id:"c1",name:"情報演習",shortName:"IT",color:"#000",softColor:"#fff",room:"A",schedule:"月",memberIds:[]};
const task=(id:string,dueAt:string,status:CourseworkTask["status"]="todo"):CourseworkTask=>({id,title:id,courseId:"c1",dueAt,maxScore:100,status,createdAt:"2026-08-01T00:00:00Z"});
describe("coursework service",()=>{
  it("interprets timezone-less form values as JST",()=>expect(parseTaskDate("2026-08-08T12:30").toISOString()).toBe("2026-08-08T03:30:00.000Z"));
  it("sorts without mutating source",()=>{const source=[task("late","2026-08-10T00:00"),task("early","2026-08-09T00:00")];expect(sortByDueDate(source).map((item)=>item.id)).toEqual(["early","late"]);expect(source[0].id).toBe("late");});
  it("filters by course name and status",()=>expect(filterTasks([task("課題","2026-08-09T00:00","submitted")],[course],"情報","all","submitted")).toHaveLength(1));
  it("DATE-001 uses Tokyo calendar boundaries for remaining days",()=>{
    const now=new Date("2026-08-10T23:30:00+09:00");
    expect(getDaysUntil("2026-08-11T00:15:00+09:00",now)).toBe(1);
    expect(formatDeadlineLabel("2026-08-11T00:15:00+09:00",now)).toBe("明日締切");
  });

  it("AC-DATE-001 labels today, tomorrow, and later deadlines",()=>{
    const now=new Date("2026-08-10T10:00:00+09:00");
    expect(formatDeadlineLabel("2026-08-10T23:59:00+09:00",now)).toBe("今日締切");
    expect(formatDeadlineLabel("2026-08-11T09:00:00+09:00",now)).toBe("明日締切");
    expect(formatDeadlineLabel("2026-08-15T09:00:00+09:00",now)).toBe("あと5日");
  });

  it("AC-DATE-001 changes to expired immediately after the deadline",()=>{
    const due="2026-08-10T10:00:00+09:00";
    expect(formatDeadlineLabel(due,new Date("2026-08-10T09:59:59+09:00"))).toBe("今日締切");
    expect(formatDeadlineLabel(due,new Date("2026-08-10T10:00:01+09:00"))).toBe("期限切れ");
    expect(formatDeadlineLabel(due,new Date("2026-08-11T10:00:01+09:00"))).toBe("1日超過");
  });
});
