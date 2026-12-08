// 画像指定の単一選択を、既存Radioのキーボード操作で提供する。
// ✅ 2026-12-03（宮田の指示）: `appearance="track"` を足した（既定の `pill` は従来のまま）。
//    薄いグレーの 1 つの枠の中に選択肢を均等幅で並べ、選択中だけ白地・ブランド色にする
//    （Ramp / Linear 型。高さ 40px・内側 4px・文字 13px Medium・アイコン 16px）。
import { Radio } from './radio.js';
import { cn } from '../lib/cn.js';
import { Icon, type IconName } from '../icons.js';
export function SegmentedControl({ value, options, onChange, label, testIdPrefix, compact = false, appearance = 'pill' }: {
  readonly compact?: boolean;
  readonly value: string;
  readonly options: readonly { readonly value: string; readonly label: string; readonly icon?: IconName }[];
  readonly onChange: (value: string) => void;
  readonly label: string;
  readonly testIdPrefix: string;
  /** `pill`（既定。従来の丸い選択肢）/ `track`（1 つの枠の中の均等幅の区切り）。 */
  readonly appearance?: 'pill' | 'track';
}) {
  if (appearance === 'track') {
    return <div role="radiogroup" aria-label={label} className="grid h-10 min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-md border border-border bg-bg-subtle p-1" data-testid={`${testIdPrefix}segments`}>
      {options.map(option => <label key={option.value} className="min-w-0 cursor-pointer">
        <Radio className="peer sr-only" form="" name={`${testIdPrefix}control`} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} data-testid={`${testIdPrefix}segment-${option.value || 'all'}`} />
        <span className={cn('flex h-full items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-3 text-cell font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand', value === option.value ? 'border border-border bg-bg text-brand' : 'border border-transparent text-fg-muted hover:text-fg')}>
          {option.icon === undefined ? null : <Icon name={option.icon} size="sm" />}
          {option.label}
        </span>
      </label>)}
    </div>;
  }
  return <div role="radiogroup" aria-label={label} className={compact && options.length === 4 ? 'grid min-w-0 grid-cols-2 gap-1' : 'flex h-9 min-w-0 items-stretch gap-1'} data-testid={`${testIdPrefix}segments`}>
    {options.map(option => <label key={option.value} className="min-w-0 flex-auto cursor-pointer">
      <Radio className="peer sr-only" form="" name={`${testIdPrefix}control`} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} data-testid={`${testIdPrefix}segment-${option.value || 'all'}`} />
      <span className={cn('flex h-9 items-center justify-center whitespace-nowrap rounded-full border px-2 text-xs font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand', value === option.value ? 'border-brand bg-brand text-brand-fg' : 'border-border bg-bg-subtle text-fg hover:bg-bg-inset')}>{option.label}</span>
    </label>)}
  </div>;
}
