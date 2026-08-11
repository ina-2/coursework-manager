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
- [x] 提出コメント・ファイルを提出者本人と担当教師だけに公開
- [x] 本人用の提出表示・教師用の提出一覧と権限付きダウンロード
- [x] アカウントアイコンから開くプロフィール・ログアウトメニュー
- [x] 学校管理者だけが発行できる72時間・1回限りの教師招待
- [x] メール招待を使った新規教師登録（既存学生の教師昇格は禁止）
- [x] 教師用・学生用ダッシュボードのデータ構造と画面を完全分離
- [x] サーバー側の授業・課題・グループ権限チェック
- [x] 所属授業・グループに応じたデータ分離
- [x] 課題作成時の満点設定と、学生ごとの提出レビュー・採点
- [x] 採点結果を本人と担当教師だけに公開
- [x] 複数ファイル提出と、名前・サイズ付きのファイル閲覧
- [x] 開始・終了時刻付きの個人予定追加とカレンダー絞り込み
- [ ] 機能改善

## デモアカウント（開発環境のみ）

| 役割 | メールアドレス | パスワード |
| --- | --- | --- |
| 学生 | `student@example.com` | `Student123!` |
| 教師 | `teacher@example.com` | `Teacher123!` |
| 学校管理者 | `admin@example.com` | `Admin123!` |

## 起動手順

1. `.env.example` を `.env.local` にコピーします。
2. `docker compose up -d postgres` でPostgreSQLを起動します。
3. `npm run db:setup` でマイグレーションだけを行います。この処理は既知の認証情報を作成しません。
4. 初期管理者が必要な環境では、`.env.local` 等の安全な方法で `BOOTSTRAP_ADMIN_EMAIL`、`BOOTSTRAP_ADMIN_PASSWORD`、`BOOTSTRAP_ADMIN_NAME` を設定し、`npm run db:bootstrap-admin` を1回だけ実行します。
5. `npm run dev` でアプリを起動します。

公開されているデモアカウントをローカル開発用に投入する場合だけ、`NODE_ENV=development ALLOW_DEMO_SEED=true npm run db:seed:demo` を実行します。デモ投入は明示許可がない場合と `NODE_ENV=production` の場合に拒否されます。本番環境では使用しないでください。

既存SQLiteのデータを移す場合は、空のPostgreSQLへマイグレーションした後に `SQLITE_PATH=data/coursework.db npm run db:import:sqlite` を実行します。詳しくは `docs/database_migration.md` を参照してください。

## 複数ユーザー構成

- パスワードはscryptでハッシュ化して保存
- セッションIDはHTTP-only Cookieとデータベースで管理
- 学生は参加している授業・グループだけを取得
- 教師は自分が担当する授業だけを更新可能
- 画面の表示制御だけでなく、すべての更新APIで権限を再確認
- 公開登録で作成できるのは学生だけ。教師は学校管理者が未登録メールへ発行した招待から専用画面で新規登録
- 教師招待は学校管理者だけが発行・再発行・失効でき、平文トークンと完全URLは管理API・管理画面へ返さない
- 招待は72時間・1回限りで、DBにはトークンのハッシュだけを保存。使用と権限付与は同じトランザクションで実行
- 招待URLは `APP_BASE_URL` だけから生成し、メール送信失敗時は招待を失効して成功扱いにしない
- 招待ページはトークンをHttpOnly Cookieへ移してURLから除去し、GETだけでは招待を消費しない
- 管理者は教師のパスワードを設定・閲覧せず、既存学生を教師へ上書き昇格しない
- 招待の発行・再発行・使用・失効・失敗は、秘密情報を含めず監査ログへ記録
- 教師APIは `assignments / managedGroups / students`、学生APIは `tasks / groups / users` を返し、学生用の進捗状態を教師画面へ混在させない
- 課題には満点だけを設定し、教師が各提出へ点数を付けた時点をレビュー完了として記録
- 採点結果は担当教師と提出した本人だけが閲覧可能。再提出時は未採点へ戻る
- 提出本文・提出日時・添付ファイルは提出した本人と、`courses.teacher_id` で特定される担当教師だけが閲覧可能
- 提出ファイルは1件5MB、最大10件、合計25MBまで。新しい添付を選んだ再提出では添付一式を置き換える
- 個人予定はアカウント単位で保存し、グループ限定表示では対象グループの課題だけを表示

接続はコネクションプールを利用し、複数のアプリケーションサーバーから同じPostgreSQLを共有できます。更新が複数テーブルにまたがる処理はトランザクション内で行います。

## 検証

- `npm run verify:fast`: ESLintと単体テストを順番に実行
- `npm run verify:integration:docker`: 一時的な `coursework_test` DBとアプリサーバーを起動し、結合テスト後に両方を終了
- `DATABASE_URL=<検証用PostgreSQL URL> npm run verify:build`: Webpackによる本番ビルド

結合テストは通常の `DATABASE_URL` を受け付けません。`TEST_DATABASE_URL` のDB名が `_test` で終わり、DBにtest-onlyマーカーが設定されている場合だけ実行します。Dockerを使わない場合は、テスト専用DBに限り `npm run db:test:mark` を初回に実行してください。GitHub Actionsでも高速検証、結合検証、本番ビルドを実行します。

教師招待メールの本番導入では、トランザクションメールサービスの選定と送信アダプター実装が別途必要です。現在の偽送信先は自動テスト専用で、本番では拒否されます。必要な環境変数、SPF・DKIM・DMARC、ログやバウンスの運用は `docs/email-delivery-setup.md` を参照してください。

---

## ドキュメント

詳細は docs フォルダを参照してください。

- specification.md
- architecture.md
- ai_rules.md
- development_log.md
- ideas.md
- email-delivery-setup.md
