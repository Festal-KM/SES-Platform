// tests/static/admin-no-content-reach.test.ts
// 🔴 `F-058 AC-2` / `BR-40` / `CLAUDE.md` §10.5: **管理平面に、`targetId` から本文・氏名・経歴を引く経路が無い**
//    ことを構造で固定する（T-11-03。`docs/05` §5.7 `A-006`「ID から本文を引く API を作らない」）。
//
// なぜ静的テストか: 「作らない」は書かれていないことの検査であり、型でもユニットテストでも表に出ない。
// DB 権限（`app_platform` に非開示列の GRANT が無いこと）は `tests/isolation/platform-plane.test.ts` ⑥ が
// 実証するが、それは「読もうとしたら失敗する」段である。ここでは**もう 1 段外側**、「読もうとするコードが
// 管理平面に存在しない」ことを走査で固定する。**誰かが作った瞬間に落ちる**。
//
// 走査対象（管理平面の全層）:
//   - `apps/web/app/api/admin/**`（Route Handler）/ `apps/web/app/admin/**`（画面）
//   - `packages/db/src/platform/**`（専用クエリ）/ `packages/db/src/serializers/platform/**`（シリアライザ）
//
// 検査:
//   ① 内容を持つモデル（`engineer` / `skillSheet` / `message` / `proposal` / `user` ほか）の Prisma デリゲートに対し、
//      **行を読む呼び出し**（`find*`）が無い。件数・集計（`count` / `groupBy` / `aggregate`）だけを許す
//      （`A-002` / `A-003` の件数列がこれに当たる）。`include:` は使わない（関連の全列を引く）。
//   ② 非開示列（`docs/05` §5.5 の表）を `select` するキーが無い（`displayName: true` / `body: true` ほか）。
//   ③ `apps/web/app/api/admin/**` に、内容エンティティの URL（`/api/admin/engineers` ほか）と
//      **監査ログの詳細エンドポイント**（`/api/admin/audit-logs/{}`）が存在しない。
//   ④ 管理平面のファイルが主平面の DB 経路（`withTenant` ほか）・主平面のサービス（`apps/web/lib/engineers` ほか）を
//      import しない。
//   ⑤ 🔴 T-11-07（T-11-03 申し送り ②）: 内容を持つモデルのデリゲートを**別名に束縛しない**（`const u = db.user` /
//      `const { user } = db`）。① は `db.user.findMany()` の形しか見ないため、別名経由の行の読み取りを取りこぼす。
//      束縛そのものを禁じれば ① の検査が形に依存しなくなる（`PlatformReadDb` に `$queryRaw` は無いので raw 経路は型で止まる）。
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

const SCAN_DIRS = [
  'apps/web/app/api/admin',
  'apps/web/app/admin',
  'packages/db/src/platform',
  'packages/db/src/serializers/platform',
] as const;

/**
 * 🔴 内容（氏名・本文・経歴・商流）を持つモデル。行を読む呼び出しを管理平面に置かない。
 *    `user` を含める: `A-002` は最終ログインの母集団として `users` を `groupBy` するだけであり、**利用者の氏名を解決して
 *    出す経路**を管理平面に作らない（`docs/sprints/SP-11` §4-3）。✅ T-11-07 で `users.display_name` / `email` の GRANT
 *    自体も REVOKE した（migration 20260925000000。第 1 層でも読めない）。
 *    `partnerCompany` / `invitation` を含める: 取引先担当者・招待先の氏名と連絡先（T-11-07 で REVOKE）。
 *    管理平面に要るのは社数・招待の状態だけであり、どちらも `groupBy` / `count` / 状態列の `select` で足りる。
 *    ⚠️ `provisioning.ts`（A-014 の直近の開設）は `invitation.findMany` を状態列だけの `select` で読むため、
 *    `gate-stalls.ts` と同じ形の列単位の例外に載せる（下記 `ROW_READ_EXCEPTIONS`）。
 */
const CONTENT_MODELS: ReadonlySet<string> = new Set([
  'user',
  'partnerCompany',
  'invitation',
  'engineer',
  'engineerSnapshot',
  'engineerCareer',
  'engineerSkill',
  'skillSheet',
  'skillSheetExtraction',
  'message',
  'chatThread',
  'proposal',
  'proposalEvent',
  'proposalRequest',
  'reviewGate',
  'matchCandidate',
  'extensionReview',
  'contract',
  'contractDocument',
  'contractTemplate',
  'order',
  'assignment',
  'notification',
  'project',
  'projectRequirement',
]);

/** 行を読む呼び出し（禁止）。`count` / `groupBy` / `aggregate` は件数・集計であり許す。 */
const ROW_READ_METHODS: ReadonlySet<string> = new Set([
  'findMany',
  'findFirst',
  'findUnique',
  'findFirstOrThrow',
  'findUniqueOrThrow',
]);

/**
 * 🔴 例外（T-11-05）: `A-005` 項目 12「`GATE_RUNNING` の滞留」は**対象ごと**に「保留か / 失敗か / 応答不明か」を
 *    付ける必要があり（`F-059 AC-6`。保留行は対象単位・failed 記録は対象単位で、件数の引き算では区別が付かない）、
 *    `gate-stalls.ts` 1 本に限って `proposal` / `reviewGate` の `findMany` を許す。
 *    🔴 **ただし `select` を必須にし、キーを下の状態・時刻・ID の集合に限る**（`select` の無い呼び出し =
 *    全列の読み取りは違反。`include:` は元から違反）。②の非開示列の検査もこのファイルに掛かる。
 *    これは「行を読まない」を緩めたのではなく、「内容の列に到達しない」を**このファイルだけ列の単位で**固定した形である。
 */
const ROW_READ_EXCEPTIONS: ReadonlyMap<
  string,
  { readonly models: ReadonlySet<string>; readonly selectKeys: ReadonlySet<string> }
> = new Map([
  [
    'packages/db/src/platform/queries/gate-stalls.ts',
    {
      models: new Set(['proposal', 'reviewGate']),
      selectKeys: new Set(['id', 'tenantId', 'state', 'updatedAt', 'targetType', 'targetId', 'execution', 'heldSince']),
    },
  ],
  // 🔴 T-11-07: `A-014`「直近の開設」は初期 `OWNER` 招待の**状態と期限**だけを行単位で読む（`email` / `token_hash` は
  //    T-11-07 で GRANT も外した）。列を状態・時刻・テナント ID に固定する。
  [
    'packages/db/src/platform/queries/provisioning.ts',
    {
      models: new Set(['invitation']),
      selectKeys: new Set(['tenantId', 'acceptedAt', 'revokedAt', 'expiresAt', 'createdAt']),
    },
  ],
]);

/** 🔴 `docs/05` §5.5「`app_platform` に GRANT しない列」の Prisma フィールド名（`select` のキーとして現れてはならない）。 */
const FORBIDDEN_SELECT_KEYS: ReadonlySet<string> = new Set([
  'displayName',
  'birthDate',
  'contactEmail',
  'contactPhone',
  'affiliationLabel',
  'city',
  'preferenceNote',
  // ✅ 2026-12-02: 人材の公開メモ・内部メモ（自由記述）。
  'publicMemo',
  'internalMemo',
  // ✅ 2026-12-04: 本人希望単価（仕入れ値）・所属（自社 / BP）・商流（何社先）。
  'desiredUnitPrice',
  'affiliationKind',
  'commercialTier',
  // ✅ 2026-12-02: 人材の経歴サマリ（自由記述）・イニシャル・性別。
  'careerSummary',
  'initials',
  'gender',
  // ✅ 2026-12-02: 経歴サマリの AI 下書き（自由記述）。
  'careerSummaryDraft',
  'skills',
  'careers',
  // engineer_careers.role（業務内容）は列名が招待・所属の `role`（列挙値）と同じため ① のモデル単位で塞ぐ。
  'description',
  'technologies',
  'objectKey',
  'note',
  'payload',
  'body',
  'attachmentKey',
  'subject',
  'draftBody',
  'recipientEmail',
  'findings',
  'aiWarnings',
  'message',
  'declineReason',
  'credentialEncrypted',
  'connectHmacKeysEncrypted',
  'webhookPathSecretEncrypted',
  'unitPrice',
  'unitPriceMin',
  'unitPriceMax',
  'internalUnitPrice',
  'offeredUnitPrice',
  'amount',
  'counterpartyName',
  'recipientCompanyName',
  'endClientName',
  'paymentTerms',
  'signers',
  'secretEncrypted',
  'recoveryCodeHashes',
  'passwordHash',
  'rationale',
  'facts',
  'summary', // extension_reviews.summary。audit_logs.summary は ① の対象外モデルで、シリアライザがマスクする
  'title',
  'bodyParams',
  'failureDetail',
  'mergeResult',
  'mapping',
  // 🔴 T-11-07（migration 20260925000000 で REVOKE した列。docs/05 §5.5「T-11-07 の実装の決着」）:
  //    利用者・取引先担当者・招待先の身元とトークンのハッシュ / 送信ドメインの識別情報・失敗理由 /
  //    AI の生成由来。`email` は `users` / `invitations` / `partner_companies.contact_email` のいずれも select しない。
  'email',
  'contactName',
  'contactEmail',
  'tokenHash',
  'passwordResetTokenHash',
  'sesIdentityArn',
  'mailFromDomain',
  'lastFailureReason',
  'modelId',
  'promptVersion',
  'purpose',
  // `dkim_tokens` は GRANT を残した唯一の非開示値（本数を数えるためだけ）。select は下の例外 1 本に限る。
  'dkimTokens',
]);

/**
 * 🔴 例外: `audit_logs.summary` は `A-006` の材料であり、`select: { summary: true }` を**監査ログのクエリ 1 本**に限って許す。
 *    値は必ず `toPlatformAuditLog` → `maskAuditSummary` を通る（`packages/db/src/serializers/platform/audit-logs.ts`）。
 * 🔴 T-11-07: `tenant_sending_domains.dkim_tokens` は `A-005` 項目 11 の「提示中の DNS レコードの本数」を数えるためだけに
 *    `listUnverifiedSendingDomains`（`sending-domains.ts`）1 本が select する。値は DTO（`expectedRecords: number`）に無い
 *    （`tests/static/admin-forbidden-keys.test.ts` が型で、E2E #15 が値で固定する）。
 */
const SELECT_KEY_EXCEPTIONS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['packages/db/src/platform/queries/audit-logs.ts', new Set(['summary'])],
  ['packages/db/src/platform/queries/sending-domains.ts', new Set(['dkimTokens'])],
]);

/** ③ 管理平面に存在してはならない URL のセグメント（内容エンティティ）。 */
const FORBIDDEN_ADMIN_URL_SEGMENTS: readonly string[] = [
  'engineers',
  'engineer',
  'skill-sheets',
  'skill-sheet',
  'skillsheets',
  'careers',
  'snapshots',
  'messages',
  'message',
  'chat',
  'threads',
  'proposals',
  'proposal',
  'contracts',
  'contract-documents',
  'projects',
  'users',
  'members',
];

/** ④ 主平面の DB 経路（`@ses/db` の named import として管理平面に現れてはならない）。 */
const FORBIDDEN_DB_IMPORTS: ReadonlySet<string> = new Set([
  'withTenant',
  'withSystemScope',
  'withSharedCandidateScope',
  'runInTenantTransaction',
  'recordAuditLog',
  'recordAuthAuditLog',
]);

/** ④ 主平面のサービス層（`apps/web/lib/<module>/**`）のうち、内容に到達するモジュール。 */
const FORBIDDEN_LIB_MODULES: readonly string[] = [
  'engineers',
  'skill-sheets',
  'proposals',
  'proposal-requests',
  'candidates',
  'projects',
  'chat',
  'messages',
  'contracts',
  'members',
  'audit-logs', // 主平面 `S-041` のサービス（`users.display_name` を解決する）。`A-006` は `admin-audit-logs` を使う
];

const SKIPPED_DIRS = new Set(['node_modules', 'dist', '.next', '.turbo']);

function listSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : listSourceFiles(full);
    if (!/\.(ts|tsx)$/.test(entry.name)) return [];
    if (/\.test\.(ts|tsx)$/.test(entry.name)) return [];
    return [full];
  });
}

function toRepoRelative(absolute: string): string {
  return path.relative(repoRoot, absolute).split(path.sep).join('/');
}

type Violation = { readonly file: string; readonly line: number; readonly detail: string };

function lineOf(source: ts.SourceFile, node: ts.Node): number {
  return source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
}

function parse(absolute: string): ts.SourceFile {
  return ts.createSourceFile(
    absolute,
    readFileSync(absolute, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    absolute.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
}

/**
 * ①の例外ファイルで、`find*` の引数が「`select` を明示し、キーが許可リストの中で、値がリテラル `true`」であるか。
 * 満たさなければ理由を返す（`null` = 適合）。
 */
function selectAllowlistViolation(call: ts.CallExpression, selectKeys: ReadonlySet<string>): string | null {
  const argument = call.arguments[0];
  if (argument === undefined || !ts.isObjectLiteralExpression(argument)) return 'select の無い呼び出し（全列を読む）';
  const select = argument.properties.find(
    (property): property is ts.PropertyAssignment =>
      ts.isPropertyAssignment(property) && ts.isIdentifier(property.name) && property.name.text === 'select',
  );
  if (select === undefined || !ts.isObjectLiteralExpression(select.initializer)) {
    return 'select の無い呼び出し（全列を読む）';
  }
  for (const property of select.initializer.properties) {
    if (!ts.isPropertyAssignment(property) || !ts.isIdentifier(property.name)) return 'select のキーが識別子ではない';
    if (!selectKeys.has(property.name.text)) return `select に許可リスト外の列 ${property.name.text} がある`;
    if (property.initializer.kind !== ts.SyntaxKind.TrueKeyword) {
      return `select の ${property.name.text} が true のリテラルではない（入れ子の select / 関連の読み取り）`;
    }
  }
  return null;
}

/** ① `X.<model>.<find*>(...)` と `include:`。 */
function scanDelegateReads(file: string, source: ts.SourceFile): Violation[] {
  const violations: Violation[] = [];
  const exception = ROW_READ_EXCEPTIONS.get(file);
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const receiver = node.expression.expression;
      if (ROW_READ_METHODS.has(method) && ts.isPropertyAccessExpression(receiver)) {
        const model = receiver.name.text;
        if (CONTENT_MODELS.has(model)) {
          const reason =
            exception !== undefined && exception.models.has(model)
              ? selectAllowlistViolation(node, exception.selectKeys)
              : '内容を持つモデルの行を管理平面で読んでいる（件数・集計のみ許される）';
          if (reason !== null) {
            violations.push({ file, line: lineOf(source, node), detail: `${model}.${method}() — ${reason}` });
          }
        }
      }
    }
    if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && node.name.text === 'include') {
      violations.push({ file, line: lineOf(source, node), detail: 'include: — 関連の全列を引く' });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return violations;
}

/** ② `select: { <forbidden>: true }`。`select` 直下だけでなく入れ子の select も見る。 */
function scanSelectKeys(file: string, source: ts.SourceFile): Violation[] {
  const violations: Violation[] = [];
  const exceptions = SELECT_KEY_EXCEPTIONS.get(file) ?? new Set<string>();
  const visitSelect = (literal: ts.ObjectLiteralExpression): void => {
    for (const property of literal.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : null;
      if (name === null) continue;
      if (FORBIDDEN_SELECT_KEYS.has(name) && !exceptions.has(name)) {
        violations.push({
          file,
          line: lineOf(source, property),
          detail: `select に非開示列 ${name} がある（docs/05 §5.5）`,
        });
      }
      // 入れ子（`select: { tenant: { select: {...} } }`）。
      if (ts.isObjectLiteralExpression(property.initializer)) {
        for (const inner of property.initializer.properties) {
          if (
            ts.isPropertyAssignment(inner) &&
            ts.isIdentifier(inner.name) &&
            inner.name.text === 'select' &&
            ts.isObjectLiteralExpression(inner.initializer)
          ) {
            visitSelect(inner.initializer);
          }
        }
      }
    }
  };
  const visit = (node: ts.Node): void => {
    if (
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'select' &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      visitSelect(node.initializer);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return violations;
}

/**
 * デリゲートを持つ側の識別子（`withPlatformRead(op, async (db) => …)` の `db` と、その同類）。
 * 🔴 型解決を持たない AST 走査なので名前で判定する。DTO の行（`row.invitation` / `item.proposal`）はデリゲートではない。
 *    管理平面の規約では読み取りクライアントは `db` で受ける（`packages/db/src/platform/queries/**` 全体）。
 */
const DELEGATE_HOLDER_PATTERN = /^(?:db|tx|prisma|client)$|(?:Db|Tx|Client|Prisma)$/;

function isDelegateHolder(expression: ts.Expression): boolean {
  return ts.isIdentifier(expression) && DELEGATE_HOLDER_PATTERN.test(expression.text);
}

/**
 * ⑤ 内容モデルのデリゲートの別名への束縛（T-11-07。T-11-03 申し送り ②）:
 *   `const u = db.user;` / `const { user } = db;` / `const { user: u } = db;` / 関数の引数の既定値・オブジェクトの値も同じ。
 *   束縛を禁じることで ① が `X.<model>.<find*>()` の形だけを見てよくなる。
 */
function scanDelegateAliases(file: string, source: ts.SourceFile): Violation[] {
  const violations: Violation[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isPropertyAssignment(node)) {
      const initializer = ts.isPropertyAssignment(node) ? node.initializer : node.initializer;
      if (
        initializer !== undefined &&
        ts.isPropertyAccessExpression(initializer) &&
        isDelegateHolder(initializer.expression) &&
        CONTENT_MODELS.has(initializer.name.text)
      ) {
        violations.push({
          file,
          line: lineOf(source, node),
          detail: `内容を持つモデルのデリゲート ${initializer.name.text} を別名に束縛している（① の走査を迂回する形）`,
        });
      }
      if (
        !ts.isPropertyAssignment(node) &&
        ts.isObjectBindingPattern(node.name) &&
        node.initializer !== undefined &&
        isDelegateHolder(node.initializer)
      ) {
        for (const element of node.name.elements) {
          const bound = element.propertyName ?? element.name;
          const key = ts.isIdentifier(bound) ? bound.text : null;
          if (key !== null && CONTENT_MODELS.has(key)) {
            violations.push({
              file,
              line: lineOf(source, element),
              detail: `内容を持つモデルのデリゲート ${key} を分割代入で束縛している（① の走査を迂回する形）`,
            });
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return violations;
}

/** ④ import。 */
function scanImports(file: string, source: ts.SourceFile): Violation[] {
  const violations: Violation[] = [];
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const specifier = statement.moduleSpecifier.text;
    const clause = statement.importClause;
    if (specifier === '@ses/db' && clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const element of clause.namedBindings.elements) {
        const imported = (element.propertyName ?? element.name).text;
        if (FORBIDDEN_DB_IMPORTS.has(imported)) {
          violations.push({
            file,
            line: lineOf(source, element),
            detail: `@ses/db の ${imported} を管理平面から import している（主平面の DB 経路）`,
          });
        }
      }
    }
    if (specifier.startsWith('.')) {
      const resolved = toRepoRelative(path.resolve(path.dirname(path.join(repoRoot, file)), specifier));
      for (const moduleName of FORBIDDEN_LIB_MODULES) {
        if (resolved === `apps/web/lib/${moduleName}` || resolved.startsWith(`apps/web/lib/${moduleName}/`)) {
          violations.push({
            file,
            line: lineOf(source, statement),
            detail: `apps/web/lib/${moduleName} を管理平面から import している（主平面のサービス）`,
          });
        }
      }
      if (resolved.startsWith('apps/web/app/(main)/')) {
        violations.push({
          file,
          line: lineOf(source, statement),
          detail: `主平面の画面（apps/web/app/(main)/**）を管理平面から import している`,
        });
      }
    }
  }
  return violations;
}

const scannedFiles = SCAN_DIRS.flatMap((dir) => listSourceFiles(path.join(repoRoot, dir))).map((absolute) => ({
  file: toRepoRelative(absolute),
  source: parse(absolute),
}));

function format(violations: readonly Violation[]): string {
  return violations.map((v) => `${v.file}:${v.line} — ${v.detail}`).join('\n');
}

describe('🔴 管理平面に内容へ到達する経路が無い（F-058 AC-2 / BR-40 / CLAUDE.md §10.5）', () => {
  it('対照: 走査が空振りしていない', () => {
    expect(scannedFiles.length).toBeGreaterThanOrEqual(15);
    expect(scannedFiles.some((f) => f.file === 'packages/db/src/platform/queries/audit-logs.ts')).toBe(true);
    expect(scannedFiles.some((f) => f.file === 'apps/web/app/api/admin/audit-logs/route.ts')).toBe(true);
  });

  it('対照（T-11-07）: API-A6 / A8 / A16 のルートとクエリ、A-004 / A-005 / A-012 の画面が走査対象に入っている', () => {
    const files = new Set(scannedFiles.map((f) => f.file));
    for (const required of [
      'apps/web/app/api/admin/usage/route.ts',
      'apps/web/app/api/admin/monitoring/route.ts',
      'apps/web/app/api/admin/demo/seed/route.ts',
      'apps/web/app/api/admin/tenants/[id]/quota/route.ts',
      'packages/db/src/platform/queries/usage.ts',
      'packages/db/src/platform/queries/monitoring.ts',
      'packages/db/src/platform/queries/gate-stalls.ts',
      'packages/db/src/platform/queries/sending-domains.ts',
      'packages/db/src/platform/queries/provider-spend.ts',
      'packages/db/src/platform/queries/demo-seed.ts',
      'packages/db/src/platform/queries/quota-overrides.ts',
      'apps/web/app/admin/usage/page.tsx',
      'apps/web/app/admin/monitoring/page.tsx',
      'apps/web/app/admin/demo/page.tsx',
    ]) {
      expect(files.has(required), `${required} が走査対象に無い`).toBe(true);
    }
  });

  it('✅ 対照（T-10-07）: API-A16 の seed / reset のルートとサービス・専用クエリが走査対象に入っている（reset の応答に内容が無いことは ①②④ が見る）', () => {
    for (const file of [
      'apps/web/app/api/admin/demo/seed/route.ts',
      'apps/web/app/api/admin/demo/reset/route.ts',
      'apps/web/app/api/admin/demo/_lib/service.ts',
      'packages/db/src/platform/queries/demo-seed.ts',
    ]) {
      expect(scannedFiles.some((f) => f.file === file), file).toBe(true);
    }
    // 🔴 `reset` の応答（`status`）は `GET` と同じ専用クエリの結果であり、行を読むのは `tenant`（内容モデルではない）だけ。
    const query = scannedFiles.find((f) => f.file === 'packages/db/src/platform/queries/demo-seed.ts');
    const text = query?.source.getFullText() ?? '';
    expect(text).toContain('db.tenant.findMany(');
    expect(text).not.toContain('db.engineer.findMany(');
    expect(text).not.toContain('db.proposal.findMany(');
  });

  it('✅ 対照（T-10-10）: API-A12 のルートと専用クエリ、A-010 の画面が走査対象に入っている（応答が状態・時刻・件数だけであることは ①②④ と deletion-status-single-route が見る）', () => {
    for (const file of [
      'apps/web/app/api/admin/tenants/[id]/deletion-status/route.ts',
      'packages/db/src/platform/queries/deletion-status.ts',
      'apps/web/app/admin/tenants/[id]/contract/page.tsx',
      'apps/web/app/admin/tenants/[id]/contract/deletion-status-screen.tsx',
    ]) {
      expect(scannedFiles.some((f) => f.file === file), `${file} が走査対象に無い`).toBe(true);
    }
    // 🔴 行を読むのは `tenant`（状態）と `tenantPurgeRun`（件数・状態・時刻の表。内容モデルではない）だけ。
    const query = scannedFiles.find((f) => f.file === 'packages/db/src/platform/queries/deletion-status.ts');
    const text = query?.source.getFullText() ?? '';
    expect(text).toContain('db.tenantPurgeRun.findMany(');
    expect(text).not.toContain('db.engineer.');
    expect(text).not.toContain('db.dataExportRequest.');
  });

  it('① 内容を持つモデルの行を読む呼び出し（find*）と include: が 1 つも無い', () => {
    const violations = scannedFiles.flatMap((f) => scanDelegateReads(f.file, f.source));
    expect(violations, format(violations)).toEqual([]);
  });

  it('対照（T-11-05）: 例外の 1 本では proposal / reviewGate を select 付きで読んでおり、例外が空振りしていない', () => {
    const query = scannedFiles.find((f) => f.file === 'packages/db/src/platform/queries/gate-stalls.ts');
    expect(query).toBeDefined();
    const text = query?.source.getFullText() ?? '';
    expect(text).toContain('db.proposal.findMany(');
    expect(text).toContain('db.reviewGate.findMany(');
  });

  it('🔴 対照（T-11-05）: 例外は列の単位でしか効かない —— select 無し / 許可リスト外の列 / 入れ子の select / 別ファイルは違反になる', () => {
    const file = 'packages/db/src/platform/queries/gate-stalls.ts';
    const scan = (code: string, at = file) =>
      scanDelegateReads(at, ts.createSourceFile(at, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS));
    expect(scan(`db.proposal.findMany({ where: { state: 'GATE_RUNNING' }, select: { tenantId: true, id: true, updatedAt: true } });`)).toEqual([]);
    expect(scan(`db.proposal.findMany({ where: { state: 'GATE_RUNNING' } });`).map((v) => v.detail)).toEqual([
      'proposal.findMany() — select の無い呼び出し（全列を読む）',
    ]);
    expect(scan(`db.proposal.findMany({ select: { id: true, subject: true } });`).map((v) => v.detail)).toEqual([
      'proposal.findMany() — select に許可リスト外の列 subject がある',
    ]);
    expect(scan(`db.reviewGate.findMany({ select: { id: true, findings: true } });`).map((v) => v.detail)).toEqual([
      'reviewGate.findMany() — select に許可リスト外の列 findings がある',
    ]);
    expect(
      scan(`db.proposal.findMany({ select: { id: true, engineer: { select: { id: true } } } });`).map((v) => v.detail),
    ).toEqual(['proposal.findMany() — select に許可リスト外の列 engineer がある']);
    expect(scan(`db.proposal.findMany({ select: { id: true, tenant: true } });`).map((v) => v.detail)).toEqual([
      'proposal.findMany() — select に許可リスト外の列 tenant がある',
    ]);
    // 例外に無いモデル（`engineer`）は同じファイルでも従来どおり違反。
    expect(scan(`db.engineer.findMany({ select: { id: true } });`).map((v) => v.detail)).toEqual([
      'engineer.findMany() — 内容を持つモデルの行を管理平面で読んでいる（件数・集計のみ許される）',
    ]);
    // 別ファイルでは select 付きでも違反。
    expect(
      scan(
        `db.proposal.findMany({ select: { id: true } });`,
        'packages/db/src/platform/queries/tenants.ts',
      ).map((v) => v.detail),
    ).toEqual(['proposal.findMany() — 内容を持つモデルの行を管理平面で読んでいる（件数・集計のみ許される）']);
  });

  it('対照: 件数・集計（groupBy / count）は使われている（① が緩すぎないことの確認）', () => {
    const tenants = scannedFiles.find((f) => f.file === 'packages/db/src/platform/queries/tenants.ts');
    expect(tenants).toBeDefined();
    const text = tenants?.source.getFullText() ?? '';
    expect(text).toContain('db.engineer.groupBy');
    expect(text).toContain('db.proposal.count');
  });

  it('② 非開示列を select するキーが 1 つも無い（audit_logs.summary は監査ログのクエリ 1 本だけの例外）', () => {
    const violations = scannedFiles.flatMap((f) => scanSelectKeys(f.file, f.source));
    expect(violations, format(violations)).toEqual([]);
  });

  it('対照: 例外の 1 本では summary を select している（例外が空振りしていない）', () => {
    const query = scannedFiles.find((f) => f.file === 'packages/db/src/platform/queries/audit-logs.ts');
    expect(query?.source.getFullText()).toContain('summary: true');
    // 🔴 その値は必ずシリアライザ（マスク）を通る。
    expect(query?.source.getFullText()).toContain('toPlatformAuditLog(');
  });

  it('④ 主平面の DB 経路・サービス・画面を管理平面から import していない', () => {
    const violations = scannedFiles.flatMap((f) => scanImports(f.file, f.source));
    expect(violations, format(violations)).toEqual([]);
  });

  it('⑤ 内容を持つモデルのデリゲートを別名に束縛していない（T-11-07。① の迂回経路が無い）', () => {
    const violations = scannedFiles.flatMap((f) => scanDelegateAliases(f.file, f.source));
    expect(violations, format(violations)).toEqual([]);
  });

  it('🔴 対照（T-11-07）: 別名への束縛は変数・分割代入・引数の既定値・オブジェクトの値のいずれの形でも検出される', () => {
    const file = 'packages/db/src/platform/queries/synthetic.ts';
    const scan = (code: string) =>
      scanDelegateAliases(file, ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)).map((v) => v.detail);
    expect(scan(`const u = db.user; await u.findMany();`)).toEqual([
      '内容を持つモデルのデリゲート user を別名に束縛している（① の走査を迂回する形）',
    ]);
    expect(scan(`const { engineer } = db;`)).toEqual([
      '内容を持つモデルのデリゲート engineer を分割代入で束縛している（① の走査を迂回する形）',
    ]);
    expect(scan(`const { proposal: p } = db;`)).toEqual([
      '内容を持つモデルのデリゲート proposal を分割代入で束縛している（① の走査を迂回する形）',
    ]);
    expect(scan(`function f(m = db.message) {}`)).toEqual([
      '内容を持つモデルのデリゲート message を別名に束縛している（① の走査を迂回する形）',
    ]);
    expect(scan(`const delegates = { sheets: db.skillSheet };`)).toEqual([
      '内容を持つモデルのデリゲート skillSheet を別名に束縛している（① の走査を迂回する形）',
    ]);
    // 内容を持たないモデル（tenant / usageCounter）と、デリゲートでない同名のプロパティ（row.invitation / item.proposal）は対象外。
    expect(scan(`const t = db.tenant; const c = db.usageCounter; const i = row.invitation; const { proposal } = item;`)).toEqual([]);
    // 受け手の名前は `db` のほか、読み取りクライアントを表す接尾辞（`readDb` / `platformClient`）も見る。
    expect(scan(`const e = readDb.engineer; const { message } = platformClient;`)).toHaveLength(2);
    // 直接の呼び出し（① の対象）は ⑤ では拾わない（二重に数えない）。
    expect(scan(`await db.user.groupBy({ by: ['tenantId'] });`)).toEqual([]);
  });
});

/** `app/api/admin` 配下で `route.ts(x)` を持つディレクトリの URL（`forbidden-api-routes.test.ts` と同じ正規化）。 */
function collectRouteUrls(absolute: string, segments: readonly string[]): string[] {
  const entries = readdirSync(absolute, { withFileTypes: true });
  const urls: string[] = [];
  if (entries.some((entry) => entry.isFile() && /^route\.tsx?$/.test(entry.name))) {
    urls.push(`/${['api', 'admin', ...segments].join('/')}`);
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const segment = entry.name.startsWith('(') ? [] : entry.name.startsWith('[') ? ['{}'] : [entry.name];
    urls.push(...collectRouteUrls(path.join(absolute, entry.name), [...segments, ...segment]));
  }
  return urls;
}

describe('③ 管理平面の URL に内容エンティティと監査ログの詳細エンドポイントが無い', () => {
  const urls = collectRouteUrls(path.join(repoRoot, 'apps', 'web', 'app', 'api', 'admin'), []);

  it('対照: API-A7 が存在し、走査が空振りしていない', () => {
    expect(urls).toContain('/api/admin/audit-logs');
    expect(urls).toContain('/api/admin/tenants/{}');
  });

  it('🔴 `/api/admin/audit-logs/{}`（targetId / 行 ID から 1 件を引く詳細）が存在しない', () => {
    expect(urls.filter((url) => url.startsWith('/api/admin/audit-logs/'))).toEqual([]);
  });

  it.each(FORBIDDEN_ADMIN_URL_SEGMENTS)('🔴 セグメント %s を持つ管理平面 API が存在しない', (segment) => {
    const offenders = urls.filter((url) => url.split('/').includes(segment));
    expect(offenders).toEqual([]);
  });
});
