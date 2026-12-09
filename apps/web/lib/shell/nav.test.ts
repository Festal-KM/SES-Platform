// apps/web/lib/shell/nav.test.ts
// グローバルナビの項目表（サイドバー 5 項目 / 第 2 階層のタブ / `設定` の索引 / ボトムタブ）の固定。
//
// 🔴 ここで固定するのは 5 つ:
//    ① 🔴 **サイドバーがモックアップどおりフラットである**（下の `MOCKUP_SIDEBAR` が
//       **人間が提示した画像の写し**である。群の見出しは無い）
//    ② **404 を作らない** —— `LINK` の遷移先が `apps/web/app/(main)/**/page.tsx` に実在する
//       （推測で書かれたリンクをリポジトリの実体と突き合わせる。**未実装の画面はリンクにしない**）
//    ③ **ホストと取引先で項目集合が違う**（第二境界の表現。§3.2 / §3.1 の 2 列）
//    ④ 🔴 **第 2 階層（タブ / 索引）が、畳む前のロール条件をそのまま持っている**
//    ⑤ 業務ループ ①〜⑥ の順が**第 2 階層**に残り、取引先にも経路 5 の対象が出る（Issue #8）
//
// 🔴 **ロール別の到達集合が畳み込みの前後で一致すること自体は `tests/static/nav-reach.test.ts` が
//    証明する**（あちらが「機能が消えていない」の本体で、ここは「表のとおりに組み立てている」である）。
//    2 本に分けたのは、到達性がルート木の走査を伴うリポジトリ全体の性質であるからである。
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { TENANT_ROLES, type TenantRole } from '@ses/db';
import { currentNavSectionIndex, ICON_NAMES, matchesCurrentNavPath } from '@ses/ui';
import {
  buildBottomTabs,
  buildMainNav,
  buildNavSections,
  buildSettingsIndex,
  navHrefs,
  navItems,
  navReachableHrefs,
  navSectionsWithTabs,
  pendingNavItem,
  SETTINGS_INDEX_PATH,
  type NavGroup,
  type NavItem,
  type NavSection,
} from './nav';

const here = path.dirname(fileURLToPath(import.meta.url));
/** `apps/web/lib/shell` → `apps/web/app/(main)` */
const mainPlaneRoot = path.resolve(here, '..', '..', 'app', '(main)');

/**
 * 🔴 実在する URL の集合を**ディレクトリ走査で**作る（一覧をテストに書き写さない。書き写すと、
 *    画面が消えた / 増えたときに気づけない）。ルートグループ（`(list)` / `(auth)`）は URL に現れない。
 */
function collectRouteUrls(dir: string, segments: readonly string[]): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const urls = entries.some((entry) => entry.isFile() && entry.name === 'page.tsx')
    ? [`/${segments.join('/')}`.replace(/\/$/, '') || '/']
    : [];
  return [
    ...urls,
    ...entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
      .flatMap((entry) =>
        collectRouteUrls(
          path.join(dir, entry.name),
          entry.name.startsWith('(') ? segments : [...segments, entry.name],
        ),
      ),
  ];
}

const ROUTE_URLS = new Set(collectRouteUrls(mainPlaneRoot, []));

function labelKeysOf(groups: readonly NavGroup[]): readonly string[] {
  return [
    ...groups.flatMap((group) => (group.labelKey === null ? [] : [group.labelKey])),
    ...navItems(groups).map((item) => item.labelKey),
  ];
}

const HOST_ROLES: readonly TenantRole[] = ['OWNER', 'ADMIN', 'SALES', 'VIEWER'];
const PARTNER_ROLES: readonly TenantRole[] = ['PARTNER_ADMIN', 'PARTNER_SALES'];

// ============================================================================
// 🔴 ① 人間が提示したモックアップの写し（2026-10-03。**一次資料は画像と人間の指示**）
// ============================================================================
/**
 * 1 行 = `[項目 id, labelKey, アイコン名, Phase Badge]`。
 *
 * 🔴 **画像は群の見出しを持たない 6 項目だった**（`ホーム` / `チャット` / `人材管理` / `案件管理` /
 *    `レポート` / `設定`）。並びも画像のままである。
 * ✅ **2026-10-13（人間の指示 + 新しいモックアップ）: 2 群になった** —— 上段（群名なし）は
 *    `ホーム` / `チャット` / `人材管理` / `案件管理`、下段は **`その他`**（上に罫線）で
 *    `お知らせ` / `設定`。🔴 **`お知らせ` は `Phase 2` の印を持つ `UNAVAILABLE`** である
 *    （`F-039` / `S-032` の画面がまだ無い）。
 * ⚠️ **モックアップの `ヘルプ` は置いていない**（中身の出所が 1 つも無い。`nav.ts` の ⚠️）。
 * ✅ **2026-10-04（人間の明示指示「サイドメニューのレポートは非表示にして」）: `レポート` を外し、
 *    5 項目になった。** 🔴 **文言キー（`shell.nav.host.reports` / `shell.nav.partner.reports`）は
 *    消していない**（`U-22` の凍結。Phase 3 で戻すときに同じ語を使う）。
 * ⚠️ この並びは `CLAUDE.md` §1.3 の業務ループの順ではない（`チャット` が ① の手前に来る）。
 *    **ループの順序は第 2 階層（`案件管理` のタブ）が保つ**（下の ⑤）。
 * 🔴 **`docs/04` §3.1 は依然として「群 4 つ + 16 項目」を定めており、設計書の追随は別途行う**
 *    （`CLAUDE.md` §8.7。本タスクは `docs/**` を触らない）。したがって**この表の一次資料は
 *    人間の指示であり、docs/04 の表ではない** —— 食い違いは完了報告で申し送る。
 * 🔴 取引先の語（`自社の人材` / `公開された案件` / `自社レポート`）は**畳み込みで変えていない**
 *    （母集団が違うことを語で示すのは第二境界の常時表現。`CLAUDE.md` §3.1 / docs/04 §3.2）。
 */
const MOCKUP_SIDEBAR = {
  HOST: [
    ['home', 'shell.nav.home', 'home', null],
    // ✅ 2026-10-05: `チャット`（`S-031`）を実装したので `Phase 2` の印が外れた（リンクになった）。
    ['chat', 'shell.nav.chat', 'message-square', null],
    // ✅ 2026-10-14: ⑤ `チャット` の下に `カレンダー`。🔴 **準備中の画面であって `Phase N` では
    //    ない**（押せる = `Phase` 列は `null`）。
    ['calendar', 'shell.nav.calendar', 'calendar-clock', null],
    // ✅ 2026-10-14: ④ `案件` が `人材` の上。① ② 語は `自社案件管理` / `自社人材管理`（値だけ変更）。
    ['projects', 'shell.nav.host.projects', 'briefcase', null],
    ['engineers', 'shell.nav.host.engineers', 'users', null],
    // ✅ 2026-10-14: ③ ここから `パートナー連携` 群（罫線）。🔴 **ホストにしか無い。**
    ['partners-companies', 'shell.nav.partners.companies', 'building-2', null],
    ['partners-projects', 'shell.nav.partners.projects', 'handshake', null],
    ['partners-engineers', 'shell.nav.partners.engineers', 'user-search', null],
    // ✅ **2026-10-16（人間の明示指示「提案と提案依頼はメニューを一つにして」+「パートナー連携の
    //    ところに人材一覧の下に提案タブがあるのが自然じゃない？」）: `人材一覧` の下が `提案`。**
    // 🔴 **1 項目である**（`提案` / `提案依頼` の 2 項目をやめた）。面の切り替えは第 2 階層の
    //    `案件提案` / `人材提案` が持つ（下の `MOCKUP_SECTIONS`）。
    // 🔴 **到達集合は 1 件も変わっていない**（`nav-reach.test.ts` ① が固定する）。
    ['proposals', 'shell.nav.proposals', 'send', null],
    // ✅ 2026-10-13: ここから下段（`その他` 群）。
    ['notifications', 'shell.nav.notifications', 'bell', 'Phase 2'],
    ['settings', 'shell.nav.host.settings', 'settings', null],
  ],
  PARTNER: [
    ['home', 'shell.nav.home', 'home', null],
    ['chat', 'shell.nav.chat', 'message-square', null],
    ['calendar', 'shell.nav.calendar', 'calendar-clock', null],
    ['projects', 'shell.nav.partner.projects', 'briefcase', null],
    ['engineers', 'shell.nav.partner.engineers', 'users', null],
    // ✅ **2026-10-16: 取引先では `提案` が上段の最後である** —— `パートナー連携` 群が無いため
    //    （空の群を置かない。`nav.ts` の 🔴）。🔴 **返答期限のバッジはこの行が持つ**（下の「期限バッジ」）。
    ['proposals', 'shell.nav.proposals', 'send', null],
    // 🔴 **`パートナー連携` 群は 1 項目も無い**（群ごと出さない）。取引先にとっては「他社の一覧」
    //    であり、`CLAUDE.md` §3.1 の相互参照の禁止そのものである（`nav.ts` の 🔴）。
    // ✅ 2026-10-13: ここから下段（`その他` 群）。
    ['notifications', 'shell.nav.notifications', 'bell', 'Phase 2'],
    ['settings', 'shell.nav.partner.settings', 'settings', null],
  ],
} as const satisfies Readonly<
  Record<'HOST' | 'PARTNER', ReadonlyArray<readonly [string, string, string, string | null]>>
>;

/**
 * 🔴 第 2 階層の写し（畳み込みで消えた項目の到達手段。`buildNavSections`）。
 *    1 行 = `[セクション id, 項目 id, labelKey, 遷移先]`。
 */
const MOCKUP_SECTIONS = {
  HOST: [
    ['engineers', 'engineers', 'shell.section.engineers.list', '/engineers'],
    // ✅ **2026-10-15: `案件管理` のタブは `案件一覧` の 1 枚だけになった**（人間の明示指示）。
    //    1 枚のセクションは `navSectionsWithTabs` が外すので、**帯そのものが描かれない**。
    //    🔴 `提案` / `提案依頼` は**サイドバーへ移した**（上の `MOCKUP_SIDEBAR`）。
    ['projects', 'projects', 'shell.section.projects.list', '/projects'],
    // ✅ **2026-10-16（人間の明示指示「案件提案と人材提案でタブを分けましょうか」）: `提案` の 2 枚。**
    // 🔴 **語は「何を提案するか」である**（人間の定義。`nav.ts` の表）:
    //      `案件提案` … **人材に対して**「このような案件はどうか」を受領・送付する（`S-017`）
    //      `人材提案` … **案件に対して**「このような人材はどうか」を受領・送付する（`S-019`）
    // 🔴 **項目 id は据え置き**（`data-testid` の凍結。E2E と render テストが掴んでいる）。
    ['proposals', 'proposals', 'shell.section.proposals.received', '/proposals?view=inbox'],
    ['proposals', 'proposal-requests', 'shell.section.proposals.sent', '/proposal-requests'],
  ],
  PARTNER: [
    ['engineers', 'engineers', 'shell.section.engineers.list', '/engineers'],
    // 🔴 `共有の設定`（`S-015`。経路 4）は**取引先にだけ**在り、`候補者一覧` の直下に置く
    //    （母集団が同じ台帳であり、稼働が決まった人材の共有解除は時間勝負である。§11-13）。
    ['engineers', 'engineer-shares', 'shell.nav.partner.shares', '/engineer-shares'],
    ['engineers', 'published-engineers', 'engineers.publication.received', '/published-engineers'],
    ['projects', 'projects', 'shell.section.projects.list', '/projects'],
    // 🔴 **所属で 2 枚とも同じである**（向きは画面の中で示す。`nav.ts` の 🔴）。
    ['proposals', 'proposal-requests', 'shell.section.proposals.received', '/proposal-requests'],
    ['proposals', 'proposals', 'shell.section.proposals.sent', '/proposals?view=sent'],
  ],
} as const satisfies Readonly<
  Record<'HOST' | 'PARTNER', ReadonlyArray<readonly [string, string, string, string]>>
>;

/** 表と同じ 4 つ組にする（比較は配列どうしで行い、差分を読める形にする）。 */
function sidebarTableOf(
  groups: readonly NavGroup[],
): ReadonlyArray<readonly [string, string, string, string | null]> {
  return navItems(groups).map(
    (item) =>
      [item.id, item.labelKey, item.icon, item.phaseKey === null ? null : phaseLabel(item)] as const,
  );
}

/** `Phase N` の Badge に出る語（キーと値の対応は `packages/i18n` が持つ。ここは表との照合に使う）。 */
function phaseLabel(item: NavItem): string {
  if (item.phaseKey === 'shell.nav.note.phase2') return 'Phase 2';
  if (item.phaseKey === 'shell.nav.note.phase3') return 'Phase 3';
  throw new Error(`Phase の注記キーが表に無い: ${String(item.phaseKey)}`);
}

describe('対照: 走査が空振りしていない', () => {
  it('主平面の URL が集まっている', () => {
    expect(ROUTE_URLS.has('/')).toBe(true);
    expect(ROUTE_URLS.has('/engineers')).toBe(true);
    expect(ROUTE_URLS.has('/projects')).toBe(true);
    // ✅ 2026-10-03: `設定` の索引（6 項目に畳んだぶんの到達手段）。
    expect(ROUTE_URLS.has(SETTINGS_INDEX_PATH)).toBe(true);
    expect(ROUTE_URLS.size).toBeGreaterThan(10);
  });

  it('🔴 ロールの軸が `TENANT_ROLES` を覆っている（ロールが増えたら落ちる）', () => {
    expect([...HOST_ROLES, ...PARTNER_ROLES].sort()).toEqual([...TENANT_ROLES].sort());
  });
});

describe('🔴 ① サイドバーがモックアップどおり 2 群である（2026-10-03 / 10-04 / 10-13）', () => {
  it.each(['HOST', 'PARTNER'] as const)('%s: 群は 2 つで、下段だけが見出しと罫線を持つ', (audience) => {
    const groups = buildMainNav({ audience, role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN' });
    // 🔴 **罫線を引くのは下段だけ**である（`divided`）。既定は「余白で区切る」のままであり、
    //    群が増えるたびに線が増えないよう、**線を引く群を呼び出し側が明示する**。
    // ✅ **2026-10-14: ホストは 3 群**（`パートナー連携` が増えた）。🔴 **取引先は 2 群のまま** ——
    //    空の群を置くと「中身が見えない領域が在る」ことを示してしまう（`nav.ts` の 🔴）。
    expect(groups.map((group) => [group.id, group.labelKey, group.divided ?? false])).toEqual(
      audience === 'HOST'
        ? [
            ['primary', null, false],
            ['partners', 'shell.nav.group.partners', true],
            ['other', 'shell.nav.group.other', true],
          ]
        : [
            ['primary', null, false],
            ['other', 'shell.nav.group.other', true],
          ],
    );
  });

  it('🔴 取引先には `パートナー連携` 群が 1 つも無い（他社の一覧という示唆を作らない）', () => {
    for (const role of PARTNER_ROLES) {
      const groups = buildMainNav({ audience: 'PARTNER', role });
      // 🔴 **群ごと無い**（空の群として在るのではない）。見出しと罫線が残るだけでも示唆になる。
      expect(groups.map((group) => group.id), role).not.toContain('partners');
      expect(
        navItems(groups).filter((item) => item.id.startsWith('partners-')),
        role,
      ).toEqual([]);
      // 🔴 遷移先そのものが 1 本も現れない（`パートナー連携` の 3 画面へ到達する手段を持たない）。
      // ⚠️ 3 本は**兄弟の URL** である（`/partners` / `/partner-projects` / `/partner-engineers`。
      //    入れ子にしない理由は `nav.ts` の 🔴🔴）。接頭辞 `/partner` でまとめて拾う。
      expect(
        navHrefs(navItems(groups)).filter((href) => href.startsWith('/partner')),
        role,
      ).toEqual([]);
    }
  });

  it.each(['HOST', 'PARTNER'] as const)(
    '%s: 項目の並び・labelKey・アイコン名・Badge の有無が表どおり（6 項目。足していない / 落としていない）',
    (audience) => {
      const groups = buildMainNav({ audience, role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN' });
      expect(sidebarTableOf(groups)).toEqual(MOCKUP_SIDEBAR[audience].map((row) => [...row]));
    },
  );

  it.each([...HOST_ROLES, ...PARTNER_ROLES])('%s: ロールでサイドバーの項目が増減しない', (role) => {
    const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
    // 🔴 **ロールでは増減しない。** 出し分けは**第 2 階層**（タブと索引）が持つ
    //    （`設定` は全ロールが開ける索引であり、中身がロールで変わる）。
    // 🔴 ✅ **2026-10-14: 増減する軸は「所属」だけ**になった（`パートナー連携` 群）。所属は
    //    `memberships` の CHECK と 1 対 1 であり、**ロール名で代用しない**（`nav.ts` の 🔴）。
    expect(navItems(buildMainNav({ audience, role })).map((item) => item.id)).toEqual(
      audience === 'HOST'
        ? [
            'home',
            'chat',
            'calendar',
            'projects',
            'engineers',
            'partners-companies',
            'partners-projects',
            'partners-engineers',
            // ✅ 2026-10-16: `人材一覧` の下が `提案`（統合した 1 項目）。
            'proposals',
            'notifications',
            'settings',
          ]
        : [
            'home',
            'chat',
            'calendar',
            'projects',
            'engineers',
            // ✅ 2026-10-16: 取引先は `パートナー連携` 群が無いので上段の最後。
            'proposals',
            'notifications',
            'settings',
          ],
    );
  });

  it('🔴 アイコン名は `@ses/ui` の閉じた写像の中だけである（写像に無い名前は型エラーにもなる）', () => {
    const used = new Set(
      [...MOCKUP_SIDEBAR.HOST, ...MOCKUP_SIDEBAR.PARTNER].map(([, , icon]) => icon as string),
    );
    expect([...used].filter((icon) => !(ICON_NAMES as readonly string[]).includes(icon))).toEqual([]);
  });

  it('🔴 同じアイコンを別の項目で使い回していない（アイコンは弁別の印。docs/04 §3.1）', () => {
    for (const audience of ['HOST', 'PARTNER'] as const) {
      const icons = MOCKUP_SIDEBAR[audience].map(([, , icon]) => icon as string);
      expect(new Set(icons).size, audience).toBe(icons.length);
    }
  });

  it('🔴 Badge が付くのは未実装の項目だけ（実在する画面に `Phase N` を付けない）', () => {
    const groups = buildMainNav({ audience: 'HOST', role: 'OWNER' });
    for (const item of navItems(groups)) {
      if (item.phaseKey !== null) expect(item.reach.kind, item.id).toBe('UNAVAILABLE');
    }
    // ✅ 2026-10-13: `Phase N` を持つのは `お知らせ` の 1 件だけである（上の不変条件のとおり
    //    それは `UNAVAILABLE` でもある）。
    expect(navItems(groups).filter((item) => item.phaseKey !== null).map((item) => item.id)).toEqual([
      'notifications',
    ]);
  });

  it('🔴 ✅ 2026-10-13: 未実装の項目は `お知らせ` の 1 つだけ（`チャット` は実装済み）', () => {
    const unavailable = navItems(buildMainNav({ audience: 'HOST', role: 'OWNER' })).filter(
      (item) => item.reach.kind === 'UNAVAILABLE',
    );
    expect(unavailable.map((item) => item.id)).toEqual(['notifications']);
    // 🔴 `チャット` は `/chat` を指すリンクになった（`Phase N` の印も注記も持たない）。
    const chat = navItems(buildMainNav({ audience: 'HOST', role: 'OWNER' })).find((item) => item.id === 'chat');
    expect(chat?.reach).toEqual({ kind: 'LINK', href: '/chat' });
    expect(chat?.phaseKey).toBeNull();
    expect(chat?.noteKey).toBeNull();
  });

  it('🔴 未実装の項目を作る仕掛けは残っている（Phase 3 で `レポート` を戻すときの安全網）', () => {
    // 🔴 **呼ぶ項目が 0 になっても `pendingNavItem` を消さない**（`nav.ts` の ⚠️）。
    //    消すと「未実装の項目はリンクにしない」を機械で確かめる手段が無くなり、
    //    `href` を持った `Phase 3` の項目（押せたのに無い）を作れてしまう。
    const item = pendingNavItem('reports', 'shell.nav.host.reports', 'bar-chart-3', 'shell.nav.note.phase3');
    expect(item.reach.kind).toBe('UNAVAILABLE');
    // 🔴 型としても値としても `href` が存在しない。
    expect(Object.keys(item.reach)).toEqual(['kind']);
    expect('href' in item.reach).toBe(false);
    // 🔴 印は `Phase N` であり、注記（別の入口から開く）と混ぜない。
    expect(item.phaseKey).toBe('shell.nav.note.phase3');
    expect(item.noteKey).toBeNull();
    expect(item.badge).toBeNull();
    expect(item.sectionPaths).toEqual([]);
  });
});

describe('🔴 ② 404 を作らない（リンクの遷移先が実在する）', () => {
  it.each([...HOST_ROLES, ...PARTNER_ROLES])(
    '%s のナビ・第 2 階層・索引・ボトムタブのリンクはすべて実在する画面を指す',
    (role) => {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      const missing = navReachableHrefs({ audience, role }).filter((href) => !ROUTE_URLS.has(href));
      expect(missing).toEqual([]);
    },
  );

  it('ボトムタブのリンクもすべて実在する', () => {
    expect(navHrefs(buildBottomTabs()).filter((href) => !ROUTE_URLS.has(href))).toEqual([]);
  });
});

describe('🔴 ③ ホストと取引先で項目集合が違う（第二境界の表現）', () => {
  it('取引先にだけ「共有の設定」（S-015。経路 4）がある', () => {
    const hostTabs = buildNavSections({ audience: 'HOST', role: 'SALES' }).flatMap(
      (section) => section.items,
    );
    const partnerTabs = buildNavSections({ audience: 'PARTNER', role: 'PARTNER_SALES' }).flatMap(
      (section) => section.items,
    );
    expect(partnerTabs.map((item) => item.labelKey)).toContain('shell.nav.partner.shares');
    expect(hostTabs.map((item) => item.labelKey)).not.toContain('shell.nav.partner.shares');
    expect(navHrefs(hostTabs)).not.toContain('/engineer-shares');
  });

  it('① ② ⑥ の語が所属で異なる（母集団が違うことを語で示す）', () => {
    const host = labelKeysOf(buildMainNav({ audience: 'HOST', role: 'SALES' }));
    const partner = labelKeysOf(buildMainNav({ audience: 'PARTNER', role: 'PARTNER_SALES' }));
    for (const key of ['shell.nav.host.engineers', 'shell.nav.host.projects']) {
      expect(host).toContain(key);
      expect(partner).not.toContain(key);
    }
    for (const key of ['shell.nav.partner.engineers', 'shell.nav.partner.projects']) {
      expect(partner).toContain(key);
      expect(host).not.toContain(key);
    }
    // ✅ 2026-10-04: `レポート` の語は**どちらにも出ない**（項目ごと外した）。
    //    🔴 キー自体は `packages/i18n` に残っている（`U-22` の凍結）。
    for (const key of ['shell.nav.host.reports', 'shell.nav.partner.reports']) {
      expect(host, key).not.toContain(key);
      expect(partner, key).not.toContain(key);
    }
  });

  it('🔴 取引先には組織設定（S-035）・送信ドメイン（S-036）・監査ログ（S-041）・利用量（S-038）の項目が無い', () => {
    for (const role of PARTNER_ROLES) {
      const keys = buildSettingsIndex({ audience: 'PARTNER', role }).map((item) => item.labelKey);
      expect(keys).not.toContain('orgSettings.title');
      expect(keys).not.toContain('settings.sendingDomain.title');
      expect(keys).not.toContain('auditLogs.title');
      // 🔴 `S-038` の導線はホスト側にしか置かない（docs/04 §S-038 / F-027 AC-1）。
      expect(keys).not.toContain('usage.title');
      // 到達できるものは出す（自社の情報と、起票できるスキル辞書）。
      expect(keys).toContain('partnerCompanies.title');
      expect(keys).toContain('skillDictionary.title');
    }
  });

  it('🔴 ホストでも到達できないロールには設定の項目を出さない（押した先でホームへ戻る導線を作らない）', () => {
    for (const role of ['SALES', 'VIEWER'] as const) {
      const keys = buildSettingsIndex({ audience: 'HOST', role }).map((item) => item.labelKey);
      expect(keys).not.toContain('orgSettings.title');
      expect(keys).not.toContain('auditLogs.title');
      // 到達できるものは出す（空の索引にしない）。
      expect(keys).toContain('usage.title');
      expect(keys).toContain('partnerCompanies.title');
    }
    for (const role of ['OWNER', 'ADMIN'] as const) {
      const keys = buildSettingsIndex({ audience: 'HOST', role }).map((item) => item.labelKey);
      expect(keys).toContain('orgSettings.title');
      expect(keys).toContain('auditLogs.title');
    }
  });
});

describe('🔴 ④ 第 2 階層（タブ / 索引）が畳む前のロール条件をそのまま持っている', () => {
  it.each(['HOST', 'PARTNER'] as const)('%s: セクションとタブが表どおり', (audience) => {
    const sections = buildNavSections({
      audience,
      role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN',
    });
    const rows = sections.flatMap((section) =>
      section.items.map((item) => [
        section.id,
        item.id,
        item.labelKey,
        item.reach.kind === 'LINK' ? item.reach.href : null,
      ]),
    );
    expect(rows).toEqual(MOCKUP_SECTIONS[audience].map((row) => [...row]));
  });

  it('🔴 タブはすべてリンクである（押せないタブを置かない）', () => {
    for (const role of [...HOST_ROLES, ...PARTNER_ROLES]) {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      for (const section of buildNavSections({ audience, role })) {
        for (const item of section.items) {
          expect(item.reach.kind, `${role}/${item.id}`).toBe('LINK');
          expect(item.phaseKey, `${role}/${item.id}`).toBeNull();
          expect(item.noteKey, `${role}/${item.id}`).toBeNull();
        }
      }
    }
  });

  it('🔴 `共有の設定` のタブは取引先の `PARTNER_ADMIN` / `PARTNER_SALES` だけ（経路 4 の opt-in を動かす側）', () => {
    const withShares = [...HOST_ROLES, ...PARTNER_ROLES].filter((role) => {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      return navHrefs(buildNavSections({ audience, role }).flatMap((section) => [...section.items])).includes(
        '/engineer-shares',
      );
    });
    expect(withShares).toEqual(['PARTNER_ADMIN', 'PARTNER_SALES']);
  });

  it('🔴 セクションの語はサイドバーの同じ項目と同じキーである（所属の語を 2 箇所に持たない）', () => {
    for (const audience of ['HOST', 'PARTNER'] as const) {
      const role: TenantRole = audience === 'HOST' ? 'SALES' : 'PARTNER_SALES';
      const sidebar = new Map(
        navItems(buildMainNav({ audience, role })).map((item) => [item.id, item.labelKey]),
      );
      for (const section of buildNavSections({ audience, role })) {
        expect(section.labelKey, section.id).toBe(sidebar.get(section.id));
      }
    }
  });

  // ✅✅ **2026-10-16: 8 画面になった**（`S-048` アカウント設定。人間の明示指示。Issue #95）。
  //    🔴 **先頭に置く** —— 索引の中で唯一「自分のもの」であり、他は組織のものである。
  it('🔴 `設定` の索引は 8 画面すべてを持ちうる（`S-036` / `S-041` / `S-042` の唯一の入口）', () => {
    const owner = buildSettingsIndex({ audience: 'HOST', role: 'OWNER' });
    expect(owner.map((item) => item.id)).toEqual([
      'settings-account',
      'settings-organization',
      'settings-partner-companies',
      'settings-sending-domains',
      'settings-usage',
      'settings-retention',
      'settings-audit-logs',
      'settings-skills',
    ]);
    expect(navHrefs(owner)).toEqual([
      '/settings/account',
      '/settings/organization',
      '/settings/partner-companies',
      '/settings/sending-domains',
      '/settings/usage',
      '/settings/retention',
      '/audit-logs',
      '/skills',
    ]);
  });

  it('🔴 サイドバーの `設定` は索引（`/settings`）を指す（7 項目を直接並べない）', () => {
    const settings = navItems(buildMainNav({ audience: 'HOST', role: 'OWNER' })).find(
      (item) => item.id === 'settings',
    );
    expect(settings?.reach).toEqual({ kind: 'LINK', href: SETTINGS_INDEX_PATH });
  });
});

describe('🔴 現在地の射程（`sectionPaths`）—— 畳み込みで「どこに居るか」が消えないこと', () => {
  function itemOf(role: TenantRole, id: string): NavItem {
    const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
    const found = navItems(buildMainNav({ audience, role })).find((item) => item.id === id);
    if (found === undefined) throw new Error(`項目 ${id} が無い`);
    return found;
  }

  // ✅ **2026-10-15（人間の明示指示）: `案件管理` の射程は `/projects` だけになった。**
  // ✅ **2026-10-16: `提案` は 1 項目になり、2 枚の面を射程に持つ。**
  //    🔴 **`案件管理` の射程に `提案` の面を入れない** —— 入れると 2 項目が同時に光る
  //       （下の「現在地は 2 つ同時に光らない」が落ちる）。
  it('🔴 `案件管理` の射程は `/projects` だけで、`提案` が 2 枚の面を射程に持つ', () => {
    for (const role of [...HOST_ROLES, ...PARTNER_ROLES]) {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      expect(itemOf(role, 'projects').sectionPaths, role).toEqual(['/projects']);
      const paths = audience === 'HOST' ? ['/proposals?view=inbox', '/proposal-requests'] : ['/proposal-requests', '/proposals?view=sent'];
      expect(itemOf(role, 'proposals').reach, role).toEqual({ kind: 'LINK', href: paths[0] });
      expect(itemOf(role, 'proposals').sectionPaths, role).toEqual(paths);
      // 🔴 **`提案依頼` はサイドバーの項目ではない**（第 2 階層のタブへ移った）。
      expect(
        navItems(buildMainNav({ audience, role })).map((item) => item.id),
        role,
      ).not.toContain('proposal-requests');
    }
  });

  it('🔴 `人材管理` の射程は所属で変わる（取引先だけ `共有の設定` を含む）', () => {
    for (const role of HOST_ROLES) {
      expect(itemOf(role, 'engineers').sectionPaths, role).toEqual(['/engineers']);
    }
    for (const role of PARTNER_ROLES) {
      expect(itemOf(role, 'engineers').sectionPaths, role).toEqual(['/engineers', '/engineer-shares', '/published-engineers']);
    }
  });

  it('🔴 `設定` は索引の 8 項目（`/audit-logs` / `/skills` を含む）を射程に持つ', () => {
    // 🔴 この 2 つは `/settings` 配下に無い URL であり、前方一致では光らない。
    expect(itemOf('OWNER', 'settings').sectionPaths).toEqual([
      '/settings/account',
      '/settings/organization',
      '/settings/partner-companies',
      '/settings/sending-domains',
      '/settings/usage',
      '/settings/retention',
      '/audit-logs',
      '/skills',
    ]);
    // 🔴 取引先所属も **`S-048` には到達する**（自分の表示名・役職・パスワードは
    //    どの所属にも在る。見えるのは自分の 1 行だけで、第二境界には触れない）。
    expect(itemOf('PARTNER_SALES', 'settings').sectionPaths).toEqual([
      '/settings/account',
      '/settings/partner-companies',
      '/skills',
    ]);
  });

  it('🔴 射程は第 2 階層・索引の表から引いている（別の表を書き写していない）', () => {
    for (const role of [...HOST_ROLES, ...PARTNER_ROLES]) {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      const context = { audience, role } as const;
      const sections = buildNavSections(context);
      for (const section of sections) {
        expect(itemOf(role, section.id).sectionPaths, `${role}/${section.id}`).toEqual(
          navHrefs(section.items),
        );
      }
      expect(itemOf(role, 'settings').sectionPaths, role).toEqual(
        navHrefs(buildSettingsIndex(context)),
      );
    }
  });

  it('🔴 `ホーム` と `チャット` は射程を持たない（第 2 階層が無い）', () => {
    // 🔴 `チャット` のスレッド選択は `?thread=` のクエリであり、別の URL への遷移ではない ——
    //    タブにできる遷移先が存在しないため射程は空である（`nav.ts` の `buildMainNav` の 🔴）。
    for (const id of ['home', 'chat']) {
      expect(itemOf('OWNER', id).sectionPaths, id).toEqual([]);
    }
  });

  it('🔴 射程に含まれる遷移先はすべて実在する（404 を作らない）', () => {
    for (const role of [...HOST_ROLES, ...PARTNER_ROLES]) {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      for (const item of navItems(buildMainNav({ audience, role }))) {
        for (const candidate of item.sectionPaths) {
          expect(ROUTE_URLS.has(candidate.split('?', 1)[0] ?? candidate), `${role}/${item.id}: ${candidate}`).toBe(true);
        }
      }
    }
  });
});

// ============================================================================
// 🔴 現在地は 2 つ同時に光らない（✅ 2026-10-15 の不具合の再発防止）
// ============================================================================
/**
 * 人間の報告: 「`パートナー連携` 群の `案件一覧` / `人材一覧` を選択すると `パートナー一覧` も
 * ハイライトされてしまう」。原因は URL の形であり、判定ではない ——
 * `@ses/ui` の `isCurrentNavPath` は **完全一致 または `${href}/` の前方一致**であり、
 * **ある項目の遷移先が別の項目の遷移先の祖先になっていると 2 項目とも現在地になる**
 * （当時は `/partners` + `/partners/projects` + `/partners/engineers`）。
 *
 * 🔴 **直したのは URL（兄弟にした）であって判定ではない。** 前方一致は詳細画面
 *    （`/projects/{id}`）で親を光らせるために要る（`nav.ts` の `PARTNER_*_SECTION_PATH` の 🔴🔴）。
 * 🔴 **ここで固定するのは「どのパスでも光る項目は 1 つ以下」という不変条件そのもの**である。
 *    サイドバーの項目の下に別の項目を入れ子にした瞬間に落ちる。
 * ⚠️ 射程の作り方（`reach.href` + `sectionPaths`）は `packages/ui` の `navMatchPaths` の写しだが、
 *    **判定そのものは `matchesCurrentNavPath` を呼ぶ**（判定を 2 つ書かない）。
 */
describe('🔴 現在地は 2 つ同時に光らない（2026-10-15 の報告の再発防止）', () => {
  /** その項目が現在地になるパスの全体（`packages/ui` の `navMatchPaths` と同じ組み立て）。 */
  function matchPathsOf(item: NavItem): readonly string[] {
    return item.reach.kind === 'LINK' ? [item.reach.href, ...item.sectionPaths] : [];
  }

  function currentIdsAt(groups: readonly NavGroup[], currentPath: string): readonly string[] {
    return navItems(groups)
      .filter((item) => matchesCurrentNavPath(currentPath, matchPathsOf(item)))
      .map((item) => item.id);
  }

  it.each([...HOST_ROLES, ...PARTNER_ROLES])(
    '%s: サイドバーの遷移先・射程のどれを開いても、光る項目はちょうど 1 つ',
    (role) => {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      const groups = buildMainNav({ audience, role });
      const paths = [...new Set(navItems(groups).flatMap(matchPathsOf))];
      expect(paths.length).toBeGreaterThan(5);
      for (const currentPath of paths) {
        expect(currentIdsAt(groups, currentPath.split('?', 1)[0] ?? currentPath), `${role}: ${currentPath}`).toHaveLength(1);
      }
    },
  );

  it.each([...HOST_ROLES, ...PARTNER_ROLES])(
    '%s: 主平面の実在ルート（詳細・新規を含む）でも、光る項目は 1 つ以下',
    (role) => {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      const groups = buildMainNav({ audience, role });
      for (const currentPath of ROUTE_URLS) {
        // 🔴 0 件は許す（`/signin` のような外枠の外や、ナビの射程に無い画面が在りうる）。
        //    許さないのは **2 件以上**である。
        expect(
          currentIdsAt(groups, currentPath).length,
          `${role}: ${currentPath} で ${currentIdsAt(groups, currentPath).join(' / ')} が同時に光る`,
        ).toBeLessThanOrEqual(1);
      }
    },
  );

  it('🔴 対照: 入れ子にすると落ちる（この不変条件が実際に効いていること）', () => {
    // 🔴 2026-10-15 に直した形そのもの。**判定ではなく URL の形が原因**であることの対照である。
    const nested: readonly NavItem[] = [
      pendingNavItem('x', 'shell.nav.home', 'home', 'shell.nav.note.phase2'),
    ];
    expect(nested).toHaveLength(1); // 型の都合（下の組み立てが `NavItem` の形であることの担保）
    const groups: readonly NavGroup[] = [
      {
        id: 'primary',
        labelKey: null,
        items: [
          { ...nested[0]!, id: 'parent', reach: { kind: 'LINK', href: '/partners' } },
          { ...nested[0]!, id: 'child', reach: { kind: 'LINK', href: '/partners/projects' } },
        ],
      },
    ];
    expect(currentIdsAt(groups, '/partners/projects')).toEqual(['parent', 'child']);
  });
});

describe('🔴 ⑤ 業務ループ ①〜⑥ の順（CLAUDE.md §1.3 / docs/04 §3.1）', () => {
  // ============================================================================
  // ✅ **2026-10-16（人間の指摘「この順番にしてって指示は出してないと思う」）: 上段を
  //    `案件管理` → `人材管理` に戻した。**
  // ============================================================================
  // 🔴 **`案件 → 提案 → 提案依頼` は人間の指示ではなかった** —— `CLAUDE.md` §1.3 の業務ループを
  //    根拠に**こちらが勝手に足した並び**である（2026-10-15）。人間の明示指示は
  //    「案件管理は人材管理の上に配置する」（2026-10-14）の 1 つだけであり、**その並びに戻した。**
  // 🔴 **教訓**: 指示に無い並びを「上流資料に書いてあるから」で足すと、**人間からは自分の指示との
  //    区別がつかない**。資料を根拠にした判断は、指示そのものと分けて申し送る。
  it.each(['HOST', 'PARTNER'] as const)('%s: 上段は 案件管理 → 人材管理 で、間に何も挟まない', (audience) => {
    const primary = buildMainNav({
      audience,
      role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN',
    }).find((group) => group.id === 'primary');
    const ids = (primary?.items ?? []).map((item) => item.id);
    expect(ids.indexOf('engineers')).toBe(ids.indexOf('projects') + 1);
  });

  it('🔴 ホストの `提案` は `パートナー連携` 群の `人材一覧` の下である（人間の明示指示）', () => {
    const partners = buildMainNav({ audience: 'HOST', role: 'OWNER' }).find(
      (group) => group.id === 'partners',
    );
    expect(partners?.items.map((item) => item.id)).toEqual([
      'partners-companies',
      'partners-projects',
      'partners-engineers',
      'proposals',
    ]);
  });

  it('🔴 取引先の `提案` は上段の最後である（`パートナー連携` 群を作らないため）', () => {
    const groups = buildMainNav({ audience: 'PARTNER', role: 'PARTNER_ADMIN' });
    expect(groups.map((group) => group.id)).toEqual(['primary', 'other']);
    expect(groups.find((group) => group.id === 'primary')?.items.at(-1)?.id).toBe('proposals');
  });

  it.each(['HOST', 'PARTNER'] as const)('%s: `提案` のタブは 受信 → 送信 の 2 枚', (audience) => {
    const section = buildNavSections({
      audience,
      role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN',
    }).find((candidate) => candidate.id === 'proposals');
    if (section === undefined) throw new Error('`提案` セクションが無い');
    expect(section.items.map((item) => item.labelKey)).toEqual([
      'shell.section.proposals.received', 'shell.section.proposals.sent',
    ]);
    expect(section.items[0]?.id).toBe(audience === 'HOST' ? 'proposals' : 'proposal-requests');
    // 🔴 **2 枚あるので帯が描かれる**（`案件管理` は 1 枚なので描かれない。すぐ下の検査と対）。
    expect(navSectionsWithTabs([section]).length).toBe(1);
  });

  it.each(['HOST', 'PARTNER'] as const)('%s: `案件管理` のタブは 1 枚だけ（帯を描かない）', (audience) => {
    const sections = buildNavSections({
      audience,
      role: audience === 'HOST' ? 'OWNER' : 'PARTNER_ADMIN',
    });
    const projects = sections.find((section) => section.id === 'projects');
    expect(projects?.items.map((item) => item.id)).toEqual(['projects']);
  });

  it('🔴 取引先の `共有の設定` は `候補者一覧` の直下である（docs/04 §3.1 の 🔴）', () => {
    const engineers = buildNavSections({ audience: 'PARTNER', role: 'PARTNER_SALES' }).find(
      (section) => section.id === 'engineers',
    );
    expect(engineers?.items.map((item) => item.id)).toEqual(['engineers', 'engineer-shares', 'published-engineers']);
  });

  // 🔴 ✅ 2026-10-04: 帯の決め方が 2 段になった（`navSectionsWithTabs` でパスに依存しない
  //    絞り込みを行い、**どれを描くかは `@ses/ui` の `currentNavSectionIndex`** が決める。
  //    理由は「App Router のレイアウトがソフトナビゲーションで再描画されない」ことであり、
  //    `apps/web/app/(main)/_shell/nav-current.tsx` の島が同じ関数をクライアントでも呼ぶ）。
  //    🔴 **判定の実装は 1 つのまま**なので、ここでは「組み合わせた結果」を固定する。
  function sectionIdAt(sections: readonly NavSection[], currentPath: string): string | null {
    const withTabs = navSectionsWithTabs(sections);
    const index = currentNavSectionIndex(
      currentPath,
      withTabs.map((section) => navHrefs(section.items)),
    );
    return index < 0 ? null : (withTabs[index]?.id ?? null);
  }

  it('🔴 現在地のセクション判定（タブが 2 つ以上のときだけ帯を描く）', () => {
    const partner = buildNavSections({ audience: 'PARTNER', role: 'PARTNER_SALES' });
    expect(sectionIdAt(partner, '/engineer-shares')).toBe('engineers');
    expect(sectionIdAt(partner, '/')).toBeNull();
    // ✅ **2026-10-16: `提案` が 2 タブのセクションになったので、提案の画面では帯を描く**
    //    （2026-10-15 の 1 日だけ、`案件管理` が 1 タブで `提案` がサイドバー直行だったため
    //    どこにも帯が無かった）。🔴 **射程は詳細画面にも及ぶ**（`/proposals/{id}/approve` は
    //    `@ses/ui` の前方一致で `人材提案` の面として扱われる）。
    expect(sectionIdAt(partner, '/proposals/abc/approve')).toBe('proposals');
    expect(sectionIdAt(partner, '/proposal-requests')).toBe('proposals');
    // ホストの `人材管理` はタブが 1 つなので帯を描かない（サイドバーの項目が入口を持つ）。
    expect(sectionIdAt(buildNavSections({ audience: 'HOST', role: 'SALES' }), '/engineers')).toBeNull();
  });

  it('🔴 `navSectionsWithTabs` はパスを見ない（タブが 1 つのセクションだけを外す）', () => {
    // ✅ **2026-10-16: ホストに帯が 1 本戻った**（`提案` = `案件提案` / `人材提案` の 2 枚）。
    //    🔴 `人材管理`（1 タブ）と `案件管理`（1 タブ）は**外れたままである**。
    expect(
      navSectionsWithTabs(buildNavSections({ audience: 'HOST', role: 'SALES' })).map((s) => s.id),
    ).toEqual(['proposals']);
    // 取引先: `共有の設定` が在るので `人材管理` も 2 タブとして残る（帯は 2 本のセクションに在る）。
    expect(
      navSectionsWithTabs(buildNavSections({ audience: 'PARTNER', role: 'PARTNER_SALES' })).map(
        (s) => s.id,
      ),
    ).toEqual(['engineers', 'proposals']);
  });

  it('🔴 セクションの射程は互いに重ならない（帯が 2 本出る状態を作れない）', () => {
    for (const role of [...HOST_ROLES, ...PARTNER_ROLES]) {
      const audience = PARTNER_ROLES.includes(role) ? 'PARTNER' : 'HOST';
      const all = navSectionsWithTabs(buildNavSections({ audience, role })).flatMap((section) =>
        navHrefs(section.items),
      );
      expect(new Set(all).size, role).toBe(all.length);
    }
  });
});

describe('モバイルのボトムタブ（docs/04 §3.4。2026-10-03 にサイドバーの項目へ合わせた）', () => {
  it('ホーム / 案件 / 人材 / チャット の 4 つ（5 つ目の「その他」は描画側が持つ）', () => {
    // ✅ **2026-10-14: サイドバーと同じ順にした**（`案件` が `人材` の手前）。
    //    🔴 同じ項目がデバイスで別の順に並ぶと、迷ったときにデスクトップの記憶が使えない。
    expect(buildBottomTabs().map((tab) => tab.id)).toEqual(['home', 'projects', 'engineers', 'chat']);
  });

  it('🔴 タブのアイコンはサイドバーの同じ項目と同じである（端末で見え方を変えない。docs/04 §3.4）', () => {
    const sidebar = new Map(
      navItems(buildMainNav({ audience: 'HOST', role: 'SALES' })).map((item) => [item.id, item.icon]),
    );
    for (const tab of buildBottomTabs()) {
      expect(tab.icon, tab.id).toBe(sidebar.get(tab.id));
    }
  });

  it('🔴 タブの id はサイドバーの 5 項目の部分集合である（「その他」の中身と食い違わせない）', () => {
    const ids = new Set(navItems(buildMainNav({ audience: 'HOST', role: 'SALES' })).map((item) => item.id));
    for (const tab of buildBottomTabs()) expect(ids.has(tab.id), tab.id).toBe(true);
  });

  it('🔴 ✅ 2026-10-05: チャットのタブはリンクになった（`/chat` が実在する）', () => {
    const chat = buildBottomTabs().find((tab) => tab.id === 'chat');
    expect(chat?.reach).toEqual({ kind: 'LINK', href: '/chat' });
    expect(chat?.phaseKey).toBeNull();
    // 🔴 タブはすべてリンクである（押せないタブを置かない）。
    expect(buildBottomTabs().every((tab) => tab.reach.kind === 'LINK')).toBe(true);
  });
});

describe('🔴 案件提案（`S-017`）の返答期限バッジ（docs/04 §3.1 取引先列。T-12-21）', () => {
  /**
   * ✅ **2026-10-16: `提案` の 1 項目に畳んだので、期限はその行が持つ**（タブには複製しない。
   *    下の検査）。サイドバーはどの画面でも見えている唯一の面であり、ここから期限が消えると
   *    取引先（1 日 4〜5 時間の主利用者。`CLAUDE.md` §1.2）が返答期限に気づけない ——
   *    **その条件は満たしたままである。**
   * 🔴 **バッジを押して着く先が `案件提案` である**（統合した項目の `href` がタブの 1 枚目。
   *    `nav.ts` の 🔴）。期限のある面に 1 クリックで着く。
   */
  function badgeOf(groups: readonly NavGroup[]): NavItem['badge'] {
    return navItems(groups).find((item) => item.id === 'proposals')?.badge ?? null;
  }

  it('取引先所属で残り時間が渡されたときだけ付く', () => {
    const withDue = buildMainNav({
      audience: 'PARTNER',
      role: 'PARTNER_SALES',
      proposalRequestDueText: '残り 2 日',
    });
    // 🔴 `dotLabelKey` はアイコンのみの形態で点に添える語（T-22-05 のレビュー指摘 11）。
    //    **期限の値と別のキーである**（点には件数も期限も出さない。`CLAUDE.md` §3.1 / `F-004 AC-4`）。
    expect(badgeOf(withDue)).toEqual({
      labelKey: 'shell.nav.proposalRequests.due.label',
      text: '残り 2 日',
      dotLabelKey: 'shell.nav.proposalRequests.due.dot',
    });

    const withoutDue = buildMainNav({ audience: 'PARTNER', role: 'PARTNER_SALES', proposalRequestDueText: null });
    expect(badgeOf(withoutDue)).toBeNull();
    // 渡されない（未指定）ときも付かない。
    expect(badgeOf(buildMainNav({ audience: 'PARTNER', role: 'PARTNER_SALES' }))).toBeNull();
  });

  it('🔴 ホストには付かない（docs/04 §3.1 の表はバッジを取引先列にしか書いていない）', () => {
    const host = buildMainNav({ audience: 'HOST', role: 'SALES', proposalRequestDueText: '残り 2 日' });
    expect(badgeOf(host)).toBeNull();
  });

  it('🔴 バッジを持つのは 1 項目だけ（他の項目に件数・期限を配らない）', () => {
    const items = navItems(
      buildMainNav({
        audience: 'PARTNER',
        role: 'PARTNER_SALES',
        proposalRequestDueText: '残り 2 日',
      }),
    );
    expect(items.filter((item) => item.badge !== null).map((item) => item.id)).toEqual([
      'proposals',
    ]);
  });

  it('🔴 第 2 階層のタブに期限を複製しない（同じ値を 2 箇所に出すと片方だけ古くなる）', () => {
    const sections = buildNavSections({
      audience: 'PARTNER',
      role: 'PARTNER_SALES',
      proposalRequestDueText: '残り 2 日',
    });
    for (const section of sections) {
      for (const item of section.items) expect(item.badge, item.id).toBeNull();
    }
  });

  it('🔴 バッジの文字列は渡された値そのままである（件数を組み立てない）', () => {
    // 🔴 `formatRemaining` の結果をそのまま運ぶだけであり、このモジュールは数を数えない
    //    （件数は他社情報の示唆になりうる。`CLAUDE.md` §3.1 / `F-004 AC-4`）。
    const items = buildMainNav({ audience: 'PARTNER', role: 'PARTNER_SALES', proposalRequestDueText: '残り 1 時間' });
    expect(badgeOf(items)?.text).toBe('残り 1 時間');
    expect(badgeOf(items)?.text).not.toMatch(/\d+\s*件/);
  });
});
