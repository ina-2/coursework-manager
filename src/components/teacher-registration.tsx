"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./teacher-registration.module.css";

export function TeacherRegistration() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const response = await fetch("/api/auth/teacher-registration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const body = await response.json() as { error?: string };
    if (!response.ok) {
      setMessage(body.error ?? "教師招待を確認できませんでした。");
      setPending(false);
      return;
    }
    router.push("/");
    router.refresh();
  }
  return <main className={styles.page}><form onSubmit={submit}><p>TEACHER INVITATION</p><h1>教師アカウントを作成</h1><span>学校管理者から招待された未登録メールアドレスを使用します。パスワードはご自身だけが設定し、管理者には共有されません。</span>{message&&<div>{message}</div>}<label>名前<input required minLength={2} value={name} onChange={(event)=>setName(event.target.value)} autoComplete="name"/></label><label>招待先メールアドレス<input type="email" required value={email} onChange={(event)=>setEmail(event.target.value)} autoComplete="email"/></label><label>新しいパスワード<input type="password" required minLength={10} value={password} onChange={(event)=>setPassword(event.target.value)} autoComplete="new-password"/><small>英字と数字を含む10文字以上</small></label><button disabled={pending}>{pending?"登録中...":"教師アカウントを作成"}</button><Link href="/">ログイン画面へ戻る</Link></form></main>;
}
