<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## プロジェクト固有の作業規則

### 作業前

- 変更対象に関係する `docs/added-rules/` の文書を作業前に読む。複数領域にまたがる場合、または関連文書を特定できない場合は5文書すべてを読む。
- 仕様の欠落・矛盾・数値未決がある場合は、コードで推測して確定しない。`要決定` の未決事項として報告し、既存データを壊さない範囲だけを進める。
- 既存の未コミット変更は利用者の作業として扱い、明示的な指示なしに上書き・取り消し・ステージングしない。

### 仕様と安全性

- 動作を変更するときは、対応する識別番号付き受け入れ条件と自動テストを同じ変更に含める。
- 権限を変更するときは、少なくとも本人、同じ対象へアクセスする別の学生、担当教師、担当外教師、未ログイン利用者をUIとAPIの該当経路で検証する。添付がある場合は添付URLの直接指定も検証する。
- 固定日付やデモ用データを本番処理へ入れない。日時は現在時刻と定義済みタイムゾーンから計算し、テストデータはテスト専用DBで作成・削除する。
- 公開済みデータ、提出物、採点結果を通常操作で物理削除しない。仕様で承認されたアーカイブ、論理削除、保持期間経過後の管理処理を優先する。

### 完了前の共通検証

- 高速検証: `npm run verify:fast`
- 結合検証（Dockerのテスト専用DBを自動起動・停止）: `npm run verify:integration:docker`
- 本番ビルド: `DATABASE_URL=<検証用PostgreSQL URL> npm run verify:build`
- Dockerを使わず既存のテスト専用DBを使う場合は、初回だけ `TEST_DATABASE_URL=<末尾が _test のDB URL> npm run db:test:mark` で専用DBを明示し、その後 `TEST_DATABASE_URL=<同じURL> npm run verify:integration` を使用する。テスト専用と確認できないDBで結合テストを実行しない。
