# Coursework Manager

## 概要

Coursework Manager は大学の授業・課題・提出状況を管理するためのアプリケーションです。

このプロジェクトは、一度作開発したアプリケーションを再現し、それを土台として機能追加や改善を行うことを目的としています。

---

## 開発目的
- Gitや開発自体に慣れる
- Next.js・TypeScriptを用いた開発を行う
- AIを活用した開発フローを身につける
- 保守しやすい設計を学ぶ

---

## 主な機能（予定）

- 授業管理
- 課題管理
- 提出状況管理
- 提出期限管理
- 検索・並び替え
- グループ活動での状況管理
- 予定の追加

---

## 使用技術

- Next.js
- React
- TypeScript
- Tailwind CSS
- App Router

---

## 開発環境

- VS Code
- Git
- GitHub
- GitHub Copilot
- AIを活用した開発

---

## 開発状況

- [x] Next.js環境構築
- [x] 基本画面作成
- [x] 課題一覧
- [x] 課題追加
- [x] 提出管理
- [x] 検索・絞り込み
- [x] ブラウザ内へのデータ保存
- [x] レスポンシブUI
- [x] 学生・教師アカウント切り替え
- [x] 教師限定の授業・課題作成
- [x] 課題の配点管理
- [x] ユーザーID・プロフィール
- [x] グループ活動・担当者別進捗管理
- [x] グループ予定のカレンダー絞り込み
- [x] メールアドレス・パスワードによるログイン
- [x] HTTP-only Cookieによるサーバーセッション
- [x] PostgreSQLによる複数ユーザー間の共有データ
- [x] SQLマイグレーション・SQLiteデータ移行
- [x] メールアドレスによる新規登録と自動ID発行
- [x] 知り合い・ID検索からの授業／グループ招待
- [x] 提出コメント・ファイルの保存と授業内共有
- [x] 学生・教師向けの提出一覧と権限付きダウンロード
- [x] アカウントアイコンから開くプロフィール・ログアウトメニュー
- [x] 教師用・学生用ダッシュボードのデータ構造と画面を完全分離
- [x] サーバー側の授業・課題・グループ権限チェック
- [x] 所属授業・グループに応じたデータ分離
- [ ] 機能改善

## デモアカウント

| 役割 | メールアドレス | パスワード |
| --- | --- | --- |
| 学生 | `student@example.com` | `Student123!` |
| 教師 | `teacher@example.com` | `Teacher123!` |

## 起動手順

1. `.env.example` を `.env.local` にコピーします。
2. `docker compose up -d postgres` でPostgreSQLを起動します。
3. `npm run db:setup` でマイグレーションとデモデータ投入を行います。
4. `npm run dev` でアプリを起動します。

既存SQLiteのデータを移す場合は、空のPostgreSQLへマイグレーションした後に `SQLITE_PATH=data/coursework.db npm run db:import:sqlite` を実行します。詳しくは `docs/database_migration.md` を参照してください。

## 複数ユーザー構成

- パスワードはscryptでハッシュ化して保存
- セッションIDはHTTP-only Cookieとデータベースで管理
- 学生は参加している授業・グループだけを取得
- 教師は自分が担当する授業だけを更新可能
- 画面の表示制御だけでなく、すべての更新APIで権限を再確認
- 教師APIは `assignments / managedGroups / students`、学生APIは `tasks / groups / users` を返し、学生用の進捗状態を教師画面へ混在させない

接続はコネクションプールを利用し、複数のアプリケーションサーバーから同じPostgreSQLを共有できます。更新が複数テーブルにまたがる処理はトランザクション内で行います。

---

## ドキュメント

詳細は docs フォルダを参照してください。

- specification.md
- architecture.md
- ai_rules.md
- development_log.md
- ideas.md
