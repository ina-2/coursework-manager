# PostgreSQL移行・DBマイグレーション

## 構成

- `migrations/`: 連番のSQL。適用済みファイル名は `schema_migrations` に保存されます。
- `scripts/migrate.mjs`: 未適用SQLを名前順に、1ファイル1トランザクションで適用します。
- `scripts/seed.mjs`: 空DBにデモユーザー、授業、課題、グループを投入します。
- `scripts/import-sqlite.mjs`: request_003までのSQLiteデータをPostgreSQLへコピーします。

`0003_submission_files.sql` は提出ファイル本体・ファイル名・Content-Type・サイズを保存する `submission_files` を追加します。ファイルは提出レコードを削除すると連動して削除され、1ファイル5MBを上限とします。

`0004_group_ownership.sql` は `study_groups.created_by` を追加します。既存グループは参加学生を作成者として補完し、教師画面へ学生作成グループが混在しないようにします。

`0005_submission_reviews.sql` は提出へ `reviewed_at` と `reviewed_by` を追加します。課題側に保存されていた既定の獲得点を廃止し、既存の採点済み提出は課題作成者によるレビュー済みデータとして引き継ぎます。以後、課題には満点だけを保存し、獲得点は学生ごとの提出へ保存します。

`0006_calendar_events.sql` はユーザーごとの個人予定を保存する `calendar_events` を追加します。開始日時より終了日時が後であることをDB制約でも保証し、ユーザーと開始日時の複合インデックスを作成します。

## 新規環境

```bash
cp .env.example .env.local
docker compose up -d postgres
npm run db:setup
npm run dev
```

本番環境では `DATABASE_URL` をPostgreSQL提供元の接続文字列に設定し、アプリのデプロイ前に `npm run db:migrate` を一度実行します。seedは開発用なので本番では実行しません。

## SQLiteから移行

1. 移行先PostgreSQLのバックアップを取得します。
2. `npm run db:migrate` でテーブルを作ります。
3. 空の移行先に対して次を実行します。

```bash
SQLITE_PATH=data/coursework.db npm run db:import:sqlite
```

コピーは外部キー順に行い、既存の主キーは上書きしません。移行後はユーザー数・授業数・課題数と、学生／教師ログインを確認してください。安全のためSQLite原本は検証完了まで保存します。

## 新しい変更の追加

既存SQLは書き換えず、`0003_description.sql` のような新しいファイルを追加します。DDLと必要なデータ補正を同じファイルに記述し、開発環境で `npm run db:migrate` を複数回実行しても二重適用されないことを確認します。
