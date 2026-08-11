import { SCHOOL_TIME_ZONE, isSameTokyoDate, tokyoDateParts, tokyoDateTimeToIso, type CalendarDate } from "./date-time-service";

const tokyoTimeFormatter=new Intl.DateTimeFormat("ja-JP",{timeZone:SCHOOL_TIME_ZONE,hour:"2-digit",minute:"2-digit",hour12:false});

export function calendarDay(value:string){return tokyoDateParts(value).day;}
export function calendarTime(value:string){return tokyoTimeFormatter.format(new Date(value));}
export function calendarDateTimeAt(date:CalendarDate,time:string){return tokyoDateTimeToIso(date,time);}
export function occursOnCalendarDate(value:string,date:CalendarDate){return isSameTokyoDate(value,date);}
export function showsPersonalCalendarItems(scope:string){return scope==="all"||scope==="personal";}
