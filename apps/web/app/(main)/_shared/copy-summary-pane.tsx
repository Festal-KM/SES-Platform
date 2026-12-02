'use client';
// 一覧の右パネル・詳細で使う「コピペ用サマリ」の面（案件 / 人材で共通の 1 実装）。
// 🔴 `data-testid` は画面ごとの凍結値を三項のリテラルで出す（変数にすると
//    `tests/static/testid-inventory.test.ts` が静的に解決できず、凍結の穴になる）。

import { useState } from 'react';
import { Textarea } from '@ses/ui';
import { TooltipIconButton } from '@ses/ui/client';

export type CopySummaryPaneMessages = {
  readonly label: string;
  readonly hint: string;
  readonly copy: string;
  readonly copied: string;
  readonly failed: string;
};

export function CopySummaryPane({ text, messages, kind = 'project' }: {
  readonly text: string;
  readonly messages: CopySummaryPaneMessages;
  /** どの画面の面か（`data-testid` の接頭辞だけを決める）。 */
  readonly kind?: 'project' | 'engineer';
}) {
  const [result, setResult] = useState<{ text: string; state: 'copying' | 'copied' | 'failed' } | null>(null);
  const state = result?.text === text ? result.state : 'idle';
  const engineer = kind === 'engineer';

  async function copy(): Promise<void> {
    if (state === 'copying') return;
    setResult({ text, state: 'copying' });
    try {
      await navigator.clipboard.writeText(text);
      setResult({ text, state: 'copied' });
    } catch {
      setResult({ text, state: 'failed' });
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4" data-testid={engineer ? 'engineer-list-panel-copy' : 'project-list-panel-copy'}>
      <div className="flex items-center gap-2">
        <p className="m-0 flex-1 text-xs text-fg-muted">{messages.hint}</p>
        <TooltipIconButton iconName="copy" label={messages.copy} variant="ghost" disabled={state === 'copying'}
          onClick={() => void copy()} data-testid={engineer ? 'engineer-list-panel-copy-button' : 'project-list-panel-copy-button'} />
      </div>
      <Textarea readOnly rows={14} value={text} aria-label={messages.label}
        data-testid={engineer ? 'engineer-list-panel-copy-text' : 'project-list-panel-copy-text'} />
      {state === 'copied' ? (
        <p role="status" className="m-0 text-xs text-success" data-testid={engineer ? 'engineer-list-panel-copy-status' : 'project-list-panel-copy-status'}>{messages.copied}</p>
      ) : state === 'failed' ? (
        <p role="alert" className="m-0 text-xs text-danger" data-testid={engineer ? 'engineer-list-panel-copy-status' : 'project-list-panel-copy-status'}>{messages.failed}</p>
      ) : null}
    </div>
  );
}
