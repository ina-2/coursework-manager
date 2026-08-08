export const MAX_SUBMISSION_FILE_SIZE=5*1024*1024;
export const MAX_SUBMISSION_FILE_COUNT=10;
export const MAX_SUBMISSION_TOTAL_SIZE=25*1024*1024;
export function validateSubmission(text:string,fileSizes:number[]){if(!text.trim()&&!fileSizes.length)return"ANSWER_REQUIRED";if(fileSizes.length>MAX_SUBMISSION_FILE_COUNT)return"TOO_MANY_FILES";if(fileSizes.some((size)=>size>MAX_SUBMISSION_FILE_SIZE))return"FILE_TOO_LARGE";if(fileSizes.reduce((sum,size)=>sum+size,0)>MAX_SUBMISSION_TOTAL_SIZE)return"FILES_TOTAL_TOO_LARGE";return null;}
export function normalizeFilename(name:string){return name.replace(/[\r\n\0]/g,"_").slice(0,255)||"attachment";}
export function formatFileSize(bytes:number){return bytes<1024?`${bytes} B`:bytes<1024*1024?`${Math.round(bytes/1024)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`;}
