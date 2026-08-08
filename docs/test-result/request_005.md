# request_005 テスト結果

実施日: 2026-08-08

## 自動テスト

- `npm run test:run`: 成功（5ファイル、16テスト）
- `npm run lint`: 成功
- `npx tsc --noEmit`: 成功
- `DATABASE_URL=postgresql://coursework:coursework@localhost:5432/coursework npx next build --webpack`: 成功
- `git diff --check`: 成功

## PostgreSQL実接続

- Docker Desktop 29.1.3でPostgreSQLコンテナを起動
- `0001`、`0002` に続いて `0003_submission_files.sql` が適用されることを確認
- `0004_group_ownership.sql` を適用し、既存の学生グループに作成者が補完されることを確認
- 学生デモアカウントからコメントとMarkdownファイルを提出
- 学生向けbootstrapにファイル名・コメントが含まれることを確認
- 担当教師向けbootstrapに同じ提出情報が含まれることを確認
- 担当教師が権限付きダウンロードAPIからファイルを取得できることを確認（HTTP 200、995 bytes）

## 入力・権限テスト

- コメントとファイルが両方空の提出を拒否
- ファイルだけの提出を許可
- 5MBを超えるファイルを拒否
- 改行・NULL文字を含むファイル名を正規化
- ファイル取得時に授業の教師・履修者を再認可

## 教師・学生データ分離

- 教師レスポンスが `assignments / managedGroups / students` を返し、`tasks / groups / users` を含まないことを確認
- 学生レスポンスが `tasks / groups / users` を返し、教師管理用キーを含まないことを確認
- 教師課題が学生用の未提出状態ではなく、課題別の提出人数を持つことを確認
- 教師画面に「管理ホーム・公開課題・担当授業・提出状況・管理グループ」が表示されることをブラウザで確認
- 教師の管理グループ画面に学生作成の「UI改善チーム」「データ分析ラボ」が表示されないことを確認
