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
- dashboard DTOは `kind` を判別子とする教師用・学生用のUnion型に分け、教師用レスポンスへ学生用の `tasks`・`groups`・`users` を含めない

### データベース

- PostgreSQLを共有データベースとして使用し、接続はプールで再利用する
- `courses.teacher_id` で授業の所有教師を特定する
- `course_members` と `group_members` でユーザーごとの閲覧範囲を決定する
- `study_groups.created_by` でグループ作成者を保持し、教師画面には教師自身が作成した管理グループだけを表示する
- 課題本体と学生ごとの提出情報は `tasks` / `submissions` に分離する
- 課題の満点は `tasks.max_score`、学生ごとの獲得点は `submissions.score` に保存する
- `submissions.reviewed_at` と `reviewed_by` でレビュー完了日時・担当教師を記録し、再提出時は点数とレビュー状態を解除する
- 提出一覧を学生へ返す場合、他の学生の `score` とレビュー状態はDTOから除外する
- 提出ファイルは `submission_files` に1件最大5MBの `bytea` として複数保存し、提出コメントと同じ外部キーで管理する。APIでは最大10件・合計25MBも検証する
- ファイルのダウンロード時も、担当教師または同じ授業の履修者であることをサーバー側で再検証する
- 個人予定は `calendar_events` にユーザーID、開始・終了日時、場所を保存し、本人のdashboard DTOだけへ返す
- `migrations/` の連番SQLと `schema_migrations` で変更履歴を管理する
- 複数テーブル更新は同じ接続上のトランザクションで行う

### API

- Route Handlerは入力検証後にData Access Layerを呼び出す
- 更新処理では表示上の権限に頼らず、サーバー側で必ず再認可する
