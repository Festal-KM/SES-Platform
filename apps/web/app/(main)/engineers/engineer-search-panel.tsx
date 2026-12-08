'use client';

import { cloneElement, createContext, isValidElement, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { t } from '@ses/i18n';
import { Button, DIALOG_PANEL_NARROW_CLASSES, Field, FieldLabel, FILTER_BODY_CLASSES, FOCUS_RING_CLASSES, Icon, IconButton, Input, POPOVER_FOOTER_CLASSES, POPOVER_PANEL_CLASSES, SECONDARY_LINK_CLASSES, SegmentedControl, cn } from '@ses/ui';
import { formatEngineerSkillYears, normalizeEngineerSkillYears, parseEngineerSkillYears } from '@ses/domain';
import { Dialog, Tooltip } from '@ses/ui/client';
import { SearchPanelTabs } from '../_shared/search-panel-tabs';
import { ActiveFilterBar } from '../projects/_search/active-filter-bar';
import { SavedSearchList } from '../projects/_search/saved-search-list';
import { FilterSelect } from '../projects/_search/filter-select';
import { KeywordGroups } from '../projects/_search/keyword-groups';
import { EMPTY_PROJECT_SEARCH_DRAFT, projectDraftKeywordGroups, type ProjectSearchDraft } from '../projects/_search/filters';
import { MultiSelect, skillMultiSelectMessages } from '../../_components/multi-select';
import type { EngineerActiveFilterView } from '../../../lib/engineers/list-rows';

type SavedSearch = { readonly id: string; readonly name: string; readonly query: string; readonly updatedAt: string; readonly lastUsedAt?: string };
type Scope = { readonly tenantId: string; readonly userId: string };
const SearchDraftChanged = createContext<() => void>(() => {});

/** 単一選択を案件検索と同じ操作にし、GET フォームへ値を渡す。 */
export function EngineerFilterSelect({ name, initial, label, options, testId }: {
  readonly name: string; readonly initial: string; readonly label: string;
  readonly options: readonly { readonly value: string; readonly label: string }[]; readonly testId: string;
}) {
  const [value, setValue] = useState(initial);
  const changed = useContext(SearchDraftChanged);
  return <><input type="hidden" name={name} value={value} /><FilterSelect options={options} value={value} onChange={(next) => { setValue(next); changed(); }} label={label} testId={`${testId}`}
    messages={{ searchLabel: t('projects.list.search.selectSearchLabel'), searchPlaceholder: t('projects.list.search.selectSearchPlaceholder'), noMatch: t('projects.list.search.selectNoMatch') }} /></>;
}

/** 詳細検索のキーワード操作は案件と同じ部品を使う。 */
export function EngineerKeywordGroups({ initialQ, initialGroups, children }: { readonly initialQ: string; readonly initialGroups: string; readonly children: ReactNode }) {
  const [draft, setDraft] = useState<ProjectSearchDraft>({ ...EMPTY_PROJECT_SEARCH_DRAFT, q: initialQ, keywordGroups: initialGroups });
  const changed = useContext(SearchDraftChanged);
  const groups = projectDraftKeywordGroups(draft);
  return <>
    <KeywordGroups draft={draft} onChange={(patch) => { setDraft((current) => ({ ...current, ...patch })); changed(); }} onComposingChange={() => {}} testIdPrefix="engineer-list-filter-" targetLabel={t('engineers.searchPanel.keywordTargets')}>
      {children}
    </KeywordGroups>
    {groups.length ? <input type="hidden" name="keywordGroups" value={JSON.stringify(groups)} /> : null}
  </>;
}

/**
 * スキル（複数）と、選んだスキルごとの経験年数（✅ 2026-12-02 宮田の指示）。
 * 🔴 「スキルの組み合わせ」は出さない（既定の AND で検索する）。
 * 🔴 年数は見出しの右の「経験年数を指定する」から開くポップオーバーで指定し、
 *    `skillYears=<skillId>:<年数>` の hidden input で送る（選択中のスキルの分だけ）。
 *    ポップオーバーは複数選択と同じ共通クラス（`POPOVER_*`）で組み、`role="dialog"` を自作しない。
 */
export function EngineerSkillsFilter({ options, initial, initialYears, label }: {
  readonly options: readonly Option[]; readonly initial: readonly string[]; readonly initialYears: readonly string[]; readonly label: string;
}) {
  const changed = useContext(SearchDraftChanged);
  const [values, setValues] = useState<readonly string[]>(initial);
  const [years, setYears] = useState<Readonly<Record<string, string>>>(() => {
    const parsed = parseEngineerSkillYears(initialYears, initial);
    return Object.fromEntries([...parsed].map(([id, value]) => [id, String(value)]));
  });
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const selected = options.filter((option) => values.includes(option.value));
  const specified = selected.filter((option) => normalizeEngineerSkillYears(years[option.value] ?? '') !== null);

  useEffect(() => { if (selected.length === 0) setOpen(false); }, [selected.length]);
  // 開いたら最初の入力欄に焦点（閉じたらリンクへ戻す）。
  useEffect(() => { if (open) panelRef.current?.querySelector('input')?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: Event) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation(); setOpen(false); linkRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown, true); };
  }, [open]);

  const setYear = (skillId: string, value: string) => { setYears((current) => ({ ...current, [skillId]: value })); changed(); };
  return <div ref={rootRef} className="relative flex flex-col gap-3" data-testid="engineer-list-filter-skills-field">
    <div className="flex items-center justify-between gap-2">
      <FieldLabel className="text-xs text-fg-muted">{label}</FieldLabel>
      {selected.length > 0 ? <button ref={linkRef} type="button" className={cn(SECONDARY_LINK_CLASSES, FOCUS_RING_CLASSES, 'text-xs leading-snug text-brand underline')}
        aria-expanded={open} aria-controls={panelId} data-testid="engineer-list-filter-skill-years-open"
        onClick={() => setOpen((current) => !current)}>
        {specified.length > 0 ? t('engineers.searchPanel.skillYearsOpenCount').replace('{count}', String(specified.length)) : t('engineers.searchPanel.skillYearsOpen')}
      </button> : null}
    </div>
    <MultiSelect options={options} values={values} onChange={(next) => { setValues(next); changed(); }} messages={skillMultiSelectMessages(label)} testIdPrefix="engineer-list-filter-" testId="engineer-list-filter-skills" />
    {values.map((value) => <input key={value} type="hidden" name="skills" value={value} />)}
    {selected.flatMap((option) => {
      // 🔴 API 境界が拒む値（99 超・小数 2 桁以上）を送らない（拒まれると条件がすべて消える）。
      const number = normalizeEngineerSkillYears(years[option.value] ?? '');
      return number === null ? [] : [<input key={option.value} type="hidden" name="skillYears" value={formatEngineerSkillYears(option.value, number)} />];
    })}
    {open && selected.length > 0 ? <div ref={panelRef} id={panelId} className={cn(POPOVER_PANEL_CLASSES, 'left-auto right-0')} data-testid="engineer-list-filter-skill-years">
      <p className="m-0 px-2 pt-1 text-body font-semibold text-fg">{t('engineers.searchPanel.skillYearsTitle')}</p>
      <p className="m-0 px-2 text-xs text-fg-muted">{t('engineers.searchPanel.skillYearsHint')}</p>
      <ul className="m-0 flex max-h-72 list-none flex-col gap-1 overflow-y-auto p-0 px-2">
        {selected.map((option) => <li key={option.value} className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate text-body text-fg" title={option.label}>{option.label}</span>
          <Input type="number" min={0} max={99} step={1} inputMode="numeric" className="w-20" value={years[option.value] ?? ''}
            aria-label={t('engineers.searchPanel.skillYearsInputLabel').replace('{skill}', option.label)}
            data-testid={`engineer-list-filter-skill-years-${option.value}`}
            onChange={(event) => setYear(option.value, event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); setOpen(false); } }} />
          <span className="shrink-0 text-xs text-fg-muted">{t('engineers.searchPanel.skillYearsUnit')}</span>
        </li>)}
      </ul>
      <div className={POPOVER_FOOTER_CLASSES}>
        <button type="button" className={cn(SECONDARY_LINK_CLASSES, FOCUS_RING_CLASSES)} data-testid="engineer-list-filter-skill-years-clear"
          onClick={() => { setYears({}); changed(); }}>{t('engineers.searchPanel.skillYearsClear')}</button>
        <Button type="button" size="sm" variant="secondary" data-testid="engineer-list-filter-skill-years-close"
          onClick={() => { setOpen(false); linkRef.current?.focus({ preventScroll: true }); }}>{t('engineers.searchPanel.skillYearsClose')}</Button>
      </div>
    </div> : null}
  </div>;
}

type Option = { readonly value: string; readonly label: string };
type SearchOptions = { readonly skills: readonly Option[]; readonly availability: readonly Option[]; readonly remote: readonly Option[]; readonly workStyle?: readonly Option[]; readonly prefecture: readonly Option[]; readonly skillMode: readonly Option[] };

export function EngineerSearchPanel({ children, activeFilters, scope, options, path = '/engineers', initiallyExpanded = false }: {
  readonly children: ReactNode; readonly activeFilters: readonly EngineerActiveFilterView[]; readonly scope?: Scope; readonly options: SearchOptions;
  readonly path?: '/engineers' | '/partner-projects' | '/partner-engineers'; readonly initiallyExpanded?: boolean;
}) {
  if (!scope) return <>{children}</>;
  return <EngineerSearchPanelInner activeFilters={activeFilters} scope={scope} options={options} path={path} initiallyExpanded={initiallyExpanded}>{children}</EngineerSearchPanelInner>;
}

function EngineerSearchPanelInner({ children, activeFilters, scope, options, path, initiallyExpanded }: {
  readonly children: ReactNode; readonly activeFilters: readonly EngineerActiveFilterView[]; readonly scope: Scope; readonly options: SearchOptions;
  readonly path: string; readonly initiallyExpanded: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState('SEARCH');
  // ✅ 2026-12-02（宮田の指示）: 画面を開いたときは閉じた状態から始める（条件は下のチップで見える）。
  //    検索・行の選択など同じ画面内の遷移では開閉の状態を保つ（部品が作り直されないため）。
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [items, setItems] = useState<readonly SavedSearch[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKind, setDialogKind] = useState<'SAVE' | 'RENAME' | 'OVERWRITE' | 'REMOVE'>('SAVE');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [savedQuery, setSavedQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [resetVersion, setResetVersion] = useState(0);
  const [pending, setPending] = useState(false);
  const [composing, setComposing] = useState(false);
  const [draftQuery, setDraftQuery] = useState('');
  const storageKey = `ses.${path.slice(1)}.savedSearches.v1.${scope.tenantId}.${scope.userId}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) { setItems([]); return; }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length > 50 || parsed.some((item) =>
        !item || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.query !== 'string' || item.query.length > 5000)) throw new Error();
      setItems((parsed as Array<SavedSearch & { updatedAt?: unknown; lastUsedAt?: unknown }>).map((item) => ({ id: item.id, name: item.name, query: item.query, updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '1970-01-01T00:00:00.000Z', ...(typeof item.lastUsedAt === 'string' ? { lastUsedAt: item.lastUsedAt } : {}) })));
    } catch { setItems([]); setNotice(t('engineers.searchPanel.storageError')); }
  }, [storageKey]);

  function persist(next: readonly SavedSearch[]) {
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); setItems(next); return true; }
    catch { setNotice(t('engineers.searchPanel.storageError')); return false; }
  }
  function currentQuery(form: HTMLFormElement): string {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form).entries()) {
      if (typeof value === 'string' && value !== '' && key !== 'cursor') params.append(key, value);
    }
    return params.toString();
  }
  function submit(event: FormEvent<HTMLDivElement>) {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.dataset.testid !== 'engineer-list-filters') return;
    event.preventDefault();
    if (composing) return;
    const values = new FormData(form);
    const min = values.get('priceMin'); const max = values.get('priceMax');
    if (typeof min === 'string' && min !== '' && typeof max === 'string' && max !== '' && Number(min) > Number(max)) {
      setNotice(t('projects.list.search.priceInverted')); return;
    }
    setNotice('');
    const query = currentQuery(form);
    setPending(false);
    router.push(query ? `${path}?${query}` : path, { scroll: false });
  }
  function markChanged() {
    setPending(true);
    window.requestAnimationFrame(() => {
      const form = document.querySelector<HTMLFormElement>('[data-testid="engineer-list-filters"]');
      if (form) setDraftQuery(currentQuery(form));
    });
  }
  function openSave() {
    const form = document.querySelector<HTMLFormElement>('[data-testid="engineer-list-filters"]');
    if (!form) return;
    setSavedQuery(currentQuery(form)); setName(''); setTargetId(null); setDialogKind('SAVE'); setDialogOpen(true);
  }
  const openItemDialog = (kind: 'RENAME' | 'OVERWRITE' | 'REMOVE', item: SavedSearch) => {
    const form = document.querySelector<HTMLFormElement>('[data-testid="engineer-list-filters"]');
    setSavedQuery(form ? currentQuery(form) : ''); setName(item.name); setTargetId(item.id); setDialogKind(kind); setDialogOpen(true);
  };
  const chipsOf = (item: SavedSearch) => {
    const labels: Record<string, string> = { status: t('projects.list.column.status'), skills: t('engineers.list.search.skills'), skillYears: t('engineers.list.search.yearsMin'), availability: t('engineers.list.search.availability'), remote: t('engineers.searchPanel.workStyle'), workStyle: t('engineers.searchPanel.workStyle'), prefecture: t('engineers.list.search.prefecture'), residencePrefecture: t('engineers.searchPanel.residence'), skillMode: t('engineers.list.search.skillMode'), yearsMin: t('engineers.list.search.yearsMin'), priceMin: t('engineers.list.search.priceMin'), priceMax: t('engineers.list.search.priceMax'), availableBy: t('engineers.list.search.availableBy'), q: t('engineers.list.search.q'), keywordGroups: t('projects.search.groups'), utilizationBand: t('projects.search.utilization'), onlyInTime: t('engineers.list.search.onlyInTime'), onlyCommutable: t('engineers.list.search.onlyCommutable') };
    const choices: Record<string, readonly Option[]> = { skills: options.skills, availability: options.availability, remote: options.remote, workStyle: options.workStyle ?? [], prefecture: options.prefecture, residencePrefecture: options.prefecture, skillMode: options.skillMode };
    const parameters = new URLSearchParams(item.query);
    return [...parameters].flatMap(([key, value], index) => {
      if (!value || !labels[key]) return [];
      if (key === 'skillMode' && !parameters.has('skills')) return [];
      const option = choices[key]?.find((entry) => entry.value === value);
      let display = key === 'skills' && !option ? t('engineers.searchPanel.unknownSkill') : option?.label ?? value;
      if (key === 'keywordGroups') {
        try { const groups = JSON.parse(value) as Array<{ terms?: string[] }>; display = groups.flatMap((group) => group.terms ?? []).join(' / '); } catch { return []; }
      }
      if (key === 'skillYears') {
        const split = value.lastIndexOf(':');
        const skill = options.skills.find((entry) => entry.value === value.slice(0, split));
        if (!skill || !parameters.getAll('skills').includes(skill.value)) return [];
        return [{ key: `${key}:${index}`, label: `${t('engineers.list.search.skills')}: ${skill.label} ${t('engineers.searchPanel.skillYearsChip').replace('{years}', value.slice(split + 1))}` }];
      }
      if (key === 'onlyInTime' || key === 'onlyCommutable') return [{ key: `${key}:${index}`, label: labels[key] }];
      return [{ key: `${key}:${index}`, label: `${labels[key]}: ${display}` }];
    });
  };
  const savedBody = <div className={FILTER_BODY_CLASSES}><SavedSearchList items={items} activeId={activeId} broken={false} maxChips={3}
    chipsOf={chipsOf}
    onApply={(item) => { setActiveId(item.id); persist(items.map((entry) => entry.id === item.id ? { ...entry, lastUsedAt: new Date().toISOString() } : entry)); setTab('SEARCH'); setExpanded(true); router.push(item.query ? `${path}?${item.query}` : path, { scroll: false }); }}
    onRename={(item) => openItemDialog('RENAME', item)} onOverwrite={(item) => openItemDialog('OVERWRITE', item)} onRemove={(item) => openItemDialog('REMOVE', item)} onSaveCurrent={openSave}
    messages={{ search: t('projects.list.search.savedTable.search'), sort: t('projects.list.search.savedTable.sort'), sortRecent: t('projects.list.search.savedTable.sortRecent'), sortUpdated: t('projects.list.search.savedTable.sortUpdated'), sortName: t('projects.list.search.savedTable.sortName'), columnName: t('projects.list.search.savedTable.columnName'), columnFilters: t('projects.list.search.savedTable.columnFilters'), columnActions: t('projects.list.search.savedTable.columnActions'), countSuffix: t('projects.list.search.savedTable.countSuffix'), range: t('projects.list.search.savedTable.range'), noResults: t('projects.list.search.savedTable.noResults'), previous: t('projects.list.search.savedTable.previous'), next: t('projects.list.search.savedTable.next'), apply: t('projects.list.search.savedApply'), menuLabel: t('projects.list.search.savedMenu'), rename: t('projects.list.search.savedRename'), overwrite: t('projects.list.search.savedOverwrite'), remove: t('projects.list.search.savedRemove'), emptyTitle: t('projects.list.search.savedEmpty'), emptyAction: t('projects.list.search.savedEmptyAction'), brokenNote: t('projects.list.search.savedBroken'), storageNote: t('projects.list.search.savedStorageNote'), noCondition: t('projects.list.search.savedNoCondition'), activeLabel: t('projects.list.search.savedActive') }} testIdPrefix="engineer-list-" /></div>;
  return <div onSubmitCapture={submit} onInputCapture={(event) => { if ((event.target as HTMLElement).closest('#engineer-search-form')) window.requestAnimationFrame(markChanged); }} onCompositionStartCapture={() => setComposing(true)} onCompositionEndCapture={() => setComposing(false)}>
    <SearchPanelTabs label={t('engineers.list.search.legend')} value={tab} onValueChange={(value) => { setTab(value); setExpanded(true); }}
      headerRight={<><Tooltip content={t('projects.search.save')}><IconButton type="button" variant="ghost" size="sm" icon={<Icon name="list-plus" />} aria-label={t('projects.search.save')} onClick={openSave} /></Tooltip>
        <Tooltip content={expanded ? t('engineers.searchPanel.collapse') : t('engineers.searchPanel.expand')}><IconButton type="button" variant="ghost" size="sm" icon={<Icon name="chevron-down" className={cn('transition-transform', expanded && 'rotate-180')} />} aria-label={expanded ? t('engineers.searchPanel.collapse') : t('engineers.searchPanel.expand')} aria-expanded={expanded} onClick={() => setExpanded(!expanded)} /></Tooltip></>}
      items={[{ value: 'SEARCH', label: t('engineers.list.search.legend'), content: null }, { value: 'SAVED', label: t('projects.search.saved'), count: items.length, content: null }]} />
    <div className={cn(FILTER_BODY_CLASSES, (!expanded || tab !== 'SEARCH') && 'hidden')} hidden={!expanded || tab !== 'SEARCH'}><SearchDraftChanged.Provider value={markChanged}>{isValidElement(children) ? cloneElement(children, { key: `${String(children.key)}-${resetVersion}` }) : children}</SearchDraftChanged.Provider></div>
    <div hidden={!expanded || tab !== 'SAVED'}>{savedBody}</div>
    <div data-testid="engineer-search-summary">
      <ActiveFilterBar chips={pending ? chipsOf({ id: '', name: '', query: draftQuery, updatedAt: '' }) : activeFilters} pending={pending} formId="engineer-search-form" testIdPrefix="engineer-list-"
        onRemove={(key) => { if (pending) { const split = key.lastIndexOf(':'); const name = key.slice(0, split); const index = Number(key.slice(split + 1)); const params = new URLSearchParams(draftQuery); const entries = [...params.entries()]; const next = new URLSearchParams(entries.filter((_, i) => i !== index || entries[i]?.[0] !== name)); setPending(false); setResetVersion((value) => value + 1); router.replace(next.size ? `${path}?${next}` : path, { scroll: false }); } else { const filter = activeFilters.find((item) => item.key === key); if (filter) router.replace(filter.href, { scroll: false }); } }}
        onCancel={() => { setPending(false); setResetVersion((value) => value + 1); }}
        onClear={() => { setActiveId(null); setPending(false); setResetVersion((value) => value + 1); router.push(path, { scroll: false }); }}
        messages={{ label: t('projects.list.search.selectedLabel'), empty: t('projects.list.search.selectedEmpty'), remove: t('projects.list.search.chipRemove'), overflowLabel: t('projects.list.search.chipOverflow'), clear: t('projects.list.search.clear'), submit: t('projects.list.search.submit'), pending: t('projects.list.search.pending'), pendingHint: t('projects.list.search.pendingHint') }} />
    </div>
    {notice ? <p role="status" className="text-xs text-danger">{notice}</p> : null}
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title={t(dialogKind === 'SAVE' ? 'projects.search.save' : dialogKind === 'RENAME' ? 'projects.list.search.savedRename' : dialogKind === 'OVERWRITE' ? 'projects.list.search.savedOverwrite' : 'projects.list.search.savedRemove')} body={t('engineers.searchPanel.localNote')} panelClassName={DIALOG_PANEL_NARROW_CLASSES}
      field={dialogKind === 'SAVE' || dialogKind === 'RENAME' ? <Field label={t('engineers.searchPanel.name')}><Input value={name} maxLength={40} onChange={(event) => setName(event.target.value)} /></Field> : undefined}
      cancelLabel={t('projects.search.cancel')} confirm={<Button type="button" onClick={() => {
        if ((dialogKind === 'SAVE' || dialogKind === 'RENAME') && !name.trim()) { setNotice(t('projects.list.search.nameError')); return; }
        if (dialogKind === 'SAVE' && items.length >= 30) { setNotice(t('projects.list.search.limitError')); return; }
        const now = new Date().toISOString();
        const next = dialogKind === 'SAVE' ? [...items, { id: crypto.randomUUID(), name: name.trim(), query: savedQuery, updatedAt: now }] : dialogKind === 'REMOVE' ? items.filter((item) => item.id !== targetId) : items.map((item) => item.id !== targetId ? item : { ...item, ...(dialogKind === 'RENAME' ? { name: name.trim() } : { query: savedQuery }), updatedAt: now });
        if (persist(next)) { if (dialogKind === 'REMOVE' && activeId === targetId) setActiveId(null); setDialogOpen(false); setNotice(''); }
      }}>{t(dialogKind === 'SAVE' ? 'projects.search.save' : dialogKind === 'RENAME' ? 'projects.list.search.savedRename' : dialogKind === 'OVERWRITE' ? 'projects.list.search.savedOverwrite' : 'projects.list.search.savedRemove')}</Button>} />
  </div>;
}

/** 登録値の区分と一覧の検索条件を同じ人月表示で選ぶ。 */
export function EngineerUtilizationFilter({ initial }: { readonly initial: string }) {
  const [value, setValue] = useState(initial);
  const changed = useContext(SearchDraftChanged);
  return <>
    <input type="hidden" name="utilizationBand" value={value} data-testid="engineer-list-filter-utilization" />
    <SegmentedControl value={value} onChange={(next) => { setValue(next); changed(); }} label={t('projects.search.utilization')}
      testIdPrefix="engineer-list-utilization-" options={[
        { value: '', label: t('projects.search.all') },
        { value: 'FULL', label: t('projects.search.band.FULL') },
        { value: 'HALF_TO_FULL', label: t('projects.search.band.HALF_TO_FULL') },
        { value: 'UNDER_HALF', label: t('projects.search.band.UNDER_HALF') },
      ]} />
  </>;
}
