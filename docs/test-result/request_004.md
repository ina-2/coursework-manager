# request_004 テスト結果

実施日: 2026-08-08

## 自動テスト

- `npm run test:run`: 成功（4ファイル、11テスト）
- `npm run lint`: 成功（警告・エラーなし）
- `npx tsc --noEmit`: 成功
- `DATABASE_URL=postgresql://coursework:coursework@localhost:5432/coursework npx next build --webpack`: 成功（全16ルートを生成）
- `git diff --check`: 成功

## 確認範囲

- 登録入力のメール、名前、パスワード要件
- scryptハッシュのsalt分離、正しい／誤ったパスワードの照合
- 課題の日付解釈、並び順、検索、ステータス絞り込み
- グループ進捗平均とカレンダー表示範囲
- SQLマイグレーションの順序と主要11テーブルの定義
- TypeScriptによる全API・画面・PostgreSQLデータアクセス層の型検査

## PostgreSQL実接続

Dockerデーモンが停止していたため、この環境ではコンテナへの実適用だけ未実施です。`docker compose up -d postgres` の後に `npm run db:setup` を実行すれば、`0001`、`0002` の適用とデモデータ投入を確認できます。マイグレーションファイル自体の構造は自動テストで検証済みです。

なお、標準のTurbopackビルドは実行環境が内部ポート作成を許可しないため失敗しました。Webpackビルドではコンパイル、型検査、ページ生成まで完了しています。
