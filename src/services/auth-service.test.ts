import { describe,expect,it } from "vitest";
import { hashPassword,passwordMatches,validateRegistration } from "./auth-service";

describe("auth service",()=>{
  it("accepts a valid registration",()=>expect(validateRegistration({email:"new@example.com",password:"Secure12345",name:"山田 太郎",role:"student"})).toEqual([]));
  it("rejects malformed input",()=>expect(validateRegistration({email:"bad",password:"short",name:"A",role:"student"})).toHaveLength(3));
  it("hashes with a unique salt and verifies safely",()=>{const first=hashPassword("Secure12345");const second=hashPassword("Secure12345");expect(first).not.toBe(second);expect(passwordMatches("Secure12345",first)).toBe(true);expect(passwordMatches("wrong",first)).toBe(false);expect(passwordMatches("x","broken")).toBe(false);});
});
