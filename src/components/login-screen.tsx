"use client";

/* eslint-disable react-hooks/rules-of-hooks -- useDemo only fills demo credentials; it is not a React hook. */

import { useState, type FormEvent } from "react";
import styles from "./login-screen.module.css";

export function LoginScreen() {
  const [email,setEmail]=useState("student@example.com"); const [password,setPassword]=useState("Student123!"); const [error,setError]=useState(""); const [pending,setPending]=useState(false);
  async function login(event:FormEvent<HTMLFormElement>){event.preventDefault();setPending(true);setError("");const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const body=await response.json() as {error?:string};if(!response.ok){setError(body.error??"ログインできませんでした。");setPending(false);return;}window.location.reload();}
  function useDemo(role:"student"|"teacher"){if(role==="student"){setEmail("student@example.com");setPassword("Student123!");}else{setEmail("teacher@example.com");setPassword("Teacher123!");}}
  return <main className={styles.page}><section className={styles.intro}><div className={styles.brand}><span><i/></span>Campus<strong>Flow</strong></div><div><span className={styles.kicker}>SHARED COURSEWORK SPACE</span><h1>授業も、課題も、<br/>チームの進捗もひとつに。</h1><p>あなたのアカウントでログインすると、参加している授業とグループだけが表示されます。</p></div><div className={styles.features}><span>01 <strong>ユーザー別の安全なデータ</strong></span><span>02 <strong>リアルタイムに共有される課題</strong></span><span>03 <strong>教師と学生の権限分離</strong></span></div></section><section className={styles.login}><form onSubmit={login}><span className={styles.kicker}>WELCOME BACK</span><h2>ログイン</h2><p>CampusFlowを続けるにはログインしてください。</p>{error&&<div className={styles.error}>{error}</div>}<label>メールアドレス<input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)}/></label><label>パスワード<input type="password" required value={password} onChange={(e)=>setPassword(e.target.value)}/></label><button type="submit" disabled={pending}>{pending?"確認中...":"ログインする"}</button><div className={styles.demo}><span>デモアカウント</span><button type="button" onClick={()=>useDemo("student")}>学生として入力</button><button type="button" onClick={()=>useDemo("teacher")}>教師として入力</button></div></form></section></main>;
}
