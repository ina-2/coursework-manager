# 設計方針

## 基本方針

画面とロジックを分離する。

UIを書き換えても処理への影響を最小限にする。

---

## ディレクトリ構成

app/

components/

models/

services/

repositories/

types/

utils/

---

## 各ディレクトリ

### app

画面

### components

共通UI

### models

データ構造

### services

業務ロジック

### repositories

保存・読込

### utils

共通処理

### types

型定義

---

## 保守性

処理は責務ごとに分割し、小さく保守しやすい構成を目指す。

---

## 複数ユーザー対応

### 認証

- `src/server/auth.ts` がログイン、セッション作成、現在ユーザーの特定を担当する
- パスワードの平文保存は禁止し、scryptによるハッシュを保存する
- セッションCookieはHTTP-only、SameSite=Laxとする

### データアクセス

- `src/server/data-access.ts` をサーバー専用のData Access Layerとする
- 画面から送信されたroleやuserIdを権限判定に使用しない
- セッションから取得したユーザーを基準に、授業・課題・グループへのアクセスを判定する
- クライアントには表示に必要なDTOだけを返す

### データベース

- PostgreSQLを共有データベースとして使用し、接続はプールで再利用する
- `courses.teacher_id` で授業の所有教師を特定する
- `course_members` と `group_members` でユーザーごとの閲覧範囲を決定する
- 課題本体と学生ごとの提出情報は `tasks` / `submissions` に分離する
- `migrations/` の連番SQLと `schema_migrations` で変更履歴を管理する
- 複数テーブル更新は同じ接続上のトランザクションで行う

### API

- Route Handlerは入力検証後にData Access Layerを呼び出す
- 更新処理では表示上の権限に頼らず、サーバー側で必ず再認可する
