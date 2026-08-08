import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@/types/coursework";

export type RegistrationInput={email:string;password:string;name:string;role:UserRole};
export function validateRegistration(input:RegistrationInput){const errors:string[]=[];if(!/^\S+@\S+\.\S+$/.test(input.email))errors.push("有効なメールアドレスを入力してください。");if(input.password.length<10||!/[A-Za-z]/.test(input.password)||!/[0-9]/.test(input.password))errors.push("パスワードは英字と数字を含む10文字以上にしてください。");if(input.name.trim().length<2)errors.push("名前は2文字以上で入力してください。");if(!["student","teacher"].includes(input.role))errors.push("アカウント種別が不正です。");return errors;}
export function hashPassword(password:string){const salt=randomBytes(16).toString("hex");return`${salt}:${scryptSync(password,salt,64).toString("hex")}`;}
export function passwordMatches(password:string,encoded:string){const[salt,stored]=encoded.split(":");if(!salt||!stored)return false;const expected=Buffer.from(stored,"hex");const candidate=scryptSync(password,salt,64);return expected.length===candidate.length&&timingSafeEqual(candidate,expected);}
