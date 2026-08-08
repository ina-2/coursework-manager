export const MAX_SUBMISSION_FILE_SIZE=5*1024*1024;
export function validateSubmission(text:string,fileSize:number){if(!text.trim()&&fileSize===0)return"ANSWER_REQUIRED";if(fileSize>MAX_SUBMISSION_FILE_SIZE)return"FILE_TOO_LARGE";return null;}
export function normalizeFilename(name:string){return name.replace(/[\r\n\0]/g,"_").slice(0,255)||"attachment";}
export function formatFileSize(bytes:number){return bytes<1024?`${bytes} B`:bytes<1024*1024?`${Math.round(bytes/1024)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`;}
