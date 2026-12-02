// packages/domain/src/ai/approval-gate.ts
// 🔴 ロール別承認モード（`CLAUDE.md` §12.4 / docs/05 §7.5）の分岐。純粋関数。
import type { ApprovalModeConfigurableRole } from './roles.js';

/** `TenantRoleApprovalMode.mode`（行が無ければ `PER_ITEM`）。 */
export type RoleApprovalModeValue = 'PER_ITEM' | 'AUTO';

/**
 * 🔴 ロール別承認モードによる受け渡しの判定（docs/05 §7.5 の `decideRoleHandoff`。`CLAUDE.md` §12.4）。
 *
 * 引数の型が `ApprovalModeConfigurableRole` なので `gate-inspector` を渡すとコンパイルエラーになる。
 * 🔴 提案の承認・送信の経路はこれを呼ばない（`F-035 AC-3`。`tests/static/approval-mode-isolation.test.ts`）。
 */
export function decideRoleHandoff(input: {
  readonly role: ApprovalModeConfigurableRole;
  readonly mode: RoleApprovalModeValue | null;
}): 'HOLD_FOR_REVIEW' | 'PROCEED' {
  return input.mode === 'AUTO' ? 'PROCEED' : 'HOLD_FOR_REVIEW';
}
