const tokyoDateFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"});
const tokyoTimeFormatter=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",hour:"2-digit",minute:"2-digit",hour12:false});

export function calendarDay(value:string){return Number(tokyoDateFormatter.format(new Date(value)).slice(-2));}
export function calendarTime(value:string){return tokyoTimeFormatter.format(new Date(value));}
export function august2026At(day:number,time:string){return new Date(`2026-08-${String(day).padStart(2,"0")}T${time}:00+09:00`).toISOString();}
export function showsPersonalCalendarItems(scope:string){return scope==="all"||scope==="personal";}
