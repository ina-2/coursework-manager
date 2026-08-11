"use client";

import { useState, type FormEvent } from "react";
import type { UserProfile } from "@/types/coursework";
import styles from "./admin-dashboard.module.css";

type Invitation={id:string;email:string;createdAt:string;expiresAt:string;usedAt?:string;revokedAt?:string;status:"available"|"used"|"expired"|"revoked";deliveryStatus?:"pending"|"sent"|"failed"|"bounced";providerMessageId?:string;isResend?:boolean};
const labels={available:"未使用",used:"使用済み",expired:"期限切れ",revoked:"失効済み"};
const deliveryLabels={pending:"送信待ち",sent:"送信済み",failed:"送信失敗",bounced:"バウンス"};

export function AdminDashboard({currentUser,initialInvitations}:{currentUser:UserProfile;initialInvitations:Invitation[]}){
  const[invitations,setInvitations]=useState<Invitation[]>(initialInvitations);const[email,setEmail]=useState("");const[message,setMessage]=useState("");const[pending,setPending]=useState(false);
  async function refresh(){const response=await fetch("/api/admin/teacher-invitations");if(response.ok){const body=await response.json() as {invitations:Invitation[]};setInvitations(body.invitations);}}
  async function issue(event:FormEvent<HTMLFormElement>){event.preventDefault();setPending(true);setMessage("");const response=await fetch("/api/admin/teacher-invitations",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email})});const body=await response.json() as {error?:string};if(response.ok){setMessage("教師招待メールを送信しました。平文トークンは管理者には表示されません。");setEmail("");await refresh();}else setMessage(body.error??"送信できませんでした。");setPending(false);}
  async function revoke(id:string){const response=await fetch(`/api/admin/teacher-invitations/${id}`,{method:"DELETE"});if(response.ok){setMessage("招待を失効しました。付与済みの教師権限は変更されません。");await refresh();}else setMessage("失効できませんでした。");}
  async function logout(){await fetch("/api/auth/logout",{method:"POST"});window.location.reload();}
  return <main className={styles.page}><header><div><span>CampusFlow</span><strong>学校管理</strong></div><div><span>{currentUser.name}</span><button onClick={logout}>ログアウト</button></div></header><section className={styles.hero}><p>ADMINISTRATION</p><h1>教師招待を管理</h1><span>未登録メールへ72時間・1回限りの登録リンクを送信します。パスワードと平文トークンは管理者に表示されません。</span></section><div className={styles.grid}><form className={styles.card} onSubmit={issue}><h2>教師招待メールを送信</h2><label>招待先メールアドレス<input type="email" required value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="teacher@school.example"/></label><button disabled={pending}>{pending?"送信中...":"72時間有効の招待メールを送信"}</button>{message&&<p>{message}</p>}</form><section className={styles.card}><h2>発行履歴</h2><div className={styles.list}>{invitations.map((invitation)=><article key={invitation.id}><div><strong>{invitation.email}</strong><span>期限 {new Date(invitation.expiresAt).toLocaleString("ja-JP",{timeZone:"Asia/Tokyo"})}</span>{invitation.deliveryStatus&&<span>{invitation.isResend?"再送・":""}{deliveryLabels[invitation.deliveryStatus]}{invitation.providerMessageId?`・ID ${invitation.providerMessageId}`:""}</span>}</div><b data-status={invitation.status}>{labels[invitation.status]}</b>{invitation.status==="available"&&<button onClick={()=>revoke(invitation.id)}>失効</button>}</article>)}{!invitations.length&&<p>招待はまだありません。</p>}</div></section></div></main>;
}
