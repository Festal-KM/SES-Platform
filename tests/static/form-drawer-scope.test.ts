// tests/static/form-drawer-scope.test.ts
// ✅ 2026-12-04（宮田の指示 / docs/04 §S-006 改訂 51）: `FormDrawer`（側面フォーム）の利用箇所を列挙で固定する。
//
// 🔴 `Drawer`（読み取り専用）に実行系を置かない約束（`ui-overlay-contract.test.ts`）は変えていない。
//    `FormDrawer` は「その画面の対象を自分で直す入力」専用の別部品であり、承認・送信・ゲートの導線に
//    使わせないため、**使ってよいファイルを人間が確認した列挙に限る**。増やすときは docs/04 §5-13 を
//    先に改訂し、ここに 1 行足す。
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { collectSourceFiles, readSource, repoRoot, toRepoRelative } from './support/ui-classes.js';

const ALLOWED = ['apps/web/app/(main)/engineers/[id]/engineer-detail-careers.tsx'] as const;

describe('🔴 `FormDrawer` は列挙したファイルだけが使う', () => {
  it('利用箇所が列挙と一致する', () => {
    const users = collectSourceFiles(path.join(repoRoot, 'apps'), ['.tsx', '.ts'])
      .filter((file) => /\bFormDrawer\b/.test(readSource(file)))
      .map(toRepoRelative)
      .sort();
    expect(users, '🔴 `FormDrawer` を新しい画面で使うなら、docs/04 §5-13 を改訂してからここに足してください。').toEqual([...ALLOWED]);
  });
});
