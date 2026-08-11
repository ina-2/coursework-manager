import { describe,expect,it } from "vitest";
import { hashPassword,passwordMatches,validateRegistration,validateTeacherRegistration } from "./auth-service";

describe("auth service",()=>{
  it("accepts a valid registration",()=>expect(validateRegistration({email:"new@example.com",password:"Secure12345",name:"山田 太郎",role:"student"})).toEqual([]));
  it("rejects malformed input",()=>expect(validateRegistration({email:"bad",password:"short",name:"A",role:"student"})).toHaveLength(3));
  it("rejects teacher role through public registration",()=>expect(validateRegistration({email:"teacher@example.com",password:"Secure12345",name:"招待 教師",role:"teacher"} as never)).toContain("公開登録で作成できるのは学生アカウントだけです。"));
  it("requires a token for teacher registration",()=>expect(validateTeacherRegistration({email:"teacher@example.com",password:"Secure12345",name:"招待 教師",invitationToken:""})).toContain("教師招待を確認できませんでした。"));
  it("hashes with a unique salt and verifies safely",()=>{const first=hashPassword("Secure12345");const second=hashPassword("Secure12345");expect(first).not.toBe(second);expect(passwordMatches("Secure12345",first)).toBe(true);expect(passwordMatches("wrong",first)).toBe(false);expect(passwordMatches("x","broken")).toBe(false);});
});
