# AGENTS.md — Codex など、Claude 以外のコーディングエージェント向けの入口

このリポジトリは **BizOrch for Engineering Service**（SES 事業者向けの BtoB SaaS。仮称 SES Platform）です。
**Claude Code、Codex を含む全エージェントの共通ハードルールは [`CLAUDE.md`](./CLAUDE.md) §3 に集約しています。** 本ファイルは読み始める順序と、担当・運用の実務を案内します。

## 0. 作業を始める前に必ず読む（この順で）
1. `CLAUDE.md` —— 仕様とハードルール（何を作るか・何をしてはいけないか）
2. `HANDOFF.md` —— いま何が未完か・何が壊れているか・知らないと詰まる罠
3. `UI_GUIDELINES.md` —— 画面を 1 つでも触るなら必読（外れた実装は CI が落とす）

AWS開発・配備・別端末への引き継ぎでは、続けて [`docs/AWS-AGENT-RUNBOOK.md`](docs/AWS-AGENT-RUNBOOK.md) と [`docs/DEPLOY-AWS.md`](docs/DEPLOY-AWS.md) を読む。アプリは原則AWS開発環境で起動し、構築途中の項目を利用可能と扱わない。

## 1. 共通ルール

全エージェントに [`CLAUDE.md` §3](./CLAUDE.md#3-ハードルール) が適用されます。機能単位の変更では、同じ PR で対象の設計資料を照合する規則（§3.8）も確認してください。画面の具体的な規約は [`UI_GUIDELINES.md`](./UI_GUIDELINES.md)、判断の承認と仕様変更は `CLAUDE.md` §8.6・§8.7 を参照します。

## 2. 担当（レーン）と、ぶつからないための作法
- **チャット（S-031）は紺野の担当**（`.github/CODEOWNERS`）。対象: `apps/web/app/(main)/chat/`・`apps/web/app/api/(main)/threads/`・`apps/web/lib/chat/`・`docs/chat-lane/`。
- それ以外（案件・人材・提案・管理画面・共通部品・DB 全体など）は宮田が主に担当。エンジニア情報まわりは折笠も触る。
- **依頼された範囲の外のファイルは触らない**。触る必要が出たら、PR 本文にその理由を書く。
- 同じファイルを別の人（Claude を含む）が並行して触っていることがある。**作業の前に `git fetch` して最新の `origin/main` から切る**。

### 2.1 チャット（S-031）での Claude と Codex の分担（2026-10-26、紺野が決定）
| | Claude | Codex |
|---|---|---|
| 作るもの | DB・API・権限・情報の境界に関わる機能 | **チャットの画面だけ**の更新（見た目・並べ方・スマホの使い勝手・文言）。依頼 1 件 = PR 1 本 |
| レビュー | Codex の PR を見る（境界を崩していないか） | **Claude の PR を見る**（`gh pr review <番号> --comment` で日本語のコメントを残す。承認・差し戻しの判定は人間がするので `--approve` / `--request-changes` は使わない） |
| 触らない | — | DB・migration・`apps/web/app/api/`・`apps/web/lib/chat/` の読み書きと権限・`CLAUDE.md` |
| マージ | 紺野が決める | 紺野が決める |

- Codex のレビューで見る観点（この順）: ① 情報の境界（他社の発言・人・案件・件数・存在が見えないか、分離キーをリクエストから受けていないか、権限の無い人に操作を出していないか）② 画面規約 ③ スマホ（隠していないか・44px 以上か）④ テスト（描画・分離・凍結）⑤ 読みやすさ・重複・不要物。指摘ごとに「どこ（ファイル:行）・何が問題か・どう直すか・重さ（必ず直す／直したほうがよい／好み）」を書く。
- データや API が要ると分かったら、Codex は作らずに PR 本文に「Claude に頼みたいこと」と書く。
- 同じファイル（特に `apps/web/app/(main)/chat/chat-conversation.tsx`）を同時に触らない。どちらが触るかは紺野が割り振る。
- やり取りは **PR と Issue のコメント**で行う（人間とほかの Collaborator にも見えるように）。

## 3. Git と PR

全エージェント共通の手順は [`CLAUDE.md` §3.7](./CLAUDE.md#37-開発環境への反映) を参照してください。

## 4. 環境とコマンド（罠つき）
- pnpm workspaces のモノレポ。Node と pnpm が PATH に無い開発機がある（`npx -y pnpm@10.12.1 ...` で代用できる）。
- `packages/i18n` / `packages/ui` / `packages/config` / `packages/db` を変えたら、**その package を作り直してから** `apps/web` を型チェックする（`npx tsc -p tsconfig.json`）。Prisma のスキーマを変えたら `packages/db` で `npx prisma generate`。
- 型チェック: `cd apps/web && npx tsc --noEmit -p .`（テストのコードは `npx tsc --noEmit -p ../../tsconfig.tests.json`）
- lint: `cd apps/web && npx eslint <変えたファイル>`
- ユニット・描画・静的テスト: `npx vitest run <対象>`（`tests/static` は画面規約の機械検査。**必ず回す**）
- 分離テスト（Testcontainers で使い捨ての PostgreSQL を立てる。Docker が要る）: `npx vitest run -c vitest.isolation.config.ts <ファイル>`
- E2E: `tests/e2e/`（Playwright。CI で回る）
- ビルド: **`NODE_ENV` を外して** `env -u NODE_ENV pnpm --filter @ses/web run build`（付いていると落ちる）
- `tests/static/sidebar-form-css-order.test.ts` はビルド済みの出力が要る。ビルドしていない手元では落ちるのが正常。
- DB の migration で**既存の行を書き換える**ときは、HANDOFF §3 の手順（FORCE RLS の一時解除と残存 0 件の検査）に従う。デモが落ちた実例がある。
- 値の集合（CHECK 制約）を変えたら `tests/static/schema-enum-drift.test.ts` の照合も足す。使わなくなった値を消すときは `tests/isolation` も grep する。

## 5. 画面の規約

全エージェント共通の画面・文言の規約は [`UI_GUIDELINES.md`](./UI_GUIDELINES.md) を参照してください。

## 6. デモ環境
- https://web-production-9a8f44.up.railway.app （`APP_ENV=demo`、外部 API は全部モック、データは全部架空）
- **マージしても自動では反映されない**。反映は人間が `railway up` で行う（HANDOFF §2.3）。エージェントはデモに反映しない・デモの DB を直接触らない。
- デモのログイン用アカウントは `docs/DEV-ACCOUNTS.md`。

## 7. 終わったときの報告
- PR の URL
- 何を変えたか（平易に）
- 確かめたこと／確かめていないこと（回したテストの種類と件数。回せなかったものは理由）
- 人間に確認してほしいこと
