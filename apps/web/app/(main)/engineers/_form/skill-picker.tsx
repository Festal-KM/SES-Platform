'use client';
// apps/web/app/(main)/engineers/_form/skill-picker.tsx
// ✅ 2026-12-04（宮田の指示「スキルの登録が人材登録時の操作感と変わってしまっている。全体的な統一性が重要」）:
//    人材のスキル入力の共通部品。**人材登録（`new/engineer-registration.tsx`）と人材詳細（`[id]` のスキル
//    セクション）が同じ部品を使う**（操作・語・testid を 1 か所に置く）。
//
// 操作: ①カテゴリ（「すべて」/ 辞書の分類 /「その他」）→ ②スキル（辞書から選ぶ。「その他」は自由入力）
//       → ③経験年数 → 「追加」。下の表で年数を直す・行を外す。
// 🔴 辞書に無いスキルは「その他」から名前で足す（「辞書外」として名前と年数ごと保存 = `engineers.free_skills`）。
//    「その他」に辞書にある名前を入れたら辞書のスキルとして足す（表記が同じなら二重に持たない）。
import { useMemo, useState, type ReactNode } from 'react';
import { t } from '@ses/i18n';
import { Badge, Button, Field, Icon, Input, Select, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@ses/ui';
import { Tooltip } from '@ses/ui/client';
import { skillCategoryLabel } from '../../../../lib/engineers/labels';

export const FREE_SKILL_CATEGORY = '__FREE__';

export type SkillPickerDictionaryEntry = { readonly id: string; readonly name: string; readonly category: string };
export type SkillPickerSkill = { readonly skillId: string; readonly name: string; readonly yearsOfExperience: string };
export type SkillPickerFreeSkill = { readonly label: string; readonly yearsOfExperience: string };

export function skillKey(name: string): string {
  return name.normalize('NFKC').trim().toLowerCase();
}

function WithUnit({ unit, children }: { readonly unit: string; readonly children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      {children}
      <span className="shrink-0 text-cell text-fg-muted">{unit}</span>
    </span>
  );
}

export function SkillPicker<S extends SkillPickerSkill>({
  dictionary,
  skills,
  freeSkills,
  onChange,
  makeSkill,
  disabled = false,
}: {
  readonly dictionary: readonly SkillPickerDictionaryEntry[];
  readonly skills: readonly S[];
  readonly freeSkills: readonly SkillPickerFreeSkill[];
  /** 追加・年数の変更・削除のたびに、両方の一覧を新しい値で返す。 */
  readonly onChange: (next: { readonly skills: readonly S[]; readonly freeSkills: readonly SkillPickerFreeSkill[] }) => void;
  /** 辞書のスキルを 1 行にする（呼び出し側の行の形 = レベル等の既定値を持たせる）。 */
  readonly makeSkill: (entry: SkillPickerDictionaryEntry, yearsOfExperience: string) => S;
  readonly disabled?: boolean;
}) {
  const [category, setCategory] = useState('');
  const [draftId, setDraftId] = useState('');
  const [draftName, setDraftName] = useState('');
  const [draftYears, setDraftYears] = useState('');
  const [duplicate, setDuplicate] = useState(false);

  const categoryOf = useMemo(() => new Map(dictionary.map((entry) => [entry.id, entry.category])), [dictionary]);
  const dictionaryByKey = useMemo(() => new Map(dictionary.map((entry) => [skillKey(entry.name), entry])), [dictionary]);
  const categories = useMemo(() => [...new Set(dictionary.map((entry) => entry.category))], [dictionary]);
  const choices = dictionary.filter((entry) => (category === '' || entry.category === category) && !skills.some((skill) => skill.skillId === entry.id));
  const isFree = category === FREE_SKILL_CATEGORY;
  const yearsUnit = t('engineers.intake.yearsUnit');
  const yearsLabel = t('engineers.skills.column.years');

  function add(): void {
    const years = draftYears.trim() === '' ? '0' : draftYears.trim();
    const name = draftName.trim();
    const entry = isFree ? dictionaryByKey.get(skillKey(name)) : dictionary.find((item) => item.id === draftId);
    if (entry === undefined && (!isFree || name === '')) return;
    const exists = entry !== undefined
      ? skills.some((skill) => skill.skillId === entry.id)
      : freeSkills.some((skill) => skillKey(skill.label) === skillKey(name));
    if (exists) {
      setDuplicate(true);
      return;
    }
    if (entry !== undefined) onChange({ skills: [...skills, makeSkill(entry, years)], freeSkills });
    else onChange({ skills, freeSkills: [...freeSkills, { label: name, yearsOfExperience: years }] });
    setDraftId('');
    setDraftName('');
    setDraftYears('');
    setDuplicate(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* 入力（上）→ 一覧（下）。カテゴリ → スキルの順に選ぶ（「その他」は自由入力）。 */}
      <div className="flex flex-wrap items-end gap-2">
        <Field as="div" width="auto" label={t('engineers.intake.skillCategory')}>
          <Select
            value={category}
            onChange={(event) => { setCategory(event.target.value); setDraftId(''); setDraftName(''); setDuplicate(false); }}
            disabled={disabled}
            data-testid="engineer-skill-category"
          >
            <option value="">{t('engineers.intake.allCategories')}</option>
            {categories.map((value) => <option key={value} value={value}>{skillCategoryLabel(value)}</option>)}
            <option value={FREE_SKILL_CATEGORY}>{t('engineers.intake.skillFreeOption')}</option>
          </Select>
        </Field>
        {isFree ? (
          <Field as="div" width="auto" className="min-w-48 flex-1" label={t('engineers.skills.column.skill')}>
            <Input
              value={draftName}
              maxLength={80}
              placeholder={t('engineers.intake.skillInputPlaceholder')}
              onChange={(event) => { setDraftName(event.target.value); setDuplicate(false); }}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); add(); } }}
              disabled={disabled}
              data-testid="engineer-skill-name"
            />
          </Field>
        ) : (
          <Field as="div" width="auto" className="min-w-48 flex-1" label={t('engineers.skills.column.skill')}>
            <Select value={draftId} onChange={(event) => { setDraftId(event.target.value); setDuplicate(false); }} disabled={disabled} data-testid="engineer-skill-select">
              <option value="">{t('engineers.value.unset')}</option>
              {choices.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </Select>
          </Field>
        )}
        <Field as="div" width="auto" label={yearsLabel}>
          <WithUnit unit={yearsUnit}>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              className="w-20"
              value={draftYears}
              onChange={(event) => setDraftYears(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }}
              disabled={disabled}
              data-testid="engineer-skill-years"
            />
          </WithUnit>
        </Field>
        <Button
          type="button"
          variant="secondary"
          onClick={add}
          disabled={disabled || (isFree ? draftName.trim() === '' : draftId === '')}
          data-testid="engineer-skill-add"
        >
          <Icon name="plus" size="sm" />
          {t('engineers.skills.add')}
        </Button>
      </div>
      {duplicate ? <p role="alert" className="m-0 text-xs text-danger">{t('engineers.intake.skillDuplicate')}</p> : null}

      {skills.length === 0 && freeSkills.length === 0 ? (
        <p className="m-0 text-body text-fg-muted" data-testid="engineer-skill-table-empty">{t('engineers.skills.empty')}</p>
      ) : (
        <Table data-testid="engineer-skill-table">
          <TableHeader>
            <TableRow>
              <TableHead>{t('engineers.intake.skillCategory')}</TableHead>
              <TableHead>{t('engineers.skills.column.skill')}</TableHead>
              <TableHead>{yearsLabel}</TableHead>
              <TableHead><span className="sr-only">{t('engineers.skills.column.actions')}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {skills.map((skill) => (
              <TableRow key={skill.skillId} data-testid={`engineer-skill-row-${skill.skillId}`}>
                <TableCell className="text-fg-muted">{skillCategoryLabel(categoryOf.get(skill.skillId) ?? '')}</TableCell>
                <TableCell>{skill.name}</TableCell>
                <TableCell>
                  <WithUnit unit={yearsUnit}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      className="w-20"
                      aria-label={`${skill.name} ${yearsLabel}`}
                      value={skill.yearsOfExperience}
                      onChange={(event) => onChange({ skills: skills.map((item) => (item.skillId === skill.skillId ? { ...item, yearsOfExperience: event.target.value } : item)), freeSkills })}
                      disabled={disabled}
                      data-testid={`engineer-skill-years-${skill.skillId}`}
                    />
                  </WithUnit>
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`${skill.name} ${t('engineers.skills.remove')}`}
                    onClick={() => onChange({ skills: skills.filter((item) => item.skillId !== skill.skillId), freeSkills })}
                    disabled={disabled}
                    data-testid={`engineer-skill-remove-${skill.skillId}`}
                  >
                    <Icon name="trash" size="sm" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {freeSkills.map((skill, index) => (
              <TableRow key={`free-${skill.label}`} data-testid={`engineer-skill-free-row-${String(index)}`}>
                <TableCell>
                  <span className="inline-flex items-center gap-1">
                    <Badge variant="neutral" shape="outline">{t('engineers.intake.skillFreeCategory')}</Badge>
                    <Tooltip content={t('engineers.intake.skillFreeTip')}>
                      <span className="inline-flex text-fg-muted" tabIndex={0} aria-label={t('engineers.intake.skillFreeTip')}>
                        <Icon name="circle-help" size="sm" />
                      </span>
                    </Tooltip>
                  </span>
                </TableCell>
                <TableCell>{skill.label}</TableCell>
                <TableCell>
                  <WithUnit unit={yearsUnit}>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      className="w-20"
                      aria-label={`${skill.label} ${yearsLabel}`}
                      value={skill.yearsOfExperience}
                      onChange={(event) => onChange({ skills, freeSkills: freeSkills.map((item, i) => (i === index ? { ...item, yearsOfExperience: event.target.value } : item)) })}
                      disabled={disabled}
                      data-testid={`engineer-skill-free-years-${String(index)}`}
                    />
                  </WithUnit>
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`${skill.label} ${t('engineers.skills.remove')}`}
                    onClick={() => onChange({ skills, freeSkills: freeSkills.filter((_, i) => i !== index) })}
                    disabled={disabled}
                  >
                    <Icon name="trash" size="sm" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
