// packages/i18n/src/index.ts
// 🔴 ユーザー向け文言の唯一の置き場所（CLAUDE.md §3.5 / BR-32 / docs/05 §15.2）。
//    コンポーネント・API ハンドラ・エラークラスに文言をベタ書きしない。
//    サーバは `messageKey` だけを返し、文言の組み立ては表示側が本カタログで行う。
//
// 🔴 プロダクト名は `product.name` の 1 トークンだけを出所にする（docs/04 U-01）。
//    リテラルは `glossary.ts` の `PRODUCT_NAME` の 1 行だけにあり、名称を含む他の文言もそこから組み立てる。
//    改称はその 1 行の差し替えで済む（T-10-01。`tests/static/product-name-single-key.test.ts`）。
// 🔴 境界と責任に関わる語（提案 / 案件提案 / 公開 / 共有 / 承認 / 送信 / 見送り / 辞退 …）と
//    4 つの「うまくいかなかった」の表示語は `glossary.ts` を参照する（docs/02 §7.11 / T-10-01）。
//
// T-03-01（SP-03）で S-001（サインイン）と §15.1 のうち本タスクで到達しうるエラーの
// キーを置いた。**後続タスクはキーを追加するだけで、この構造を変えない。**
import { GLOSSARY, OUTCOME_LABELS, PRODUCT_NAME, PRODUCT_SHORT_NAME } from './glossary.js';

export {
  GLOSSARY,
  OUTCOME_KINDS,
  OUTCOME_LABELS,
  PRODUCT_NAME,
  PRODUCT_SHORT_NAME,
  type OutcomeKind,
} from './glossary.js';

/** 対応ロケール。当面は日本語のみ（追加時はカタログを 1 つ増やす）。 */
export const LOCALES = ['ja'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ja';

const ja = {
  'projects.detail.status.pending': 'ステータスの更新が終わるまでお待ちください。',
  'projects.detail.status.change': 'ステータスを変更',
  'projects.detail.status.busy': '編集中のセクションを保存またはキャンセルしてから変更してください。',
  'projects.detail.status.failed': 'ステータスを変更できませんでした。もう一度お試しください。',
  'projects.detail.copy.kind': '完了',
  'projects.detail.copy.done': 'コピーしました',
  'projects.detail.copy.dismiss': '閉じる',
  'projects.detail.copy.subject': '案件詳細',
  'projects.cards.related.unavailable': '件数は未対応',
  'projects.cards.related.published': '公開先',
  'projects.cards.related.publishRequests': '公開申請',
  'projects.cards.requirement.unregistered': '未登録',
  'projects.cards.related.proposals': '提案',
  'projects.cards.related.requests': '提案依頼',
  'projects.cards.related.contracts': '契約',
  'projects.cards.related.assignments': '稼働情報',
  'projects.cards.related.count': '件',
  'projects.cards.visibility.unpublished': '未公開',
  'projects.cards.visibility.unpublishedNote': '取引先には公開されていません。',
  'projects.cards.copyId': '案件IDをコピー',
  'projects.cards.summary.show': '全文を表示',
  'projects.cards.summary.hide': '折りたたむ',
  'projects.cards.requirementsOverflow': '表は横にスクロールできます。',
  'projects.cards.field.settlementHours': '精算時間',
  'projects.cards.rangeSeparator': '～',
  'projects.cards.rateRequired': '選択した範囲の具体的な稼働率を％で入力してください。',
  'projects.cards.refreshing': '更新中です。完了後に編集できます。',
  'projects.cards.edit': '編集',
  'projects.cards.save': '保存',
  'projects.cards.saved': '保存しました。',
  'projects.cards.failed': '保存できませんでした。入力内容を確認して、もう一度保存してください。',
  'projects.cards.invalid': 'の入力内容を確認してください。',
  'projects.cards.requiredMark': ' *',
  'projects.cards.yenMonth': '円/月',
  'projects.cards.percent': '%',
  'projects.cards.days': '日',
  'projects.cards.hours': '時間',
  'projects.cards.remove': '削除',
  'projects.cards.addRequirement': '要件を追加',
  'projects.cards.required': '必須要件',
  'projects.cards.preferred': '尚可要件',
  'projects.cards.moneyHint': '金額は円単位の月額です。卸単価は固定額で登録します。',
  'projects.cards.summaryHint': '手動で保存したサマリを優先します。空欄で保存すると基本情報から生成します。取引先に貼る文面なので、エンド企業名・想定仕入単価・備考は書かないでください。',
  'projects.cards.unitPriceShared': '卸単価は公開先の取引先にも表示されます。',
  'projects.cards.requirementPublicNotice': '要件の自由記述は公開先の取引先が読みます。',
  'projects.cards.notesHostOnly': '備考とコピー用サマリは取引先の画面に表示されません（公開メモだけが公開先に表示されます）。',
  'projects.cards.visibility': '公開先・公開申請',
  'projects.cards.proposals': '提案状況',
  'projects.cards.discardTitle': '未保存の変更があります',
  'projects.cards.discardBody': '編集中のセクションの変更を破棄して、別のセクションを編集しますか？',
  'projects.cards.continue': '編集を続ける',
  'projects.cards.discard': '変更を破棄する',
  'projects.cards.field.name': '案件名',
  'projects.cards.field.status': 'ステータス',
  'projects.cards.field.category': 'カテゴリ',
  'projects.cards.field.sourceKind': '案件区分',
  'projects.cards.field.publicSummary': '業務概要',
  'projects.cards.field.developmentPhases': '開発フェーズ',
  'projects.cards.field.developmentMethod': '開発方式',
  'projects.cards.field.utilizationRate': '稼働率',
  'projects.cards.field.remoteMode': '稼働形態',
  'projects.cards.field.prefecture': '勤務地（都道府県）',
  'projects.cards.field.locationDetail': '勤務地・最寄駅',
  'projects.cards.field.startDate': '開始時期',
  'projects.cards.field.endDate': '終了時期',
  'projects.cards.field.headcount': '募集人数',
  'projects.cards.field.parallelOk': '並行提案可否',
  'projects.cards.field.unitPrice': '卸単価',
  'projects.cards.field.internalUnitPrice': '想定仕入単価',
  'projects.cards.field.settlementMinHours': '精算時間下限',
  'projects.cards.field.settlementMaxHours': '精算時間上限',
  'projects.cards.field.paymentSiteDays': '支払いサイト',
  'projects.cards.field.distribution': '商流',
  'projects.cards.field.distributionLimit': '商流制限',
  'projects.cards.field.endClientName': 'エンドクライアント',
  'projects.cards.field.upperCompanyName': '上位会社',
  'projects.cards.field.assigneeUserId': '担当者',
  'projects.cards.field.publicMemo': '公開メモ',
  'projects.cards.field.remarks': '備考',
  'projects.cards.field.copySummary': 'コピペ用サマリ',
  'projects.cards.field.id': '案件ID',
  'projects.cards.field.createdAt': '作成日時',
  'projects.cards.field.updatedAt': '更新日時',
  'projects.cards.field.origin': '後任募集の生成元',
  'projects.cards.field.requirements': '要件',
  'projects.cards.requirement.skill': 'スキル',
  'projects.cards.requirement.years': '経験年数',
  'projects.cards.requirement.freeText': '自由記述',
  'projects.cards.title.basic': '案件情報',
  'projects.cards.title.content': '必須要件・尚可要件',
  'projects.cards.title.summary': '業務概要',
  'projects.cards.title.publish': '公開状況',
  'projects.cards.title.history': '変更履歴',
  'projects.cards.tab.label': '案件詳細の表示切替',
  'projects.cards.tab.overview': '基本情報',
  'projects.cards.tab.requirements': 'スキル・要件',
  'projects.cards.tab.working': '勤務・契約条件',
  'projects.cards.tab.related': '管理・関連情報',
  'projects.cards.summary.label': '主要条件',
  'projects.cards.summary.unset': '未設定',
  'projects.cards.summary.location': '勤務地',
  'projects.cards.history.note': '項目ごとの変更履歴は、監査ログ（設定 > 監査ログ）で確認できます。',
  'projects.cards.tabDiscardBody': '編集中のセクションの変更を破棄して、タブを切り替えますか？',
  'projects.cards.visibilityDiscardBody': '編集中の変更を破棄して、公開状況へ移動しますか？',
  'projects.cards.title.development': '開発条件',
  'projects.cards.title.working': '稼働条件',
  'projects.cards.title.commercial': '単価・契約条件',
  'projects.cards.title.company': '企業・担当',
  'projects.cards.title.notes': 'メモ・サマリ',
  'projects.cards.section.basic': '基本情報',
  'projects.cards.section.content': 'スキル要件',
  'projects.cards.section.commercial': '商流',
  'projects.cards.title.price': '単価情報',
  'projects.cards.section.notes': '特記事項',
  'projects.cards.field.internalMemo': '内部メモ',
  'projects.cards.title.management': '管理情報',
  'projects.cards.title.related': '関連情報',
  'auth.accounts.role': 'ロール',
  'auth.accounts.account': 'アカウント',
  'auth.accounts.company': 'テナント',
  'auth.accounts.standard': '通常の画面確認',
  'auth.accounts.twoFactor': '2FAの検証',
  'auth.accounts.submit': 'このアカウントでログイン',
  'auth.accounts.submitting': '認証中…',
  'auth.accounts.error': 'このアカウントでログインできません。別のアカウントを選ぶか、管理者に確認してください。',
  'auth.accounts.emailMethod': 'メールアドレスでログイン',
  'auth.accounts.accountMethod': 'アカウント選択に戻る',
  'auth.accounts.platformLink': '運営コンソールにログイン',
  'auth.accounts.tenantLink': '利用者のログインに戻る',
  'auth.accounts.role.OWNER': '自社オーナー',
  'auth.accounts.role.ADMIN': '自社管理者',
  'auth.accounts.role.SALES': '自社営業',
  'auth.accounts.role.VIEWER': '閲覧専用',
  'auth.accounts.role.PARTNER_ADMIN': '取引先管理者',
  'auth.accounts.role.PARTNER_SALES': '取引先営業',
  'auth.accounts.role.PLATFORM_OWNER': '運営管理者',
  'auth.accounts.role.PLATFORM_SUPPORT': '運営サポート',
  // --- プロダクト（docs/04 U-01。表示箇所はヘッダとサインイン系の画面に限る）---
  'product.name': PRODUCT_NAME,
  // 🔴 狭い場所（サイドバーのロゴ）で使う短い呼び名。`glossary.ts` の 🔴 を参照。
  'product.shortName': PRODUCT_SHORT_NAME,

  // --- F-028 非本番環境のバナー（docs/04 §3.5 / docs/05 §13.5 / CLAUDE.md §11.1。T-10-05）---
  // 🔴 `production` のキーは存在しない（バナー自体を描かない。`F-028 AC-3`）。
  //    キーの集合は `packages/ui` の `EnvironmentBannerMessages`（`production` を除いた 4 値）と
  //    一致しており、環境が増えれば `apps/web/app/_components/environment-banner.tsx` が
  //    型エラーで止まる（キーを足し忘れて黙って空になる経路は無い）。
  'env.development': '開発環境 — 外部送信はすべてモックです',
  'env.demo': 'デモ環境 — 送信は行われません。表示されているデータはすべて架空のものです',
  // 🔴 3 点を「送信されないもの / 送信されないが代替手段があるもの / 実際に届くもの」の順に並べる
  //    （`U-07` / `F-028 AC-2` / Issue #9 / #10）。**「メールは一切送信されません」とも
  //    「すべてのメールが届きます」とも書かない** —— 前者は自社メンバー宛が届く事実と矛盾し、
  //    届いたメールを見た利用者が「提案も届いている」と誤解する（docs/01 `R-2`）。
  'env.sandbox':
    'サンドボックス環境 — 取引先への提案・面談調整・契約書・署名依頼、および取引先の担当者宛のメール（招待を含む）は送信されません。取引先の招待は、画面に表示されるリンクをお渡しください。自社メンバー宛の招待・期限のお知らせは、お使いのアドレスに実際に届きます。それ以外は本番と同じ動作です',
  'env.staging': '検証環境 — 外部サービスは各社の検証用エンドポイントに接続しています',

  // ==========================================================================
  // 共通外枠（ヘッダ + グローバルナビ + モバイルのボトムタブ + 管理平面の横並びタブ）
  // docs/04 §3.1 / §3.4 / §7.5。T-12-20。
  // ==========================================================================
  // 🔴 ナビの項目は**すべて**ここから引く（画面にベタ書きしない。CLAUDE.md §3.5 / BR-32）。
  // 🔴 並びは `CLAUDE.md` §1.3 の業務ループ ①〜⑥ の順である
  //    （docs/04 §3.1「ナビの並びがループの順序と一致していること自体が、利用者にループを教える」）。
  //    **順序を変えない。**
  // 🔴 **SP-22 T-22-05（docs/04 改訂 16。人間の決定 2026-09-29）でステージ番号の接頭辞
  //    （`① 人材` …）を外し、代わりに日本語 4 群（`営業` / `連絡` / `分析` / `設定`）で構造化した。**
  //    変えたのは**値だけ**であり、キーは 1 つも動かしていない（`U-22` / §11-26 の凍結）。
  //    根拠（§11-21）: 番号は順序を読ませる手段の 1 つであって順序そのものではなく、丸数字は
  //    日本語の本文中で 1 文字ぶんの重さを持つため、**8 項目のラベルの先頭 2 文字を毎回潰していた**。
  //    群の見出しと余白が、番号と同じ「まとまりと順序」をラベルの文字を奪わずに表す。
  // 🔴 ホストと取引先で語が違う項目は別キーにする（同じ画面でも母集団が違う。docs/04 §3.2）。
  //    語が同じもの（提案 / 案件提案 / 面談・結果 / チャット / タスク）は 1 キーを共有する。
  'shell.nav.label': 'グローバルナビ',
  // ✅ 2026-10-13（Issue #93 = B）: サイドバーのロゴのブロックと下端。
  // 🔴 ロゴのロックアップの 2 段目（`BizOrch` の下に入る語）。**値であって新しいキーではない。**
  'shell.sidebar.tagline': 'for Engineering Service',
  'shell.sidebar.note': '可能性を、もっとシンプルに。',
  // ==========================================================================
  // ✅ 2026-10-03（人間の明示指示 + モックアップ 5 枚）: サイドバーを **6 項目のフラット**に畳んだ
  // ==========================================================================
  // 🔴 **群の見出し（`営業` / `連絡` / `分析` / `設定`）はサイドバーに描かれなくなった。**
  //    🔴 **キーは消さない**（`docs/04` `U-22` の凍結。`tests/static/i18n-key-freeze.test.ts`）——
  //    値も語として正しいままであり、群で構造化する形に戻す判断（人間の判断事項）の余地を残す。
  // 🔴 **畳み込みで変えたのは値だけ**（キーは 1 つも動かしていない）:
  //      `shell.nav.host.engineers` 人材 → **人材管理** / `shell.nav.host.projects` 案件 → **案件管理** /
  //      `shell.nav.host.reports` 実績 → **レポート** / `shell.nav.partner.reports` → **レポート（自社分）**
  //    モックアップのラベルがこの 4 語であり、`docs/04` §3.1 の表の語より人間の画像が優先する。
  // 🔴 **取引先の語（`自社の人材` / `公開された案件`）は変えない** —— 母集団が違うことを語で示すのは
  //    第二境界の常時表現（`CLAUDE.md` §3.1 / docs/04 §3.2）であり、モックアップはホスト側の画面である。
  'shell.nav.group.sales': '営業',
  'shell.nav.group.comms': '連絡',
  'shell.nav.group.analytics': '分析',
  // ✅ 2026-10-13（人間の指示「設定とお知らせはサイドバーの下部にする。区切り線を入れる。その他と入れる」）。
  'shell.nav.group.other': 'その他',
  // ==========================================================================
  // ✅ 2026-10-14（人間の明示指示）: `自社` と `パートナー` を語で分けた
  // ==========================================================================
  // 指示は 5 点:
  //   ① `人材管理` → **`自社人材管理`** / ② `案件管理` → **`自社案件管理`**
  //   ③ **`パートナー連携` という群**（`その他` と同じ位置づけ）を作り、`パートナー一覧` /
  //      `案件一覧` / `人材一覧` を置く
  //   ④ `案件管理` を `人材管理` の**上**に置く / ⑤ `チャット` の下に **`カレンダー`**
  //
  // 🔴 **変えたのは値だけ**である（`shell.nav.host.engineers` / `shell.nav.host.projects` の
  //    キーは動かしていない。`U-22` の凍結 / `tests/static/i18n-key-freeze.test.ts`）。
  // 🔴 **取引先の語（`自社の人材` / `公開された案件`）は変えない** —— 取引先には
  //    `パートナー連携` 群そのものを出さない（`lib/shell/nav.ts` の 🔴。`CLAUDE.md` §3.1
  //    「パートナー同士が相互に参照できる経路を 1 つも作らない」）ため、取引先の画面では
  //    `自社` と対比すべき相手が存在せず、語を足すと**存在しない対比**を示すことになる。
  'shell.nav.group.partners': 'パートナー連携',
  // 🔴 群の中では母集団が `パートナー` であることを**群名が**担う（項目名に `パートナーの` を
  //    重ねない）。アイコンのみの形態では群名が消えるが、そのときは `title` に項目名が出る。
  'shell.nav.partners.companies': 'パートナー一覧',
  'shell.nav.partners.projects': '案件一覧',
  'shell.nav.partners.engineers': '人材一覧',
  // 🔴 `カレンダー`（面談・契約満了・稼働開始の予定面）。出所は未確定（Issue #102 の既定 = C）。
  'shell.nav.calendar': 'カレンダー',
  'shell.nav.home': 'ホーム',
  'shell.nav.host.engineers': '自社人材管理',
  'shell.nav.host.projects': '自社案件管理',
  'shell.nav.host.candidates': '候補を探す',
  'shell.nav.proposals': '提案一覧',
  'shell.nav.proposalRequests': '案件提案',
  'shell.nav.interviews': '面談・結果',
  'shell.nav.host.contracts': '契約',
  'shell.nav.host.assignments': '稼働',
  'shell.nav.host.reports': 'レポート',
  'shell.nav.host.settings': '設定',
  'shell.nav.partner.engineers': '自社の人材',
  'shell.nav.partner.projects': '公開された案件',
  'shell.nav.partner.candidates': '自社の候補を探す',
  // 🔴 経路 5（Issue #8）: 取引先にも ⑤ ⑥ に当たる 2 項目を出す（`営業` 群の中の位置は不変）。
  //    遷移先はホストの S-025 / S-029 ではなく開示項目を BR-66 に固定した専用画面
  //    （S-045 / S-044）であり、どちらも未実装である。
  'shell.nav.partner.contracts': '自社が当事者の契約',
  'shell.nav.partner.assignments': '自社エンジニアの稼働',
  'shell.nav.partner.shares': '共有の設定',
  // 🔴 ✅ 2026-10-03: 値を `レポート（自社分）`（9 文字）→ `自社レポート`（6 文字）に縮めた。
  //    **キーは動かしていない**（`U-22` の凍結。値は変えてよい）。
  //    実測（デモ環境 / 取引先 / 1280px）: サイドバーの項目は アイコン + ラベル + `Phase 3` の
  //    バッジで、ラベルに残る幅は約 96px しか無く、**`レポート（自社...` で省略記号に落ちていた**
  //    （= ナビ項目が自分の名前を表示できていない）。🔴 **幅を広げる側は採らない** ——
  //    サイドバーの幅は §7.1 の `xl` の定め（約 200px）であり、1 項目のために動かす値ではない。
  //    🔴 **母集団が自社分だけであることは語に残す**（`自社` を落とさない。§3.2 / `F-004 AC-4`）。
  'shell.nav.partner.reports': '自社レポート',
  // 🔴 群名は `設定` に揃える（docs/04 §3.1 の 4 群）。**中身が自社分だけであることは項目が示す**
  //    （群名に括弧書きを持たせると、アイコンのみの形態で語が消えたときに情報が失われる）。
  'shell.nav.partner.settings': '設定',
  'shell.nav.chat': 'チャット',
  // ✅ 2026-10-13: サイドバーの `その他` 群（🔴 画面は Phase 2 = `F-039` / `S-032` なので
  //    **リンクにしない**。印は無彩色の `Phase 2` Badge）。
  'shell.nav.notifications': 'お知らせ',
  'shell.nav.tasks': 'タスク',
  // 🔴 未実装の画面は**リンクにせず**印を添える（404 を作らない）。
  //    🔴 `Phase 2` / `Phase 3` は **無彩色の Badge** として描く（docs/04 §3.1 の改訂 16。
  //    注記テキストを置き換えたもの。色を持たせない = 未実装は障害でも注意でもない）。
  //    「案件から / 提案から開きます」は、実在はするが単独の URL を持たない画面（S-016 / S-024）で
  //    あり、**`Phase N` とは別物である**（利用者が取るべき行動が違う）。
  'shell.nav.note.phase2': 'Phase 2',
  'shell.nav.note.phase3': 'Phase 3',
  'shell.nav.note.fromProject': '案件から開きます',
  'shell.nav.note.fromProposal': '提案から開きます',
  // --- ✅ 2026-10-03: 第 2 階層（セクション内のタブ）---
  // 🔴 サイドバーを 6 項目に畳んだぶんの**到達手段**である（`lib/shell/nav.ts` の
  //    `buildNavSections`）。語は**セクションの中で何の一覧か**を答えるものにする
  //    （`人材管理` の中に `人材` があっても何も伝わらない）。
  // 🔴 `共有の設定` / `提案` / `案件提案` は**既存のキーを共有する**（同じ画面に 2 つの語を作らない）。
  'shell.section.label': 'セクション内の切替',
  'shell.section.engineers.list': '候補者一覧',
  'shell.section.projects.list': '案件一覧',
  // ✅ 2026-10-16（人間の明示指示「案件提案と人材提案でタブを分けましょうか」）: `提案` セクションの
  //    2 つの面。🔴 **語は「何を提案するか」で分ける**（`提案` / `案件提案` は
  //    *レコードを誰が作ったか* の名であり、営業の語ではなかった）。上の
  //    `shell.nav.partners.projects` / `.engineers`（案件一覧 / 人材一覧）と並びが揃う。
  //    🔴 **キーは消していない**（`shell.nav.proposals` / `.proposalRequests` は
  //    サイドバーの項目名と期限バッジが使い続ける。`U-22` の凍結）。
  'shell.section.proposals.received': '受信した提案',
  'shell.section.proposals.sent': '送信した提案',
  'proposals.exchange.people': '人材提案',
  'proposals.exchange.projects': '案件提案',
  'proposals.exchange.internal': '社内の提案管理',
  'proposals.exchange.inboxScope': 'パートナーから届いた人材提案を表示しています。',
  'proposals.exchange.sentScope': '自社から送った人材提案を表示しています。',
  'proposals.exchange.draftScope': '送信前の人材提案を表示しています。',
  'proposals.exchange.inboxEmpty': '受信した人材提案はありません。',
  'proposals.exchange.sentEmpty': '送信した人材提案はありません。',
  'proposals.exchange.draftsEmpty': '下書きはありません。',
  'proposals.exchange.hostReceived': '受信した人材提案',
  'proposals.exchange.drafts': '下書き',
  'proposals.exchange.partnerSent': '送信した人材提案',
  'proposals.exchange.hostSent': '送信した案件提案',
  'proposals.exchange.partnerReceived': '受信した案件提案',
  'proposals.exchange.management': '社内の提案管理を開く',
  'proposals.exchange.inbox': '受信した人材提案へ戻る',
  'shell.section.proposals.projects': '案件提案',
  'shell.section.proposals.engineers': '人材提案',
  // --- ヘッダ（docs/04 §3.1 の 5 要素）---
  // 🔴 スコープ表示はパートナー所属で「組織名 ＞ 自社名」の 2 段（第二境界の常時表現。§3.2）。
  'shell.header.scope.organizationLabel': '所属組織',
  'shell.header.scope.ownCompanySuffix': '（御社）',
  'shell.header.notifications': '通知',
  // --- ✅ 2026-10-02（人間のブリーフ）: 上部バーの検索の入口（`GlobalSearchBox`）---
  // 🔴 **見た目は入力欄だが実体は遷移である**（動かない検索窓を作らない。
  //    `packages/ui/src/components/global-search-box.tsx` の 🔴）。語は「検索」で固定する。
  'shell.header.search.label': '検索',
  // 🔴 母集団を明示する（何が検索できるのかを placeholder が答える）。
  'shell.header.search.placeholder': '案件・人材・提案を検索',
  // 🔴 近道の表示。**記号をコードに書かない**（Windows では `Ctrl+K` になるため、
  //    部品ではなくカタログが持つ）。⚠️ キーバインド自体は Phase 2 である。
  'shell.header.search.shortcut': '⌘K',
  // ✅ 2026-10-02: 🔴 **`⌘K` と `Ctrl+K` をプラットフォームで出し分ける**（モックアップ 1 枚目が
  //    `⌘K` / 2 枚目が `Ctrl+K`）。既定は `Ctrl+K` で、macOS でだけ上の語に差し替える
  //    （判定は `apps/web/app/(main)/_shell/global-search.tsx`。**記号はここ 1 箇所が持つ**）。
  'shell.header.search.shortcutDefault': 'Ctrl+K',
  // ✅ 2026-10-02: 自分（会社名 + 氏名 + アバター）の `DropdownMenu`（§3.1 改訂 23）。
  //    🔴 項目は**実在する画面への遷移**と**サインアウト**だけにする（`自分の設定` に相当する
  //    画面は無いので置かない = 404 を作らない）。
  'shell.header.account.menu': '自分のメニュー',
  'shell.header.account.signOut': 'サインアウト',
  // 🔴 上限インジケータは 80% 超のときだけ出す。件数で出し、金額は出さない（F-027 AC-6 / BR-24）。
  'shell.header.usage.nearing': '上限に接近',
  'shell.header.usage.reached': '上限に到達',
  // 🔴 AI が 1 日のコスト上限で停止しているときは、残量ではなく「停止中」と理由を出す。
  'shell.header.usage.stopped': 'AI 機能 停止中',
  // 🔴 サイドバーの 2 形態（展開 / アイコンのみ）の切替（docs/04 §3.1 / SP-22 T-22-05）。
  //    🔴 **方向を断定しない語にする** —— 既定は `xl` 以上で展開 / `xl` 未満でアイコンのみであり、
  //    トグルは「既定と逆の形態にする」ものなので、`折りたたむ` と書くと `xl` 未満で嘘になる
  //    （実装の理由は `packages/ui/src/components/sidebar.tsx` 冒頭）。
  'shell.sidebar.toggle': 'サイドバーの表示を切り替える',
  // --- モバイルのボトムタブ（docs/04 §3.4）---
  'shell.tab.label': 'メニュー',
  'shell.tab.home': 'ホーム',
  // 🔴 ✅ 2026-10-03: 手前の 4 つは `ホーム` / `人材` / `案件` / `チャット` になった
  //    （サイドバーの 6 項目に揃える。`lib/shell/nav.ts` の `buildBottomTabs`）。
  //    🔴 **タブの語は 2〜3 文字で置く** —— `人材管理` は幅 1/5 の枠で折り返す（§3.4）。
  //    🔴 `shell.tab.proposals` / `shell.tab.candidates` の**キーは消さない**（`U-22` の凍結）。
  //    `提案` は第 2 階層（`案件管理` のタブ）から、`候補` は案件詳細から到達する。
  'shell.tab.engineers': '人材',
  'shell.tab.projects': '案件',
  'shell.tab.proposals': '提案',
  'shell.tab.candidates': '候補',
  'shell.tab.chat': 'チャット',
  'shell.tab.more': 'その他',
  'shell.tab.more.heading': 'すべての項目',
  // --- 帯（パンくず / 画面タイトル / primary アクション）。docs/04 §3.1 / §3.4。T-12-21 ---
  // 🔴 読み上げで「この一覧が何なのか」が分かる語にする（画面上は `/` 区切りの列にしか見えない）。
  'shell.breadcrumb.label': '現在の位置',
  // 🔴 サイドバーの ③ 案件提案（`S-017`）の期限バッジ（docs/04 §3.1 取引先列）。
  //    🔴 **件数ではなく期限を出す**（件数は他社情報の示唆になりうる。CLAUDE.md §3.1）。
  'shell.nav.proposalRequests.due.label': '最も近い返答期限',
  // 🔴 サイドバーがアイコンのみの形態のとき、期限バッジの代わりに出る**点**に添える読み上げの語
  //    （T-22-05 のレビュー指摘 11）。🔴 **件数も期限の値も書かない** —— 点が伝えるのは
  //    「対応が要るものがある」だけである（件数は他社情報の示唆になりうる。CLAUDE.md §3.1 /
  //    F-004 AC-4）。1024–1279px は既定でアイコンのみなので、この語が無いと
  //    スクリーンリーダ利用者だけが期限に気づけない。
  'shell.nav.proposalRequests.due.dot': '返答期限が近い依頼があります',
  // --- 管理平面の横並びタブ 5 グループ（docs/04 §3.3-2）---
  // 🔴 主平面の左サイドバー（縦積み・①〜⑥）と置き場所も並び方も変える（平面の取り違えを防ぐ手段）。
  'shell.admin.nav.label': '運営者コンソールのナビ',
  'shell.admin.tab.monitoring': '監視',
  'shell.admin.tab.tenants': 'テナント',
  'shell.admin.tab.contracts': '契約',
  'shell.admin.tab.records': '記録',
  'shell.admin.tab.operations': '運用',
  'shell.admin.item.costDashboard': '原価・粗利ダッシュボード',
  'shell.admin.item.sandboxTenants': 'サンドボックステナントの管理',
  'shell.admin.item.impersonationStart': '代理閲覧の開始',
  'shell.admin.item.impersonationRecords': '代理閲覧の記録',
  'shell.admin.item.announcements': 'お知らせ・機能フラグ',
  // --- 管理平面の主体表示（docs/04 §3.3-2 の区別手段 #3 / BR-44）---
  // 🔴 「自分のロールが常に見えていること」が管理平面の前提である（`PLATFORM_SUPPORT` に描かれない
  //    導線が在るため、できない理由の一次説明がここになる）。主平面の「自分（氏名 + ロール）」と対。
  // 🔴 出すのは**自分の氏名とロールだけ**（`CLAUDE.md` §10.5。運営者に見せるものを増やさない）。
  'shell.admin.subject.label': '運営者',
  // 🔴 ロール名は `CLAUDE.md` §10.1 の権限そのものを短く表す。テナント側のロール名
  //    （`members.role.*`）とは別のキーで持つ（別テーブル・別認証であり、同じ語にしない）。
  'shell.admin.subject.role.PLATFORM_OWNER': '全権',
  'shell.admin.subject.role.PLATFORM_SUPPORT': 'サポート（課金設定・停止は不可）',

  // --- S-001 サインイン（docs/04 §S-001 / F-003）---
  'auth.signin.title': 'サインイン',
  'auth.signin.email.label': 'メールアドレス',
  'auth.signin.password.label': 'パスワード',
  'auth.signin.submit': 'サインイン',
  'auth.signin.submitting': 'サインインしています…',
  'auth.signin.passwordReset.link': 'パスワードをお忘れですか',
  // 🔴 「メールアドレスが存在しない」と「パスワードが違う」を区別しない（docs/04 §S-001）。
  'auth.signin.error.invalidCredentials':
    'メールアドレスまたはパスワードが正しくありません。ご確認のうえ、もう一度お試しください。',
  'auth.signin.error.network': '接続できませんでした。時間をおいて再度お試しください。',
  'auth.signout.submit': 'サインアウト',

  // --- S-001 の 2 要素認証（docs/04 §S-001 セクション 3 / F-003 AC-2 / BR-30。T-03-02）---
  'auth.twoFactor.title': '2 要素認証',
  // 🔴 「OWNER / ADMIN は必須、それ以外は任意」という制度をそのまま伝える（docs/04 §S-001）。
  'auth.twoFactor.setup.lead':
    '認証アプリで次の QR コードを読み取り、表示された 6 桁のコードを入力してください。',
  // 🔴 QR を読めない環境（カメラのない端末・撮影が禁止された客先・同一端末での設定）でも
  //    設定を完了できることを、QR の隣で明示する（docs/04 §S-001 改訂 7）。
  'auth.twoFactor.setup.qrLabel': 'QR コード（認証アプリのカメラで読み取り）',
  // 🔴 画像の代替テキスト。シークレットそのものを読み上げさせない（何の QR かだけを述べる）。
  'auth.twoFactor.setup.qrAlt': '2 要素認証の設定用 QR コード',
  'auth.twoFactor.setup.uriLabel': '手入力用のセットアップ用アドレス（QR コードを読み取れないとき）',
  'auth.twoFactor.setup.recoveryHeading': 'リカバリコード',
  // 🔴 「この画面を離れると二度と表示されない」ことを、控える前に伝える。
  'auth.twoFactor.setup.recoveryNote':
    '認証アプリを使えないときに 1 回だけ使えるコードです。この画面を離れると再表示できません。安全な場所に控えてください。',
  'auth.twoFactor.verify.lead': '認証アプリに表示されている 6 桁のコードを入力してください。',
  'auth.twoFactor.code.label': '認証コード',
  'auth.twoFactor.submit': '確認',
  'auth.twoFactor.submitting': '確認しています…',
  'auth.twoFactor.error.invalidCode':
    'コードが正しくありません。時間をおいて、新しいコードでお試しください。',
  // 🔴 docs/04 §S-001「ロックアウトは残り時間を明示する」。⚠️ 残り時間の埋め込み表示は
  //    文言パラメータの仕組み（docs/05 §15.2 の `params`）が入る Issue の追従で行う。
  //    現状はサーバが `Retry-After` ヘッダで秒数を返す。
  'auth.twoFactor.error.throttled':
    '認証コードの入力回数が上限に達しました。しばらく時間をおいてから、もう一度お試しください。',

  // --- A-001 運営者サインイン（docs/04 §A-001 / F-055。T-03-07）---
  // 🔴 平面帯（セクション 1）。運営者コンソールであることを画面上部に常時示す。
  'admin.plane.band': '運営者コンソール',
  // 🔴 認証アプリに表示する発行者名。テナント利用者の登録と取り違えられないようにする。
  'admin.console.issuer': `${PRODUCT_NAME} 運営者コンソール`,
  'admin.signin.title': '運営者サインイン',
  'admin.signin.lead': '運営者アカウントでサインインしてください。',
  // 🔴 2 要素認証は全運営者に必須（F-055 AC-3 / BR-30）。設定を促す文言を出す。
  'admin.twoFactor.required.notice':
    '運営者アカウントは 2 要素認証の設定が必須です。設定を完了するまで管理平面のどの画面も利用できません。',
  'admin.home.title': '運営者コンソール',
  // 🔴 T-03-09 でテナント一覧（A-002）が使えるようになったため、文言を「利用量・監視」に絞った。
  'admin.home.placeholder': '利用量・監視は、後続のリリースでこの画面から利用できるようになります。',
  // 🔴 T-03-08: 運営者に見せてよいのは件数・状態・エラーだけである（CLAUDE.md §10.5）。
  //    テナント名・エンジニア名などの「内容」をこの画面に出さない。
  'admin.home.tenantCount.label': '契約テナント数',
  'admin.signout.submit': 'サインアウト',
  // 🔴 A-002 / A-003 共通（BR-37「運営者コンソールは既定 read-only」）。書き込み操作が
  //    無いことを画面タイトル右に常時明示する（docs/04 §A-002 / §A-003）。
  'admin.readOnly.badge': '閲覧のみ',

  // --- A-002 テナント一覧（docs/04 §A-002 / F-056。T-03-09）---
  'admin.tenants.title': 'テナント一覧',
  // 🔴 異常度順の並び替えは Phase 1（SP-11）。Phase 0 は「テナントがまだありません」のみ
  //    （A-014 テナント開設の導線は T-03-10 で追加する）。
  'admin.tenants.empty': 'テナントがまだありません。',
  'admin.tenants.column.name': 'テナント名',
  'admin.tenants.column.lifecycleState': 'ライフサイクル状態',
  'admin.tenants.column.environment': '環境',
  'admin.tenants.column.seats': '席数',
  'admin.tenants.column.partners': 'パートナー数',
  'admin.tenants.column.engineers': 'エンジニア数',
  'admin.tenants.column.projects': '案件数',
  'admin.tenants.column.lastActivity': '最終アクティビティ',
  'admin.tenants.loadMore': 'さらに読み込む',
  // 🔴 T-22-08: `Pagination`（カーソル方式）の「前へ」。`docs/04` §7.1 は「もっと読む」ではなく
  //    **次ページ / 前ページを明示**すると定めており、`S-010` と同じ語を使う（画面ごとに語を変えない）。
  'admin.tenants.firstPage': '最初のページに戻る',
  // 🔴 T-22-08: 列表示切替（`docs/04` §7.1「既定 8 列 + 操作列。9 列目以降は列表示切替に格納する」/
  //    §10.3 改訂 21「優先度が最も低い `案件数` を `hideable` にする」）。語は `S-010` と同じ形である
  //    （項目はチェックの印を持たないため、語が「いまの状態に対する操作」を表す）。
  'admin.tenants.columnToggle.trigger': '表示する列',
  'admin.tenants.columnToggle.hide.projects': '「案件数」の列を隠す',
  'admin.tenants.columnToggle.show.projects': '「案件数」の列を表示する',
  'admin.tenants.lastActivity.none': '記録なし',
  // --- T-11-01: 健全性（異常度の高い順。docs/04 §A-002 / docs/05 §6.9 API-A2 / F-056 AC-2）---
  // 🔴 シグナル名は列挙値の写しであり、理由の自由文・内容（氏名・本文・単価）を持たない（BR-40）。
  //    閾値の数字は文言に埋め込まない（`packages/config` の値を画面側で組み合わせる）。
  'admin.tenants.column.health': '異常の種別',
  'admin.tenants.column.seats.detail': '利用中 / 有効',
  'admin.tenants.health.signal.TRIAL_EXPIRED': 'トライアル期限切れ',
  'admin.tenants.health.signal.INACTIVE': '最終アクティビティが停滞',
  'admin.tenants.health.signal.SEATS_UNUSED': '席が使われていない',
  'admin.tenants.health.signal.NO_PARTNERS': 'パートナー数 0',
  'admin.tenants.health.signal.TRIAL_EXPIRING': 'トライアル期限が近い',
  'admin.tenants.health.none': '異常なし',
  'admin.tenants.health.notScored': '対象外',
  'admin.tenants.health.allClear': '異常が検知されているテナントはありません。',
  'admin.tenants.health.lead': '異常度の高いテナントが上に来ます。判定に使うのは件数・状態・日時だけです。',
  'admin.tenants.health.observedAt': '集計日時',
  'admin.tenants.health.thresholds.label': '判定の閾値',
  'admin.tenants.health.thresholds.inactive': '停滞',
  'admin.tenants.health.thresholds.seats': '席の利用率',
  'admin.tenants.health.thresholds.partners': 'パートナー数 0（開設からの猶予）',
  'admin.tenants.health.thresholds.trial': '期限の接近',
  'admin.tenants.health.unit.daysOrMore': '日以上',
  'admin.tenants.health.unit.daysAfter': '日後から',
  'admin.tenants.health.unit.percentBelow': '% 未満',
  'admin.tenants.health.unit.daysWithin': '日以内',
  'admin.tenants.sort.label': '並び順',
  'admin.tenants.sort.health': '異常度の高い順',
  'admin.tenants.sort.name': 'テナント名',
  'admin.tenants.sort.createdAt': '開設の新しい順',
  // 🔴 T-12-18 ③: `A-002` セクション 1「異常の要約」（種別ごとの件数。クリックで絞り込み。docs/04 §A-002 / docs/05 §6.9 API-A2）。
  'admin.tenants.summary.label': '異常の要約',
  'admin.tenants.summary.unit': ' 件',
  'admin.tenants.summary.clear': '絞り込みを解除',
  'admin.tenants.summary.filteredEmpty': 'この種別の異常が検知されているテナントはありません。',
  // 🔴 低-3（レビュー指摘。2026-09-21）: 絞り込み無し + 範囲外カーソル（0 件・先頭ページでない）。
  //    `filteredEmpty`（絞り込み中）とは別の文言 —— 絞り込みの解除は導けない状況のため。
  'admin.tenants.summary.outOfRange': 'このページには表示する行がありません。',
  // 🔴 CLAUDE.md §4.2 の Tenant ステートマシン 5 状態（欠落禁止。テンプレートリテラルで
  //    動的にキーを組み立てず、apps/web/app/admin/tenants/_lib/labels.ts が固定の対応表を持つ）。
  'admin.tenants.lifecycleState.SANDBOX': 'サンドボックス',
  'admin.tenants.lifecycleState.ACTIVE': '契約中',
  'admin.tenants.lifecycleState.SUSPENDED': '停止中',
  'admin.tenants.lifecycleState.CLOSING': '解約手続き中',
  'admin.tenants.lifecycleState.PURGED': '削除済み',
  // 🔴 Tenant.environment（docs/05 §3.3。APP_ENV とは別物。テナントの契約種別）。
  'admin.tenants.environment.production': '本番契約',
  'admin.tenants.environment.sandbox': 'サンドボックス（契約前）',
  'admin.tenants.environment.demo': 'デモ',

  // --- A-003 テナント詳細（docs/04 §A-003 / F-056。T-03-09）---
  'admin.tenantDetail.eyebrow': 'テナント詳細',
  'admin.tenantDetail.section.contract': '契約',
  'admin.tenantDetail.section.scale': '規模',
  'admin.tenantDetail.section.activity': 'アクティビティ',
  'admin.tenantDetail.field.lifecycleState': 'ライフサイクル状態',
  'admin.tenantDetail.field.environment': '環境',
  'admin.tenantDetail.field.createdAt': '契約開始日時',
  'admin.tenantDetail.field.lifecycleChangedAt': '状態変更日時',
  'admin.tenantDetail.field.sandboxExpiresAt': 'サンドボックス期限',
  'admin.tenantDetail.field.closingEnteredAt': '解約手続き開始日時',
  'admin.tenantDetail.field.seats': '席数',
  'admin.tenantDetail.field.partners': 'パートナー数',
  'admin.tenantDetail.field.engineers': 'エンジニア数',
  'admin.tenantDetail.field.projects': '案件数',
  'admin.tenantDetail.field.proposals': '提案数',
  'admin.tenantDetail.field.lastActivity': '最終ログイン',
  'admin.tenantDetail.field.recentActivity': '直近 30 日の操作件数',
  // 🔴 F-062 AC-7 / docs/04 program-design 申し送り 15: 削除件数を出さない。
  //    削除完了の確認は A-010（Phase 3）の 1 本のみ。
  'admin.tenantDetail.purged.notice': 'このテナントのデータは削除済みです。',

  // --- A-014 テナントの開設（docs/04 §A-014 / F-001。T-03-10）---
  // 🔴 PLATFORM_OWNER のみが到達する画面（PLATFORM_SUPPORT にはナビにも現れない）。
  'admin.provisioning.title': 'テナントの開設',
  'admin.provisioning.link': 'テナントを開設する',
  // セクション 1: 開設先の環境（読み取り専用。選ばせない）
  'admin.provisioning.section.environment': '開設先の環境',
  'admin.provisioning.environment.readOnlyNote':
    '接続先で決まります。この画面では切り替えられません。',
  // セクション 2: 企業の情報
  'admin.provisioning.section.company': '企業の情報',
  'admin.provisioning.name.label': '企業名・商号',
  'admin.provisioning.timezone.label': 'タイムゾーン',
  'admin.provisioning.currency.label': '通貨',
  'admin.provisioning.currency.value': '日本円（固定）',
  // 🔴 同名テナントの警告（開設は止めない。docs/04 §A-014）
  'admin.provisioning.duplicateName.warning':
    '同じ名前のテナントがすでにあります。取り違えて 2 つ目を開設すると、以後の業務が 2 つに割れます。',
  // セクション 3: 契約の初期状態
  'admin.provisioning.section.lifecycle': '契約の初期状態',
  'admin.provisioning.lifecycle.SANDBOX': 'サンドボックス（試用）',
  'admin.provisioning.lifecycle.ACTIVE': '本契約',
  'admin.provisioning.lifecycle.sandboxNote':
    '30 日の期限つきです。期限が到来すると解約手続き中に進み、サンドボックスの管理画面の対象になります。',
  // セクション 4: プラン
  'admin.provisioning.section.plan': 'プラン',
  'admin.provisioning.plan.label': 'プランの識別子',
  'admin.provisioning.plan.hint':
    'プランの内容（席数上限・AI 利用量クォータ・メール上限）の設定と変更は、契約管理の画面で行います。',
  // セクション 5: 初期 OWNER の招待
  'admin.provisioning.section.owner': '初期オーナーの招待',
  'admin.provisioning.owner.email.label': '招待先メールアドレス',
  // 🔴 「複数名を一度に招待する」欄を置かない理由を運営者に示す（docs/04 §A-014）
  'admin.provisioning.owner.singleNote':
    '招待できるのは 1 名だけです。以降のメンバー追加は、テナントの組織設定から行われます。',
  // セクション 5b: 送信ドメインの登録
  'admin.provisioning.section.sendingDomain': '送信ドメインの登録',
  'admin.provisioning.sendingDomain.label': '独自ドメイン（任意）',
  'admin.provisioning.sendingDomain.note':
    '登録するだけです。DNS レコードの設定と検証は、オーナーが受諾後に自分で行います。開設直後は未検証（取引先へ 1 通も送れない状態）です。',
  // セクション 6: 開設後に自動で入る既定値の明示
  'admin.provisioning.section.defaults': '開設後に自動で入る既定値',
  'admin.provisioning.defaults.autoApprove': '提案の自動承認 — 無効',
  'admin.provisioning.defaults.approvalMode': 'AI 運用ロールの承認モード — すべて都度承認',
  'admin.provisioning.defaults.visibility': '案件の公開範囲 — 誰にも公開されない',
  'admin.provisioning.defaults.sendingDomain': '送信ドメインの検証状態 — 未検証',
  // セクション 7: 確認
  'admin.provisioning.section.confirm': '開設の確認',
  'admin.provisioning.confirm.lead': '次の内容で開設します。',
  'admin.provisioning.confirm.review': '確認へ進む',
  'admin.provisioning.confirm.back': '入力に戻る',
  'admin.provisioning.submit': 'テナントを開設する',
  'admin.provisioning.submitting': '開設しています…',
  // 🔴 「テナントは作成されていません」と「作成されたが招待に失敗した」を分けて示す
  'admin.provisioning.error.notCreated':
    'テナントは作成されていません。入力内容を確認して、もう一度お試しください。',
  'admin.provisioning.error.invitationFailed':
    'テナントは作成されました。招待の送信に失敗しています。開設をやり直さず、招待の再送を行ってください。',
  'admin.provisioning.error.duplicateRequest':
    'この開設要求はすでに処理済みです。テナント一覧で結果を確認してください。',
  'admin.provisioning.success': 'テナントを開設し、初期オーナーの招待を作成しました。',
  'admin.provisioning.retryInvitation': '招待を再送する',
  // 直近の開設
  'admin.provisioning.recent.title': '直近の開設',
  'admin.provisioning.recent.empty': 'まだテナントを開設していません。',
  'admin.provisioning.recent.column.createdAt': '開設日時',
  'admin.provisioning.recent.column.name': '企業名',
  'admin.provisioning.recent.column.environment': '環境',
  'admin.provisioning.recent.column.lifecycleState': '契約の状態',
  'admin.provisioning.recent.column.invitation': '招待の状態',
  'admin.provisioning.recent.column.sendingDomain': '送信ドメイン',
  'admin.provisioning.invitation.NOT_ISSUED': '未発行',
  'admin.provisioning.invitation.PENDING': '受諾待ち',
  'admin.provisioning.invitation.ACCEPTED': '受諾済み',
  'admin.provisioning.invitation.EXPIRED': '期限切れ',
  'admin.provisioning.invitation.REVOKED': '取消済み',
  'admin.provisioning.sendingDomain.none': '未登録',
  'admin.provisioning.sendingDomain.REGISTERED': '未検証',
  'admin.provisioning.sendingDomain.PENDING': '検証中',
  'admin.provisioning.sendingDomain.VERIFIED': '検証済み',
  'admin.provisioning.sendingDomain.FAILED': '検証に失敗',

  // --- A-012 デモ環境の合成データ管理（docs/04 §A-012 / API-A16 / F-053 / BR-45 / BR-47 / BR-63。T-10-06）---
  // 🔴 `demo` / `development` にしか存在しない画面。運営者に見せるのは件数・状態・日時と合成の商号だけ（CLAUDE.md §10.5）。
  //    「本番からコピー」に相当する語をこの節に置かない（BR-47。投入元は合成データセットのみ）。
  'admin.demo.title': 'デモ環境の合成データ管理',
  'admin.home.demo.link': 'デモ環境の合成データ管理',
  'admin.demo.section.environment': '環境の確認',
  'admin.demo.environment.label': 'APP_ENV',
  'admin.demo.environment.note': '環境は接続先で決まります。この画面から切り替えることはできません。',
  'admin.demo.section.status': '現在の投入状況',
  'admin.demo.status.notSeeded': '合成データが投入されていません。',
  'admin.demo.status.seededAt': '前回の投入（実行日 = T）',
  'admin.demo.status.tenants': '対象テナント',
  'admin.demo.status.column.tenant': 'テナント',
  'admin.demo.status.column.partners': '取引先数',
  'admin.demo.status.column.engineers': 'エンジニア数',
  'admin.demo.status.column.projects': '案件数',
  'admin.demo.status.column.proposalsInProgress': '進行中の提案',
  'admin.demo.status.column.assignmentsExpiring': '満了が近い稼働',
  'admin.demo.status.column.gateFailed': 'ゲートで止まる資料',
  'admin.demo.status.column.shared': '匿名共有が有効な候補',
  'admin.demo.status.syntheticNote': 'いずれも架空のデータです。実在の企業名・氏名は含まれません。',
  'admin.demo.section.seed': '投入',
  'admin.demo.seed.dataset': '投入するデータセット',
  'admin.demo.seed.datasetName': '標準デモ一式（seed:demo）',
  'admin.demo.seed.lead':
    '2 テナント（取引先 5 社 / 1 社）、数十人規模の台帳、進行中の提案、満了が近い稼働、ゲートで止まる資料、匿名共有が有効な候補を、実行日を起点とした相対日で投入します。',
  'admin.demo.seed.submit': '合成データを投入する',
  'admin.demo.seed.confirm.title': '合成データを投入します',
  'admin.demo.seed.confirm.lead': '対象は合成データのみです。顧客の業務データには一切及びません。',
  'admin.demo.seed.confirm.environment': '環境',
  'admin.demo.seed.confirm.submit': '投入する',
  'admin.demo.seed.confirm.back': 'キャンセル',
  'admin.demo.seed.submitting': '投入しています（数分かかります）',
  'admin.demo.seed.done': '投入が完了しました。投入状況が更新されます。',
  'admin.demo.seed.alreadySeeded': '投入済みのため、何も書き込みませんでした。',
  'admin.demo.seed.failed': '投入できませんでした。時間をおいてもう一度お試しください。',
  'admin.demo.seed.retry': 'もう一度試す',
  'admin.demo.seed.notConfigured':
    '投入経路（SEED_DATABASE_URL）が設定されていないため、この画面から投入できません。環境変数を設定して再起動してください。',
  // ✅ T-10-07: リセット（F-053 AC-2 / AC-6）。確認ステップ = 環境名 + テナント名の入力（docs/04 §A-012「操作と結果」）。
  //    🔴 「本番」「顧客」のデータに及ぶ表現を書かない —— 対象は demo プリセットの合成データだけである。
  'admin.demo.section.reset': 'リセット',
  'admin.demo.reset.lead':
    '対象テナントの全業務データを削除して初期状態（未投入）に戻します。再投入は行いません。前の商談で作られた提案・チャットは残りません。',
  'admin.demo.reset.targets': '削除の対象',
  'admin.demo.reset.submit': 'リセットする（初期状態に戻す）',
  'admin.demo.reset.confirm.title': '合成データをリセットします',
  'admin.demo.reset.confirm.lead':
    '対象テナントの全業務データを削除して初期状態に戻します。取り消せません。確認のため、環境名と対象テナント名を入力してください。',
  'admin.demo.reset.confirm.environment': '環境',
  'admin.demo.reset.confirm.envInput': '環境名を入力（上の環境と一致させる）',
  'admin.demo.reset.confirm.tenantInput': '対象テナント名を入力（対象のいずれかと一致させる）',
  'admin.demo.reset.confirm.mismatch': '環境名と対象テナント名の両方が一致するまで実行できません。',
  'admin.demo.reset.confirm.submit': '削除して初期状態に戻す',
  'admin.demo.reset.confirm.back': 'キャンセル',
  'admin.demo.reset.submitting': 'リセットしています',
  'admin.demo.reset.done': 'リセットが完了しました。合成データは投入されていません。',
  'admin.demo.reset.nothingToReset': '削除対象のテナントが存在しなかったため、何も消していません（既に初期状態です）。',
  'admin.demo.reset.failed': 'リセットできませんでした。時間をおいてもう一度お試しください。',
  'admin.demo.reset.retry': 'もう一度試す',
  'admin.demo.section.scenarios': '実演シナリオ',
  'admin.demo.scenarios.lead':
    '投入直後の状態から、次の 2 本を通しで実演できます（F-053 AC-3）。開始地点のリンクは主平面（別タブ）で開きます。',
  'admin.demo.scenario.a.title': 'A. 案件の公開 → 取引先の提案 → ゲート FAIL → 修正 → 承認 → 送信 → 結果記録',
  'admin.demo.scenario.a.step1': '① ホストの営業でサインインし、未公開の案件「モバイルアプリの新規開発（API 側）」を取引先に公開する',
  'admin.demo.scenario.a.step2': '② 取引先の営業でサインインし、公開された案件に自社エンジニアで提案を作る（本文にエンジニアの氏名を書くと PII 層で不合格になる）',
  'admin.demo.scenario.a.step3': '③ 不合格を確認し、本文から氏名を消して再度レビューに出す → 合格',
  'admin.demo.scenario.a.step4': '④ ホストの営業で承認し、送信する（送信はモック。実在の宛先には届かない）',
  'admin.demo.scenario.a.step5': '⑤ 面談日程と結果を記録する',
  'admin.demo.scenario.b.title': 'B. 匿名候補の検索結果への混在 → 案件提案',
  'admin.demo.scenario.b.step1': '① ホストの営業で「データ分析基盤の構築」の候補一覧を開く。取引先が共有可にした候補が匿名 5 項目で混在している',
  'admin.demo.scenario.b.step2': '② 匿名候補に案件提案を送る。取引先の営業でサインインすると案件提案の一覧に届いている',
  'admin.demo.scenario.start': '開始地点',
  'admin.demo.accounts.title': '実演用のサインイン情報（合成）',
  'admin.demo.accounts.lead': 'いずれも架空の利用者です。パスワードは全員共通で、demo / development 以外の環境には存在しません。',
  'admin.demo.accounts.hostSales': 'ホストの営業（SALES）',
  'admin.demo.accounts.partnerSales': '取引先の営業（PARTNER_SALES）',
  'admin.demo.accounts.password': 'パスワード',
  // 🔴 非対象環境で URL を直打ちしたとき（docs/04 §A-012「この環境では利用できません」）。フォームも導線も描かない。
  'admin.demo.unavailable': 'この環境では利用できません。',

  // --- A-006 監査ログ横断検索（docs/04 §A-006 / F-058 / BR-40 / BR-42。T-11-03）---
  // 🔴 運営者に見せるのは件数・状態・エラーであって内容ではない（CLAUDE.md §10.5）。
  //    氏名・本文に相当する列の文言はここに存在しない（`主体` は種別と ID）。
  'admin.auditLogs.title': '監査ログ横断検索',
  'admin.auditLogs.lead':
    '記録をテナント横断で読む唯一の画面です。個人名・メールアドレス・電話番号はマスキングされ、本文には到達できません。',
  'admin.auditLogs.section.filters': '検索条件',
  'admin.auditLogs.section.results': '結果',
  'admin.auditLogs.section.record': '検索の実行記録',
  'admin.auditLogs.filter.from.label': '期間（開始）',
  'admin.auditLogs.filter.to.label': '期間（終了）',
  'admin.auditLogs.filter.tenantId.label': 'テナント ID（任意）',
  'admin.auditLogs.filter.action.label': '操作種別（任意。例: skill_sheet.download）',
  'admin.auditLogs.filter.actorType.label': '主体の種別',
  'admin.auditLogs.filter.actorType.all': 'すべて',
  'admin.auditLogs.filter.deviceKind.label': 'デバイス種別',
  'admin.auditLogs.filter.deviceKind.all': 'すべて',
  // 🔴 期間は必須。既定で直近 7 日を埋めて開き、空では送れない（docs/03 申し送り 9）。
  'admin.auditLogs.filter.periodNote':
    '期間は必須です（全期間の検索はできません）。1 回に検索できる期間には上限があります。',
  'admin.auditLogs.search': '検索',
  'admin.auditLogs.searching': '検索しています…',
  // 🔴 3 秒を超えたときの表示（docs/04 §A-006 非同期処理の表現）。期間の短縮を促す。
  'admin.auditLogs.searchingSlow': '検索しています。時間がかかる場合は期間を短くしてください。',
  'admin.auditLogs.loadMore': 'さらに読み込む',
  'admin.auditLogs.loadingMore': '読み込んでいます…',
  'admin.auditLogs.error.periodRequired': '期間を指定してください（全期間の検索はできません）。',
  'admin.auditLogs.error.periodInverted': '期間の開始は終了より前にしてください。',
  'admin.auditLogs.error.periodTooLong': '期間が長すぎます。期間を短くして再実行してください。',
  'admin.auditLogs.error.searchFailed': '検索を実行できませんでした。期間を短くして再実行してください。',
  'admin.auditLogs.empty.beforeSearch': '条件を確認して検索を実行してください。',
  'admin.auditLogs.empty.noMatch': '条件に一致する記録はありません。',
  'admin.auditLogs.column.date': '日時',
  'admin.auditLogs.column.tenant': 'テナント',
  'admin.auditLogs.column.actor': '主体（マスキング済み）',
  'admin.auditLogs.column.action': '操作',
  'admin.auditLogs.column.targetType': '対象種別',
  'admin.auditLogs.column.summary': '記録（マスキング済み）',
  'admin.auditLogs.column.meta': 'IP・デバイス',
  'admin.auditLogs.actor.USER': '利用者',
  'admin.auditLogs.actor.PLATFORM_USER': '運営者',
  'admin.auditLogs.actor.SYSTEM': 'システム',
  'admin.auditLogs.tenant.crossTenant': '（横断）',
  'admin.auditLogs.tenant.unresolved': '—',
  'admin.auditLogs.tenant.openDetail': 'テナント詳細',
  'admin.auditLogs.record.note':
    'この検索の実行（誰が・いつ・どの条件で）は監査ログに記録されます。結果の内容は記録されません。',
  // 🔴 内容への到達導線が無いことを明示する（`F-058 AC-2`）。
  'admin.auditLogs.noReachNote':
    '記録の対象（エンジニア・スキルシート・提案・チャット）の内容へは、この画面からもコンソールの他の画面からも到達できません。',
  // A-003 セクション 6 の導線（docs/04 §A-003）。
  'admin.tenantDetail.section.auditLogs': '監査ログ',
  'admin.tenantDetail.auditLogs.link': 'このテナントの監査ログを横断検索で開く',

  // --- A-005 運用監視（docs/04 §A-005 / API-A8 / F-059 / BR-40。T-11-04）---
  // 🔴 運営者に見せるのは件数・状態・エラー種別・日時だけ（CLAUDE.md §10.5）。本文・氏名に相当する文言はここに無い。
  // 🔴 保留（項目 12 の保留 / 13 / 14 / 15 / 16）は障害ではない（CLAUDE.md §4.2「失敗と保留を混同しない」）。
  //    再送・retry・再実行の操作文言は**存在しない**（運営者コンソールは read-only。BR-37）。
  'admin.monitoring.title': '運用監視',
  'admin.monitoring.lead':
    '失敗・滞留・異常を種別ごとに一覧します。表示されるのは件数・状態・エラー種別・日時だけで、提案本文・エンジニア氏名・スキルシート内容・チャット本文には到達できません。',
  'admin.monitoring.loading': '監視項目を読み込んでいます…',
  'admin.monitoring.loadFailed': '監視項目を取得できませんでした。再取得してください。',
  'admin.monitoring.reload': '再取得',
  'admin.monitoring.reloading': '再取得しています…',
  'admin.monitoring.observedAt': '最終更新',
  'admin.monitoring.allClear': '異常は検知されていません。各項目の本日の照合結果は 0 件です。',
  'admin.monitoring.item.unavailable': '取得できませんでした',
  'admin.monitoring.item.unavailable.DB_READ_FAILED': 'データベースの読み取りに失敗しました。',
  'admin.monitoring.item.unavailable.QUEUE_READ_FAILED': 'ジョブキュー（Redis）の失敗記録を読めませんでした。',
  'admin.monitoring.item.unavailable.PROVIDER_READ_FAILED': '送信基盤のカウンタ（Redis）を読めませんでした。',
  'admin.monitoring.severity.failure': '障害',
  'admin.monitoring.severity.hold': '保留・注意',
  'admin.monitoring.severity.ok': '正常',
  'admin.monitoring.unit.count': '件',
  'admin.monitoring.unit.minutes': '分',
  'admin.monitoring.unit.hours': '時間',
  'admin.monitoring.unit.days': '日',
  'admin.monitoring.unit.messages': '通',
  'admin.monitoring.unit.tenants': 'テナント',
  'admin.monitoring.more': '他',
  'admin.monitoring.threshold': '閾値',
  'admin.monitoring.checkedToday': '本日の照合',
  'admin.monitoring.envScope': '−（環境全体）',
  'admin.monitoring.tenantDetail': 'テナント詳細',
  'admin.monitoring.tenantQuota': 'クォータ',
  'admin.monitoring.column.tenant': 'テナント',
  'admin.monitoring.column.count': '件数',
  'admin.monitoring.column.oldest': '最も古い時刻',
  'admin.monitoring.column.longest': '最長の滞留',
  'admin.monitoring.column.status': '状態',
  'admin.monitoring.column.reason': '理由',
  'admin.monitoring.column.queue': 'ジョブ種別',
  'admin.monitoring.column.lastFailedAt': '最終失敗日時',
  'admin.monitoring.column.kind': '種別',
  'admin.monitoring.column.metric': '計測',
  'admin.monitoring.column.period': '期間',
  'admin.monitoring.column.cause': '原因',
  'admin.monitoring.column.overdueDays': '期限超過日数',
  'admin.monitoring.column.target': '対象',
  'admin.monitoring.column.since': '起点',
  'admin.monitoring.column.recent': '直近の率',
  'admin.monitoring.column.baseline': '基準の率',
  'admin.monitoring.column.domain': 'ドメイン',
  'admin.monitoring.column.lifecycle': '契約状態',
  'admin.monitoring.column.daysSinceStarted': '検証開始からの経過日数',
  'admin.monitoring.column.lastCheckedAt': '最終確認',
  'admin.monitoring.column.revoked': '失効',
  'admin.monitoring.column.expectedRecords': '提示中の DNS レコード数',
  'admin.monitoring.column.proposals': '提案',
  'admin.monitoring.column.contracts': '契約書',
  'admin.monitoring.column.link': '導線',
  // 項目 1
  'admin.monitoring.item.SUBMIT_FAILED_UNATTENDED.title': '1. 未対応の送信失敗（SUBMIT_FAILED）',
  'admin.monitoring.item.SUBMIT_FAILED_UNATTENDED.empty': '未対応の送信失敗 0 件',
  // 🔴 4 つの「うまくいかなかった」の語は `glossary.ts` の `OUTCOME_LABELS` と同じ（T-10-01。運営者向けでも別の語にしない）。
  'admin.monitoring.item.SUBMIT_FAILED_UNATTENDED.note': `${OUTCOME_LABELS.LOST} = LOST / ${OUTCOME_LABELS.GATE_FAILED} = GATE_FAILED / ${OUTCOME_LABELS.DECLINED} = DECLINED は含みません。再送はテナント利用者の明示操作で行われます。`,
  // 項目 2
  'admin.monitoring.item.SUBMITTING_STALL.title': '2. 送信中（SUBMITTING）の滞留',
  'admin.monitoring.item.SUBMITTING_STALL.empty': '滞留 0 件',
  'admin.monitoring.item.SUBMITTING_STALL.note':
    '送信中は片道の状態です。閾値を超えて確定していない提案は、確定の書き込みに失敗したかワーカーが止まっている疑いがあります。',
  // 項目 3
  'admin.monitoring.item.FAILED_JOBS.title': '3. 失敗ジョブ',
  'admin.monitoring.item.FAILED_JOBS.empty': '失敗ジョブ 0 件（全キューを照合）',
  'admin.monitoring.item.FAILED_JOBS.note':
    'ジョブキューの失敗記録の件数です。AI の上限による保留はここに含まれません。運営者の再実行操作はありません（送信系はテナント利用者の再送、ゲートはテナント利用者のレビュー依頼の再実行で解消します）。',
  // 項目 4
  'admin.monitoring.item.SCAN_FAILED.title': '4. ウイルススキャン失敗',
  'admin.monitoring.item.SCAN_FAILED.empty': 'スキャン失敗 0 件',
  'admin.monitoring.item.SCAN_FAILED.scanning': '検査中（SCANNING）のまま閾値超過',
  'admin.monitoring.item.SCAN_FAILED.status.INFECTED': '感染を検出',
  'admin.monitoring.item.SCAN_FAILED.status.UNSCANNABLE': '検査不能',
  'admin.monitoring.item.SCAN_FAILED.status.FAILED': '検査失敗',
  // 項目 5
  'admin.monitoring.item.GATE_FAIL_RATE.title': '5. ゲート FAIL 率',
  'admin.monitoring.item.GATE_FAIL_RATE.recent': '直近',
  'admin.monitoring.item.GATE_FAIL_RATE.baseline': 'その前',
  'admin.monitoring.item.GATE_FAIL_RATE.noRuns': '—（実行なし）',
  'admin.monitoring.item.GATE_FAIL_RATE.spike': '急変',
  'admin.monitoring.item.GATE_FAIL_RATE.note':
    '確定した実行（DONE）のうち、いずれかの層が FAIL だった割合です。AI の日次コスト上限による保留は分母にも分子にも含みません。',
  // 項目 6
  'admin.monitoring.item.USAGE_MEASUREMENT.title': '6. 計測欠測・ストレージの乖離',
  'admin.monitoring.item.USAGE_MEASUREMENT.empty': '計測欠測 0 件 / ストレージの乖離 0 件',
  'admin.monitoring.item.USAGE_MEASUREMENT.kind.GAP_MISSING': '欠測',
  'admin.monitoring.item.USAGE_MEASUREMENT.kind.GAP_MISMATCH': '不一致',
  'admin.monitoring.item.USAGE_MEASUREMENT.kind.STORAGE_DIVERGENCE': 'ストレージの乖離',
  'admin.monitoring.item.USAGE_MEASUREMENT.note':
    '計測は後から遡れないため最優先で対処します。デモ環境のストレージの乖離は検算対象外です（web と worker が別のモックを持つため常に乖離します）。ワーカー停止中の日の不一致は自動では直りません。',
  // 項目 7
  'admin.monitoring.item.PURGE_JOB_FAILED.title': '7. 削除ジョブの失敗',
  'admin.monitoring.item.PURGE_JOB_FAILED.empty': '削除ジョブの失敗 0 件',
  'admin.monitoring.item.PURGE_JOB_FAILED.cause.TENANT_PURGED': '解約に伴う削除',
  'admin.monitoring.item.PURGE_JOB_FAILED.cause.RETENTION': '保持期間の削除',
  'admin.monitoring.item.PURGE_JOB_FAILED.note': 'この画面が示すのは失敗だけです。削除完了の確認はテナント詳細の削除状況（A-010）で行います。',
  // T-12-17 ⑱: `RUNNING` の滞留（`FAILED` とは別区分）。完了の事実は出さない。
  'admin.monitoring.item.PURGE_JOB_FAILED.runningOverdue.title': '実行中のまま閾値を超えた削除ジョブ',
  'admin.monitoring.item.PURGE_JOB_FAILED.runningOverdue.empty': '実行中のまま閾値を超えた削除ジョブ 0 件',
  'admin.monitoring.item.PURGE_JOB_FAILED.runningOverdue.note':
    '失敗ではありません。削除は進んだが完了の記録に失敗した疑いがあります。完了しているかは A-010 で確認してください。',
  'admin.monitoring.column.runningCount': '実行中の件数',
  'admin.monitoring.column.oldestStartedAt': '最も古い開始',
  'admin.monitoring.column.longestRunning': '最長の経過',
  // 項目 11
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.title': '11. 送信ドメインが未検証・失効のテナント',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.empty': '未検証・失効 0 件',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.status.NOT_REGISTERED': '未登録',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.status.REGISTERED': '登録のみ',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.status.PENDING': 'DNS 反映待ち',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.status.FAILED': '検証不成立',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.status.REVOKED': '失効',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.lifecycle.SANDBOX': '試用中',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.lifecycle.ACTIVE': '契約中',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.reconfiguring': '失効後、再設定中',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.revokedDaysAgo': '失効',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.daysAgo': '日前',
  'admin.monitoring.item.SENDING_DOMAIN_UNVERIFIED.note':
    'このテナントは取引先へ 1 通も送れません。試用中のテナントでは本契約移行の条件です。再検証・再設定はテナントの OWNER が送信ドメイン設定から行います（運営者の操作はありません）。',
  // 項目 12
  'admin.monitoring.item.GATE_STALL.title': '12. 品質ゲート（GATE_RUNNING）の滞留',
  'admin.monitoring.item.GATE_STALL.empty': '滞留 0 件',
  'admin.monitoring.item.GATE_STALL.reason.AI_COST_LIMIT_HELD': 'AI の日次コスト上限による停止（保留）',
  'admin.monitoring.item.GATE_STALL.reason.JOB_FAILED': 'ジョブ失敗',
  'admin.monitoring.item.GATE_STALL.reason.RUNNING_OVERDUE': '応答不明',
  'admin.monitoring.item.GATE_STALL.failedJobsUnavailable':
    '失敗記録を照合できていません（ジョブキューを読めませんでした）。閾値超過分は理由を判定できません:',
  'admin.monitoring.item.GATE_STALL.note':
    'テナント利用者に「レビュー依頼」の再実行を促してください。保留は上限の解除で自動的に再開します（障害ではありません）。',
  'admin.monitoring.item.GATE_STALL.overdueNote': '応答不明: ワーカー / Redis の稼働を確認してください。',
  // 項目 13
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.title': '13. メール送信基盤の上限到達・接近（環境全体）',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.sentToday': '本日の送信',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.limit': '上限',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.held': '保留',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.unavailable': '上限を確認できていません（送信基盤のクォータを取得できませんでした）。',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.localCounter': '手元のカウンタ',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.lastObservedAt': '最後に確認できた時刻',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.never': '（未確認）',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.reachedAt': '到達',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.nearingSince': '接近',
  'admin.monitoring.item.MAIL_PROVIDER_QUOTA.note':
    'テナント単位の日次上限とは別の、環境全体の送信枠です。到達すると全テナントで利用者宛のメール（招待・期限予告・削除予告）が保留されます。保留分は枠の回復後に自動で送られます（再送の操作はありません）。取引先へ届く送信の保留は項目 14 に現れます。',
  // 項目 14
  'admin.monitoring.item.SEND_HOLD.title': '14. 送信保留（理由別内訳）',
  'admin.monitoring.item.SEND_HOLD.empty': '保留中の送信はありません',
  'admin.monitoring.item.SEND_HOLD.reason.RATE_LIMIT': 'テナントの日次上限',
  'admin.monitoring.item.SEND_HOLD.reason.DOMAIN_UNVERIFIED': '送信ドメイン未検証',
  'admin.monitoring.item.SEND_HOLD.reason.ESIGN_DISCONNECTED': '電子署名の未接続',
  'admin.monitoring.item.SEND_HOLD.reason.TENANT_SUSPENDED': 'テナントの停止',
  'admin.monitoring.item.SEND_HOLD.reason.GATE_STALE': '承認後の内容変更・遅延',
  'admin.monitoring.item.SEND_HOLD.reason.AI_COST_LIMIT': 'AI の日次コスト上限',
  'admin.monitoring.item.SEND_HOLD.reason.PROVIDER_QUOTA': '送信基盤の環境クォータ（項目 13 と同じ原因）',
  'admin.monitoring.item.SEND_HOLD.note':
    '保留は失敗ではありません（外部への送信を 1 回も試みていません）。解消後に自動で配送されます（再送の操作はありません）。',
  // 項目 15
  'admin.monitoring.item.PURGE_NOTICE_PENDING.title': '15. 削除予告の未配送',
  'admin.monitoring.item.PURGE_NOTICE_PENDING.empty': '削除待ちのテナントはありません',
  'admin.monitoring.item.PURGE_NOTICE_PENDING.cause.NOTICE_PENDING': '予告が保留中',
  'admin.monitoring.item.PURGE_NOTICE_PENDING.cause.NOTICE_UNDELIVERED': '予告が不達',
  'admin.monitoring.item.PURGE_NOTICE_PENDING.note':
    '削除は予告が配送されるまで実行されません。これは異常ではなく「削除が進んでいない理由」です。項目 7（削除ジョブの失敗）とは別に扱います。',
  // 項目 16
  'admin.monitoring.item.MAIL_DISPATCH_STUCK.title': '16. 運用メールの QUEUED 滞留（送信済み未記録の疑い）',
  'admin.monitoring.item.MAIL_DISPATCH_STUCK.empty': '滞留 0 件',
  'admin.monitoring.item.MAIL_DISPATCH_STUCK.lowerBound': '（件数は下限）',
  'admin.monitoring.item.MAIL_DISPATCH_STUCK.note':
    '外部へ 1 通出たかもしれないのに、その事実を DB に書けなかった疑いです。再送すると二重送信になるため、再送の操作はありません。判断材料は配信通知（バウンス / 配信）です。',
  // 項目 17
  'admin.monitoring.item.PROVIDER_SPEND.title': '17. AI 支出（環境全体）/ tier 上限',
  'admin.monitoring.item.PROVIDER_SPEND.thisMonth': '当月',
  'admin.monitoring.item.PROVIDER_SPEND.cap': '上限',
  'admin.monitoring.item.PROVIDER_SPEND.exceeded': '上限超過',
  'admin.monitoring.item.PROVIDER_SPEND.level.BELOW': '上限未満',
  'admin.monitoring.item.PROVIDER_SPEND.level.NEARING': '接近',
  'admin.monitoring.item.PROVIDER_SPEND.level.REACHED': '到達 — 全テナントの AI 機能が同時に停止します',
  'admin.monitoring.item.PROVIDER_SPEND.note':
    '推定値であり、請求額とは一致しません（JST の暦月で集計）。単一テナントの上限到達（A-004）とは別の、環境全体の上限です。対処は tier 昇格の申請です（画面に操作はありません）。',
  // スケジューラ
  'admin.monitoring.item.SCHEDULER_HEARTBEAT.title': 'スケジューラの生存',
  'admin.monitoring.item.SCHEDULER_HEARTBEAT.lastRunAt': '最終実行',
  'admin.monitoring.item.SCHEDULER_HEARTBEAT.running': '稼働中',
  'admin.monitoring.item.SCHEDULER_HEARTBEAT.stalled': 'スケジューラ停止の疑い — 最終実行が閾値以上前です',
  'admin.monitoring.item.SCHEDULER_HEARTBEAT.never': '実行の記録がありません',
  // 管理ホームの導線
  'admin.home.monitoring.link': '運用監視',

  // --- A-004 利用量・クォータ管理（docs/04 §A-004 / API-A6 / F-057 / F-063 AC-5 / BR-44。T-11-02）---
  // 🔴 運営者向けは金額（USD）と件数の両方 + 消費率 + 倍率（CLAUDE.md §2 課金 / docs/03 §7.6.3-2）。テナント側の S-038 には金額が無い。
  // 🔴 クォータの変更は PLATFORM_OWNER のみ。PLATFORM_SUPPORT にはフォームの文言が描かれない（F-057 AC-2）。
  // 🔴 引き下げは適用日（翌日以降）と通知が必須（F-057 AC-3）。「即時に下げる」文言は存在しない。
  'admin.usage.title': '利用量・クォータ管理',
  'admin.usage.lead':
    'テナント × 当月の消費量・残量・消化率を件数と金額（USD）の両方で示します。上限に張り付くテナントと、消化率が常に低いテナントを抽出できます。',
  'admin.usage.moneyNote':
    '金額（USD）は運営者向けの内部指標です。テナント側の画面（利用量と残量）には件数だけが表示され、金額は 1 つも現れません。',
  'admin.usage.loading': '利用量を読み込んでいます…',
  'admin.usage.loadFailed': '利用量を取得できませんでした。再取得してください。',
  'admin.usage.reload': '再取得',
  'admin.usage.reloading': '再取得しています…',
  'admin.usage.observedAt': '集計時刻',
  'admin.usage.period.day': '当日',
  'admin.usage.period.month': '当月',
  // 環境全体（テナント行とは別集計・別行。T-11-08 の申し送り ①）
  'admin.usage.env.title': 'AI 支出（環境全体）/ tier 上限',
  'admin.usage.env.note':
    'テナント行とは別の集計です。環境全体の上限に到達すると全テナントの AI 機能が同時に止まります。単一テナントの上限到達（下の表）と混同しないでください。推定値であり、請求額とは一致しません（JST の暦月で集計）。対処は tier 昇格の申請です（この画面に操作はありません）。',
  'admin.usage.env.spent': '当月支出',
  'admin.usage.env.cap': 'tier 上限',
  'admin.usage.env.rate': '消費率',
  'admin.usage.env.over': '上限超過',
  'admin.usage.env.tenants': '対象テナント数',
  'admin.usage.env.byRole': 'ロール別内訳（USD）',
  // 抽出（F-057 AC-1）
  'admin.usage.filter.label': '抽出',
  'admin.usage.filter.all': 'すべて',
  'admin.usage.filter.low': '消化率が常に低い',
  'admin.usage.filter.high': '上限に張り付いている',
  'admin.usage.filter.note.low': 'すべての上限で消化率が閾値未満のテナント（プラン過大の兆候）。',
  'admin.usage.filter.note.high': 'いずれかの上限で消化率が警告閾値以上のテナント（プラン過小 = 業務が止まる兆候）。',
  'admin.usage.filter.threshold.low': '低消化の閾値',
  'admin.usage.filter.threshold.high': '警告閾値',
  'admin.usage.empty.filtered': '抽出条件に一致するテナントはありません。',
  'admin.usage.empty.none': 'テナントがまだありません。',
  // 表
  'admin.usage.column.tenant': 'テナント',
  'admin.usage.column.state': '契約状態',
  'admin.usage.column.seats': '席',
  'admin.usage.column.aiUnits': 'AI 件数（当月）',
  'admin.usage.column.aiDaily': 'AI コスト（当日）',
  'admin.usage.column.aiMonthly': 'AI 原価（当月）',
  'admin.usage.column.email': 'メール（当日）',
  'admin.usage.column.storage': 'ストレージ',
  'admin.usage.column.band': '抽出',
  'admin.usage.column.actions': '操作',
  'admin.usage.metric.AI_UNIT_SHEET_PARSE': 'スキルシート解析',
  'admin.usage.metric.AI_UNIT_MATCH_RATIONALE': '候補の根拠文',
  'admin.usage.metric.AI_UNIT_PROPOSAL_DRAFT': '提案ドラフト',
  'admin.usage.metric.AI_UNIT_RENEWAL_SUMMARY': '延長論点の整理',
  'admin.usage.metric.EMAIL_COUNT': 'メール（1 日）',
  'admin.usage.metric.STORAGE_BYTES': 'ストレージ',
  'admin.usage.unit.count': '件',
  'admin.usage.unit.messages': '通',
  'admin.usage.unit.percent': '%',
  'admin.usage.standardCost': '1 件あたり標準原価',
  'admin.usage.level.BELOW': '正常',
  'admin.usage.level.NEARING': '接近',
  'admin.usage.level.REACHED': '到達',
  'admin.usage.level.unknown': '未評価',
  'admin.usage.band.LOW': '低消化',
  'admin.usage.band.MID': '—',
  'admin.usage.band.HIGH': '張り付き',
  'admin.usage.quota.default': '既定',
  // ✅ T-12-12: メール / ストレージ専用の「既定値（Phase 1 では変更不可）」（`admin.usage.quota.defaultFixed`）は撤去した。
  //    執行点が `resolveTenantQuotas` を読むようになり、6 計測とも同じ出所の表示（既定 / 個別 / 予定）になる。
  'admin.usage.quota.override': '個別',
  'admin.usage.quota.pending': '予定',
  'admin.usage.quota.pendingLowering': '引き下げ予定',
  'admin.usage.quota.effectiveFrom': '適用日',
  'admin.usage.ratio.unitCost': '標準原価比',
  'admin.usage.ratio.unitCost.note':
    '実原価 ÷（件数 × 1 件あたり標準原価）。1.0 が表どおり。乖離が続けば 1 件あたり標準原価と件数クォータの改定を検討します。',
  'admin.usage.ratio.baseline': '基準ユニット比',
  'admin.usage.ratio.na': '—（件数 0）',
  'admin.usage.byRole': 'ロール別',
  // 🔴 ✅ 2026-10-03（再監査）: **4 指標の内訳を行内で畳む**（`A-005` の行高が 391px あり、
  //    4 テナントで表が 1,560px =「1 画面に 2 行」だった）。§10.2 の目的は
  //    「粗利率が閾値を割ったテナントを**一覧の上位に出す**」であり、1 画面 2 行では走査できない。
  //    🔴 **情報は 1 つも減らしていない**（既定で畳み、`<summary>` で開く）。
  'admin.usage.aiUnits.summary': '4 指標の内訳を開く',
  /** 畳んだときに 1 行で読める要約（最も消化率の高い指標とその率）。 */
  'admin.usage.aiUnits.peak': '最大消化',
  // 🔴 ✅ 2026-10-03（再監査）: **同じ商号のテナントが複数行に出ることがある**（実測:
  //    「株式会社サンプルアルファ」が席 2 と席 4 で 2 行）。原因は合成データ側（`demo` と
  //    `isolation` の 2 プリセットがホスト商号を同じ 2 語の配列から採り、デモ環境には両方が
  //    投入されている）だが、**本番でも同名の法人は実在しうる**。行を区別する手がかりが
  //    1 つも無いと、運営者は「どちらのクォータを変えるのか」を決められない。
  //    🔴 **同名が無い限り出さない**（常時 ID を出すと 1 行の情報量が無駄に増える）。
  'admin.usage.row.sameName': '同名のテナントがあります。ID:',
  'admin.usage.row.tenantDetail': 'テナント詳細',
  'admin.usage.row.openQuota': 'クォータを変更',
  // クォータ上書きフォーム（PLATFORM_OWNER のみ。F-057 AC-2 / AC-3）
  'admin.usage.form.title': 'クォータの上書き',
  'admin.usage.form.lead':
    '対象テナントの上限を個別に上書きします。引き下げには翌日以降の適用日と、対象テナントの管理者への通知が必須です。即時に引き下げる操作はありません。引き上げは当日から適用できます。',
  'admin.usage.form.selectTenant': '表の「クォータを変更」から対象テナントを選んでください。',
  'admin.usage.form.tenant': '対象テナント',
  'admin.usage.form.metric': '対象の上限',
  'admin.usage.form.current': '現在の上限',
  'admin.usage.form.limit': '新しい上限',
  'admin.usage.form.limit.hint': '1 以上の整数。ストレージはバイト数。',
  'admin.usage.form.effectiveFrom': '適用日（JST）',
  'admin.usage.form.lowering': 'この変更は引き下げです。適用日は翌日以降にし、通知の確認にチェックを入れてください。',
  'admin.usage.form.raising': 'この変更は引き上げです。当日から適用できます。',
  'admin.usage.form.notify': '対象テナントの管理者（OWNER / ADMIN）に、適用日と新しい上限を知らせる通知メールが送られることを確認しました',
  'admin.usage.form.reason': '変更理由（運営者の記録。テナントには表示されません）',
  'admin.usage.form.submit': '上書きを保存',
  'admin.usage.form.submitting': '保存しています…',
  'admin.usage.form.success': '保存しました。適用日から新しい上限が効きます。引き下げの場合は対象テナントの管理者へ通知が送られます。',
  'admin.usage.form.failed': '保存できませんでした。',
  // 管理ホームと A-003 の導線
  'admin.home.usage.link': '利用量・クォータ管理',
  'admin.tenantDetail.section.usage': '利用量とクォータ',
  'admin.tenantDetail.usage.link': 'このテナントの利用量とクォータを開く',

  // --- A-010 契約管理 セクション 4「削除完了の確認」（docs/04 §A-010 / F-062 AC-7 / F-064 AC-2。T-10-10）---
  // 🔴 Phase 1 の A-010 はこのセクションだけの画面。表示は完了 / 未完了の別と件数のみ（BR-40）。
  //    削除された内容・返却データへ誘う文言を置かない。セクション 1〜3（Phase 3）の文言も置かない（「準備中」と書かない）。
  //    「削除完了（YYYY-MM-DD、対象 N 件）」は prefix / suffix の連結で組む（プレースホルダを持たない作法）。
  'admin.deletionStatus.eyebrow': '契約管理',
  'admin.deletionStatus.title': '削除完了の確認',
  'admin.deletionStatus.lead':
    '解約手続きの期限到来に伴うデータ削除が完了したかを確認します。表示されるのは完了 / 未完了の別と件数だけで、削除された内容や返却データはこの画面から参照できません。',
  'admin.deletionStatus.field.lifecycleState': 'ライフサイクル状態',
  'admin.deletionStatus.none': '削除は実行されていません',
  'admin.deletionStatus.none.closing': '解約手続き中です。期限到来後にシステムが削除を実行し、結果がここに表示されます。',
  'admin.deletionStatus.running': '削除処理中',
  'admin.deletionStatus.running.note': '未完了です。対象件数は削除の完了時に確定します。',
  'admin.deletionStatus.completed.prefix': '削除完了（',
  'admin.deletionStatus.completed.countPrefix': '、対象 ',
  'admin.deletionStatus.completed.countSuffix': ' 件）',
  'admin.deletionStatus.failed': '削除処理に失敗しています',
  'admin.deletionStatus.failed.note':
    '失敗の件数・原因・時刻は運用監視の項目 7 で確認してください。再実行はこの画面から行えません。',
  'admin.deletionStatus.failed.link': '運用監視を開く',
  'admin.deletionStatus.section.breakdown': '対象種別ごとの削除件数',
  'admin.deletionStatus.breakdown.column.kind': '対象種別',
  'admin.deletionStatus.breakdown.column.count': '件数',
  'admin.deletionStatus.section.history': '削除の実行履歴',
  'admin.deletionStatus.history.column.startedAt': '開始日時',
  'admin.deletionStatus.history.column.status': '状態',
  'admin.deletionStatus.history.column.completedAt': '完了日時',
  'admin.deletionStatus.history.column.count': '件数',
  'admin.deletionStatus.status.RUNNING': '処理中（未完了）',
  'admin.deletionStatus.status.COMPLETED': '完了',
  'admin.deletionStatus.status.FAILED': '失敗',
  'admin.deletionStatus.cause.TENANT_PURGED': '解約に伴う削除',
  'admin.deletionStatus.backToTenant': 'テナント詳細に戻る',
  // A-003 からの導線（CLOSING / PURGED のとき）。🔴 A-003 自体には削除の完了 / 未完了と件数を出さない（docs/04 §A-003）。
  'admin.tenantDetail.section.deletionStatus': '削除完了の確認',
  'admin.tenantDetail.deletionStatus.link': '削除完了の確認を開く（契約管理）',

  // --- S-035 組織設定（docs/04 §S-035 / F-001 / F-021。T-03-10）---
  // ============================================================================
  // ✅✅ `S-048` アカウント設定（2026-10-16。人間の明示指示。Issue #95）
  // ============================================================================
  'account.title': 'アカウント設定',
  'account.breadcrumb.home': 'ホーム',
  'account.lead': '自分の表示名・役職と、サインインに使うパスワードを管理します。',
  'account.section.profile': 'プロフィール',
  'account.displayName.label': '表示名',
  'account.jobTitle.label': '役職',
  'account.jobTitle.placeholder': '例: 営業部 シニアマネージャー',
  'account.phone.label': '電話番号',
  'account.phone.note': '取引先アカウントでは、ホスト側の担当者に表示されます。',
  'account.jobTitle.unset': '未設定',
  'account.email.label': 'メールアドレス',
  // 🔴 **変えられない理由を書く**（`orgSettings` の `lifecycleReadOnlyNote` と同じ作法）。
  'account.email.readOnlyNote':
    'サインインに使うアドレスです。変更するには新しいアドレスの確認が必要なため、いまは変更できません。',
  'account.role.label': '権限',
  'account.avatar.label': 'アイコン',
  'account.avatar.note':
    '画像のアップロードは、後続のリリースで行えます。いまは表示名の頭文字で表示されます。',
  'account.save': '変更を保存',
  'account.saving': '保存しています…',
  'account.saved': '保存しました。',
  'account.saveFailed': '保存できませんでした。入力を確かめて、もう一度お試しください。',
  'account.section.password': 'パスワードの変更',
  'account.password.note':
    '本人確認のため、いまのパスワードもあわせて入力してください。変更しても、このままの操作を続けられます。',
  'account.password.current': '現在のパスワード',
  'account.password.new': '新しいパスワード',
  'account.password.newNote': '12 文字以上で設定してください。',
  'account.password.submit': 'パスワードを変更',
  'account.password.submitting': '変更しています…',
  'account.password.changed': 'パスワードを変更しました。',
  // 🔴 **失敗の理由を区別しない**（`docs/04` §S-001 と同じ規律。サーバも区別しない）。
  'account.password.failed':
    'パスワードを変更できませんでした。現在のパスワードと、新しいパスワードの長さを確かめてください。',
  'orgSettings.title': '組織設定',
  'orgSettings.breadcrumb.home': 'ホーム',
  'orgSettings.section.organization': '組織情報',
  'orgSettings.name.label': '商号',
  'orgSettings.timezone.label': 'タイムゾーン',
  'orgSettings.currency.label': '通貨',
  'orgSettings.currency.value': '日本円（固定）',
  'orgSettings.environment.label': '環境',
  // 🔴 lifecycleState は読み取り専用（テナント側のどのロールからも変更できない）
  'orgSettings.lifecycleState.label': '契約の状態',
  'orgSettings.lifecycleState.readOnlyNote':
    '契約の状態はご自身では変更できません。変更が必要な場合はお問い合わせください。',
  'orgSettings.piiRetentionYears.label': '個人情報の保持期間（年）',
  'orgSettings.section.approvalPolicy': '承認ポリシー',
  'orgSettings.autoApprove.label': '提案の承認を自動で付与する（品質ゲートの全層 PASS のときのみ）',
  // 🔴 危険な操作としての確認（docs/04 §S-035）。1 層でも不合格なら人間に差し戻されることを明記する。
  'orgSettings.autoApprove.warning':
    '有効にすると、品質ゲートの全層 PASS の提案が人手の承認なしに送信されます。1 層でも不合格の提案は、この設定にかかわらず人間に差し戻されます。',
  'orgSettings.autoApprove.confirm': '上記を理解したうえで有効にします',
  // 🔴 S-039（AI ロール別の承認モード）との違いを明示し、同じブロックに置かない
  'orgSettings.autoApprove.scopeNote':
    'この設定は「提案の承認」に対するもので、AI 運用ロールごとの承認モードとは別の設定です。',
  'orgSettings.save': '保存する',
  'orgSettings.saving': '保存しています…',
  'orgSettings.saved': '保存しました。',
  'orgSettings.error.saveFailed': '保存できませんでした。もう一度お試しください。',
  // 🔴 Phase 0 の範囲を利用者に説明する（メンバー一覧・招待は後続）
  'orgSettings.members.comingSoon':
    'メンバーの一覧と招待は、後続のリリースでこの画面から利用できるようになります。',

  // --- S-002 招待の受諾とアカウント初期設定（docs/04 §S-002 / F-002。T-03-03）---
  'invite.title': '招待の受諾',
  'invite.section.invitation': '招待の内容',
  'invite.section.account': 'アカウントの設定',
  'invite.tenantName.label': '招待元の組織',
  'invite.partnerCompany.label': '所属',
  'invite.role.label': '付与されるロール',
  'invite.email.label': '招待されたメールアドレス',
  'invite.expiresAt.label': '有効期限',
  'invite.displayName.label': '氏名',
  'invite.password.label': 'パスワード',
  'invite.password.hint': '12 文字以上で設定してください。',
  // 🔴 「受諾すると失効する（1 回限り）」ことを、押す前に伝える（docs/04 §S-002 / F-007 AC-4）。
  'invite.onceOnly.notice': 'この招待リンクは受諾すると失効します。',
  // 🔴 VIEWER として招待された場合は、できないことを**受諾前に**示す（BR-31 / docs/04 §S-002）。
  'invite.viewer.notice':
    '閲覧のみのアカウントです。承認・送信・ダウンロードはできません。',
  'invite.submit': '受諾してはじめる',
  'invite.submitting': '受諾しています…',
  // 🔴 期限切れ・使用済みは専用文言（docs/04 §S-002）。担当者名は出さない。
  'invite.error.expired':
    'この招待は有効期限が切れています。招待元の管理者に再発行を依頼してください。',
  'invite.error.accepted': 'この招待はすでに受諾されています。',
  'invite.error.notFound': '招待を確認できません。リンクをもう一度お確かめください。',
  'invite.error.failed': '受諾できませんでした。もう一度お試しください。',
  'invite.error.network': '接続できませんでした。時間をおいて再度お試しください。',
  'invite.signin.link': 'サインインへ',

  // --- S-046 パスワード再設定（docs/04 §S-046 / F-003。T-03-13）---
  // 🔴 未認証・全ロール共通の導線。運営者の再設定は別ルート（A-001）が持つ（`BR-36`）。
  'passwordReset.title': 'パスワード再設定',
  'passwordReset.request.eyebrow': '① メールアドレスを入力',
  'passwordReset.request.email.label': 'メールアドレス',
  'passwordReset.request.submit': 'パスワード再設定メールを送信',
  'passwordReset.request.submitting': '送信しています…',
  'passwordReset.request.backToSignIn': 'サインイン画面に戻る',
  'passwordReset.request.complete.eyebrow': '② 送信完了',
  // 🔴 固定文言。登録の有無によらず常に同一（docs/04 §S-046 / `CLAUDE.md` §7）。
  'passwordReset.request.complete.message':
    'ご登録のメールアドレス宛に、パスワード再設定のご案内をお送りしました',
  'passwordReset.request.complete.note': '登録の有無にかかわらず、常にこの表示になります。',
  'passwordReset.confirm.eyebrow': '③ 新しいパスワードの設定',
  'passwordReset.confirm.newPassword.label': '新しいパスワード',
  'passwordReset.confirm.newPasswordConfirm.label': '新しいパスワード（確認）',
  // 🔴 しきい値は #5b の既存実装（`PASSWORD_MIN_LENGTH`）に合わせる。画面側で別の値を発明しない。
  'passwordReset.confirm.passwordHint': '12 文字以上でご入力ください。',
  'passwordReset.confirm.submit': 'パスワードを更新する',
  'passwordReset.confirm.submitting': '更新しています…',
  'passwordReset.confirm.mismatch': '新しいパスワードと確認用の入力が一致しません。',
  'passwordReset.confirm.success':
    'パスワードを更新しました。新しいパスワードでサインインしてください。',
  'passwordReset.confirm.signInLink': 'サインインへ',
  // 🔴 無効・期限切れの専用文言は `error.passwordReset.invalidToken` を共用する
  //    （#5b の応答が同じ文言を返すため、画面のベタ書きと二重管理にしない）。
  'passwordReset.confirm.invalidLink.retry': '再設定をやり直す',
  'passwordReset.error.network': '接続できませんでした。時間をおいて再度お試しください。',

  // --- ロール名（docs/04 §S-002「付与されるロールを受諾前に明示する」）---
  'role.OWNER': 'オーナー（組織の全権）',
  'role.ADMIN': '管理者（メンバー・取引先・設定の管理）',
  'role.SALES': '営業（案件・人材・提案の作成と編集）',
  'role.PARTNER_ADMIN': '取引先の管理者（自社の担当者と人材の管理）',
  'role.PARTNER_SALES': '取引先の営業（自社の人材・公開案件・提案）',
  'role.VIEWER': '閲覧のみ',

  // --- 共通エラー（docs/05 §15.1 の userMessageKey）---
  'error.validation': '入力内容をご確認ください。',
  'error.unauthenticated': 'サインインが必要です。',
  'error.forbidden': 'この操作を行う権限がありません。',
  'error.notFound': '対象が見つかりません。',
  // 🔴 docs/05 §15.1 `ViewerNotAllowedError`（403 / `BR-31` / `F-004 AC-6`）。
  //    できないことを言い切る（「権限がありません」だけだと、設定で解決できるように読める）。
  'error.viewer.notAllowed':
    '閲覧のみのアカウントのため、承認・送信・ダウンロードは実行できません。',
  // 🔴 docs/05 §15.1 `TenantNotExecutableError`（409 / `F-004 AC-7`〜`AC-9`）。
  //    🔴 拒否の理由（停止中 / 解約手続き中）を利用者に示す（`F-004 AC-9`）。ここを 1 つの
  //    文言に畳むと「なぜ実行できないのか」が伝わらず、AC-9 を満たさない。
  'error.tenant.suspended':
    'ご利用が停止されています。閲覧はできますが、この操作は実行できません。組織の管理者にお問い合わせください。',
  'error.tenant.closing':
    '解約のお手続き中のため、この操作は実行できません。閲覧とデータの返却のみご利用いただけます。',
  // 🔴 `PURGED` は終端（データ削除済み）。docs/05 §15.1 は 2 キーしか挙げていないが、
  //    §6.2 のゲート対象は `SUSPENDED` / `CLOSING` / `PURGED` の 3 状態であり、
  //    `CLOSING` の文言（「返却のみ利用できます」）を流用すると事実と食い違う。
  'error.tenant.purged': 'この組織のご利用は終了しています。',
  // 🔴 docs/05 §15.1 / §15.3 `InvalidStateTransitionError`（422 / `BR-33`）。
  'error.state.invalidTransition':
    '現在の状態では、この操作を実行できません。画面を更新して最新の状態をご確認ください。',
  // 🔴 docs/05 §15.1 `TwoFactorRequiredError`（403）。
  'error.2fa.required': '2 要素認証の設定と確認が必要です。',
  'error.2fa.invalidCode': 'コードが正しくありません。',
  'error.2fa.throttled': '試行回数の上限に達しました。しばらく時間をおいてからお試しください。',
  // 🔴 docs/05 §15.1 の 409 / 422 段（T-03-03 で必要な分。T-03-04 が同じ段にキーを足す）。
  'error.conflict': '現在の状態では実行できません。画面を更新してご確認ください。',
  'error.unprocessable': 'この内容では処理できません。入力内容をご確認ください。',
  'error.invitation.notAcceptable':
    'この招待は受諾できません。期限切れか、すでに受諾されている可能性があります。',
  // 🔴 受け取るのは招待を発行できる OWNER / ADMIN だけ（自テナントのメンバーを見られる立場）。
  //    次の行動（ロール変更）へ導ける文言にする。
  'error.invitation.emailAlreadyMember':
    'このメールアドレスの利用者はすでにこの組織に登録されています。招待ではなく、権限の変更をご確認ください。',
  // 🔴 T-04-07: docs/05 §15.1 の 409 段 `PartnerCompanySuspendedError`（`F-007 AC-2`）。
  //    🔴 テナントの停止（`error.tenant.suspended`）と**別の文言**にする。止まっている単位も、
  //    解除を依頼する相手も違う（取引先の停止を解けるのは取引先を招いたホストの管理者である）。
  //    🔴 「閲覧はできる」ことを書く —— データが消えていないことが伝わらないと、
  //    利用者は「アカウントを失った」と受け取る（`F-007 AC-2`「既存データは削除されない」）。
  'error.partnerCompany.suspended':
    'この取引先は現在停止されています。閲覧はできますが、提案の作成・送信やチャットの投稿は実行できません。お取引先の担当者にお問い合わせください。',
  // 🔴 T-04-09: 同時実行との競合（409）。**障害ではない**ため「失敗しました」と書かず、
  //    最新の状態を見てからやり直す、という次の行動を示す。
  'error.concurrentUpdate':
    'ほかの操作と同時に実行されたため、この操作は反映されませんでした。画面を更新して最新の状態をご確認のうえ、もう一度お試しください。',
  // 🔴 T-04-09: アカウント管理（`F-002 AC-3` / `AC-4`。docs/05 §6.7 #84 / #85）。
  //    いずれも「拒否されたこと」だけでなく**次に取れる行動**を書く（行き止まりにしない）。
  'error.member.outOfScope':
    'このアカウントは取引先自身が管理します。ロールの変更・無効化は、その取引先の管理者にご依頼ください。',
  'error.member.selfManagement':
    'ご自身のロール変更・無効化はできません。ほかの管理者にご依頼ください。',
  'error.member.roleNotAssignable':
    'このアカウントには付与できないロールです。所属（自社 / 取引先）に応じたロールをお選びください。',
  'error.member.lastOwner':
    '最後の OWNER を変更・無効化することはできません。先にほかのメンバーへ OWNER を付与してください。',
  'error.member.revoked':
    'このアカウントはすでに無効化されています。再開する場合は、あらためて招待を発行してください。',
  // 🔴 T-05-03: 新語候補の採否（`F-010 AC-1` / `AC-2`。docs/05 §6.4 #24）。
  //    `docs/04` §S-009 の状態の齟齬「候補が他者に採用済み → 『すでに採用されました』」。
  'error.skillAlias.alreadyDecided':
    'この表記の採否はすでに決まっています。画面を更新して最新の状態をご確認ください。',
  // 🔴 `F-010 AC-2` / `BR-02`。**「権限が足りない」ではなく「そもそも編集できない対象」**として書く
  //    （昇格すれば編集できる、と読めてはならない）。
  'error.skillAlias.globalReadOnly':
    'これは全社共通のスキル辞書に含まれる表記のため、この組織からは編集できません。組織固有の別名は、新語候補から採用して追加してください。',
  // 🔴 docs/05 §15.1 `SendingDomainNotVerifiedError`（422 / `BR-51` / `BR-71` / `F-022 AC-7`）。
  //    🔴 **「壊れている」ではなく「設定が済んでいない」として書く**（`docs/04` 申し送り 8）。
  //    次にやること（`S-036` で DNS レコードを設定する）が読み取れる文言にする。設定すべき
  //    レコードそのものは応答の `params` に構造化データとして載る（文言に埋め込まない）。
  'error.sendingDomain.unverified':
    '送信元ドメインの検証が完了していないため、取引先へ届く送信は実行できません。設定画面で DNS レコードを設定し、検証を完了してください。自社メンバーの招待は、この設定がなくても実行できます。',
  // 🔴 docs/04 §S-046 の固定文言（Err 列）。トークンの不一致・使用済み・期限切れ・形式不正を
  //    区別しない（区別するとトークンの実在が漏れる。docs/05 §6.3 #5b）。
  'error.passwordReset.invalidToken': 'このリンクは無効か、有効期限が切れています。',
  // 🔴 T-03-10: 管理平面（CLAUDE.md §10.1 / BR-44）。PLATFORM_SUPPORT には
  //    「権限が足りない」ことを伝え、PLATFORM_OWNER への依頼という次の行動へ導く。
  'error.admin.ownerRequired':
    'この操作は PLATFORM_OWNER のみが実行できます。権限を持つ運営者にご依頼ください。',
  'error.admin.provisioning.duplicateRequest':
    'この開設要求はすでに処理済みです。テナント一覧で結果をご確認ください。',
  'error.admin.provisioning.invalidCombination':
    '環境と契約の初期状態の組み合わせが正しくありません。試用はサンドボックス、本契約は契約中で開設してください。',
  // 🔴 T-11-03: 監査ログ横断検索（API-A7）の期間上限超過（400）。次の行動 = 期間を短縮。
  'error.admin.auditLogs.periodTooLong':
    '検索期間が上限を超えています。期間を短くして再実行してください。',
  // 🔴 T-12-18 ⑪: `S-041` の CSV エクスポート（#10b）の上限超過（400 `AUDIT_LOG_EXPORT_TOO_LARGE`）。次の行動 = 期間を短縮。
  'error.auditLogs.exportTooLarge':
    'エクスポートの対象が上限の件数を超えています。期間を短くして再実行してください。',
  // 🔴 T-11-02: クォータ変更の規律違反（400。API-A6 / F-057 AC-3）。理由ごとに次の行動を示す。
  'error.admin.quota.limitOutOfRange': '上限は 1 以上の整数で指定してください。',
  'error.admin.quota.effectiveFromPast': '適用日は今日以降を指定してください。過去に遡って上限は変えられません。',
  'error.admin.quota.loweringNotDeferred':
    '引き下げは当日に適用できません。適用日を翌日以降にしてください（既存顧客の上限を予告なく引き下げない運用のためです）。',
  'error.admin.quota.loweringNoticeRequired':
    '引き下げには対象テナントの管理者への通知が必須です。通知の確認にチェックを入れてください。',
  // 🔴 T-10-06: `A-012` / API-A16（F-053 AC-6）。demo / development 以外では画面も API も存在しない。
  'error.admin.demo.notAvailable': 'この環境では利用できません。',
  'error.admin.demo.notConfigured':
    '合成データの投入経路（SEED_DATABASE_URL）が設定されていません。環境変数を設定して再起動してください。',
  'error.admin.demo.incomplete':
    '前回の投入が途中で止まっています。リセットしてから投入し直してください。',
  // 🔴 T-10-07: リセットの確認入力（環境名 + テナント名）が対象と一致しない（400）。どちらが不一致かは教えない。
  'error.admin.demo.resetConfirmationMismatch':
    'リセットの確認入力（環境名・対象テナント名）が対象と一致しません。入力を確かめてください。',
  // 🔴 T-05-04: docs/05 §15.1 の 429 段（`QuotaExceededError`）。**上限の種類ごとに文言を分ける**
  //    —— 解消のしかたが違う（AI の日次は翌日、ストレージは削除するか上限を上げるまで）。
  'error.quota.exceeded': 'ご利用量が上限に達したため、この操作は実行できません。',
  // 🔴 `F-027 AC-1`。パートナー所属の利用者もこの文言を受け取るため、**残量も上限値も書かない**
  //    （テナントの保管量が読み取れる形にしない）。次の行動（不要な版の削除 / 管理者への連絡）だけを示す。
  'error.quota.storage':
    'ストレージの空き容量が不足しているため、アップロードを開始できません。不要なスキルシートの版を削除するか、組織の管理者にお問い合わせください。',
  // 🔴 docs/05 §14.2 ④（`UPLOAD_MAX_BYTES`）。「壊れた」ではなく「大きすぎる」ことを伝え、
  //    分割・圧縮という次の行動へ導く。
  'error.upload.tooLarge': 'ファイルのサイズが上限を超えています。',
  // 🔴 T-05-06: アップロードの確定（docs/05 §6.4 #19）。**「壊れた」ではなく「届いていない」**
  //    として書き、もう一度アップロードするという次の行動へ導く。
  'error.skillSheet.objectMissing':
    'アップロードされたファイルを確認できませんでした。通信が途中で切れた可能性があります。もう一度アップロードしてください。',
  // 🔴 `F-011` 処理③ / `BR-26`。**「無視して切り替える」余地を文言でも作らない。**
  'error.skillSheet.notClean':
    'この版はウイルス検査に合格していないため、最新版にできません。検査に合格した版を選ぶか、ファイルを上げ直してください。',
  // 🔴 T-09-01: 提案への添付（`F-019 AC-3` / `F-011 AC-1`）。**「最新版にできない」（上）と畳まない** ——
  //    止めている操作が違う。「無視して添付」の余地を文言でも作らない。
  'error.skillSheet.notAttachable':
    'この版はウイルス検査に合格していないため、提案に添付できません。検査に合格した版を選ぶか、ファイルを上げ直してください。',
  // 🔴 T-05-06: 提案に凍結添付された版（`EngineerSnapshot`）は削除できない。
  //    「消せない」ではなく「なぜ残るのか」を書く（提案時点の記録であること）。
  'error.skillSheet.referenced':
    'この版は提案に添付されているため削除できません。提案時点の記録として保持されます。',
  // 🔴 `F-011 AC-2`。検査は必ず終わる（`scan.poll` が滞留を拾う）ので、待てばよいことを伝える。
  'error.skillSheet.scanInProgress':
    'この版は検査中のため操作できません。検査が終わってからもう一度お試しください。',
  // 🔴 T-05-07: 検査に合格していないファイルのダウンロード（`BR-26` / `F-011 AC-1` / `AC-3`）。
  //    **「無視してダウンロード」の余地を文言でも作らない。** 隔離されたファイルは
  //    「まだ」ではなく「以後」渡らないので、待てば渡るとも読めない書き方にする。
  'error.file.notClean':
    'このファイルはウイルス検査に合格していないため、ダウンロードできません。検査に合格した版を選ぶか、ファイルを上げ直してください。',
  // 🔴 T-07-09: 品質ゲートを通していないものを社外へ渡そうとした（`F-020 AC-1` / `BR-15`）。
  //    **ウイルス検査（`error.file.notClean`）と混ぜない** —— 止めている理由が違う。
  //    🔴 「無視して共有」の余地を文言でも作らない（`BR-18`。直せるのは元データだけである）。
  'error.file.shareGateRequired':
    'このファイルは品質ゲートの検査を通っていないため、社外へ共有できません。検査を実行し、指摘を解消してからお試しください。',
  // 🔴 T-07-08: 品質ゲート（`F-020` / docs/05 §6.5 #39）。
  //    **「無視して実行する」余地を文言でも作らない**（`BR-18`。直せるのは元データだけである）。
  'error.proposal.gateForbidden':
    'この提案のレビュー依頼は、提案の作成者と自社の営業担当・管理者のみが行えます。',
  'error.gate.alreadyCompleted':
    'この内容の検査はすでに完了しています。指摘を解消するには提案の内容を修正してください。修正すると、あらためて検査できます。',
  // 🔴 T-08-06: 案件提案（`F-018` / docs/05 §6.5 #31 / #35）。
  //    **単価の交渉を匿名候補の段階でさせない**（`BR-58`）。「無視して送る」余地を文言でも作らない。
  'error.proposalRequest.messageCommerce':
    '依頼メッセージに単価またはエンド企業名と読める記述が含まれています。単価は提案の作成後に扱えます。該当の記述を除いてから送ってください。',
  'error.proposalRequest.alreadyExists':
    'この候補には既にこの案件の案件提案があります。状況は案件提案の一覧で確認できます。',
  // 🔴 T-08-07: 自社に公開されていない案件への依頼は応諾できない（docs/05 §6.5「T-08-07 の決着」）。
  //    辞退は可能であることを文言でも伝える（`BR-57`）。
  'error.proposalRequest.projectNotShared':
    'この案件は御社に公開されていないため、応諾できません。辞退は可能です。',
  // 🔴 T-09-01: 提案の作成・編集（`F-019` / docs/05 §6.5 #36 / #37 / #39「T-09-01 の決着」）。
  //    **提案先の無い提案に商流層のゲートは掛けられない**（SP-08 の申し送り②）。「空のまま進める」余地を文言でも作らない。
  'error.proposal.notEditable':
    'この提案は下書きではないため、内容を編集できません。編集できるのは下書きの間だけです。',
  'error.proposal.recipientMissing':
    '提案先が未設定です。ゲート実行の前に、提案先の会社名と担当者のメールアドレスを設定してください。',
  'error.proposal.editForbidden':
    'この提案の編集は、提案の作成者と自社の営業担当・管理者のみが行えます。',
  // 🔴 T-09-02: 提案の状態遷移（`F-024` / `F-025` / docs/05 §6.5 #48「#48 の実装の決着」）。
  //    **専有の遷移を「別の入口から実行する」余地を文言でも作らない** —— 承認・却下・送信・再送・
  //    レビュー依頼はそれぞれの操作からだけ行える。
  'error.proposal.transitionReserved':
    'この状態の変更は、この操作からは行えません。レビュー依頼・承認・却下・送信・再送は、それぞれ専用の操作から行ってください。',
  'error.proposal.transitionForbidden':
    'この状態の変更は、いまの立場では行えません。取引先の担当者が記録できるのは、自社が作成した提案の面談実施と辞退です。',
  // 🔴 T-09-03: 提案の承認・却下（`F-021` / docs/05 §6.5 #41 / #42 / §11.5 手順 3）。
  //    **「無視して承認する」余地を文言でも作らない**（`BR-15` / `BR-18`）。解消手段は再検証だけである。
  'error.proposal.approvalForbidden':
    '提案の承認・却下は、ホストの営業担当・管理者のみが行えます。',
  'error.gate.stale':
    '内容が変更されたため再検証が必要です。承認できるのは、いまの内容で検査を通った提案だけです。あらためてレビューに出してください。',
  // 🔴 T-09-06: 提案の送信（`F-022` / docs/05 §6.5 #43 / §10.2）。**「保留を無視して送る」「失敗記録を消して送る」余地を
  //    文言でも作らない**（`BR-21` / `BR-22`）。送れるのは事前判定を通った承認済みの提案だけである。
  'error.proposal.submitForbidden': '提案の送信は、ホストの営業担当・管理者のみが行えます。',
  'error.proposal.sendJobBlocked':
    '送信ジョブを積めませんでした。同じ送信の失敗記録が残っています。運営者が原因を確認するまで、この提案は送信できません。',
  // 🔴 T-09-08: 送信失敗からの人手再送（`F-023` / docs/05 §6.5 #44 / §10.6）。**「確認を省いて再送する」余地を文言でも作らない**
  //    （`F-023 AC-2`）。再送できるのは「届いていないことを確認した」と明示した人間だけである。
  'error.proposal.resendNotAcknowledged':
    '再送には「先方に届いていないことを確認した」旨の確認が必要です。届いている可能性があるため、確認なしには再送できません。',
  'error.proposal.resendForbidden': '提案の再送は、ホストの営業担当・管理者のみが行えます。',
  // 🔴 T-09-09: 履歴へのメモ（`F-024` / docs/05 §6.5 #47）。メモは状態を動かさない。残せるのは編集できる立場と同じ集合。
  'error.proposal.noteForbidden':
    'この提案へのメモは、提案の作成者と自社の営業担当・管理者のみが残せます。',
  'error.internal': '処理に失敗しました。時間をおいて再度お試しください。',
  // 🔴 `global-error`（ルートレイアウトごと落ちたときの受け皿）の再試行。語は `docs/04` §7.8 の統一に従う。
  'error.retry': 'もう一度試す',

  // --- 品質ゲート（F-020 / F-027 AC-5。docs/05 §11.7 の GateResultView）---
  // 🔴 T-07-08: `GateHeldView.heldReasonKey` が指すキー（#40 の応答に載る）。
  //    🔴 **金額（USD）を文言に出さない**（`F-027 AC-6`。利用者に見せるのは理由と再開の事実だけ）。
  //    🔴 「失敗した」と書かない —— 保留は元データの欠陥ではない（`CLAUDE.md` §4.2）。
  'gate.held.aiCostLimit':
    'AI の利用量が本日の上限に達したため、品質検査をまだ実行できていません。上限がリセットされると自動的に再開します。',

  // --- F-027 上限到達時の停止と理由（docs/02 F-027 AC-1 / BR-24 / docs/04 §S-038 セクション 1。T-10-03）---
  // 🔴 `UsageView.aiDailyStop.reasonKey` / `GET /api/usage/blocked-notice` の `reasonKey` が指すキー。
  //    **全ロール**（パートナー所属を含む）が受け取るため、残量・上限値・リセット時刻・金額を文言に書かない
  //    （`F-027 AC-1`「パートナーには停止の事実と理由のみ」/ `AC-6`）。「失敗」と書かない（保留であって欠陥ではない）。
  'quota.aiDaily':
    'AI の 1 日の利用上限に達したため、AI を使う機能を停止しています。上限がリセットされると自動的に再開します。',
  // 🔴 同期的に AI 機能を起動する API が停止中に返す文言（`error.quota.exceeded` の AI 版。次の行動 = 待つ）。
  'error.quota.aiDaily':
    'AI の 1 日の利用上限に達しているため、この操作はいま実行できません。上限がリセットされると再開します。',
  // 🔴 停止している機能の列挙（`aiDailyStop.stoppedFeatures`）。Phase 1 の AI 機能は品質ゲートだけである。
  //    `gate-inspector` は残量表示には出さないが、**止まった理由としては出す**（docs/03 `ui-design` 申し送り 6）。
  'usage.stoppedFeature.reviewGate': '品質ゲート（提案・案件公開・スキルシート共有の検査）',
  'usage.stoppedFeature.reviewGate.consequence':
    '品質ゲートが実行できないため、提案・案件の公開・スキルシートの外部共有を送れません。',

  // --- S-038 利用量と上限（docs/04 §S-038 / F-026 / F-027 AC-6 AC-7 / BR-24 / Issue #12。T-10-04）---
  // 🔴 残量・上限は件数 / 通数 / GB / 人だけで書く。金額（USD / ドル / $）の語を `usage.*` に置かない
  //    （`tests/static/tenant-usage-no-money.test.ts` が `usage.*` / `quota.*` の値を走査する）。
  // 🔴 「円」が現れてよいのは `usage.billing.*`（超過分の請求見込み。残量の提示ではない）だけである。
  //    残量のブロックに金額を混ぜた瞬間に「残量 = 金額」の画面に戻る（docs/04 §S-038 セクション 6）。
  // 🔴 `gate-inspector`（品質ゲート）の残量を示す文言は作らない（`F-027 AC-7`）。ゲートは上の
  //    `usage.stoppedFeature.reviewGate`（止まった理由）としてだけ現れる。
  'usage.title': '利用量と上限',
  'usage.breadcrumb.home': 'ホーム',
  'usage.breadcrumb.settings': '設定',
  'usage.open': '利用量と上限を確認',
  'usage.summary.heading': 'プランと利用量',
  'usage.lead': 'いま使える件数と利用状況です。残量は件数で表示します。上限の変更は運営者が行います。',
  'usage.asOf': '集計時刻',
  'usage.freshnessNote':
    '停止中の表示は最大 10 分遅れて反映されます。件数・通数・容量はこの画面を開いた時点の値です。',
  'usage.readOnlyNote': '上限の変更はこの画面からはできません。プランの変更はお問い合わせください。',

  // セクション 1: 停止中（あるときだけ最上部。AI の 1 日の上限は遮断器であり、メーターにしない）
  'usage.stop.title': 'AI の 1 日の上限に達したため停止中',
  'usage.stop.stoppedFeaturesLabel': '停止している機能',
  'usage.stop.sinceLabel': '停止開始',
  'usage.stop.resetAtLabel': '再開予定',
  // 🔴 「修正して再実行」を促さない（直すべき元データが無い。`CLAUDE.md` §4.2「失敗と保留を混同しない」）。
  'usage.stop.noFixNote': '上限がリセットされると自動的に再開します。元データの修正は不要です。',

  // セクション 2: 残量（件数 / 通数 / GB / 人）
  'usage.section.remaining': '残量',
  'usage.section.aiUnits': 'AI の件数クォータ（当月）',
  'usage.aiUnits.meteredNote':
    '使い切っても停止しません。超過分は従量課金になります（下の「超過分の請求見込み」を参照）。',
  'usage.aiUnit.sheetParse': 'スキルシート解析',
  'usage.aiUnit.matchRationale': 'マッチング候補の根拠文',
  'usage.aiUnit.proposalDraft': '提案ドラフト',
  'usage.aiUnit.renewalSummary': '延長論点の整理',
  'usage.remaining.prefix': 'あと',
  'usage.unit.count': '件',
  'usage.unit.messages': '通',
  'usage.unit.gb': 'GB',
  'usage.unit.seats': '人',
  'usage.percentUsedLabel': '使用率',
  'usage.level.nearing.prefix': '上限の',
  'usage.level.nearing.suffix': '% 以上に達しています',
  'usage.level.reached': '上限に達しました',
  'usage.aiUnit.overage.prefix': '超過',
  'usage.aiUnit.overage.suffix': '件は従量課金になります',

  'usage.section.email': 'メール',
  'usage.email.todayLabel': '本日の送信数',
  'usage.email.minuteLabel': '直近 1 分の送信数',
  // 🔴 分次 = 待機 / 日次 = 停止を別の文言で出す（`F-027 AC-2`。同じ表示にしない）。
  'usage.email.deferNote': '1 分あたりの上限に達したため、送信を待機しています（順次再開します）。',
  'usage.email.blockNote': '本日の上限に達したため、メールの送信は停止しています（翌日に再開します）。',

  'usage.section.storage': 'ストレージ',
  'usage.storage.usedLabel': '使用量',
  'usage.storage.remainingLabel': '残り',
  'usage.storage.stopNote': '上限に達するとファイルのアップロードができなくなります。',
  'usage.storage.reachedNote':
    '上限に達したため、ファイルのアップロードができません。不要な版を削除すると再開します。',

  'usage.section.seats': '席数',
  'usage.seats.usedLabel': '使用中',
  'usage.seats.limitByPlan': '席数の上限はプランで管理しています。',

  // セクション 3: 超過分の請求見込み（🔴 金額を出してよい唯一の場所。残量とは別ブロック）
  'usage.billing.title': '超過分の請求見込み',
  'usage.billing.note': '残量とは別の情報です。件数クォータを超えた分の、当月の請求見込みです。',
  // 🔴 契約条件が読めないときは 0 円と偽らず「算出できない」と書く（docs/05 §5.8.1 ⑥）。
  'usage.billing.unavailable': '算出できません（契約条件が未登録）',
  'usage.billing.unit': '円',

  // パートナー所属ロールが開いたとき（#70。停止の事実と理由だけ。残量・上限値・リセット時刻は出さない）
  'usage.partner.title': 'AI 機能の利用状況',
  'usage.partner.notBlocked': '現在、AI を使う機能の停止はありません。',
  'usage.partner.scopeNote': '残量・上限値はこの画面には表示されません。',

  // --- S-041 監査ログ（自テナント。docs/04 §S-041 / F-005 / F-012。T-03-05）---
  'auditLogs.title': '監査ログ',
  'auditLogs.breadcrumb.home': 'ホーム',
  'auditLogs.breadcrumb.settings': '設定',
  // 🔴 `S-035` からの導線の語（docs/04 §S-041「関連画面: ← `S-035`」。T-12-21）。
  'auditLogs.open': '監査ログを開く',
  'auditLogs.filter.from.label': '期間（開始）',
  'auditLogs.filter.to.label': '期間（終了）',
  'auditLogs.filter.category.label': '操作種別',
  'auditLogs.filter.category.all': 'すべて',
  'auditLogs.filter.actorId.label': '主体 ID（任意）',
  'auditLogs.search': '検索',
  'auditLogs.searching': '検索しています…',
  'auditLogs.loadMore': 'さらに読み込む',
  'auditLogs.loadingMore': '読み込んでいます…',
  // 🔴 期間未指定では検索を実行させない（docs/04 §S-041）。
  'auditLogs.error.periodRequired': '期間を指定してください。',
  'auditLogs.error.searchFailed': '検索を実行できませんでした。',
  'auditLogs.empty.beforeSearch': '期間を指定して検索してください。',
  'auditLogs.empty.noMatch': '条件に一致する記録はありません。',
  'auditLogs.column.date': '日時',
  'auditLogs.column.actor': '主体',
  'auditLogs.column.action': '操作',
  'auditLogs.column.target': '対象',
  'auditLogs.column.meta': 'IP・デバイス',
  'auditLogs.column.detail': '詳細',
  'auditLogs.actor.system': 'システム',
  'auditLogs.actor.platform': '運営者',
  // 🔴 T-12-18 ⑪: セクション 4 エクスポート（`docs/04` §S-041。CSV は監査ログに記録される）。検索条件がそのまま範囲になる。
  'auditLogs.export.button': 'CSV でエクスポート',
  'auditLogs.export.note': '現在の検索条件の記録を CSV（6 列。行の詳細は含まない）で書き出します。エクスポートは監査ログに記録されます。',
  // 🔴 レビュー指摘 NG-1（2026-09-21）: 上限の予告。`{maxRows}` は `AUDIT_LOG_EXPORT_MAX_ROWS`（`packages/config`）に
  //    差し替える（`page.tsx` が値として渡す。文言にも `packages/config` にも件数を二重定義しない）。既存キーは変えない。
  'auditLogs.export.note.limit': '1 回のエクスポートは最大 {maxRows} 行です。超える場合は期間を短くしてください。',
  // 🔴 レビュー指摘 NG-1: 400 で弾かれたときの表示。`error.auditLogs.exportTooLarge`（既存キー）は上限超過専用、
  //    それ以外の失敗（ネットワークエラー等）はこちらを使う。
  'auditLogs.export.error.failed': 'エクスポートを実行できませんでした。',
  // 🔴 BR-27 の記録対象を過不足なく網羅する（docs/04 §S-041。選択肢に無い種別は
  //    「記録されていない」と読まれるため、Phase 0 でまだ発生しない種別も選択肢に含める）。
  'auditLogs.category.LOGIN_LOGOUT': 'ログイン・ログアウト',
  'auditLogs.category.ENGINEER_SKILL_SHEET_ACCESS':
    'エンジニア詳細・スキルシートの閲覧／ダウンロード',
  'auditLogs.category.PROJECT_VIEW': '案件詳細の閲覧',
  'auditLogs.category.CREATE_UPDATE_DELETE': '作成・更新・削除',
  'auditLogs.category.PROPOSAL_SUBMIT': '提案の送信',
  'auditLogs.category.APPROVAL': '承認・却下',
  'auditLogs.category.PERMISSION_CHANGE': '権限変更',
  'auditLogs.category.VISIBILITY_CHANGE': '公開範囲の変更',
  'auditLogs.category.IMPERSONATION': '代理閲覧',
  // 🔴 T-11-09: 行の詳細（docs/04 §S-041「行の詳細」/ docs/05 §6.4「#10 の改訂」。Issue #40 = 選択肢 2）。
  //    描くのは許可リストのキーだけ。未知のキー・列挙値はトークンをそのまま描く（ここに無くても落ちない）。
  'auditLogs.detail.toggle.open': '詳細を開く',
  'auditLogs.detail.toggle.close': '詳細を閉じる',
  'auditLogs.detail.column.item': '項目',
  'auditLogs.detail.column.value': '値',
  'auditLogs.detail.column.before': '変更前',
  'auditLogs.detail.column.after': '変更後',
  'auditLogs.detail.empty': '詳細はありません',
  // 🔴 U-17: パートナー由来の台帳系の行。空白にせず理由を常時置く（docs/04 §11-6 と同じ「理由の常時表示」）。
  'auditLogs.detail.suppressed.PARTNER_LEDGER': '取引先の台帳に関する記録のため、詳細は表示されません',
  // 🔴 docs/04 §10.3 の null 規約: 解決できない ID は空欄にしない。
  'auditLogs.detail.deleted.partnerCompany': '削除済みの取引先',
  'auditLogs.detail.deleted.project': '削除済みの案件',
  'auditLogs.detail.deleted.user': '削除済みの利用者',
  'auditLogs.detail.emptyList': '—',
  'auditLogs.detail.boolean.true': 'はい',
  'auditLogs.detail.boolean.false': 'いいえ',
  'auditLogs.detail.boolean.unknown': '不明',
  'auditLogs.detail.date.ongoing': '継続中',
  'auditLogs.detail.date.none': '—',
  // 変更前 / 変更後の対（pair.id → 項目名。片側しか無い行は側つきの名前で単値として描く）
  'auditLogs.detail.pair.visibility': '公開先',
  'auditLogs.detail.pair.visibility.BEFORE': '変更前の公開先',
  'auditLogs.detail.pair.visibility.AFTER': '変更後の公開先',
  'auditLogs.detail.pair.role': 'ロール',
  'auditLogs.detail.pair.role.BEFORE': '変更前のロール',
  'auditLogs.detail.pair.role.AFTER': '変更後のロール',
  'auditLogs.detail.pair.state': '状態',
  'auditLogs.detail.pair.state.BEFORE': '変更前の状態',
  'auditLogs.detail.pair.state.AFTER': '変更後の状態',
  'auditLogs.detail.pair.level': '上限の水準',
  'auditLogs.detail.pair.level.BEFORE': '変更前の水準',
  'auditLogs.detail.pair.level.AFTER': '変更後の水準',
  'auditLogs.detail.pair.mode': '承認モード',
  'auditLogs.detail.pair.mode.BEFORE': '変更前の承認モード',
  'auditLogs.detail.pair.mode.AFTER': '変更後の承認モード',
  'auditLogs.detail.pair.model': 'モデル',
  'auditLogs.detail.pair.model.BEFORE': '変更前のモデル',
  'auditLogs.detail.pair.model.AFTER': '変更後のモデル',
  'auditLogs.detail.pair.weight': '重み',
  'auditLogs.detail.pair.weight.BEFORE': '変更前の重み',
  'auditLogs.detail.pair.weight.AFTER': '変更後の重み',
  // 単値のキー（summary のキー名 → 項目名）
  'auditLogs.detail.key.requested': '要求した公開先',
  'auditLogs.detail.key.pending': 'ゲート待ちの公開先',
  'auditLogs.detail.key.revoked': '解除した公開先',
  'auditLogs.detail.key.published': '公開が確定した相手',
  'auditLogs.detail.key.blocked': '公開されなかった相手',
  'auditLogs.detail.key.verdict': '判定',
  'auditLogs.detail.key.operation': '操作',
  'auditLogs.detail.key.outcome': '受付結果',
  'auditLogs.detail.key.result': '送信結果',
  'auditLogs.detail.key.rerunReason': '再実行の理由',
  'auditLogs.detail.key.attemptSeq': '試行回数',
  'auditLogs.detail.key.reasonLength': '理由の文字数',
  'auditLogs.detail.key.requestedBy': '依頼者',
  'auditLogs.detail.key.externalCallMade': '外部送信の実行',
  'auditLogs.detail.key.reason': '承認の根拠',
  'auditLogs.detail.key.projectId': '案件',
  'auditLogs.detail.key.via': '経路',
  'auditLogs.detail.key.version': '版',
  'auditLogs.detail.key.scanStatus': 'ウイルススキャン',
  'auditLogs.detail.key.ttlMinutes': '有効時間（分）',
  'auditLogs.detail.key.expiresAt': '有効期限',
  'auditLogs.detail.key.metric': '計測対象',
  'auditLogs.detail.key.periodKind': '期間の種類',
  'auditLogs.detail.key.effect': '効果',
  'auditLogs.detail.key.aiRole': 'AI ロール',
  'auditLogs.detail.key.criterion': '評価基準',
  'auditLogs.detail.key.decision': '採否',
  'auditLogs.detail.key.mode': 'モード',
  'auditLogs.detail.key.status': '状態',
  'auditLogs.detail.key.fields': '変更した項目',
  'auditLogs.detail.key.changedFields': '変更した項目',
  'auditLogs.detail.key.skillCount': 'スキル数',
  'auditLogs.detail.key.newSkillLabelCount': '辞書に無い表記の数',
  'auditLogs.detail.key.headcount': '募集人数',
  'auditLogs.detail.key.mustCount': '必須要件の数',
  'auditLogs.detail.key.niceCount': '尚可要件の数',
  'auditLogs.detail.key.targetPartnerCompanyId': '取引先',
  'auditLogs.detail.key.periodFrom': '期間（開始）',
  'auditLogs.detail.key.periodTo': '期間（終了）',
  // 🔴 T-12-18 ⑨ / ⑩ / ⑪: 許可リストに足した行（`docs/04` §S-041 改訂 13 → docs/05 §6.4 → `AUDIT_DETAIL_ALLOWLIST`）のラベル。
  'auditLogs.detail.key.overall': 'ゲートの総合判定',
  'auditLogs.detail.key.piiVerdict': 'PII 層',
  'auditLogs.detail.key.commerceVerdict': '商流層',
  'auditLogs.detail.key.consistencyVerdict': '整合層',
  'auditLogs.detail.key.findingCount': '指摘の件数',
  'auditLogs.detail.key.warningCount': 'AI の警告の件数',
  'auditLogs.detail.key.entity': '状態機械',
  'auditLogs.detail.key.cause': '削除の契機',
  'auditLogs.detail.key.tables': '対象種別の数',
  'auditLogs.detail.key.kind': '返却の種別',
  'auditLogs.detail.key.rowCount': '書き出した行数',
  'auditLogs.detail.key.truncated': '上限で打ち切り',
  // 列挙値（キー別。同じトークンでもキーで意味が違うものはキー付きで持つ）
  'auditLogs.detail.enum.verdict.PENDING_GATE': 'ゲート待ち',
  'auditLogs.detail.enum.verdict.NO_PUBLISH_REQUESTED': '公開の追加なし',
  'auditLogs.detail.enum.verdict.PUBLISHED': '公開',
  'auditLogs.detail.enum.verdict.BLOCKED': '公開せず',
  'auditLogs.detail.enum.operation.GATE_RESULT': 'ゲートの確定',
  'auditLogs.detail.enum.operation.GATE_REQUEST': 'レビュー依頼',
  'auditLogs.detail.enum.operation.GATE_RERUN': 'ゲートの再実行',
  'auditLogs.detail.enum.operation.SUBMIT_REQUEST': '送信の予約',
  'auditLogs.detail.enum.operation.SUBMIT_SETTLE': '送信の確定',
  'auditLogs.detail.enum.operation.RESEND': '再送',
  'auditLogs.detail.enum.operation.APPROVE': '承認',
  'auditLogs.detail.enum.operation.REJECT': '却下',
  'auditLogs.detail.enum.operation.TRANSITION': '状態の更新',
  'auditLogs.detail.enum.operation.DRAFT_UPDATE': '下書きの更新',
  'auditLogs.detail.enum.operation.ACCEPT': '応諾',
  'auditLogs.detail.enum.operation.DECLINE': '辞退',
  'auditLogs.detail.enum.operation.WITHDRAW': '取り下げ',
  'auditLogs.detail.enum.operation.EXPIRE': '期限切れ',
  'auditLogs.detail.enum.operation.SHARE': '共有',
  'auditLogs.detail.enum.operation.REVOKE': '解除',
  'auditLogs.detail.enum.operation.SET_LATEST': '最新版に設定',
  'auditLogs.detail.enum.operation.SUSPEND': '停止',
  'auditLogs.detail.enum.operation.RESUME': '再開',
  // 🔴 `docs/04` §7.8: 新語候補の採否は「採用する / 採用しない」の対（承認の「却下」と語を共有しない）。
  'auditLogs.detail.enum.decision.ACCEPT': '採用する',
  'auditLogs.detail.enum.decision.REJECT': '採用しない',
  // T-12-18 ⑨ / ⑩: ゲートの各層 verdict（`GATE_VERDICTS`）/ 不正遷移の状態機械（`STATE_MACHINE_ENTITIES`）/ 削除の契機 / 返却の種別。
  'auditLogs.detail.enum.gateVerdict.PASS': '合格',
  'auditLogs.detail.enum.gateVerdict.FAIL': '不合格',
  'auditLogs.detail.enum.entity.Proposal': '提案',
  'auditLogs.detail.enum.entity.ProposalRequest': '案件提案',
  'auditLogs.detail.enum.entity.Assignment': '稼働',
  'auditLogs.detail.enum.entity.Contract': '契約書',
  'auditLogs.detail.enum.entity.Tenant': 'テナント契約',
  'auditLogs.detail.enum.cause.TENANT_PURGED': '解約手続きの期限到来',
  'auditLogs.detail.enum.cause.RETENTION': '保持期間の到来',
  'auditLogs.detail.enum.kind.CLOSING_RETURN': '解約時の返却',
  'auditLogs.detail.enum.kind.OPERATIONAL': '運用中のエクスポート',
  'auditLogs.detail.enum.via.DETAIL': '詳細',
  'auditLogs.detail.enum.via.EDIT_FORM': '編集フォーム',
  'auditLogs.detail.enum.via.SKILL_SHEETS': '版一覧',
  'auditLogs.detail.enum.via.VISIBILITY': '公開範囲',
  'auditLogs.detail.enum.via.CANDIDATES': '候補一覧',
  'auditLogs.detail.enum.via.PROPOSAL_REQUEST': '案件提案',
  // T-12-16: #46b（`S-006` セクション 5。凍結情報との差分で台帳の現在値を読み直した閲覧）。
  'auditLogs.detail.enum.via.SNAPSHOT_DIFF': '凍結情報との差分',
  'auditLogs.detail.enum.reason.ALL_LAYERS_PASS': 'ゲート全層 PASS（自動承認）',
  'auditLogs.detail.enum.rerunReason.HELD_AI_COST_LIMIT': 'AI 原価上限による保留の再開',
  'auditLogs.detail.enum.rerunReason.JOB_FAILED': 'ジョブ失敗の再依頼',
  'auditLogs.detail.enum.result.SUBMITTED': '送信済み',
  'auditLogs.detail.enum.result.FAILED': '失敗',
  'auditLogs.detail.enum.result.UNKNOWN': '応答不明',
  'auditLogs.detail.enum.outcome.ENQUEUED': '予約済み',
  'auditLogs.detail.enum.outcome.HELD': '保留',
  'auditLogs.detail.enum.level.BELOW': '上限未満',
  'auditLogs.detail.enum.level.NEARING': '接近',
  'auditLogs.detail.enum.level.REACHED': '到達',

  // --- S-003 / S-004 役割別ホーム（docs/04 §S-003 / §S-004 / F-006。T-03-06）---
  // 🔴 Phase 0 は空のダッシュボード（CLAUDE.md §5）。要対応キュー等は Phase 1、満了間近は
  //    Phase 2 が文言を追加する。ここに置くのは Phase 0 から出る文言だけ。
  'home.title': 'ホーム',
  // docs/04 §S-003「空 / ローディング / エラー」の初回空の文言をそのまま使う。
  // ⚠️ T-22-09: **画面からの参照は無くなった**（`EmptyState` の説明は下の `.description` が持つ）。
  //    🔴 **キーは消さない**（`docs/04` `U-22`: 追加は可、改名と削除は不可）。値も変えない ——
  //    同じ事実の 1 文目であり、文言を戻したいときの出所になる。
  'home.host.empty.title': 'まだ案件と人材が登録されていません',
  // 🔴 T-05-01: docs/04 §S-003 の初回空は「`S-012` / `S-007` への導線 2 本」である。
  //    `S-007`（人材の登録）は T-05-01 で、🔴 **`S-012`（案件の登録）は T-06-01 で**
  //    実在するようになったので、導線 2 本がここで揃った。
  'home.host.empty.registerEngineer': '人材を登録する',
  'home.host.empty.registerProject': '案件を登録する',
  // 🔴 ✅ T-22-09: `EmptyState` の 3 段構造の ①説明（docs/04 §S-003「`EmptyState` の構造」）。
  //    **次に何が起きるか**まで書く（行き止まりにしない）。`home.host.empty.title` は**残す**
  //    （キーの削除は不可。`U-22`）—— 見出しとしての語であり、説明文とは別物である。
  'home.host.empty.description':
    'まだ案件と人材が登録されていません。案件を登録すると、公開・提案・稼働までが 1 本で繋がります。',
  // docs/04 §S-004「空 / ローディング / エラー」の初回空の文言をそのまま使う。
  'home.partner.empty.title':
    'まだ御社に公開された案件はありません。案件が公開されると、この画面に表示されます。',
  // 🔴 F-006 AC-2: 常時表示。件数・存在の示唆を含めない（docs/04 §S-004 セクション 6 の文言）。
  'home.partner.visibilityNotice':
    'この画面には、御社が登録した人材と、御社に公開された案件・御社が作成した提案のみが表示されます。',
  // 🔴 T-05-08: スキャン失敗・隔離の周知（docs/02 F-011 処理④ / docs/04 §S-008）。
  //    ホスト・取引先の**どちらにも同じ文言で出す**（宛先分類によらず必ず行う周知）。
  //    🔴 「ウイルスが見つかりました」と断定しない —— 検査不能・検査失敗も同じブロックに出るため。
  //    次の行動（上げ直す）まで書く（行き止まりにしない。docs/04 §5-10）。
  'home.scanQuarantine.title': '共有できないスキルシートがあります',
  'home.scanQuarantine.lead':
    'ウイルス検査で問題が見つかったか、検査を完了できなかった版です。この版は共有・添付・ダウンロードのいずれもできません。内容を確認のうえ、別の版をアップロードし直してください。',
  'home.scanQuarantine.open': '対象のスキルシートを開く',
  // --- S-003 セクション 1 / S-004 セクション 1・2 要対応キュー（Phase 1 分。docs/04 §S-003 / §S-004 / F-006。T-12-15）---
  // 🔴 種別ラベルは**既存の状態ラベルと同じ語**（新しい語を作らない）。4 つの「うまくいかなかった」のうち載るのは
  //    `GATE_FAILED` / `SUBMIT_FAILED` だけであり（`LOST` / `DECLINED` は終端）、`SEND_HELD`（送信保留）は `SUBMIT_FAILED`（送信失敗）と
  //    **別の語**（`GLOSSARY.hold` / `proposals.list.hold.badge` の「保留」に倣う。docs/05 §10.4）。
  // ⚠️ ✅ 2026-10-02（改訂 23）: **値を `要対応` → `今日やること` に変えた**（キーは据え置き。
  //    `U-22` は「値は変えてよい」）。改訂 23 はこのセクションの見出しを `今日やること` と定め、
  //    `要対応` はその面（タブ）の語になった（`home.tab.actions`）。
  'home.actionQueue.title': '今日やること',
  'home.actionQueue.lead': '今日、自分が動かないと止まるものです。放置時間が長く、取り返しのつかないものから並んでいます。',
  // docs/04 §S-003「空 / ローディング / エラー」の「要対応 0 件」の文言をそのまま使う。
  'home.actionQueue.empty': '対応が必要なものはありません',
  'home.actionQueue.scope.legend': '表示範囲',
  'home.actionQueue.scope.mine': '自分の担当のみ',
  'home.actionQueue.scope.all': '組織全体',
  'home.actionQueue.column.kind': '種別',
  'home.actionQueue.column.subject': '対象',
  'home.actionQueue.column.counterparty': '相手',
  // 🔴 提案の行は経過時間（放置時間）、案件提案の行は返答期限までの残り（docs/04 §S-004 セクション 1「返答期限までの残り」）。
  'home.actionQueue.column.time': '経過時間 / 残り時間',
  'home.actionQueue.column.deadline': '期限',
  'home.actionQueue.kind.SEND_FAILED': OUTCOME_LABELS.SUBMIT_FAILED,
  'home.actionQueue.kind.APPROVAL_PENDING': '承認待ち',
  'home.actionQueue.kind.GATE_FAILED': OUTCOME_LABELS.GATE_FAILED,
  'home.actionQueue.kind.SEND_HELD': `${GLOSSARY.submit}${GLOSSARY.hold}`,
  'home.actionQueue.kind.PROPOSAL_REQUEST_PENDING': `${GLOSSARY.proposalRequest}の返答待ち`,
  // 「対象」= 案件名 + エンジニア名（凍結側）/ 案件名 + 「共有候補（匿名）」の区切り。
  'home.actionQueue.subject.separator': ' / ',
  // --- ✅ T-22-09: `状態` 列 / `操作` 列（docs/04 §S-003 セクション 1 改訂 16 / docs/05 §6.11.2）---
  // 🔴 状態の語は**既存の状態ラベル**（`proposals.state.*` / `proposalRequests.state.*`）をそのまま使う。
  //    ホーム専用の状態ラベルを作らない（同じ状態が画面によって別の語になる）。
  'home.actionQueue.column.state': '状態',
  'home.actionQueue.column.action': '操作',
  // 🔴 操作は**行につき 1 つ**（一括操作の語を持たない。`F-021 AC-4` / `BR-49`）。語幹は `GLOSSARY` に合わせる。
  // 🔴 既存の操作の語と**同じ語**にする（`proposals.approval.action.approve` = 「承認する」/
  //    `sendFailures.resend` = 「再送する」）。ホーム専用の語を作ると、同じ操作が画面によって別の語になる。
  'home.actionQueue.action.APPROVE': `${GLOSSARY.approve}する`,
  'home.actionQueue.action.FIX': '修正する',
  'home.actionQueue.action.RESEND': '再送する',
  'home.actionQueue.action.RESPOND': '返答する',
  // 🔴 実行できない理由（`U-10`「ボタンを描画せず、その位置に理由テキストを置く」）。
  //    🔴 **表のセルに収まる短い語**にする（`error.tenant.*` は API のエラー本文であり、セルには入らない）。
  //    🔴 停止 / 解約手続き中 / 終了を 1 つの語に畳まない（`F-004 AC-9`。止まっている理由が違う）。
  'home.actionQueue.denied.tenantSuspended': 'ご利用の停止中は実行できません',
  'home.actionQueue.denied.tenantClosing': '解約のお手続き中は実行できません',
  'home.actionQueue.denied.tenantPurged': 'ご利用が終了しています',
  // 🔴 テナントの停止と**別の語**（止まっている単位も、解除を依頼する相手も違う。`F-007 AC-2`）。
  'home.actionQueue.denied.partnerSuspended': '取引先の停止中は実行できません',
  'home.actionQueue.denied.role': '閲覧のみのため実行できません',
  // 🔴 「状態であってエラーではない」（`docs/04` program-design 申し送り 8）。次の行動（検証）を示す。
  'home.actionQueue.denied.sendingDomain': '送信元ドメインの検証が必要です',
  // 🔴 代理閲覧は read-only（`CLAUDE.md` §10.5 / `F-060 AC-3`）。
  'home.actionQueue.denied.impersonation': '代理閲覧中は実行できません',
  'home.actionQueue.valueNone': '—',
  // 🔴 60 秒ポーリングで更新があった行の印（docs/04 §S-003 非同期処理の表現）。
  'home.actionQueue.changed': '新着',
  'home.actionQueue.pollError': '最新の状態を取得できませんでした。次の更新で自動的に再試行します。',
  // --- ✅ T-22-10: 行の `内容を見る`（`Drawer`。docs/04 §4.1 `S-003` 操作表 / §5-13 / §11-25）---
  // 🔴 **`詳細` という語を使わない**（§7.11 の用語: `詳細` は**画面**を指す語として `S-006` / `S-011` /
  //    `S-023` で既に使われている。引き出しは要約であって判断材料の全量ではないため、同じ語にすると
  //    「開けば詳細画面の全部が見える」と読める）。
  'home.actionQueue.drawer.open': '内容を見る',
  'home.actionQueue.drawer.close': '閉じる',
  // 🔴 末尾は**遷移 1 本**（§5-13）。行き先は種別ごとに違う（`S-021` / `S-020` / `S-022` / `S-019` / `S-017`）ので
  //    画面名を書かず、「この行に対応する画面」と言う。🔴 **実行系の語（承認する / 送信する）にしない** ——
  //    引き出しの中では承認も送信もできない（`CLAUDE.md` §3.3）。
  'home.actionQueue.drawer.detail': '対応する画面を開く',
  // 🔴 項目名は要対応キューの列と**同じ語**（`home.actionQueue.column.*` を引き出し側で作り直さない）。
  'home.actionQueue.drawer.history': '直近の履歴',
  // 🔴 「読めなかった」を空と区別する（空にすると「履歴が無い」に読める）。
  'home.actionQueue.drawer.historyLoading': '履歴を読み込んでいます',
  'home.actionQueue.drawer.historyFailed': '履歴を取得できませんでした',
  // --- ✅ T-22-09: `SummaryStrip` の指標（`Q-04-4` / docs/04 §S-003 / §S-004 / docs/05 §6.11.1）---
  // 🔴 **件数の語だけ**である（前月比・達成率・率・金額を持たない。§7.2）。
  // 🔴 取引先の語は**自社の範囲を肯定形で書く**（「御社に公開された案件」。§5-10 —— 「他社は見えません」
  //    のような否定形は他社の存在を意識させる）。🔴 他社に関する数・比較・順位の語を 1 つも置かない（`BR-07`）。
  'home.summary.host.PROJECTS': '案件',
  'home.summary.host.ENGINEERS': '人材',
  'home.summary.host.INTERVIEWS_SCHEDULED': '面談予定',
  'home.summary.partner.PUBLISHED_PROJECTS': '御社に公開された案件',
  'home.summary.partner.OWN_ENGINEERS': '自社の人材',
  'home.summary.partner.SHARED_ENGINEERS': '共有中',
  // 🔴 ホストと取引先で同じ語（母集団は違うが、数の意味は同じ「進行中の提案」である。母集団の説明は
  //    取引先側のストリップ直下の 1 行（`home.partner.visibilityNotice`）が担う）。
  'home.summary.PROPOSALS_IN_FLIGHT': '進行中の提案',
  'home.summary.ASSIGNMENTS_ACTIVE': '稼働中',

  // ==========================================================================
  // ✅ 2026-10-02（人間のブリーフ）: 共通フレームの語
  // ==========================================================================
  // 🔴 **キーの追加だけである**（既存のキーは 1 つも改名・削除していない。`U-22` の凍結）。
  // 🔴 `t()` は差し込みを持たない（引数の無い写像である）。したがって氏名・件数を含む文は
  //    **断片に割り、組み立ては呼び出し側**が行う（`shell.header.scope.ownCompanySuffix` と同じ形）。

  // --- `PageGreeting`（時間帯で変わる挨拶。`packages/ui` の `greetingSlotOf` の 3 区分と 1 対 1）---
  // 🔴 **区分は 3 つだけ**（深夜の 4 区分目を作らない。`components/page-greeting.tsx` の 🔴）。
  // 🔴 **「お疲れさまです」を朝に出さない / 「おはようございます」を夜に出さない** ——
  //    挨拶が時刻と合っていないと、画面が「今日のもの」に見えなくなる（ホームは毎朝最初に開く）。
  'home.greeting.MORNING': 'おはようございます、',
  'home.greeting.AFTERNOON': 'こんにちは、',
  'home.greeting.EVENING': 'お疲れさまです、',
  /** 氏名の後ろに付ける敬称（`山田` + `さん`）。🔴 氏名そのものはカタログに持たない。 */
  'home.greeting.nameSuffix': 'さん',
  // 🔴 標語は**この製品が何を守るかの 1 行**であり、煽り文句にしない（`docs/04` §7.8 の語調）。
  'home.greeting.motto': '正しい情報を、正しい相手にだけ。',

  // --- `Timeline`（今日のスケジュール）/ `RankedList`（優先アクション）---
  // 🔴 **0 件のときの語を必ず持つ**（空の箱を出さない。部品は `emptyLabel` を必須にしている）。
  'home.schedule.title': '今日の予定',
  'home.schedule.empty': '今日の予定はありません',
  'home.priority.title': '先に動くもの',
  // 🔴 「優先度の高いタスク」ではなく「先に動くもの」—— 順位は**こちらが計算した提案**であり、
  //    最終判断は利用者である（`CLAUDE.md` §12.1: ロールは提案するだけ）。
  'home.priority.empty': '先に動くものはありません',

  // --- 共通の導線（`SectionHeader` の右端）---
  // 🔴 **語を 1 つに固定する**（`もっと見る` / `一覧へ` / `すべて表示` が画面ごとに混ざらない。
  //    `docs/04` §7.8 の「同じ操作は同じ語」）。
  'ui.seeAll': 'すべて見る',

  // --- 表が器に収まらない幅での 1 行（`Table` の `overflowNote`。✅ 2026-10-03）---
  // 🔴 **語を 1 つに固定する**（画面ごとに言い回しが変わると「同じ現象」に見えない）。
  // 🔴 **「列を減らしました」と書かない** —— 列は 1 つも減っていない（`docs/04` §7.1
  //    「列を削らないことが先」）。切れているのは**表示**であり、横に送れば全列に到達できる。
  //    実測（1280px / `S-010`）: 器 582px に対し内容 1,313px = 可視率 44%。この状態で
  //    影もフェードも出ていなかったため、利用者からは**値が欠けている**ように見えていた。
  'ui.tableOverflowNote': '右端が切れているときは、表を横にスクロールすると残りの列が見られます。',

  // ==========================================================================
  // ✅ 2026-10-02（`docs/04` 改訂 23 / `U-24`）: ホーム（`S-003` / `S-004`）の新フレーム
  // ==========================================================================
  // 🔴 **キーの追加だけである**（既存のキーは 1 つも改名・削除していない。`U-22` の凍結）。
  //    値を変えたのは `home.actionQueue.title`（`要対応` → `今日やること`）だけで、これは
  //    改訂 23 がセクションの見出しを「今日やること」と定めたことによる（**値は変えてよい**）。

  // --- KPI カード 4 枚（🔴 射程は `S-003` / `S-004` の 2 画面のみ。§7.2 改訂 23）---
  // 🔴 **件数の語だけ**（率・達成率・金額・グラフの語を 1 つも持たない）。
  // 🔴 ホスト / 取引先で別の語である（母集団が違う。取引先の語は**自社の範囲を肯定形で書く**。§5-10）。
  'home.kpi.host.ACTION_QUEUE': '今日やること',
  'home.kpi.host.AWAITING_REPLY': '返信待ち',
  // ⚠️ `docs/04` の表は `今週の面談` だが、面談日時の属性は Phase 2（`F-041`）であり
  //    Phase 1 には「今週」を決める日時が無い。したがって**期間を名乗らない**語にする
  //    （無い粒度を語で主張しない）。差分も `null` で出さない。
  'home.kpi.host.INTERVIEWS': '面談予定',
  'home.kpi.host.PROPOSALS_THIS_WEEK': '今週の提案',
  // 🔴 ✅ 2026-10-03: 取引先の 2 語を縮めた（**キーは動かしていない**。値は変えてよい）。
  //    `返答が必要な依頼`（8 文字）→ `返答待ちの依頼`（7）/ `今週公開された案件`（9）→ `今週公開の案件`（7）。
  //    実測（1280px）: KPI カードの器は 134px、内側（`p-3`）は 110px で、12px の全角 9 文字は 108px ——
  //    **2px しか余らず、端末のフォント差で 2 行に折れる**。🔴 **母集団（自社分）と対象（依頼 / 案件）は
  //    語に残している**（§5-10 / `F-004 AC-4` の「自社の範囲を肯定形で書く」）。
  'home.kpi.partner.REQUESTS_TO_ANSWER': '返答待ちの依頼',
  'home.kpi.partner.AWAITING_REPLY': '返信待ち',
  'home.kpi.partner.INTERVIEWS': '面談予定',
  'home.kpi.partner.PUBLISHED_THIS_WEEK': '今週公開の案件',
  /** 単位（🔴 **金額の単位を持たない**。`CLAUDE.md` §2 課金 / `BR-24`）。 */
  'home.kpi.unit': '件',
  // 🔴 ✅ 2026-10-03: **4 指標がすべて 0 の日**にカード 4 枚の代わりに出す 1 行
  //    （`docs/04` §7.2 改訂 23 の 🔴「0 が並ぶ KPI カードを出す」は認められていない）。
  // 🔴 **数を書かない**（0 を 4 つ並べないための置き換えなので、ここで数を並べたら意味が無い）。
  // 🔴 **「エラー」と読めない語にする** —— 同節の例外（`S-004` のカード 1 が 0 を出してよい理由）は
  //    「カードが壊れたと区別できること」であり、それは語で満たすほうが確実である。
  // 🔴 ✅ 2026-10-03（**同日中に差し替え**）: 旧値は「いま対応が必要な指標はありません。」で、
  //    **挨拶行の「対応が必要なものが N 件あります。」と同じ画面の 56px 以内で矛盾していた**
  //    （再監査 `re-s3b-partner-home-1280.png`）。🔴 **取引先の 4 指標に要対応キューは入っていない**
  //    （`REQUESTS_TO_ANSWER` / `AWAITING_REPLY` / `INTERVIEWS` / `PUBLISHED_THIS_WEEK`）ので、
  //    4 指標が 0 でもキューには行が在りうる。**1 日 4〜5 時間使う主利用者が最初に読む 2 行**が
  //    食い違っていたことになる。
  // 🔴 **この行は「指標の話」だけをする。** 要対応キューの有無に触れる語（「対応が必要」）を
  //    1 つも含めない（機械検査は `packages/i18n/src/index.test.ts`）。
  'home.kpi.allZero': '集計した 4 つの指標は、いずれも 0 件です。',
  // 🔴 差分は**件数の差**である（率・% にしない。§7.2 改訂 23 ②）。記号は `↑` / `↓` であって
  //    絵文字ではない（§7.5 の「絵文字による UI 表現」の禁止）。🔴 **色は付けない**
  //    （「今日やること」が増えることは良いことではない。良し悪しを色で断定しない）。
  'home.kpi.delta.increase': '↑ +',
  'home.kpi.delta.decrease': '↓ −',
  'home.kpi.delta.unchanged': '±0',
  'home.kpi.delta.basis.PREVIOUS_DAY': '（昨日比）',
  'home.kpi.delta.basis.PREVIOUS_WEEK': '（先週比）',

  // --- 挨拶行の一文と基準時刻（`PageGreeting`。§4.1 改訂 23）---
  // 🔴 **静的な文言から件数で選ぶ**（AI で生成しない。ホームは 60 秒ポーリングであり、
  //    生成にすると `F-026` の件数クォータを無言で消費する）。
  'home.greeting.lead.none': '対応が必要なものはありません。',
  'home.greeting.lead.prefix': '対応が必要なものが ',
  'home.greeting.lead.suffix': ' 件あります。午前中に片付けると、今日のうちに面談の設定まで進みます。',
  // 🔴 **データの基準時刻**（一括更新の時刻）。**更新したことが画面から読める唯一の場所**であり
  //    省略できない（§4.1 改訂 23 の挨拶行の右端）。
  'home.greeting.asOf.suffix': ' 時点',
  'home.greeting.asOf.note': '差分の起点は本日 0:00（JST）',
  'home.greeting.asOf.separator': ' / ',

  // --- タブ 3 つ（🔴 `メッセージ` は Phase 2。実体が無いタブを先に置かない。§4.1 改訂 23）---
  'home.tab.label': '表示する面',
  'home.tab.actions': '要対応',
  'home.tab.projects': '案件',
  'home.tab.engineers': '人材',
  // 🔴 **この面に出す行は Phase 2 で来る**（`待機予定に戻った人材` / `後任募集の案件` は
  //    `Assignment` が Phase 2）。🔴 **「0 件」と書かない** —— 案件も人材も在るのに
  //    「ありません」と書くと嘘になる。**何を出す面なのかと、いまどこで見られるか**を書く。
  'home.tab.projects.pending.host':
    'この面には、公開範囲が未設定の案件と、後任募集の案件を出します。案件そのものは一覧で確認できます。',
  'home.tab.projects.pending.partner':
    'この面には、御社に公開された案件と、御社が作成した提案の状態を出します。案件そのものは一覧で確認できます。',
  // 🔴 ホームに**エンジニアの氏名を出さない**（`BR-27`。60 秒ポーリングで `engineer.view` の
  //    記録が毎分積まれる）。したがって人材の行はホームに出さず、一覧（`S-005`）へ送る。
  'home.tab.engineers.pending.host':
    'この面には、稼働可能時期が近い人材と、待機予定に戻った人材を出します。氏名はホームに出さないため、人材の一覧で確認します。',
  'home.tab.engineers.pending.partner':
    'この面には、稼働可能時期が近い自社の人材と、共有の設定が未確認の人材を出します。氏名はホームに出さないため、人材の一覧で確認します。',
  'home.tab.projects.open': '案件の一覧を開く',
  'home.tab.engineers.open': '人材の一覧を開く',

  // --- 右レール ③ 今日のワンポイント（`RailCard`。§4.1 改訂 23）---
  // 🔴 **運営者からのお知らせ（`F-061`）ではない**（あちらはお知らせ帯。性質が違うものを
  //    同じ器に入れない）。🔴 **静的な文言集から日替わりで 1 つ選ぶ。AI でも業務データでも生成しない。**
  // 🔴 **ホスト向けと取引先向けを分ける** —— 自社に無い機能の説明が届かないようにする。
  'home.onePoint.title': '今日のワンポイント',
  'home.onePoint.host.1': '候補を探すでは、開始日に間に合う人だけに絞れます。',
  'home.onePoint.host.2': '案件は公開範囲を設定するまで、どの取引先にも見えていません。',
  'home.onePoint.host.3': '提案は品質ゲートを通ってから承認に進みます。差し戻しは元データを直して再実行します。',
  'home.onePoint.partner.1': '共有の設定は既定でオフです。共有した人材は、匿名のままホストの検索結果に出ます。',
  'home.onePoint.partner.2': '案件提案は返答期限を過ぎると失効します。辞退の理由はホストに伝わりません。',
  'home.onePoint.partner.3': '実名とスキルシートは、提案を作成して初めてホストに開示されます。',

  // ==========================================================================
  // ✅ 2026-10-11（人間の仕様。ホーム画面の詳細仕様）: 4 タブ / 5 セクション / 優先度
  // ==========================================================================
  // 🔴 **キーの追加だけである**（既存のキーは 1 つも改名・削除していない。`U-22` の凍結）。

  // --- タブ 4 つ目（`メッセージ`）---
  // 🔴 **実体があるから置く**（チャットは実装済み。`e5c955d`）。🔴 **未読の件数を出さない** ——
  //    `Message` に既読の列が無く、未読を数える根拠そのものが無い（`docs/04` §S-031 /
  //    §4.1 の改訂 27 の 🔴）。近似（「最後の投稿が相手で N 時間経過」）も入れない ——
  //    **「見たのに消えない」行**を作る。
  'home.tab.messages': 'メッセージ',
  // 🔴 スレッドが 1 本も無い場合の 1 行（「0 件」と書かず、何が出る面なのかを書く）。
  'home.tab.messages.empty':
    'この面には、取引先とのスレッドを最終更新の新しい順に出します。まだスレッドがありません。',
  'home.tab.messages.open': 'チャットを開く',
  // 🔴 本文の抜粋を出さない（スレッド一覧の 1 行〔`ChatThreadListItem`〕が本文を持たず、
  //    足すとスレッドごとに追加のクエリが要る。`docs/04` §S-031 の一覧は「対象 / 相手会社 /
  //    最終更新」の 3 項目である）。
  // 🔴 ✅ 2026-10-11: ホームの `メッセージ` タブは**相手の社名を出さない**（`_home/messages-tab.tsx` の ③。
  //    経路 4 の匿名候補が在る画面に社名を置かない）。案件に紐づかないスレッドはこの中立な語で出す。
  'home.messages.thread.noProject': '案件に紐づかないやり取り',
  'home.messages.lastMessage.none': 'まだ投稿がありません',

  // --- `要対応` タブのセクション（🔴 **縦に並べる**。カードで並べない）---
  // 🔴 セクション 1（`今日やること`）の語は既存（`home.actionQueue.title`）を使う。
  // 🔴 `返信待ち` は**こちらが出して相手の返答を待っているもの**であり、`今日やること`
  //    （自分に次の行動があるもの）と**行を重複させない**（`docs/04` §4.1 の 🔴）。
  'home.section.awaitingReply.title': '返信待ち',
  'home.section.awaitingReply.empty': '返信待ちのものはありません',
  // 🔴 **「ホストが見ていない」と書かない**（相手の内部の状態は分からない。`docs/04` §S-004）。
  'home.section.awaitingReply.lead': '送信済みで、相手の返答を待っているものです。',
  'home.section.interview.title': '面談調整中',
  'home.section.interview.empty': '面談調整中のものはありません',
  'home.section.interview.lead': '面談が設定され、日程の確定と結果の記録が残っているものです。',
  'home.section.followUp.title': '提案後フォロー',
  'home.section.followUp.empty': '提案後フォローが必要なものはありません',
  // 🔴 記録が落ちると `S-034` の転換率が汚れる（`BR-23`）。次の行動（結果の記録）を書く。
  'home.section.followUp.lead': '面談が終わり、結果の記録が残っているものです。',

  // --- 行の種別（🔴 **追加専用**。既存 5 種別の語は 1 つも変えていない）---
  'home.actionQueue.kind.AWAITING_REPLY': '返答待ち',
  'home.actionQueue.kind.INTERVIEW_COORDINATION': '面談調整中',
  'home.actionQueue.kind.PROPOSAL_FOLLOW_UP': '結果の記録待ち',
  // 🔴 既存の操作の語と同じ語（`S-024` の「結果を記録する」）。ホーム専用の語を作らない。
  'home.actionQueue.action.RECORD': '結果を記録する',

  // --- 行の優先度（🔴 **状態ではない**。期限と放置時間から導出した「先に手を付ける度合い」）---
  // 🔴 **`StatusBadge` を使わない** —— §7.4 は赤を `SUBMIT_FAILED` / `SEND_FAILED` /
  //    `SUSPENDED` の 3 状態に割り当てており、優先度の「高」に状態バッジの赤を当てると
  //    **意味が重なる**（`S-022` の失敗理由バッジと同じ扱いで `Badge` の variant を使う）。
  // 🔴 **語に「緊急」「至急」を使わない**（煽らない。`docs/04` §7.8 の語調）。
  'home.priority.label.HIGH': '優先度 高',
  'home.priority.label.MEDIUM': '優先度 中',
  'home.priority.label.LOW': '優先度 低',
  // 🔴 **導出の根拠を画面に書く**（「なぜ高いのか」が読めないと、順序の根拠にならない）。
  'home.priority.note': '優先度は期限までの残り時間と放置時間から決まります。',

  // --- 右レール ③ の「閉じる」（🔴 **当日だけ**。永久に消す設定を作らない。§4.1 の ③）---
  'home.onePoint.dismiss': '今日は閉じる',

  // --- ✅ 2026-10-03: `設定` の索引（`/settings`）---
  // 🔴 サイドバーを 6 項目に畳んだとき、`設定` の 7 項目（`S-035` / `S-014` / `S-036` / `S-038` /
  //    `S-042` / `S-041` / `S-009`）の**唯一の入口**がこの画面になった（`lib/shell/nav.ts` の
  //    `buildSettingsIndex`）。🔴 **新しい機能ではなく、既存画面への到達手段である。**
  // 🔴 説明文に「どれが誰に見えるか」を書かない —— 項目自体がロールで出し入れされるので、
  //    書くと**到達できない画面の存在**を知らせることになる（`BR-44` と同じ構え）。
  'settings.index.title': '設定',
  'settings.index.breadcrumb.home': 'ホーム',
  'settings.index.label': '設定の項目',
  'settings.index.description': 'この組織で変更できる設定の一覧です。',

  // --- S-036 送信ドメインの設定と検証（docs/04 §S-036 / F-001 AC-4 / docs/03 §3.2.7。T-04-04）---
  // 🔴 **状態であってエラーではない**（docs/04 `program-design` 申し送り 8）。
  //    「壊れている」ではなく「取引先へ送信できない状態」として、理由と手順とともに示す。
  //    画面（`S-036`）そのものは T-04-06 が作る。ここに置くのは API が返すキーの実体である。
  'settings.sendingDomain.state.REGISTERED': '登録済み（DNS レコードの準備中）',
  'settings.sendingDomain.state.PENDING': 'DNS の反映待ち',
  'settings.sendingDomain.state.VERIFIED': '検証済み',
  'settings.sendingDomain.state.FAILED': 'DNS レコードが確認できません',
  // 🔴 `sandbox` は共通ドメインで動くため検証を求めない（docs/03 §3.2.7-4）。
  //    「できない」ではなく「不要」であることを示す。
  'settings.sendingDomain.state.NOT_REQUIRED': 'この環境では設定は不要です',
  // 提示する DNS レコードの説明（docs/03 §3.2.7 / §3.2.9）。
  'settings.sendingDomain.record.DKIM': 'DKIM（送信元の署名）',
  'settings.sendingDomain.record.MAIL_FROM_MX': 'MAIL FROM（バウンスの受け取り）',
  'settings.sendingDomain.record.MAIL_FROM_SPF': 'SPF（送信元の許可）',
  // 🔴 検証が成立しない理由。**次に何をすればよいか**が分かる文言にする（障害の説明にしない）。
  'settings.sendingDomain.failure.DKIM_NOT_VERIFIED':
    'DKIM の CNAME レコード（3 件）が確認できません。DNS に登録済みの場合は、反映までしばらくお待ちください。',
  'settings.sendingDomain.failure.MAIL_FROM_NOT_VERIFIED':
    'MAIL FROM の MX・TXT レコードが確認できません。DNS に登録済みの場合は、反映までしばらくお待ちください。',
  'settings.sendingDomain.failure.MAIL_FROM_NOT_CONFIGURED':
    '送信元の準備が完了していません。「検証状態を再確認する」をもう一度お試しください。',
  'settings.sendingDomain.failure.IDENTITY_NOT_VERIFIED':
    'DNS レコードの確認が完了していません。反映までしばらくお待ちください。',

  // --- S-036 画面本体（docs/04 §S-036 / F-001 AC-4。T-04-06）---
  // 🔴 設定画面ではなくオンボーディングの最終工程として書く（docs/02 `ui-design` 申し送り 13）。
  'settings.sendingDomain.title': '送信ドメインの設定と検証',
  // 🔴 `S-035` からの導線の語（docs/04 §S-036「関連画面: ← `S-035`」。T-12-21）。
  'settings.sendingDomain.open': '送信ドメインの設定と検証を開く',
  'settings.sendingDomain.breadcrumb.home': 'ホーム',
  'settings.sendingDomain.breadcrumb.settings': '設定',

  // セクション 0: オンボーディングの位置づけ（§2.3 の鎖。A-014 → S-002 → S-035 → 本画面）
  'settings.sendingDomain.onboarding.heading': 'オンボーディングの位置づけ',
  'settings.sendingDomain.onboarding.step.provisioning': 'テナントの開設',
  'settings.sendingDomain.onboarding.step.invitation': '招待の受諾',
  'settings.sendingDomain.onboarding.step.organization': '組織設定',
  'settings.sendingDomain.onboarding.step.current': '本画面（送信ドメインの検証）',
  'settings.sendingDomain.onboarding.goal':
    '到達点は「取引先へ送信できる状態」です。検証が終わるまで、組織設定とホームの最上部に「取引先へまだ 1 通も送れません」の帯が表示されます。',

  // セクション 1: 現在の状態
  'settings.sendingDomain.section.status': '現在の状態',
  'settings.sendingDomain.status.domainLabel': '送信元ドメイン',
  'settings.sendingDomain.status.none': '未設定',
  'settings.sendingDomain.notRequired.notice':
    'サンドボックス環境では共通ドメインで動作するため、ドメインの検証は不要です。本契約への移行時に検証が必要になります。',

  // `S-035` / `S-003` 最上部の帯（docs/04 §S-036 1298 行。検証が未完了である間だけ表示）
  'settings.sendingDomain.guardBanner.text': '取引先へまだ 1 通も送れません。',
  'settings.sendingDomain.guardBanner.linkLabel': '送信ドメインを設定する',

  // 空状態のバナー（docs/04 §S-036「空 / ローディング / エラー」）
  'settings.sendingDomain.banner.unset':
    '取引先へメールを送るには、御社のドメインの検証が必要です。検証が完了するまで、提案の送信・面談調整の連絡・取引先の招待・契約書のメール添付での送付は実行できません（自社メンバーの招待と、電子署名での契約書の送付は実行できます）。',
  // 🔴 「検証が外れた」（失効）と「初回の検証失敗」は行のうえで区別できない（どちらも
  //    state='FAILED' + verified_at=NULL。docs/05 §8.3）ため、共通の文言にする。
  'settings.sendingDomain.banner.failed': 'DNS レコードが確認できなくなりました。送信は停止しています。',

  // セクション 2: ドメインの登録（未登録のときのみ表示）
  'settings.sendingDomain.section.register': 'ドメインの登録',
  'settings.sendingDomain.register.domainLabel': '送信元ドメイン',
  'settings.sendingDomain.register.placeholder': 'example.co.jp',
  'settings.sendingDomain.register.submit': '登録する',
  'settings.sendingDomain.register.submitting': '登録しています…',
  'settings.sendingDomain.register.error':
    '登録できませんでした。ドメインの形式をご確認のうえ、もう一度お試しください。',
  // 🔴 登録は OWNER のみ（#71）。ADMIN には理由を示し、入力欄を出さない。
  'settings.sendingDomain.register.ownerOnlyNote': 'ドメインの登録はオーナーのみ行えます。',

  // セクション 3: DNS レコードの提示
  'settings.sendingDomain.section.records': 'DNS レコードの提示',
  'settings.sendingDomain.records.column.type': '種別',
  'settings.sendingDomain.records.column.name': '名前',
  'settings.sendingDomain.records.column.value': '値',
  'settings.sendingDomain.records.column.copy': 'コピー',
  'settings.sendingDomain.records.column.result': '確認結果',
  'settings.sendingDomain.records.result.confirmed': '確認済み',
  'settings.sendingDomain.records.result.unconfirmed': '未確認',
  'settings.sendingDomain.records.copy': 'コピー',
  'settings.sendingDomain.records.copied': 'コピーしました',
  'settings.sendingDomain.records.copyFailed': 'コピーできませんでした',
  'settings.sendingDomain.records.dkimPending':
    'DKIM のレコードは準備中です。しばらくしてから再度ご確認ください。',

  // 検証の実行（回数制限なし。docs/04 §S-036「非同期処理の表現」）
  'settings.sendingDomain.verify.submit': '検証を実行',
  'settings.sendingDomain.verify.submitting': '確認しています…',
  'settings.sendingDomain.verify.requested':
    '検証を実行しました。結果は次の確認、または通知でお知らせします。',
  'settings.sendingDomain.verify.pending':
    '検証しています（DNS の反映に数分〜数時間かかることがあります）。',
  'settings.sendingDomain.verify.pendingNote':
    '完了は通知でお知らせします。この画面を離れても検証は続きます。',
  'settings.sendingDomain.verify.error': '確認できませんでした。もう一度お試しください。',

  // セクション 4: この設定が影響する機能（docs/04 §S-036「影響範囲」）
  'settings.sendingDomain.section.affects': 'この設定が影響する機能',
  'settings.sendingDomain.affects.blocked': 'これらは検証が完了するまで実行できません。',
  'settings.sendingDomain.affects.screen.S-021': '提案の送信',
  'settings.sendingDomain.affects.screen.S-024': '面談調整の連絡',
  'settings.sendingDomain.affects.screen.S-026': '契約書のメール添付での送付',
  'settings.sendingDomain.affects.screen.S-014': '取引先の招待',
  // 🔴 F-002（自社メンバー招待）は対象外（F-001 AC-5）。取引先の招待とは扱いが違うことを書き分ける。
  'settings.sendingDomain.exclusion.memberInvite':
    '自社メンバーの招待（組織設定）は対象外です。共通ドメインで送信されるため、検証の完了を待たずに実行できます。',
  'settings.sendingDomain.exclusion.memberInvite.note': '※ 取引先の招待とは扱いが違います。',
  // 🔴 F-049（電子署名での契約書送付）も対象外（F-001 AC-4 の 🔴 / F-049 AC-8）。
  'settings.sendingDomain.exclusion.esign':
    '電子署名での契約書送付（接続時）も対象外です。メールを送るのは電子署名サービス側であり、前提条件は本画面の検証ではなく電子署名サービスの接続です。',

  // --- S-014 取引先企業の一覧・詳細と招待（docs/04 §S-014 / `F-007` `F-002`。T-04-07）---
  'partnerCompanies.title': '取引先企業',
  // 🔴 `S-035` からの導線の語（docs/04 §S-014「関連画面: → `S-035`」の逆方向。T-12-21）。
  'partnerCompanies.open': '取引先企業の一覧と招待を開く',
  'partnerCompanies.breadcrumb.home': 'ホーム',
  'partnerCompanies.breadcrumb.settings': '設定',
  // 🔴 `F-007 AC-1`: パートナーには自社 1 社しか出ない。母集団を絞っているのは RLS だが、
  //    「他社が出ていないのではなく、そもそも見えない」ことを画面でも明示する（`S-004` と同じ趣旨）。
  'partnerCompanies.partnerScopeNotice': 'この画面には御社の情報のみが表示されます。',
  'partnerCompanies.readOnlyNote': '閲覧のみの権限のため、登録・招待・停止は行えません。',

  // セクション 1: 取引先一覧
  'partnerCompanies.section.list': '取引先一覧',
  'partnerCompanies.column.name': '企業名',
  'partnerCompanies.column.status': '状態',
  'partnerCompanies.column.accountCount': 'アカウント数',
  'partnerCompanies.column.openProjectCount': '公開中の案件数',
  'partnerCompanies.column.proposalCount': '提案数',
  'partnerCompanies.column.lastActivity': '最終アクティビティ',
  'partnerCompanies.status.ACTIVE': '有効',
  'partnerCompanies.status.SUSPENDED': '停止',
  'partnerCompanies.value.none': '—',
  'partnerCompanies.select': '選択',
  // 🔴 docs/04 §S-014「空 / ローディング / エラー」の初回空の文言（業務価値を 1 行添える）。
  'partnerCompanies.empty':
    '取引先が登録されていません。取引先を招待すると、案件を公開して提案を受け取れるようになります。',

  // セクション 2: 取引先の登録（#12）
  'partnerCompanies.section.register': '取引先の登録',
  'partnerCompanies.register.name.label': '企業名',
  'partnerCompanies.register.contactName.label': '担当者名（任意）',
  'partnerCompanies.register.contactEmail.label': '担当者メールアドレス（任意）',
  'partnerCompanies.register.submit': '登録する',
  'partnerCompanies.register.submitting': '登録しています…',
  'partnerCompanies.register.done': '取引先を登録しました。',
  'partnerCompanies.register.error':
    '登録できませんでした。入力内容をご確認のうえ、もう一度お試しください。',

  // セクション 3: 詳細
  'partnerCompanies.section.detail': '取引先の詳細',
  'partnerCompanies.detail.selectPrompt':
    '一覧から取引先を選ぶと、招待の発行と停止の操作が行えます。',
  'partnerCompanies.detail.contactName': '担当者',
  'partnerCompanies.detail.contactEmail': '担当者メールアドレス',
  'partnerCompanies.detail.invitedAt': '登録日',
  'partnerCompanies.detail.pendingInvitations': '未受諾の招待',
  'partnerCompanies.detail.suspendedAt': '停止日時',

  // セクション 4: 招待の発行（#14 のパートナーロール分）
  'partnerCompanies.section.invite': '招待の発行',
  'partnerCompanies.invite.email.label': 'メールアドレス',
  'partnerCompanies.invite.role.label': 'ロール',
  // 🔴 ホストがこの画面から招くのは取引先の管理者だけである。配下の営業アカウントは
  //    取引先自身（`PARTNER_ADMIN`）が招く（`F-002 AC-4`）。
  'partnerCompanies.invite.role.value': 'PARTNER_ADMIN（取引先の管理者）',
  'partnerCompanies.invite.submit': '招待を作成',
  'partnerCompanies.invite.submitting': '作成しています…',
  // 🔴 docs/04 §S-014「非同期処理の表現」: 「送信しました」ではなく「送信を受け付けました」。
  'partnerCompanies.invite.queued':
    '送信を受け付けました。送達の状況は、招待の状態でご確認ください。',
  // 🔴 `F-007 AC-5`: 未検証でも招待そのものは作られる。**失敗と書かない**（設定未了である）。
  'partnerCompanies.invite.held':
    '招待を作成しました。送信元ドメインの検証が完了してから送達されます。',
  'partnerCompanies.invite.error':
    '招待を作成できませんでした。入力内容をご確認のうえ、もう一度お試しください。',
  // 🔴 docs/04 §S-014: 未検証のときは招待ボタンを描画せず、その位置に理由と `S-036` への導線を置く。
  'partnerCompanies.invite.blocked': '送信元ドメインの検証が完了するまで、取引先を招待できません。',
  'partnerCompanies.invite.blocked.link': '送信ドメインを設定する',
  // 🔴 `F-001 AC-5`: 自社メンバーの招待とは扱いが違うことを、この画面の文言でも書き分ける。
  'partnerCompanies.invite.blocked.memberInviteNote':
    '※ 自社メンバーの招待（組織設定）は共通ドメインで送信されるため、検証の完了を待たずに実行できます。',

  // 🔴 T-04-08: `sandbox` の招待リンク（docs/04 §S-014 セクション 4 / `U-07` / `F-007 AC-4`）。
  //    `production` では `#14` の応答に `inviteUrl` が存在しないため、これらは 1 つも表示されない。
  //    🔴 「メールは一切送信されません」と書かない（docs/04 `U-07`）—— 自社メンバー宛は実際に届く。
  'partnerCompanies.invite.link.preNotice':
    'サンドボックス環境では、取引先の担当者宛のメール（招待を含む）は送信されません。招待を作成すると、この場に受諾リンクが表示されるので、取引先の担当者にお渡しください。',
  'partnerCompanies.invite.link.heading': '招待リンク',
  'partnerCompanies.invite.link.notice':
    'サンドボックス環境では招待メールが送信されません。このリンクを取引先の担当者にお渡しください。',
  'partnerCompanies.invite.link.label': '受諾リンク',
  'partnerCompanies.invite.link.copy': 'リンクをコピー',
  'partnerCompanies.invite.link.copied': 'コピーしました。',
  'partnerCompanies.invite.link.copyFailed':
    'コピーできませんでした。上のリンクを選択してコピーしてください。',
  // 🔴 有効期限・1 回限りの受諾・受諾後の失効は本番の招待と同一の規律である（`F-007 AC-4`）。
  //    再表示できないことも併せて明示する（この応答が平文リンクの唯一の出口である）。
  'partnerCompanies.invite.link.onceOnly':
    '※ このリンクは本番環境の招待と同じ扱いです。有効期限があり、受諾は 1 回限りで、受諾後は無効になります。この画面を離れると再表示できません。',

  // セクション 5: 停止 / 再開（#13）
  'partnerCompanies.section.suspension': '取引先の停止',
  'partnerCompanies.suspension.reason.label': '理由（任意）',
  'partnerCompanies.suspend.submit': 'この取引先を停止する',
  'partnerCompanies.suspend.confirmTitle': '停止の確認',
  // 🔴 docs/04 §S-014「操作と結果」の確認ステップの文言をそのまま使う（`F-007 AC-2`）。
  'partnerCompanies.suspend.confirmText':
    '配下アカウントは提案の作成・送信・チャット投稿ができなくなります。データは削除されません。',
  'partnerCompanies.suspend.confirm': '停止する',
  'partnerCompanies.suspend.cancel': 'キャンセル',
  'partnerCompanies.suspend.submitting': '停止しています…',
  'partnerCompanies.resume.submit': 'この取引先の停止を解除する',
  'partnerCompanies.resume.submitting': '解除しています…',
  'partnerCompanies.suspension.error': '実行できませんでした。もう一度お試しください。',

  // --- S-014 セクション 2「配下アカウント」/ アカウント管理（docs/04 §S-014 / §S-035 / F-002）。T-04-09 ---
  'members.section': '配下アカウント',
  // 🔴 ホスト（`OWNER` / `ADMIN`）向け。書き換えられないのは権限不足ではなく**役割分担**である。
  'members.readOnlyNote':
    'このお取引先のアカウントは、お取引先の管理者が管理します。ここでは状況の確認のみ行えます。',
  'members.empty': 'このお取引先のアカウントはまだありません。',
  'members.value.none': '—',

  'members.column.name': '氏名',
  'members.column.email': 'メールアドレス',
  'members.column.role': 'ロール',
  'members.column.status': '状態',
  'members.column.lastLogin': '最終ログイン',
  'members.column.actions': '操作',

  'members.status.ACTIVE': '有効',
  'members.status.REVOKED': '無効',
  'members.self': 'ご自身',

  // ロールの表示名（`CLAUDE.md` §10.1 の呼称に合わせる）。
  'members.role.OWNER': 'オーナー',
  'members.role.ADMIN': '管理者',
  'members.role.SALES': '営業',
  'members.role.PARTNER_ADMIN': '取引先管理者',
  'members.role.PARTNER_SALES': '取引先営業',
  'members.role.VIEWER': '閲覧のみ',

  // 🔴 ロール変更の確認ステップに出す「できること」（`docs/04` §S-035）。
  //    内容は `CLAUDE.md` §10.1 のロール階層そのもの。
  'members.roleCapability.OWNER': '組織の全権（契約・支払い・すべての設定の変更）',
  'members.roleCapability.ADMIN': 'メンバー管理・取引先の招待・公開範囲と設定の変更',
  'members.roleCapability.SALES': '案件・エンジニア・提案の作成と編集、承認、チャット',
  'members.roleCapability.PARTNER_ADMIN': '自社の営業アカウントと登録エンジニアの管理',
  'members.roleCapability.PARTNER_SALES':
    '自社エンジニアの更新、公開された案件の閲覧、提案、チャット',
  'members.roleCapability.VIEWER': '閲覧のみ（承認・送信・ダウンロードは行えません）',

  'members.roleChange.label': 'ロールを変更',
  'members.roleChange.submit': 'ロールを変更する',
  'members.roleChange.confirmTitle': 'ロール変更の確認',
  'members.roleChange.confirmBefore': '変更前',
  'members.roleChange.confirmAfter': '変更後',
  'members.roleChange.confirm': 'この内容で変更する',
  'members.roleChange.cancel': 'キャンセル',
  'members.roleChange.submitting': '変更しています…',
  'members.roleChange.done': 'ロールを変更しました。',
  'members.roleChange.error': '変更できませんでした。画面を更新してご確認ください。',

  'members.revoke.submit': '無効化',
  'members.revoke.confirmTitle': '無効化の確認',
  // 🔴 「何が起きて、何が起きないか」を両方書く（`docs/04` §S-035「データは削除されない」）。
  'members.revoke.confirmText':
    'このアカウントはサインインできなくなり、進行中の操作も行えなくなります。登録済みのエンジニア・提案・チャットは削除されません。',
  'members.revoke.confirm': '無効化する',
  'members.revoke.cancel': 'キャンセル',
  'members.revoke.submitting': '無効化しています…',
  'members.revoke.done': 'アカウントを無効化しました。',
  'members.revoke.error': '無効化できませんでした。画面を更新してご確認ください。',

  'members.invite.section': '自社アカウントの招待',
  'members.invite.email.label': 'メールアドレス',
  'members.invite.role.label': 'ロール',
  'members.invite.submit': '招待を送る',
  'members.invite.submitting': '送信しています…',
  // 🔴 「送信しました」と書かない（`docs/04` §S-014「非同期処理の表現」）。
  'members.invite.queued': '招待の送信を受け付けました。',
  // 🔴 保留は障害ではない（`BR-51` / `F-007 AC-5`）。招待そのものは作成されている。
  'members.invite.held':
    '招待を作成しました。送信元ドメインの検証が完了していないため、送信は保留しています（検証の完了後に自動で送信されます）。',
  'members.invite.error': '招待できませんでした。入力内容をご確認ください。',
  'members.invite.preNotice':
    'サンドボックス環境では招待メールが送信されません。発行後に表示されるリンクをお渡しください。',

  // --- S-007 エンジニアの登録・編集（docs/04 §S-007 / `F-008` / `F-010`。T-05-01）---
  // 🔴 `BR-52` / `F-008 AC-1`: 本籍・家族構成・健康情報・信条にあたる文言をここに 1 つも置かない。
  //    入力欄が無いだけでなく、**自由記述欄の推奨用途としても求めない**（`engineers.collectionScope`
  //    がその逆、つまり「書かないでほしい」ことを明示する）。
  'engineers.breadcrumb.home': 'ホーム',
  'engineers.breadcrumb.list': '人材',
  'engineers.breadcrumb.new': '新規登録',
  'engineers.breadcrumb.edit': '編集',
  'engineers.new.title': '人材の登録',
  'engineers.intake.sheetFailed': '人材は登録しました。スキルシートの保存に失敗したため、スキルシートの画面から取り込み直してください。',
  'engineers.intake.sheetRetry': 'スキルシートを取り込む',
  'engineers.intake.openCreated': '登録した人材を開く',
  'engineers.intake.review.age': '元の文章の年齢: {age}（生年月日は入れていません）',
  'engineers.intake.review.skillCheckUnavailable': '技術名の AI 確認が使えなかったため、辞書に一致した技術をそのまま入れています。',
  'engineers.intake.steps.label': '登録の手順',
  'engineers.intake.text.label': '人材紹介文',
  'engineers.intake.privacy': '文章はこのブラウザの中で読み取ります。AI に送るのは技術名だけで、氏名・連絡先・単価は送りません。',
  'engineers.intake.file.label': 'スキルシート',
  'engineers.intake.file.reading': 'ファイルを読み込んでいます…',
  'engineers.intake.file.error.UNSUPPORTED': 'この形式は読み込めません。Excel（.xlsx）・Word（.docx）・PDF・テキストを選んでください。',
  'engineers.intake.file.error.LEGACY_OFFICE': '古い形式（.xls / .doc）は読み込めません。Excel・Word で .xlsx / .docx として保存し直してください。',
  'engineers.intake.file.error.TOO_LARGE': 'ファイルが大きすぎます（10MB まで）。',
  'engineers.intake.file.error.EMPTY': '文字を読み取れませんでした。画像を取り込んだだけの PDF は読めません。手動で入力してください。',
  'engineers.intake.file.error.BROKEN': 'ファイルを開けませんでした。壊れているか、パスワードが付いています。',
  'engineers.intake.analyzing': '読み取っています…',
  'engineers.intake.nothingRead': '読み取れる項目がありませんでした。文章を確かめるか、手動で入力してください。',
  'engineers.intake.toConfirm': '確認画面へ',
  'engineers.intake.nameRequired': '氏名（本名）を入力してください。',
  'engineers.intake.confirmTitle': '内容の確認',
  'engineers.intake.confirmLead': 'この内容で登録します。直すところがあれば「戻る」を押してください。',
  'engineers.intake.confirmBack': '戻る',
  'engineers.intake.register': '登録する',
  'engineers.intake.yearsUnit': '年',
  'engineers.intake.mode.ai.title': 'AI で自動入力',
  'engineers.intake.mode.ai.body': 'テキスト・ファイルから取り込み',
  'engineers.intake.mode.manual.title': '手動で入力',
  'engineers.intake.mode.manual.body': 'フォームに直接入力',
  'engineers.intake.sourceStep': '① 情報の取り込み',
  'engineers.intake.formStep': '② 人材情報（AI 解析結果の確認・編集）',
  'engineers.intake.formStepManual': '② 人材情報',
  'engineers.intake.analyzed': 'AI 解析済み',
  'engineers.intake.textPlaceholder': 'メール・LINE・チャットの紹介文や、スキルシートの文字を貼り付けてください。\n\n（例）\n【氏名】Y.Y(29歳/男性)\n【在住】東京都\n【稼働】2027年1月～\n【単金】80万円\n【勤務形態】週2回まで出社可能\n【スキル】\nJava(5年), AWS(3年)',
  'engineers.intake.charCount': '{count} / {max} 文字',
  'engineers.intake.analyzeToForm': 'AI で内容を解析してフォームに反映',
  'engineers.intake.fileTitle': 'スキルシートから取り込み',
  'engineers.intake.fileFormats': 'Excel・Word・PDF・テキスト（10MB まで）',
  'engineers.intake.fileSelect': 'ファイルを選択',
  'engineers.intake.step.input': '基本情報の入力',
  'engineers.intake.step.confirm': '内容の確認',
  'engineers.intake.step.done': '登録完了',
  'engineers.intake.adopt': '{value} を採用（{source}）',
  'engineers.intake.candidateInline': '別の候補あり: {values}',
  'engineers.intake.reviewLead': '読み取った値が今の値と違う項目があります。どちらを使うか選んでください。',
  'engineers.intake.reviewCurrent': '今の値: {value}',
  'engineers.intake.footerRequired': '必須項目 {count}/1 入力済み',
  'engineers.intake.footerSkills': 'スキル {count} 件',
  'engineers.intake.footerCareers': '経歴 {count} 件',
  'engineers.intake.section.basic': '基本情報',
  'engineers.intake.aiFilledTip': 'AI が読み取った値です。元の文章と見比べてください。',
  'engineers.intake.allCategories': 'すべての分類',
  'engineers.intake.category.LANGUAGE': '言語',
  'engineers.intake.category.FRAMEWORK': 'フレームワーク',
  'engineers.intake.category.DATABASE': 'データベース',
  'engineers.intake.category.CLOUD': 'クラウド',
  'engineers.intake.category.INFRA': 'インフラ',
  'engineers.intake.category.AI': 'AI',
  'engineers.intake.category.PROCESS': '工程・手法',
  'engineers.intake.category.SECURITY': 'セキュリティ',
  'engineers.intake.category.TOOL': 'ツール',
  'engineers.intake.clearText': 'クリア',
  'engineers.intake.file.ready': '読み取り済み',
  'engineers.intake.file.willSave': '登録時にスキルシートとして保存（ウイルス検査あり）',
  'engineers.intake.file.notSaved': '読み取りのみ（保存しません）',
  'engineers.intake.file.remove': '{name} を外す',
  'engineers.intake.filledCount': '{count} 項目取得',
  'engineers.intake.reviewCount': '{count} 項目要確認',
  'engineers.intake.help.displayName': '社内でだけ表示する本名です。取引先への紹介ではイニシャルを使います。',
  'engineers.intake.internalMemoScope': '社内だけ（取引先には出ません）',
  'engineers.intake.publicMemoScope': '取引先への紹介にも使います',
  'engineers.intake.keep': '今の値のまま',
  'engineers.intake.manYen': '万円',
  'engineers.intake.perWeek': '日 / 週',
  'engineers.intake.modeLabel': '入力の方法',
  'engineers.residence.label': '在住地',
  'engineers.intake.confirm.empty': '未入力',
  'engineers.intake.confirm.private': '※非公開',
  'engineers.intake.summaryAi.button': 'AIで生成',
  'engineers.intake.summaryAi.running': '生成中…',
  'engineers.intake.summaryAi.hint': '入力した経歴とスキルからサマリを作ります（今の内容は置き換わります）。',
  'engineers.intake.summaryAi.DONE': 'AI で生成しました。内容を確認して修正してください。',
  'engineers.intake.summaryAi.FAILED': 'サマリを作れませんでした。時間をおいてもう一度お試しください。',
  'engineers.intake.summaryAi.QUOTA': '今月の AI 生成の上限に達しているため作れません。',
  'engineers.intake.summaryAi.COST_LIMIT': '本日の AI 利用の上限に達しているため作れません。明日以降にお試しください。',
  'engineers.intake.summaryAi.NO_INPUT': '経歴（開始年月を入れた行）かスキルを入力してから押してください。',
  'engineers.intake.confirm.sales': '営業条件',
  'engineers.intake.confirm.careers': '経歴情報',
  'engineers.intake.confirm.memos': '公開メモ・内部メモ',
  'engineers.intake.confirm.documents': '添付書類',
  'engineers.intake.confirm.scanPending': '登録後にウイルス検査',
  'engineers.intake.confirm.present': '現在',
  'engineers.intake.confirm.lead': '登録後の人材詳細はこのように表示されます。直すところは下の「戻る」から入力画面に戻れます（入力した内容はそのまま残ります）。',
  'engineers.nearestStation.label': '最寄り駅',
  'engineers.nearestStation.placeholder': '例: 渋谷駅',
  'engineers.intake.skillInputPlaceholder': '辞書にないスキル名を入力',
  'engineers.intake.skillFreeCategory': '辞書外',
  'engineers.intake.skillFreeTip': '辞書に無い名前です。名前と経験年数のまま人材に保存され、詳細画面に表示されます。辞書に無いため、検索・マッチングには使われません。',
  'engineers.intake.skillDuplicate': 'すでに追加されています。',
  'engineers.intake.placeholder.displayName': '山田 太郎',
  'engineers.intake.placeholder.preference': '例: 長期希望、リモート中心、上流工程を希望',
  'engineers.intake.placeholder.publicMemo': '例: 即日稼働可、面談は平日夜も可',
  'engineers.intake.placeholder.careerSummary': '例: Java を中心に金融系の基幹システム開発に 8 年従事…',
  'engineers.intake.privacySummary': 'AI に送る情報について',
  'engineers.intake.section.conditions': '稼働情報・営業条件',
  'engineers.intake.section.memo': 'メモ',
  'engineers.intake.skillCategory': 'カテゴリ',
  'engineers.intake.skillFreeOption': 'その他（辞書にないスキルを入力）',
  'engineers.intake.sourceText': '貼り付けた文章',
  'engineers.intake.unitPriceMonthly': '単価（月額）',
  'engineers.intake.utilization': '稼働率',
  'engineers.edit.title': '人材の編集',

  'engineers.section.basic': '基本',
  'engineers.section.skills': 'スキル',
  'engineers.section.careers': '経歴',
  'engineers.section.availability': '稼働',
  'engineers.section.conditions': '条件',
  'engineers.section.contact': '連絡先',

  'engineers.displayName.label': '氏名（社内表示用）',
  // 🔴 `F-008 AC-2`: 所属パートナーは認証コンテキストから決まる。入力欄を持たない。
  'engineers.ownership.label': '所属区分',
  'engineers.ownership.host': '自社',
  'engineers.employmentType.label': '所属区分',
  'engineers.employmentType.PROPER': '自社プロパー',
  'engineers.employmentType.FREELANCE': '自社フリーランス',
  // ✅ 2026-12-04（Issue #254 の既定）: 所属（自社 / BP）が別の項目になったので、選択肢は「プロパー」「フリーランス」だけ
  //    （「自社」を含む語を BP の人材の選択肢に出さない）。表示の語（自社プロパー / BPプロパー …）は従来どおり。
  'engineers.employmentType.option.PROPER': 'プロパー',
  'engineers.employmentType.option.FREELANCE': 'フリーランス',
  // ✅ 2026-12-04（宮田の指示）: フリーランスの本人希望単価（仕入れ値。社内だけ）。
  'engineers.desiredUnitPrice.label': '本人希望単価（月額）',
  'engineers.desiredUnitPrice.hint': '※非公開。社内だけの値で、提案・匿名候補・コピペ用サマリには載りません。',
  // ✅ 2026-12-04（宮田の指示。暫定: Issue #254）: 所属（自社 / BP）と、BP のときの所属企業名・商流。
  'engineers.affiliationKind.label': '所属',
  'engineers.affiliationKind.OWN': '自社',
  'engineers.affiliationKind.BP': 'BP（パートナー）',
  'engineers.ownershipDisplay.BP_PROPER': 'BPプロパー',
  'engineers.ownershipDisplay.BP_FREELANCE': 'BPフリーランス',
  'engineers.affiliationLabel.label': '所属企業名',
  'engineers.affiliationLabel.hint': '提案を作ると提案先に開示されます（品質ゲートの個人情報の検査対象）。',
  'engineers.commercialTier.label': '商流（何社先）',
  'engineers.commercialTier.hint': '※非公開。社内だけの値です。',
  'engineers.commercialTier.1': '1社先',
  'engineers.commercialTier.2': '2社先',
  'engineers.commercialTier.3': '3社先',
  'engineers.commercialTier.4': '4社先',
  'engineers.commercialTier.5': '5社先',
  'engineers.workStyle.label': '希望勤務形態',
  'engineers.workStyle.ONSITE_ONLY': '常駐可',
  'engineers.workStyle.PARTIAL_REMOTE': '週○回まで出社可能',
  'engineers.workStyle.PARTIAL_REMOTE_DAYS': '週{days}回まで出社可能',
  'engineers.workStyle.FULL_REMOTE': 'フルリモート',
  'engineers.officeDays.label': '出社可能な回数（週）',
  'engineers.officeDays.unit': '回',
  'engineers.ownership.partner': '取引先（自社）',
  'engineers.ownership.readOnlyNote':
    '所属はサインイン中のアカウントから決まります。この画面では変更できません。',
  // 🔴 `BR-52`: 集めない情報を明示する（自由記述欄の推奨用途にもしない）。
  'engineers.collectionScope':
    '登録できるのは営業判断に必要な情報だけです。本籍・家族構成・健康状態・信条にあたる内容は、補足情報などの自由記述欄にも記入しないでください。',

  'engineers.skills.search.label': 'スキル辞書から検索',
  'engineers.skills.add': '追加',
  'engineers.skills.column.skill': 'スキル',
  'engineers.skills.column.years': '経験年数',
  'engineers.skills.column.level': 'レベル',
  'engineers.skills.column.actions': '操作',
  'engineers.skills.remove': '削除',
  'engineers.skills.empty': 'スキルが登録されていません。',
  'engineers.skills.duplicate': 'このスキルはすでに追加されています。',
  'engineers.skills.level.unset': '未設定',
  'engineers.skills.level.1': '入門',
  'engineers.skills.level.2': '初級',
  'engineers.skills.level.3': '中級',
  'engineers.skills.level.4': '上級',
  'engineers.skills.level.5': 'エキスパート',
  // 🔴 `F-010 AC-1`: 辞書に無い語は受け付けるが、採用されるまで検索の正規化に使われない。
  'engineers.skills.newAlias.label': '辞書に無いスキル表記',
  'engineers.skills.newAlias.add': '新語候補として起票',
  'engineers.skills.newAlias.note':
    '辞書に無い表記は新語候補として起票します。辞書には追加されず、採用されるまで検索には使われません。',
  'engineers.skills.newAlias.empty': '起票する表記はありません。',
  // 🔴 T-05-03: `docs/04` §S-007 関連画面「→ `S-009`」。起票した候補の行き先を示す
  //    （起票して終わりにせず、採否の画面へ辿れるようにする）。
  'engineers.skills.newAlias.dictionaryLink': 'スキル辞書・新語候補の採否を開く',

  // --- 経験内容と従事期間（`EngineerCareer`。T-09-12。docs/04 §S-006 セクション 8 / §S-007 セクション 3 /
  //     `F-008 AC-5`。Issue #35 = A）---
  // ✅ T-05-01 の暫定表示 `engineers.careers.comingSoon`（「後続のリリースで登録できるようになる」）は
  //    **廃止した**。保存先（`engineer_careers`）が実在し登録できるようになったため、注記だけを残すと
  //    「入力できるのに、できないと書いてある」画面になる（docs/05 §6.4「#16 の実装の決着」）。
  // 🔴 0 行は正常な状態（`F-008 AC-5`）。**警告色・注意アイコン・必須マーク・保存の抑止を作らない。**
  'engineers.careers.column.period': '期間',
  'engineers.careers.column.role': '役割',
  'engineers.careers.column.description': '業務内容',
  'engineers.careers.column.technologies': '使用技術',
  'engineers.careers.column.source': '入力元',
  'engineers.careers.column.actions': '操作',
  'engineers.careers.periodFrom.label': '開始年月',
  'engineers.careers.periodTo.label': '終了年月',
  // 🔴 終了年月が無い行は `—` ではなく「継続中」（docs/04 §10.3 の `null` 規約 —— 語を分ける）。
  'engineers.careers.ongoing': '継続中',
  'engineers.careers.ongoing.toggle': '継続中（終了年月なし）',
  'engineers.careers.source.MANUAL': '手入力',
  'engineers.careers.source.EXTRACTED': 'AI 抽出を採用',
  'engineers.careers.add': '経歴を追加',
  'engineers.careers.remove': '削除',
  'engineers.careers.restore': '元に戻す',
  'engineers.careers.removedNote': '保存すると削除されます。',
  // 🔴 `S-006`: 0 行の文言（警告色にしない）。編集導線は `S-007` への遷移 1 本。
  'engineers.careers.empty': '経験内容が登録されていません。',
  'engineers.careers.empty.editLink': '人材の編集で登録する',
  // 🔴 `S-007`: 並びの説明（編集中は追加順のまま動かさず、保存時に期間の降順へ揃える。docs/04 §S-007）。
  'engineers.careers.orderNote':
    '編集中の行は追加した順のまま表示します。保存すると、期間の新しい順（同じ期間は登録順）に並び替えて保存されます。',
  // 🔴 `S-006`: 並び順の説明（列ヘッダに並び替えを付けない理由と対）。
  'engineers.careers.detailOrderNote': '期間の新しい順（同じ期間は登録順）に表示しています。',
  'engineers.careers.error.periodFrom': '開始年月を入力してください（YYYY-MM）。',
  'engineers.careers.error.periodTo': '終了年月は YYYY-MM で入力するか、「継続中」を選んでください。',
  'engineers.careers.error.periodOrder': '開始年月は終了年月より前（または同じ月）にしてください。',
  'engineers.careers.error.role': '役割を入力してください。',
  'engineers.careers.error.description': '業務内容を入力してください。',

  'engineers.availability.label': '稼働状況',
  'engineers.availability.WORKING': '稼働中',
  'engineers.availability.STANDBY_SCHEDULED': '待機予定',
  'engineers.availability.STANDBY': '待機中',
  'engineers.availability.INACTIVE': '非稼働',
  'engineers.availableFrom.label': '稼働可能時期',

  'engineers.unitPrice.label': '単価（月額）',
  'engineers.unitPrice.min': '下限',
  'engineers.unitPrice.max': '上限',
  'engineers.unitPrice.unit': '円',
  'engineers.prefecture.label': '勤務地（都道府県）',
  'engineers.remoteMode.label': 'リモート可否',
  'engineers.remoteMode.FULL_REMOTE': 'フルリモート可',
  'engineers.remoteMode.PARTIAL_REMOTE': '一部リモート可',
  'engineers.remoteMode.ONSITE_ONLY': '常駐のみ',
  'engineers.preferenceNote.label': '補足情報', // ✅ 2026-12-04 宮田の指示で「希望条件」から改称
  // ✅ 2026-12-02: 公開メモ・内部メモ（宮田の指示）。
  'engineers.publicMemo.label': '公開メモ',
  'engineers.publicMemo.hint': '提案先など社外に伝えてよい内容を書きます。',
  'engineers.internalMemo.label': '内部メモ',
  'engineers.internalMemo.hint': '社内だけのメモです。社外に出る画面・文面には載りません。',
  // ✅ 2026-12-02: 経歴サマリ（コピペ用サマリの最後に載る。宮田の指示）。
  // ✅ 2026-12-02: イニシャル・性別（コピペ用サマリの【氏名】だけに使う。宮田の指示）。
  'engineers.initials.label': 'イニシャル',
  'engineers.initials.hint': '例: Y.Y（ローマ字の頭文字）',
  'engineers.gender.label': '性別',
  'engineers.gender.unset': '未設定',
  'engineers.gender.MALE': '男性',
  'engineers.gender.FEMALE': '女性',
  'engineers.gender.OTHER': 'その他',
  'engineers.careerSummary.label': '経歴サマリ',
  'engineers.careerSummary.hint': 'コピペ用サマリの最後に【経歴サマリ】として載る、経歴の要約文です。氏名・所属会社名・エンド企業名は書かないでください。',
  // ✅ 2026-12-02: 経歴サマリの AI 下書き（`proposal-drafter`。`S-007`）。
  'engineers.careerSummaryDraft.title': 'AI の下書き',
  'engineers.careerSummaryDraft.notice': 'AI が生成した下書きです。内容を確認してから採用してください。',
  'engineers.careerSummaryDraft.adopt': '採用',
  'engineers.careerSummaryDraft.discard': '破棄',
  'engineers.careerSummaryDraft.request': 'AI で下書きを作る',
  'engineers.careerSummaryDraft.requestHint': '登録済みの経歴とスキル（名前と経験年数）だけを AI に渡して下書きを作ります。氏名・連絡先・所属・単価は渡しません。保存したときも、経歴やスキルが変わっていれば自動で作ります。',
  'engineers.careerSummaryDraft.requested': '下書きの作成を受け付けました。少し待ってから画面を再読み込みしてください。',
  'engineers.careerSummaryDraft.noInput': '経歴またはスキルが登録されていないため、下書きを作れません。',
  'engineers.careerSummaryDraft.adopted': '下書きを経歴サマリに採用しました。',
  'engineers.careerSummaryDraft.discarded': '下書きを破棄しました。',
  'engineers.careerSummaryDraft.conflict': '下書きが更新されています。画面を再読み込みしてください。',
  'engineers.careerSummaryDraft.error': '操作に失敗しました。時間をおいてもう一度お試しください。',
  'engineers.careerSummaryDraft.skippedQuota': '今月の AI 下書きの件数の上限に達したため、前回は下書きを作りませんでした。',
  'engineers.careerSummaryDraft.skippedCostLimit': '本日の AI の利用上限に達したため、前回は下書きを作りませんでした。',
  'engineers.careerSummaryDraft.failed': '前回は AI の下書きを作れませんでした。もう一度お試しください。',
  'engineers.careerSummaryDraft.unsavedNote': '採用すると、編集中の経歴サマリの欄は下書きの内容に置き換わります。',
  'engineers.value.unset': '指定しない',

  'engineers.contact.email.label': 'メールアドレス',
  'engineers.contact.phone.label': '電話番号',
  'engineers.contact.minimumNote': '連絡先は必要最小限のみを保持します。',

  'engineers.save': '保存',
  'engineers.saving': '保存しています…',
  'engineers.saved': '保存しました。',
  // 🔴 `docs/04` §10.1 `S-007`「保存失敗は入力値を保持」。何が起きていないかを書く。
  'engineers.error.save': '保存できませんでした。入力内容はそのまま残しています。もう一度お試しください。',
  'engineers.cancel': 'キャンセル',
  // 🔴 `docs/04` §10.1 `S-007`「離脱確認あり」。
  'engineers.leaveConfirm': '入力内容が保存されていません。このページを離れますか？',
  // 🔴 `S-006`（詳細）/ `S-007`（編集）の 404 境界（`app/(main)/engineers/[id]/**/not-found.tsx`）が使う。
  //    境界外（他パートナー所有）と不存在（削除済み）を区別しない 1 文である
  //    （`F-008 AC-3` / docs/05 §4.8。区別すると他社に人材が居ることを教えてしまう）。
  'engineers.notFound': 'この人材の情報は見つかりませんでした。',

  // ==========================================================================
  // --- S-007 の枠（左の縦ステッパー / 登録のポイント / 書類の取り込み / 登録内容の確認）---
  // ==========================================================================
  // 🔴 人間提示のワイヤーフレーム「SES Hub 新規人材登録ダッシュボード.png」の 4 段である。
  //    ⚠️ **第 2 段は「AI による情報抽出」ではない。** `CLAUDE.md` §3.2 は氏名・生年月日・連絡先・
  //    顔写真・現所属会社名を送信前にマスキングすると定めており、**マスキングした以上 AI は
  //    それらを返せない**。加えて `sheet-parser`（§12.2）の配線は本タスクの範囲外であり、
  //    **押して何も起きないボタンを置かない**（UI_GUIDELINES §7）。したがって第 2 段は
  //    画面に現に在るもの（基本情報・スキル・経歴の入力）を指す語にする。
  'engineers.form.steps.title': '登録の流れ',
  'engineers.form.step.documents': '書類の取り込み',
  'engineers.form.step.profile': '基本情報・スキル・経歴',
  'engineers.form.step.conditions': '諸条件の入力',
  'engineers.form.step.review': '登録内容の確認',
  // 🔴 既存の API は版をエンジニアに紐づけて採番する（`POST /api/engineers/{id}/skill-sheets`）。
  //    登録前に取り込む経路は存在せず、作れば新しいアップロード API になる（本タスクの禁止事項）。
  //    **できないことを `disabled` で表さず、いつできるかを書く**（UI_GUIDELINES §7）。
  'engineers.form.step.note.documents.create': '人材を登録した後に取り込めます。',
  'engineers.form.step.note.documents.edit': '任意。ウイルス検査が終わるまで外部には渡りません。',
  'engineers.form.step.note.profile': '氏名だけが必須です。',
  'engineers.form.step.note.conditions': '任意。分かっている範囲で入れてください。',
  'engineers.form.step.note.review': '内容を確かめてから登録します。',
  // 🔴 状態の語は 4 つだけである。**「完了」は必須の入力が埋まったことだけを指す**
  //    （任意の段に「未完了」と出すと、空のままでよい段が欠陥に見える）。
  'engineers.form.step.state.done': '入力済み',
  'engineers.form.step.state.current': 'いま',
  'engineers.form.step.state.todo': 'このあと',
  'engineers.form.step.state.optional': '任意',
  'engineers.form.points.title': '登録のポイント',
  'engineers.form.points.line1': '氏名以外は後から足せます。分かっているところだけ埋めて登録できます。',
  'engineers.form.points.line2': 'スキルは辞書から選ぶと検索に効きます。辞書に無い表記は新語候補として起票されます。',
  'engineers.form.points.line3': '経歴は 1 行 = 1 つの現場です。0 行のままでも登録できます。',
  'engineers.form.points.line4': '書類はウイルス検査が終わるまで、ダウンロードも外部への添付もできません。',
  'engineers.form.documents.title': '書類の取り込み',
  'engineers.form.documents.dropHint': 'ここにファイルをドラッグするか、下のボタンから選んでください。',
  // 🔴 「このページで取り込んだぶん」であることを明示する（版の一覧は `S-008` が正であり、
  //    検査の結果もあちらで見る。2 つ目の版一覧を作らない）。
  'engineers.form.documents.acceptedTitle': 'このページで取り込んだ書類',
  'engineers.form.documents.versionPrefix': '版 ',
  'engineers.form.documents.manageLink': '版の一覧と検査の状態を見る',
  'engineers.form.review.title': '登録内容の確認',
  'engineers.form.review.displayName': '氏名',
  'engineers.form.review.skills': 'スキル',
  'engineers.form.review.careers': '経歴',
  'engineers.form.review.unit': '件',
  'engineers.form.review.notEntered': '未入力',

  // --- S-006 エンジニア詳細（docs/04 §S-006 / `F-008` / docs/05 §6.4 #17。T-05-02）---
  // 🔴 T2（モバイル閲覧可）。**狭い画面を理由に判断材料を隠さない**（`CLAUDE.md` §13.3）ため、
  //    稼働状況・稼働可能時期・単価レンジは折りたたみの外に出す（`engineers.detail.section.*` の外）。
  'engineers.detail.title': '人材の詳細',
  'engineers.detail.section.basic': '基本情報',
  'engineers.detail.section.skills': 'スキル',
  // 🔴 T-09-12: セクション 8（docs/04 §S-006。配置は基本情報の直下）。
  'engineers.detail.section.careers': '経歴',
  'engineers.detail.section.skillSheets': 'スキルシートの版',
  'engineers.detail.section.proposals': '提案履歴',
  'engineers.detail.edit': 'この人材を編集',
  // 🔴 SP-22 段④（人間のワイヤーフレーム「SES Hub人材プロフィール画面.png」の右レール）:
  //    **クイックアクション**の見出し。🔴 操作の語はいずれも既存のキーのまま（`engineers.detail.edit` /
  //    `engineers.detail.skillSheets.link` / `engineerShares.open`）であり、**この画面に新しい操作を
  //    1 つも足していない**（`提案を作成` / `面談を設定` / `チャット` は到達できる経路が無いため置かない）。
  'engineers.detail.rail.title': 'この人材への操作',
  // 🔴 未設定は空欄にせず `—` を置く（値が無いのか、読み込めていないのかを見分けられるように）。
  'engineers.detail.valueNone': '—',
  // ✅ 2026-12-04（宮田の指示「人材詳細ページの UI 改善」）: プロフィールヘッダー・5 タブ・右カラム（docs/04 §S-006 改訂 50）。
  'engineers.detail.unset': '未設定',
  // ✅ 2026-12-04（S-006 改訂 51）: 人材詳細の中での編集（基本情報・稼働状況・スキル・経歴・メモ）。
  'engineers.detail.edit.save': '保存',
  'engineers.detail.edit.saving': '保存中…',
  'engineers.detail.edit.cancel': 'キャンセル',
  'engineers.detail.edit.failed': '保存できませんでした。入力内容を確認して、もう一度保存してください。',
  'engineers.detail.edit.busy': '編集中の項目があります。保存またはキャンセルしてから操作してください。',
  'engineers.detail.edit.readOnly': '変更できません',
  'engineers.detail.edit.discardTitle': '保存していない変更があります',
  'engineers.detail.edit.discardBody': '編集中の変更を破棄してよろしいですか？',
  'engineers.detail.edit.discardLeaveBody': '編集中の変更を破棄して、このページから移動しますか？',
  'engineers.detail.edit.continue': '編集を続ける',
  'engineers.detail.edit.discard': '変更を破棄する',
  'engineers.detail.edit.editAll': 'すべての項目を編集（連絡先など）',
  'engineers.detail.edit.nameRequired': '氏名を入力してください。',
  'engineers.detail.status.change': '稼働状況を変更',
  'engineers.detail.status.failed': '稼働状況を変更できませんでした。',
  'engineers.detail.skills.edit.dictionary': 'スキル（辞書から選ぶ）',
  'engineers.detail.skills.edit.selected': '登録するスキルと経験年数',
  'engineers.detail.skills.edit.none': 'スキルが選ばれていません。',
  'engineers.detail.skills.edit.free': '辞書に無いスキル',
  'engineers.detail.skills.edit.freePlaceholder': '例: COBOL',
  'engineers.detail.skills.edit.freeAdd': '追加',
  'engineers.detail.skills.edit.freeDuplicate': '同じ名前のスキルが既にあります。',
  'engineers.detail.skills.edit.freeInDictionary': '辞書にあるスキルです。上の欄から選んでください。',
  'engineers.detail.skills.edit.years': '経験年数',
  'engineers.detail.skills.edit.remove': 'を外す',
  'engineers.detail.careers.add': '経歴を追加',
  'engineers.detail.careers.edit': '編集',
  'engineers.detail.careers.delete': '削除',
  'engineers.detail.careers.drawerAdd': '経歴を追加',
  'engineers.detail.careers.drawerEdit': '経歴を編集',
  'engineers.detail.careers.deleteTitle': 'この経歴を削除しますか？',
  'engineers.detail.careers.deleteBody': '{period}「{role}」を削除します。削除すると元に戻せません。',
  'engineers.detail.careers.deleteConfirm': '削除する',
  'engineers.detail.careers.deleteFailed': '削除できませんでした。時間をおいてもう一度お試しください。',
  'engineers.detail.careers.technologiesHint': 'カンマ・読点・改行で区切ると、タグとして表示されます。',
  'engineers.detail.copy.title': 'コピペ用サマリ',
  'engineers.detail.profile.prefecture': '勤務地（希望）',
  'engineers.detail.duration.months': '{months}ヶ月',
  'engineers.detail.duration.years': '{years}年',
  'engineers.detail.duration.yearsMonths': '{years}年{months}ヶ月',
  'engineers.detail.timeline.present': '現在',
  'engineers.detail.skills.uncategorized': '未分類',
  'engineers.detail.skills.freeGroup': 'その他（辞書外）',
  'engineers.detail.files.formatOther': 'FILE',
  'engineers.detail.files.title': 'スキルシート v{version}',
  'engineers.detail.activity.kind.PROPOSAL': '提案',
  'engineers.detail.activity.kind.SKILL_SHEET': 'シート',
  'engineers.detail.activity.kind.UPDATED': '更新',
  'engineers.detail.activity.kind.REGISTERED': '登録',
  'engineers.detail.activity.proposal': '{project} に提案（{state}）',
  'engineers.detail.activity.skillSheet': 'スキルシート v{version} を登録',
  'engineers.detail.activity.updated': '人材情報を更新',
  'engineers.detail.activity.registered': '人材を登録',
  'engineers.detail.tabs.label': '人材詳細の表示切替',
  'engineers.detail.tab.basic': '基本情報',
  'engineers.detail.tab.skills': 'スキル',
  'engineers.detail.tab.careers': '経歴',
  'engineers.detail.tab.proposals': '提案履歴',
  'engineers.detail.tab.memos': 'メモ・活動',
  'engineers.detail.card.careersNote': '（直近から表示）',
  'engineers.detail.card.experience': '実務経験サマリ',
  'engineers.detail.card.files': 'スキルシート',
  'engineers.detail.card.memos': 'メモ',
  'engineers.detail.card.activity': '活動履歴',
  'engineers.detail.card.activityNote': '（直近{count}件）',
  'engineers.detail.link.seeAll': 'すべて見る',
  'engineers.detail.link.skillDetail': 'スキル詳細を見る',
  'engineers.detail.link.manageFiles': '版の管理・追加',
  'engineers.detail.link.edit': '編集する',
  'engineers.detail.more': 'もっと見る',
  'engineers.detail.less': '閉じる',
  'engineers.detail.empty.careerSummary': '経歴サマリは未登録です。',
  'engineers.detail.empty.files': 'スキルシートは未登録です。',
  'engineers.detail.empty.memos': 'メモは未登録です。',
  'engineers.detail.empty.activity': '記録された活動はまだありません。',
  'engineers.detail.activity.scopeNote': '提案・スキルシートの登録・人材の登録と最終更新を表示しています。',
  'engineers.detail.action.edit': '編集',
  'engineers.detail.action.more': 'その他の操作',
  'engineers.detail.action.skillSheets': 'スキルシートの版管理',
  'engineers.detail.files.downloadError': 'ダウンロードを準備できませんでした。時間をおいてもう一度お試しください。',
  // ✅ 2026-12-04（S-006 改訂 52）: 右カラムのスキルシートの追加（S-008 と同じ経路）。
  'engineers.detail.files.add': 'スキルシートを追加',
  'engineers.detail.files.formats': 'Excel・Word・PDF・画像（20MB まで）。検査が終わるまで共有できません',
  'engineers.detail.files.unsupported': 'この形式のファイルは追加できません（Excel・Word・PDF・PNG・JPEG）。',
  // ✅ 2026-12-04（宮田の指示）: アップロード時に経歴の更新を尋ねる。
  'engineers.detail.files.careerPrompt.title': 'スキルシートの内容に基づいて、経歴をアップデートしますか？',
  'engineers.detail.files.careerPrompt.body': '「はい」を選ぶと、アップロードとともに、スキルシートの期間・役割・業務内容・使用技術を経歴タブに反映します。同じ期間の経歴は書き換え、それ以外は追加します（登録済みの経歴は消しません）。読み取りはこのブラウザの中で行い、AI には送りません。「いいえ」はアップロードだけを行います。',
  'engineers.detail.files.careerPrompt.busy': '編集中のセクションがあるため、経歴は更新できません。保存またはキャンセルしてからアップロードしてください。',
  'engineers.detail.files.careerPrompt.yes': 'はい',
  'engineers.detail.files.careerPrompt.no': 'いいえ',
  'engineers.detail.files.careerResult.updated': 'アップロードしました。経歴タブに {added} 件を追加し、{updated} 件を更新しました。',
  'engineers.detail.files.careerResult.same': 'アップロードしました。経歴は登録済みの内容と同じでした。',
  'engineers.detail.files.careerResult.none': 'アップロードしました。経歴は読み取れませんでした（期間が「2020年4月～2021年3月」の形の行を読みます）。',
  'engineers.detail.files.careerResult.failed': 'アップロードしました。経歴の更新に失敗しました。経歴タブから入力してください。',
  'engineers.detail.years.unit': '年',
  'engineers.detail.unitPrice.orMore': '円以上',
  'engineers.detail.unitPrice.orLess': '円以下',
  // 🔴 `BR-27` / `F-008 AC-4`: 閲覧が記録されることを本人（利用者）にも明示する。
  //    記録は画面の表示より先に成立しており、記録できなければこの画面は表示されない。
  'engineers.detail.viewRecorded': 'この画面の閲覧は監査ログに記録されます。',
  // 🔴 `BR-52` / `F-008 AC-1`: 集めていない情報を明示する（ワイヤーフレーム §S-006 の注記）。
  'engineers.detail.collectionScope': '本籍・家族構成・健康情報・信条にあたる項目は保持していません。',
  // 🔴 未実装のセクションを黙って消さない（「保存先も表示元も無いセクションを隠さずに予告する」規律。
  //    ✅ T-09-12 で `engineers.careers.comingSoon`、✅ T-12-16 で `engineers.detail.proposals.comingSoon`（提案履歴と
  //    凍結差分。セクション 4・5 が実装され役目を終えた）を廃止したが、規律は残る）。
  //    ⚠️ `engineers.detail.skillSheets.comingSoon` は T-05-06 で `S-008` が実装され、
  //       導線（`engineers.detail.skillSheets.link`）に置き換わったため削除した。
  // 🔴 T-05-06: `S-006` セクション 3 → `S-008` への導線（docs/04 §S-006 関連画面「→ `S-008`」）。
  'engineers.detail.skillSheets.link': 'スキルシートの取込と版管理を開く',
  'engineers.detail.skillSheets.lead':
    'スキルシートの版・ウイルス検査の状態・最新版の切替は、専用の画面で管理します。',
  // --- S-006 セクション 4（提案履歴）・5（凍結情報との差分）（docs/04 §S-006 / §5-6 / `F-019 AC-2` / docs/05 §6.5 #46b。T-12-16）---
  // 🔴 セクション 4 の行は `S-019` と同じ出所（`listProposals`）。列は 提案先 / 案件 / 状態 / 作成日 / `S-023` への導線。
  'engineers.detail.section.snapshotDiff': '凍結情報との差分',
  'engineers.proposals.empty': 'この人材はまだ提案されていません。',
  'engineers.proposals.column.recipient': '提案先',
  'engineers.proposals.column.project': '案件',
  'engineers.proposals.column.state': '状態',
  'engineers.proposals.column.createdAt': '作成日',
  'engineers.proposals.column.actions': '操作',
  'engineers.proposals.detailLink': '提案の詳細',
  'engineers.proposals.diffLink': '差分を見る',
  'engineers.proposals.diffSelected': '表示中',
  // 🔴 セクション 5: 凍結側（`S-023` セクション 3 と同じ 4 列・同じ並び）と現在値（セクション 8 と同じ部品）を**左右に並置**し、
  //    1 つのリストに混在させない（`F-019 AC-5`）。「提案後に変更」は画面側が `frozen` と `current` を比べて付ける（API は判定を返さない）。
  'engineers.snapshotDiff.lead': '提案履歴の行で「差分を見る」を選ぶと、提案時点で凍結された情報と現在の台帳を並べて表示します。',
  'engineers.snapshotDiff.title.prefix': '提案（',
  'engineers.snapshotDiff.title.frozenSuffix': ' 凍結）↔ 現在',
  'engineers.snapshotDiff.column.field': '項目',
  'engineers.snapshotDiff.column.frozen': '提案時点（凍結）',
  'engineers.snapshotDiff.column.current': '現在の台帳',
  'engineers.snapshotDiff.changedNote': '提案後に変更',
  'engineers.snapshotDiff.unchangedNote': '変更なし',
  'engineers.snapshotDiff.field.displayName': '氏名',
  'engineers.snapshotDiff.field.skills': 'スキル',
  'engineers.snapshotDiff.field.unitPriceMin': '単価レンジ（下限）',
  'engineers.snapshotDiff.field.unitPriceMax': '単価レンジ（上限）',
  'engineers.snapshotDiff.field.availableFrom': '稼働可能時期',
  'engineers.snapshotDiff.field.prefecture': '勤務地（都道府県）',
  'engineers.snapshotDiff.field.remoteMode': 'リモート可否',
  'engineers.snapshotDiff.skills.none': 'スキルなし',
  'engineers.snapshotDiff.skills.levelPrefix': '（',
  'engineers.snapshotDiff.skills.levelSuffix': '）',
  'engineers.snapshotDiff.careers.frozenTitle': '提案時点の経験内容（凍結）',
  'engineers.snapshotDiff.careers.currentTitle': '現在の経験内容',
  'engineers.snapshotDiff.careers.frozenEmpty': '凍結された経験内容はありません（0 行）。',
  'engineers.snapshotDiff.careers.currentEmpty': '現在の台帳に経験内容は登録されていません（0 行）。',
  'engineers.snapshotDiff.careers.note':
    '凍結側と現在の台帳は別々のリストです。行どうしの対応付けは行いません（凍結された行は台帳の行を参照しないため）。',
  // 🔴 404 のときは理由（他社所有）を語らない（docs/05 §4.8）。
  'engineers.snapshotDiff.unavailable': 'この提案の現在値は参照できません。',

  // --- S-005 エンジニア台帳・一覧（docs/04 §S-005 / `F-009` / docs/05 §6.4 #15。T-05-09）---
  // 🔴 T2（モバイル閲覧可）。列は間引くが**遮断しない**（`CLAUDE.md` §13.3）。
  // 🔴 `F-009 AC-2`: **スコア・順位・重みに相当する語を 1 つも置かない**（Phase 1）。
  //    並び順の説明は「更新日」までであり、「一致度」は検索条件が入る後続のリリースで足す。
  // 🔴 `docs/04` §10.1 `S-005`: **初回空と絞り込み 0 件は文言も導線も別物**である。
  //    絞り込みがまだ無い（T-06-04）ため、本リリースで到達するのは**初回空だけ**である
  //    —— 到達しない状態の文言を先回りで置かない（`engineers.notFound` の判断と同じ）。
  'intake.ai.projectTitle': '文章から案件を入力',
  'intake.ai.engineerTitle': '文章から人材を入力',
  'intake.ai.description': '文章から下書きを作り、対応する技術名を AI で整理します。文章・氏名・企業名・単価は AI に送らず、入力済みの欄は上書きしません。',
  'intake.ai.textLabel': 'サマリー文章',
  'intake.ai.analyze': 'AIで内容を整理',
  'intake.ai.manual': '手動で入力',
  'intake.ai.loading': '内容を整理しています',
  'intake.ai.noSkills': '対応する技術名を確認できませんでした。下のフォームから手動で入力してください。',
  'intake.ai.error': 'AI による整理ができませんでした。時間をおいて再度お試しください。',
  'intake.ai.projectReview': '入力欄に反映しました。技術は尚可として追加しています。内容を確認してから登録してください。',
  'intake.ai.engineerReview': '入力欄に反映しました。経験年数などを確認してから登録してください。',
  'engineers.list.title': '人材台帳',
  // ⚠️ T-22-09: ホームからの独立したナビゲーションリンクを撤去したため**画面からの参照は無い**
  //    （入口は `SummaryStrip` の `人材` の値に移った）。🔴 **キーは消さない**（`U-22`）。
  'engineers.list.open': '人材台帳を開く',
  // 🔴 `docs/04` §3.2 項目 2「一覧の母集団を 1 行で明示」。ホストと取引先で語を変える。
  'engineers.list.population.host': '自社台帳',
  'engineers.list.population.partner': '御社が登録した人材',
  'engineers.list.population.unit': '件',
  // 🔴 `F-006 AC-2` と同じ規律（見える範囲を常時示す）。フィルタ帯の直下に 1 行置く。
  'engineers.list.partnerScopeNotice': 'この一覧には、御社が登録した人材のみが表示されます。',
  // 🔴 SP-22 段④: **帯の「説明 1 行」**（`docs/04` §3.1 のレイアウト図）。母集団が違うので文も違う
  //    （§3.2 項目 2）。`S-010` の `projects.list.description.*` と同じ形である。
  'engineers.list.description.host': '自社に登録されている人材を検索し、提案の候補を探します。',
  'engineers.list.description.partner': '御社が登録した人材を検索し、稼働可能時期と単価レンジを確かめます。',
  // 🔴 `docs/04` §S-005「並び順の説明を一覧の上部に 1 行で書く」。
  // 🔴 `F-009 AC-2`: **スコア・順位・重み・一致度の語を使わない。** `docs/04` §S-005 の例文
  //    （「一致度と更新日の順で表示しています」）は「一致度」という**度合い**の語を含むため
  //    採らず、**何が先に来るか**を事実として書く（`docs/05` §6.4「#15 の実装の決着（T-06-04）」）。
  'engineers.list.orderNote': '更新日の新しい順に表示しています。',
  // 🔴 稼働可能時期・勤務地を指定し、対応する絞り込みがオフのとき（＝ 条件に合わない人材も
  //    一覧に出るとき）だけ、こちらを出す（`F-009 AC-5`）。並びの説明が実態とずれないようにする。
  'engineers.list.orderNote.fit':
    '指定した条件（稼働可能時期・勤務地）に合う人材を先に、そのうえで更新日の新しい順に表示しています。',
  // 🔴 未実装を隠さない（「保存先も表示元も無いセクションを隠さずに予告する」規律。`S-006` の注記と同じ）。何ができないのかを書く。
  //    ✅ T-06-04 で検索条件と 2 つの絞り込みが入ったため、残りだけを書く。
  'engineers.list.searchComingSoon':
    '列の表示切替（補足情報・登録日・担当）は、後続のリリースで追加されます。所属区分は、この一覧に出る人材が常に自社の人材のみであるため、検索条件として置いていません。',
  // 🔴 検索条件の「経験年数」が何を指すかを明示する（集約の定義は `docs/05` §6.4
  //    「#15 の実装の決着（T-06-04）」で決着済み）。列としての表示だけが後続である。
  'engineers.list.experienceComingSoon':
    '「経験年数」は、登録されたスキルの経験年数で判定します（スキルを指定した場合はそのスキル、指定しない場合は最も長いスキル）。1 人あたりの集約値を列として表示するのは、後続のリリースです。スキルごとの経験年数は人材の詳細で確認できます。',
  // --- 検索条件（`docs/04` §S-005 セクション 1・2 / `F-009`）。T-06-04 ---
  'engineers.searchPanel.title': '自社人材管理',
  'engineers.searchPanel.unknownSkill': '不明なスキル',
  'engineers.searchPanel.keywordTargets': '検索対象：氏名・補足情報（部分一致）。',
  'engineers.list.panel.title': '人材サマリ',
  'engineers.list.panel.empty': '表示する人材がありません。',
  'engineers.list.panel.detail': '詳細を開く',
  'engineers.list.panel.moreSkills': 'ほか {count} 件',
  'engineers.searchPanel.skillYearsOpen': '経験年数を指定する',
  'engineers.searchPanel.skillYearsOpenCount': '経験年数を指定する（{count} 件）',
  'engineers.searchPanel.skillYearsTitle': 'スキルごとの経験年数',
  'engineers.searchPanel.skillYearsHint': '指定したスキルは、その年数以上の人に絞り込みます。空欄のスキルは年数を問いません。',
  'engineers.searchPanel.skillYearsInputLabel': '{skill} の経験年数（この年数以上）',
  'engineers.searchPanel.skillYearsUnit': '年以上',
  'engineers.searchPanel.skillYearsClear': '年数をすべてクリア',
  'engineers.searchPanel.skillYearsClose': '閉じる',
  'engineers.searchPanel.skillYearsChip': '{years} 年以上',
  'engineers.list.panel.tab.basic': '基本情報',
  'engineers.list.panel.tab.copy': 'コピペ用サマリ',
  // ✅ 2026-12-02: 人材サマリ「基本情報」の見出し（一覧の列見出しと語が違うものだけ）。
  'engineers.list.panel.field.skills': 'スキル',
  'engineers.list.panel.field.residence': '在住地',
  'engineers.list.panel.skillYears': '{name} {years}年',
  'engineers.list.panel.copy.hint': 'LINE やメールにそのまま貼り付けられる形式です。',
  'engineers.copy.skills': 'スキル',
  'engineers.copy.unitPrice': '単価',
  'engineers.copy.availableFrom': '稼働可能時期',
  'engineers.copy.location': '勤務地',
  'engineers.copy.residence': '在住',
  'engineers.copy.workStyle': '希望勤務形態',
  // ✅ 2026-12-02: コピペ用サマリを SES の人材紹介文の形（1 行 1 項目の【見出し】）にした（宮田の指示）。
  'engineers.copy.name': '氏名',
  'engineers.copy.personOpen': '(',
  'engineers.copy.personClose': ')',
  'engineers.copy.personSeparator': '/',
  'engineers.copy.age': '{age}歳',
  'engineers.copy.affiliation': '所属',
  'engineers.copy.employment.PROPER': '弊社プロパー',
  'engineers.copy.employment.FREELANCE': '弊社フリーランス',
  'engineers.copy.availableFromLabel': '稼働',
  'engineers.copy.availableFromMonth': '{year}年{month}月～',
  'engineers.copy.availableImmediately': '即日～',
  'engineers.copy.unitPriceLabel': '単金',
  'engineers.copy.unitPriceManYen': '{amount}万円',
  'engineers.copy.workStyleLabel': '勤務形態',
  'engineers.copy.skillYears': '{name}({years}年)',
  'engineers.copy.skillSeparator': ', ',
  'engineers.copy.availabilityLabel': '並行',
  'engineers.copy.notes': '備考',
  'engineers.copy.careerSummary': '経歴サマリ',
  'engineers.searchPanel.residence': '在住',
  'engineers.searchPanel.workStyle': '勤務形態',
  'engineers.searchPanel.onsite': '常駐可',
  'engineers.searchPanel.partialRemote': '週○回まで出社可能',
  'engineers.searchPanel.officeDaysMin': '週{days}回以上出社可能',
  'engineers.searchPanel.fullRemote': 'フルリモート',
  'engineers.searchPanel.register': '＋新規人材登録',
  'engineers.searchPanel.localNote': '検索条件はこのブラウザーに保存されます。',
  'engineers.searchPanel.empty': '保存した条件はありません。',
  'engineers.searchPanel.storageError': '保存した条件を読み書きできませんでした。',
  'engineers.searchPanel.saveError': '名前を入力してください。保存できる条件は50件までです。',
  'engineers.searchPanel.name': '条件名',
  'engineers.searchPanel.collapse': '検索条件を折りたたむ',
  'engineers.searchPanel.expand': '検索条件を開く',
  'engineers.searchPanel.noConditions': '条件は指定されていません。',
  'engineers.list.search.legend': '検索条件',
  'engineers.list.search.q': 'フリーワード（氏名・補足情報）',
  'engineers.list.search.skills': 'スキル',
  'engineers.list.search.skillsHint': '辞書から選択します（Ctrl / Command で複数選択）。',
  'engineers.list.search.skillMode': 'スキルの組み合わせ',
  'engineers.list.search.skillMode.AND': '指定したスキルをすべて持つ',
  'engineers.list.search.skillMode.OR': '指定したスキルのいずれかを持つ',
  'engineers.list.search.yearsMin': '経験年数（この年数以上）',
  'engineers.list.search.priceMin': '単価（下限）',
  'engineers.list.search.priceMax': '単価（上限）',
  'engineers.list.search.availableBy': '稼働可能時期（この日まで）',
  'engineers.list.search.prefecture': '勤務地（都道府県）',
  'engineers.list.search.prefectureAll': 'すべて',
  'engineers.list.search.remote': 'リモート可否',
  'engineers.list.search.remoteAll': 'すべて',
  'engineers.list.search.availability': '稼働状況',
  'engineers.list.search.availabilityAll': 'すべて',
  // 🔴 `F-009 AC-5` / `docs/02` A-03: **既定オフ**。オフのとき何が起きるかを画面に書く
  //    （「フィルタは利用者が明示的にオンにしたときだけ効く」ことが伝わらないと、
  //    出てきた候補を「絞り込みの不具合」と受け取られる）。
  'engineers.list.search.onlyInTime': '開始日に間に合う人だけ',
  'engineers.list.search.onlyCommutable': '通勤可能な人だけ',
  'engineers.list.search.checkboxNote':
    'この 2 つは既定でオフです。オフのときは、稼働可能時期が指定日より後の人材や、勤務地が一致しない人材も一覧に出ます（並びは後ろになります）。',
  'engineers.list.search.submit': '検索',
  'engineers.list.search.clear': '条件をクリア',
  // 🔴 `docs/04` §10.1 `S-005` 絞込 0 件:「効いている条件を列挙して 1 つずつ外せる導線」。
  'engineers.list.filtered.empty.title': '条件に一致する人材はいません。',
  'engineers.list.filtered.empty.lead':
    '効いている条件を 1 つずつ外して、対象を広げられます。すべて外すと、台帳のすべてが表示されます。',
  'engineers.list.filtered.activeTitle': 'いま効いている条件',
  'engineers.list.filtered.remove': 'を外す',
  // 🔴 同上:「絞り込みチェックボックスがオンです」の注意（オンのときだけ）。
  'engineers.list.filtered.checkboxNotice':
    '「開始日に間に合う人だけ」または「通勤可能な人だけ」がオンです。オフにすると、条件から外れる人材も一覧に出ます。',
  'engineers.list.register': '人材を登録',
  // 🔴 `docs/04` §S-005 権限差分「`VIEWER` は『人材を登録』が無い」。導線を消すだけにせず、
  //    誰ができるのかを書く（行き止まりにしない）。
  'engineers.list.readOnlyNote':
    '閲覧のみの権限のため、人材の登録は行えません。担当の営業または管理者にご依頼ください。',
  'engineers.list.column.name': '氏名',
  'engineers.list.column.ownership': '所属区分',
  'engineers.list.column.skills': '主要スキル',
  'engineers.list.column.unitPrice': '単価',
  'engineers.list.column.availableFrom': '稼働可能時期',
  'engineers.list.column.location': '勤務地・リモート',
  'engineers.list.column.residence': '在住',
  'engineers.list.column.workStyle': '希望勤務形態',
  'engineers.list.column.availability': '稼働状況',
  'engineers.list.column.updatedOn': '更新日',
  // 🔴 `docs/04` §10.1 `S-005` 初回空:「人材が未登録」+ 登録 / 取込導線。
  'engineers.list.empty.title': 'まだ人材が登録されていません。',
  'engineers.list.empty.lead':
    '人材を登録すると、この一覧から探せるようになります。スキルシートは、人材を登録したあとに取り込めます。',
  'engineers.list.nextPage': '次のページ',
  'engineers.list.firstPage': '最初のページに戻る',
  // 🔴 `docs/04` §10.1 `S-005` Load:「テーブル骨格 12 行」。画面全体を空にしない。
  'engineers.list.loading': '人材を読み込んでいます…',
  // 🔴 `docs/04` §10.1 `S-005` Err:「検索を実行できませんでした」+ 条件保持の再試行。
  'engineers.list.error.title': '検索を実行できませんでした。',
  'engineers.list.error.lead': '指定した条件はそのまま残しています。もう一度お試しください。',
  'engineers.list.error.retry': 'もう一度試す',

  // --- S-008 スキルシートの取込と版管理（docs/04 §S-008 / `F-011` / docs/05 §6.4 #18 #19）---
  // 🔴 `F-011 AC-1`: **`CLEAN` でない版には共有の導線を出さない。** 文言も「いまは選べない」
  //    ではなく「この版は共有できない」と書く（順番待ちだと読まれると、待てば送れると誤解される）。
  // 🔴 `F-011 AC-2`: 検査中は「検査中」と表示し、操作を出さない。
  // 🔴 `F-011 AC-3`: 感染を検出した版は隔離であり、**どのロールからもダウンロードできない**。
  // 🔴 T3（デスクトップ主体）だが**モバイルで遮断しない**（`CLAUDE.md` §13.3）。
  'skillSheets.title': 'スキルシートの取込と版管理',
  'skillSheets.breadcrumb.home': 'ホーム',
  'skillSheets.breadcrumb.engineers': '人材',
  'skillSheets.breadcrumb.current': 'スキルシート',
  'skillSheets.backToEngineer': '人材の詳細に戻る',

  'skillSheets.upload.section': 'アップロード',
  'skillSheets.upload.fileLabel': 'ファイルを選択',
  'skillSheets.upload.noteLabel': '版のメモ（任意）',
  'skillSheets.upload.submit': 'アップロード',
  'skillSheets.upload.submitting': 'アップロードしています…',
  'skillSheets.upload.done': 'アップロードしました。ウイルス検査が終わるまで共有できません。',
  'skillSheets.upload.formats': '対応形式: xlsx / xls / docx / doc / pdf / png / jpeg（1 ファイル 20 MB まで）',
  // 🔴 `docs/03` `ui-design` 申し送り 8。**受け付けは拒否しない**が、読み取れないことを先に伝える。
  'skillSheets.upload.imageNotice':
    '画像 PDF・画像ファイルは自動読み取りに対応していません。アップロードは可能ですが、内容は手入力になります。',
  // 🔴 アップロード直後は必ず「検査中」である（`F-011 AC-2`）。共有できる時期を約束しない。
  'skillSheets.upload.scanNotice':
    'アップロードした版はウイルス検査を経て「検査済み」になります。検査に合格するまで、共有・ダウンロード・提案への添付はできません。',
  'skillSheets.upload.error': 'アップロードできませんでした。もう一度お試しください。',
  'skillSheets.upload.errorTooLarge': 'ファイルのサイズが上限を超えています。',
  'skillSheets.upload.errorQuota':
    'ストレージの空き容量が不足しているため、アップロードを開始できません。不要な版を削除するか、組織の管理者にお問い合わせください。',
  // 🔴 ブラウザ → ストレージへの直接送信だけが失敗した（CORS のプリフライト拒否・ネットワーク断・
  //    署名の期限切れ）。**「アップロードできませんでした」に畳まない** —— 畳むと、構成の問題が
  //    アプリの不具合に見え、原因に辿り着けない（`docker-compose.yml` の `minio-init` /
  //    docs/05 §14.2「バケットの CORS」）。利用者には再試行と連絡先を示す。
  'skillSheets.upload.errorTransfer':
    'ファイルをストレージへ送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。繰り返し失敗する場合は、この画面の URL を添えて管理者にお問い合わせください。',
  // 🔴 `docs/04` §S-008 権限差分「`VIEWER` はアップロード・ダウンロード・採否の導線が無い」。
  //    導線を消すだけにせず、誰ができるのかを書く（行き止まりにしない）。
  'skillSheets.upload.readOnlyNote':
    'スキルシートのアップロードと版の管理は、この画面では行えません。担当の営業または管理者にご依頼ください。',

  'skillSheets.versions.section': '版の一覧',
  'skillSheets.versions.empty':
    'スキルシートが登録されていません。上のアップロード欄から登録してください。',
  'skillSheets.versions.column.version': '版',
  'skillSheets.versions.column.uploadedAt': 'アップロード日時',
  'skillSheets.versions.column.uploadedBy': 'アップロード者',
  'skillSheets.versions.column.scanStatus': 'スキャン状態',
  'skillSheets.versions.column.extraction': '抽出状態',
  'skillSheets.versions.column.latest': '最新版',
  'skillSheets.versions.column.actions': '操作',
  'skillSheets.versions.versionPrefix': 'v',
  'skillSheets.versions.latestBadge': '最新',
  'skillSheets.versions.notLatest': '—',
  'skillSheets.versions.uploaderUnknown': '—',
  'skillSheets.versions.noteLabel': 'メモ',

  // スキャン状態（`ScanStatus` の 5 値。値の出所は `@ses/domain` の `SCAN_STATUSES`）。
  'skillSheets.scanStatus.SCANNING': '検査中（通常 2 分以内）',
  'skillSheets.scanStatus.CLEAN': '検査済み',
  'skillSheets.scanStatus.INFECTED': '隔離',
  'skillSheets.scanStatus.UNSCANNABLE': '検査不能',
  'skillSheets.scanStatus.FAILED': '検査失敗',

  // 操作欄。🔴 **`CLEAN` 以外の行にはボタンを 1 つも描かない**（`F-011 AC-1`〜`AC-3`）。
  'skillSheets.actions.blocked.SCANNING': '検査中のため、操作は選択できません。',
  'skillSheets.actions.blocked.INFECTED':
    'このファイルは隔離されました。以後どのロールからもダウンロードできません。',
  'skillSheets.actions.blocked.UNSCANNABLE': '検査を完了できなかったため、この版は共有できません。',
  'skillSheets.actions.blocked.FAILED': '検査に失敗したため、この版は共有できません。',
  'skillSheets.actions.setLatest': '最新版にする',
  'skillSheets.actions.setLatestSubmitting': '切り替えています…',
  'skillSheets.actions.delete': '削除',
  'skillSheets.actions.deleteSubmitting': '削除しています…',
  'skillSheets.actions.deleteConfirm':
    'この版を削除します。ファイルの実体も削除され、元に戻せません。よろしいですか？',
  'skillSheets.actions.error': '操作を反映できませんでした。画面を更新して、もう一度お試しください。',
  // 🔴 提案添付・チャット添付は SP-09 / SP-13。**`CLEAN` の行にだけ**出す
  //    （`CLEAN` でない行にこの文言を出すと「そのうち共有できる」と読める）。
  //    ✅ T-05-07 でダウンロードは実装されたので、この文言からは外した。
  'skillSheets.actions.shareComingSoon':
    'この版の提案・チャットへの添付は、後続のリリースでこの画面から行えます。',

  // --- T-05-07 閲覧（#21）とダウンロード（#20）。`F-012` / `BR-28`（記録の欠落 0 件）---
  // 🔴 **「見た」ことと「持ち出した」ことは別の記録である**（`F-012 AC-1`）。ボタンも文言も
  //    分け、どちらの操作をしたのかが利用者にも分かるようにする。
  // 🔴 ラベルは「この版を開く」である（「内容を確認」にしない）—— #21 は**本文を返さない**ので、
  //    中身が読めると受け取られる語を使わない。記録される `skill_sheet.view` の意味とも一致する。
  'skillSheets.actions.preview': 'この版を開く',
  'skillSheets.actions.previewSubmitting': '開いています…',
  'skillSheets.actions.previewClose': '閉じる',
  'skillSheets.actions.download': 'ダウンロード',
  'skillSheets.actions.downloadSubmitting': '準備しています…',
  // 🔴 記録されることを隠さない（`CLAUDE.md` §3.5 の説明責任は、見る側にも伝わっている必要がある）。
  'skillSheets.actions.auditNotice':
    'スキルシートの閲覧とダウンロードは、日時・利用者とあわせて監査ログに記録されます。',
  // 🔴 `VIEWER` にダウンロードの導線を出さない代わりに、**なぜ無いのか**を書く（行き止まりにしない）。
  'skillSheets.actions.downloadReadOnlyNote':
    'この画面ではダウンロードできません（閲覧のみの権限です）。必要な場合は担当の営業または管理者にご依頼ください。',
  'skillSheets.preview.title': '版の情報',
  'skillSheets.preview.contentType': '形式',
  'skillSheets.preview.byteSize': 'サイズ',
  'skillSheets.preview.byteSizeUnit': 'バイト',
  // 🔴 プレビューは**本文を返さない**（docs/05 §6.4 #21）。「中身が見られる」と誤解させない。
  'skillSheets.preview.bodyNotice':
    'この画面には本文を表示しません。内容を読むにはダウンロードしてください。',
  'skillSheets.preview.error': '版の情報を読み込めませんでした。もう一度お試しください。',
  'skillSheets.download.error':
    'ダウンロードを開始できませんでした。画面を更新して、もう一度お試しください。',

  'skillSheets.extraction.section': '抽出結果と採否',
  'skillSheets.extraction.notRun': '未実行',
  // 🔴 `docs/03` `ui-design` 申し送り 8。行ごとに「この形式は読み取れない」と明示する。
  'skillSheets.extraction.unsupported': '自動読み取り非対応',
  'skillSheets.extraction.comingSoon':
    'スキルシートの自動読み取りと、抽出結果の採否・スキル正規化は後続のリリースで利用できるようになります。現時点ではスキルの登録は人材の編集画面から手入力してください。',

  // --- S-009 スキル辞書・別名・新語候補（docs/04 §S-009 / `F-010` / docs/05 §6.4 #23 #24）---
  // 🔴 T3（デスクトップ主体）だが**モバイルで遮断しない**（`CLAUDE.md` §13.3）。
  // 🔴 `F-010 AC-1`: 「採用するまで検索の正規化に使われない」ことを候補の一覧に明示する
  //    （起票したのに効かない、と受け取られないため）。
  // 🔴 `F-010 AC-2`: グローバル辞書が**この組織から編集できない**ことを、
  //    導線を消すだけでなく文言でも示す（`docs/04` §S-009「読み取り専用の表示で示す」）。
  'skillDictionary.breadcrumb.home': 'ホーム',
  'skillDictionary.breadcrumb.current': 'スキル辞書',
  'skillDictionary.title': 'スキル辞書・別名・新語候補',
  // 🔴 `S-007` / `S-008` からの導線の語（docs/04 §S-007 / §S-008「関連画面: → `S-009`」。T-12-21）。
  'skillDictionary.open': 'スキル辞書を開く',

  'skillDictionary.section.candidates': '新語候補（採否待ち）',
  'skillDictionary.candidates.note':
    '辞書に無い表記は新語候補として起票されます。採用して正規化先を決めるまで、この表記は検索の正規化に使われません。',
  // 🔴 `docs/04` §10.1 `S-009`「この状態が正常であることを示す」。
  'skillDictionary.candidates.empty':
    '採否を待っている表記はありません。新しい表記が起票されると、ここに表示されます。',
  'skillDictionary.candidates.column.alias': '表記',
  'skillDictionary.candidates.column.origin': '起票元',
  'skillDictionary.candidates.column.proposedAt': '起票日',
  'skillDictionary.candidates.column.target': '正規化先',
  'skillDictionary.candidates.column.actions': '採否',
  'skillDictionary.candidates.target.placeholder': '正規化先を選ぶ',
  'skillDictionary.candidates.accept': '採用する',
  'skillDictionary.candidates.reject': '採用しない',
  'skillDictionary.candidates.submitting': '反映しています…',
  'skillDictionary.candidates.acceptHint': '採用するには正規化先を選んでください。',
  // 🔴 却下は「候補を閉じる」操作である（`docs/04` §S-009「操作と結果」）。消えることを先に伝える。
  'skillDictionary.candidates.rejectNote':
    '採用しない表記は候補の一覧から外れます。採否の記録は監査ログに残ります。',
  'skillDictionary.candidates.error': '採否を反映できませんでした。もう一度お試しください。',
  // 🔴 `docs/04` §S-009 権限差分「取引先は候補の起票のみ（採否の導線が無い）。`VIEWER` は閲覧のみ」。
  //    導線を消すだけにせず、**誰が決めるのか**を書く（行き止まりにしない）。
  'skillDictionary.candidates.readOnlyNote':
    '採否の操作はこの画面では行えません。新語候補の採否は、自社（発注元）の管理者または営業担当が行います。',
  // 🔴 `docs/04` §S-009 の「出現件数」列に対応する保存先が docs/05 §3.4 に無い（本文の注記参照）。
  //    列を勝手に足さず、いまは出せないことを画面に書く（「保存先も表示元も無いセクションを隠さずに予告する」規律。`S-006` の注記と同じ）。
  'skillDictionary.candidates.occurrenceComingSoon':
    '同じ表記が何件のエンジニアで使われているかの集計は、スキルシートの取込（後続のリリース）と合わせて表示できるようになります。',

  'skillDictionary.section.aliases': '別名の一覧',
  'skillDictionary.aliases.note':
    '採用済みの別名です。検索とマッチングでは、別名は正規化先のスキルとして扱われます。',
  'skillDictionary.aliases.empty': '採用済みの別名はまだありません。',
  'skillDictionary.aliases.column.alias': '別名',
  'skillDictionary.aliases.column.target': '正規化先',
  'skillDictionary.aliases.column.scope': '適用範囲',
  'skillDictionary.aliases.column.decidedAt': '決定日',
  'skillDictionary.scope.TENANT': 'この組織のみ',
  'skillDictionary.scope.GLOBAL': '全社共通（編集不可）',

  'skillDictionary.origin.HUMAN': '手入力',
  // 🔴 `docs/04` §9 の「常時 1 行」。Phase 2 の `skill-normalizer` が起票した候補の由来。
  'skillDictionary.origin.AI': 'AI が提案した正規化先',

  'skillDictionary.section.dictionary': 'グローバル辞書（参照のみ）',
  'skillDictionary.dictionary.readOnlyNote':
    'グローバル辞書は全社共通のマスタです。この組織から追加・変更・削除はできません。組織固有の表記は、新語候補を採用して別名として追加してください。',
  'skillDictionary.dictionary.search.label': 'スキル名で検索',
  'skillDictionary.dictionary.search.submit': '検索',
  'skillDictionary.dictionary.search.submitting': '検索しています…',
  'skillDictionary.dictionary.column.name': 'スキル',
  'skillDictionary.dictionary.column.category': '分類',
  'skillDictionary.dictionary.empty': '条件に一致するスキルはありません。',
  'skillDictionary.dictionary.error': 'スキル辞書を取得できませんでした。もう一度お試しください。',

  'skillDictionary.value.none': '—',

  // --- S-012 案件の登録・編集（docs/04 §S-012 / `F-013` / `F-010` / docs/05 §6.4 #26。T-06-01）---
  // 🔴 `F-013 AC-1`: **必須要件と尚可要件は別区分**である。文言でも 2 ブロックを明確に分け、
  //    「必須」が足切りに、「尚可」が加点に使われることを利用者に説明する（区分の意味が
  //    伝わらないと、営業は全部を必須に入れて候補が 0 件になる）。
  // 🔴 `F-013 AC-2`: **商流情報ブロックには「公開範囲の相手には表示されません」を常時添える**
  //    （`docs/04` §S-012 主要コンポーネント）。入力欄の隣に書く（設定画面の奥に隠さない）。
  'projects.breadcrumb.home': 'ホーム',
  'projects.breadcrumb.list': '案件',
  'projects.breadcrumb.new': '新規登録',
  'projects.breadcrumb.edit': '編集',
  'projects.new.title': '案件の登録',
  'projects.edit.title': '案件の編集',

  'projects.section.basic': '基本',
  'projects.section.must': '必須要件',
  'projects.section.nice': '尚可要件',
  'projects.section.conditions': '条件',
  'projects.section.commerce': '商流情報（内部用）',
  'projects.section.publicSummary': '外部公開用の記載',

  'projects.name.label': '案件名',
  'projects.headcount.label': '募集人数',
  'projects.headcount.unit': '名',
  'projects.startDate.label': '稼働開始日',
  'projects.status.label': '案件の状態',
  'projects.status.OPEN': '募集中',
  // ✅✅ 🔴 **2026-10-16（[Issue #98](https://github.com/Festal-KM/SES-Platform/issues/98) の回答
  //    「募集中と終了の二つだけでよい」）: `終了` を足し、`充足` / `後任募集` は使わなくなった。**
  'projects.status.CLOSED': '終了',
  // 🔴 **キーは消していない**（`U-22` の凍結。値も残す）—— 旧データの表示に要るわけではないが
  //    （migration で移送済み）、**監査ログの過去の記録に綴りが残る**ため、語を引ける状態にしておく。
  //    `PROJECT_STATUS_MESSAGE_KEYS` はもう参照しない。
  'projects.status.FILLED': '充足',
  'projects.status.SUCCESSOR_WANTED': '後任募集',
  // ✅ 2026-10-16: `後任募集` が無くなったので、説明も 2 値のものに差し替えた（キーは同じ）。
  'projects.status.note':
    '募集を続けているあいだは「募集中」、募集を終えたら「終了」にします。',

  // --- 要件エディタ（必須 / 尚可で同じ部品を使い、見出しと説明だけを変える）---
  'projects.requirements.must.note':
    '必須要件は候補の足切りに使われます。ここに入れた条件を満たさない候補は、マッチングの対象から外れます。',
  'projects.requirements.nice.note':
    '尚可要件は足切りには使われず、候補の評価にだけ使われます。「できれば欲しい」条件はこちらに入れてください。',
  // 🔴 `docs/04` §10.1 `S-012`「必須要件 0 件で保存しようとすると警告だが保存は許す」。
  //    止めずに、何が起きるかだけを伝える（後から埋める運用があるため）。
  'projects.requirements.must.empty':
    '必須要件がありません。このままでも保存できますが、候補の足切りが効きません。',
  'projects.requirements.nice.empty': '尚可要件は登録されていません。',
  'projects.requirements.skill.label': 'スキル（辞書から選ぶ）',
  'projects.requirements.skill.search': 'スキル辞書から検索',
  'projects.requirements.years.label': '必要な経験年数',
  'projects.requirements.freeText.label': 'その他の条件（自由記述）',
  'projects.requirements.add': 'この要件を追加',
  'projects.requirements.remove': '削除',
  'projects.requirements.column.requirement': '要件',
  'projects.requirements.column.years': '必要年数',
  'projects.requirements.column.actions': '操作',
  'projects.requirements.years.unit': '年',
  // 🔴 空行（スキルも自由記述も無い要件）は保存できない。理由を先に書く。
  'projects.requirements.error.empty':
    'スキルか自由記述のどちらかを入力してください。どちらも空の要件は登録できません。',
  // 🔴 同じスキルを必須と尚可の両方に置けない（区分の意味が壊れるため）。
  'projects.requirements.error.duplicate':
    'このスキルはすでに要件に含まれています。同じスキルを必須と尚可の両方に置くことはできません。',

  'projects.unitPrice.label': '単価レンジ（月額・外部公開用）',
  'projects.unitPrice.min': '下限',
  'projects.unitPrice.max': '上限',
  'projects.unitPrice.unit': '円',
  'projects.prefecture.label': '勤務地（都道府県）',
  'projects.remoteMode.label': 'リモート可否',
  'projects.remoteMode.FULL_REMOTE': 'フルリモート可',
  'projects.remoteMode.PARTIAL_REMOTE': '一部リモート可',
  'projects.remoteMode.ONSITE_ONLY': '常駐のみ',
  'projects.value.unset': '指定しない',

  // 🔴 `F-013 AC-2` / `docs/04` §S-012: 商流情報ブロックに常時添える 1 行。
  'projects.commerce.notice':
    'この情報は公開範囲の相手には表示されません。案件を公開しても、エンド企業名と自社単価は取引先の画面・通知・エクスポートのいずれにも出ません。',
  'projects.endClientName.label': 'エンド企業名',
  'projects.internalUnitPrice.label': '自社単価（月額）',

  // 🔴 `docs/04` §S-012: 外部公開用の記載には「商流層の観点」を注意書きで示す（合否は判定しない）。
  'projects.publicSummary.label': '外部公開用の記載',
  'projects.publicSummary.note':
    '取引先に公開されるのはこの欄の内容です。エンド企業名・自社単価・他社名を書かないでください。公開時の検査（品質ゲート）で見つかった場合、公開できません。',

  'projects.save': '保存',
  'projects.saving': '保存しています…',
  'projects.saved': '保存しました。',
  // 🔴 `docs/04` §10.1 `S-012`「保存失敗は入力値保持で再試行」。何が起きていないかを書く。
  'projects.error.save': '保存できませんでした。入力内容はそのまま残しています。もう一度お試しください。',
  'projects.cancel': 'キャンセル',
  // 🔴 `docs/04` §10.1 `S-012`「離脱確認あり」。
  'projects.leaveConfirm': '入力内容が保存されていません。このページを離れますか？',
  // 🔴 `docs/04` §S-012「操作と結果」: **保存だけでは公開されない**（`F-014 AC-2`）。
  //    ✅ T-06-06 で `S-013` が入ったため、事実に加えて**行き先**を書く（編集時のみ導線を出す。
  //    新規登録では案件がまだ存在せず `S-013` に ID を渡せないため、保存後の `S-011` から辿る）。
  'projects.visibility.notice':
    '保存しただけでは、この案件はどの取引先にも公開されません。公開先は「公開範囲を設定」で 1 社ずつ指定します。',
  'projects.visibility.settings': '公開範囲を設定',

  // --- 🔴 T-12-10 `S-012` の事前表示（`docs/04` 改訂 14 §S-012 / `F-014 AC-6` / `UC-26` 手順 2）---
  // 🔴 **3 欄に「この欄は公開先が読む」印を添える。** 既存の商流情報ブロックの注記
  //    （`projects.commerce.notice`）と**同じ位置・同じ体裁で、向きだけが逆**である ——
  //    2 つを 1 画面に並べることで「外に出る欄 / 出ない欄」が入力中に読める。
  'projects.publicField.notice': 'この欄は公開先の取引先が読みます。',
  // 🔴 **公開中の案件を編集しているときだけ**出す（未公開・新規登録では出さない ——
  //    「何も起きない警告」に慣れさせない）。**編集開始時から常時**であり、押した後ではない。
  'projects.recheckNotice.publishedToPrefix': 'この案件は ',
  'projects.recheckNotice.publishedToSuffix': ' 社に公開中です。',
  'projects.recheckNotice.willRun':
    '案件名 / 業務概要 / 勤務地の詳細 / 公開メモ / 要件の自由記述 のいずれかを変更して保存すると、保存後に再検査が実行されます。検査で問題が見つかると、この案件の公開は解除され、取引先の画面から見えなくなります。',
  // 🔴 **走らない条件も同じ帯に書く。** 書かないと「保存のたびに公開が消えるかもしれない」と
  //    読まれて編集が避けられ、台帳が更新されなくなる（`docs/01` 章 1.1-1 の再発）。
  'projects.recheckNotice.willNotRun':
    '上記 3 欄以外の変更（募集人数・開始日・状態・商流情報・条件）と、同じ内容での再保存では再検査は実行されません。公開先の追加・削除も契機になりません（追加した公開先に対する検査は「公開範囲を設定」の公開の実行が行います）。',
  // 🔴 保存の完了表示。**保存の成否と再検査の結果を 1 つの表示に混ぜない**（保存は同期で
  //    成功しており、再検査はこれからである。混ぜると「保存できなかった」と誤読される）。
  'projects.saved.recheckQueued': '保存しました。公開中の内容を再検査しています。',
  // 🔴 境界外（他テナント）と不存在（削除済み）を区別しない 1 文（docs/05 §4.8）。
  'projects.notFound': 'この案件の情報は見つかりませんでした。',

  // --- S-011 案件詳細（docs/04 §S-011 / `F-013` / `F-014` / docs/05 §6.4 #27。T-06-02）---
  // 🔴 `F-013 AC-2`: **取引先の画面にエンド企業名・自社単価が出ない。** 担保は文言ではなく
  //    応答の型（`PartnerProjectDetailView`）と `select` であり、ここにあるのは
  //    「取引先には何が見えているのか」を取引先自身に説明するための文言である。
  // 🔴 `F-014 AC-4` / `BR-07`: **公開先の社数・社名を指す文言を 1 つも置かない**
  //    （「他 N 社にも公開されています」に相当する語彙を作らない）。
  'projects.detail.title': '案件詳細',
  'projects.detail.valueNone': '—',
  'projects.detail.unitPrice.orMore': '円以上',
  'projects.detail.unitPrice.orLess': '円以下',
  'projects.detail.section.headline': '見出し',
  'projects.detail.section.requirements': '要件',
  'projects.detail.section.conditions': '条件',
  'projects.detail.section.commerce': '商流情報（内部用）',
  'projects.detail.section.publicSummary': '外部公開用の記載',
  'projects.detail.section.visibility': '公開範囲',
  'projects.detail.section.proposals': 'この案件への提案',
  // 🔴 `docs/04` §S-011「セクション 5 の見出しに母集団を添える」（取引先側）。
  'projects.detail.section.ownProposals': '提案（御社が作成した提案）',
  'projects.detail.edit': '編集',
  // 🔴 `BR-27` / `F-013 AC-3`: 閲覧が記録されることを本人に伝える（`S-006` と同じ規律）。
  'projects.detail.viewRecorded': 'この案件の閲覧は監査ログに記録されます。',
  // 🔴 `docs/04` §S-011「公開範囲未設定（ホスト）→ 警告として要件の上に置く」（`F-014 AC-2`）。
  'projects.detail.visibility.empty':
    'この案件はまだどの取引先にも公開されていません。公開範囲を設定するまで、取引先の一覧・検索・通知のいずれにも現れません。',
  'projects.detail.visibility.column.partner': '取引先',
  'projects.detail.visibility.column.publishedOn': '公開日',
  // ⚠️ `docs/04` §S-011 の公開先テーブルは「提案数」列を持つが、`Proposal` は後続のリリース。
  'projects.detail.visibility.proposalCountComingSoon':
    '公開先ごとの提案数は、提案機能とあわせて後続のリリースで表示されます。',
  // ✅ T-06-06: `S-013` が入ったので導線のラベルにした（それまでは「後続のリリース」の告知）。
  'projects.detail.visibility.settings': '公開範囲を設定',
  // 🔴 `docs/04` §S-011 取引先セクション 4「公開されている旨の説明」。
  'projects.detail.partner.published':
    'この案件は御社に公開されています。表示されているのは、公開範囲の相手に向けて用意された内容だけです。',
  // 🔴 `docs/04` §10.1 `S-011`: 取引先が公開解除された案件を開いた場合。**汎用の 404 ページに
  //    しない**（存在は既に知っているため、「見つかりません」は不正確である）。
  'projects.detail.notShared':
    'この案件は現在御社に公開されていません。公開範囲が変更された可能性があります。ご不明な点は担当者にお問い合わせください。',
  // 🔴 `docs/04` §10.1 `S-011`「提案 0 件 → ホスト / 取引先で別文言」。
  'projects.detail.proposals.emptyHost': 'まだ提案はありません。',
  'projects.detail.proposals.emptyPartner': '御社からの提案はまだありません。',
  'projects.detail.proposals.comingSoon': '提案の一覧は後続のリリースで表示されます。',
  // ✅ T-08-05: `S-016` へ接続した（それまでは `projects.detail.candidates.comingSoon` の注記だった）。
  'projects.detail.candidates.open': '候補を探す',
  'projects.aiCandidates.open': 'AIリサーチ',
  'projects.aiCandidates.openList': '候補一覧を開く',
  'projects.aiCandidates.title': 'AIリサーチ',
  'projects.aiCandidates.close': '閉じる',
  'projects.aiCandidates.prompt': '重視するスキルを入力',
  'projects.aiCandidates.send': '探す',
  'projects.aiCandidates.loading': '候補を探しています',
  'projects.aiCandidates.empty': '該当する候補が見つかりませんでした',
  'projects.aiCandidates.error': '候補を取得できませんでした。時間をおいて再度お試しください。',
  'projects.aiCandidates.shared': '共有候補',
  'projects.aiCandidates.hint': '案件と人材のスキルを比較します。追加条件には登録済みのスキル名を入力してください。',

  // --- 🔴 T-12-10 公開の状態（`docs/04` 改訂 14 §S-011 の 4 値 / `F-014 AC-6`〜`AC-13` / `UC-26`）---
  // 🔴 **4 値はどれも別の語である**（`CLAUDE.md` §4.2「失敗と保留を混同しない」）。
  //    自動解除は「公開が落ちている（今すぐ直す）」、保留は「公開が続いている（待つ）」であり、
  //    利用者が取るべき行動が逆になる。**保留に「問題が見つかりました」に相当する語を 1 つも使わない。**
  // 🔴 **取引先には帯そのものを描かない**（`AC-10`）。ここにあるのはホスト向けの語だけである。
  // 🔴 **指摘の本文（どの語が引っかかったか）をここに置かない** —— 商流層の指摘はエンド企業名
  //    そのものであり、案件詳細に常時表示される経路を作らない（読む場所は `S-013` セクション 4）。
  'projects.detail.publishState.autoRevoked.title':
    '検査で問題が見つかったため、この案件の公開を解除しました。',
  'projects.detail.publishState.autoRevoked.fields': '原因の欄',
  // 🔴 欄名は `S-012` の入力欄のラベルと同じ語を使う（別の語にすると直す場所に辿り着けない）。
  'projects.detail.publishState.field.name': '案件名',
  'projects.detail.publishState.field.publicSummary': '外部公開用の記載',
  'projects.detail.publishState.field.requirementFreeText': '要件の自由記述',
  // 🔴 判定不能（LLM の失敗・タイムアウト・スキーマ違反）。**欄名を推測して並べない**（A-26 の既定①）。
  'projects.detail.publishState.autoRevoked.inconclusive':
    '検査を完了できなかったため、この案件の公開を解除しました。',
  'projects.detail.publishState.autoRevoked.hiddenFromPrefix': '公開先だった ',
  'projects.detail.publishState.autoRevoked.hiddenFromSuffix':
    ' 社の画面から、この案件は見えなくなっています。',
  // 🔴 「どうすれば戻るか」を書く（書かないと迂回路を探す動機になる）。**再公開の近道は無い。**
  'projects.detail.publishState.autoRevoked.recovery':
    '再び公開するには、指摘された欄を直して再検査に通す必要があります。案件を編集して該当の欄を直し、公開範囲の設定から公開し直してください。',
  'projects.detail.publishState.autoRevoked.findings': '指摘を見る',
  'projects.detail.publishState.autoRevoked.fix': '該当の欄を直す',
  // 🔴 `VIEWER` には 2 導線を出さず、理由テキストを置く（`docs/04` §S-011 権限差分 / §7.6）。
  'projects.detail.publishState.autoRevoked.readOnly':
    '案件の編集と公開範囲の変更は、閲覧のみの権限では行えません。',
  // 🔴 再検査の実行中（公開は維持されている）。**「公開を解除しました」と先回りして描かない。**
  'projects.detail.publishState.recheckRunning': '公開中の内容を再検査しています。',
  'projects.detail.publishState.recheckRunning.note':
    'このページを離れても検査は続きます。結果はこの画面の公開の状態で確認できます。検査に通れば公開はそのまま維持されます。',
  // 🔴 保留（AI の日次上限）。**公開は落ちていない**（`AC-12`）。「問題が見つかった」と書かない。
  'projects.detail.publishState.held.title': '公開は維持されています。',
  'projects.detail.publishState.held.lead':
    'AI が上限に達しているため、編集した内容の再検査をまだ実行できていません。上限のリセット後に自動で再検査されます。',
  'projects.detail.publishState.held.resetAt': '再開の見込み',
  'projects.detail.publishState.held.limitRaise': '上限の引き上げは運営者が行います。',

  // --- S-010 案件一覧・検索（docs/04 §S-010 / `F-015` / docs/05 §6.4 #25。T-06-03）---
  // 🔴 `F-015 AC-1` / `docs/04` §3.2 項目 2: **母集団が違うことを画面上で明示する。**
  //    ホストは「自社案件」、取引先は「御社に公開された案件」であり、件数も母集団も別物である。
  // 🔴 `F-014 AC-4` / `BR-07`: 取引先向けの文言に**他社の存在を示す語を 1 つも置かない**
  //    （「他 N 社にも公開されています」「全 N 件中」に相当する語彙を作らない）。
  // 🔴 `F-009 AC-2` と同じ Phase 1 の規律: **スコア・順位・重みの語を使わない。**
  // ✅ 2026-10-16: 人間の明示指示「タイトルの『案件一覧』は『自社案件管理』にして」。
  //    🔴 サイドバーの項目名（`shell.nav.host.projects`）と同じ語になった。
  'projects.list.title': '自社案件管理',
  // ⚠️ T-22-09: 同上（入口は `SummaryStrip` の `案件` の値）。🔴 キーは消さない（`U-22`）。
  'projects.list.open': '案件一覧を開く',
  // --- ✅ SP-22 段④: 帯の説明 1 行（`docs/04` §3.1 のレイアウト図「説明 1 行」）---
  // 🔴 **母集団が違うので 2 本持つ**（`F-015 AC-1` / §3.2 項目 2）。取引先向けの文には
  //    ホスト側の件数・他社の存在を示す語を 1 つも置かない（`F-014 AC-4` / `BR-07`）。
  'projects.list.description.host':
    '自社の案件を探し、要件と公開範囲の設定状況を確かめます。行の「内容を見る」を押すと、右側に要点が出ます。',
  'projects.list.description.partner':
    '御社に公開された案件を探します。行の「内容を見る」を押すと、右側に要点が出ます。',
  'projects.list.population.host': '自社案件',
  'projects.list.population.partner': '御社に公開された案件',
  'projects.list.population.unit': '件',
  // 🔴 取引先にだけ出す「見える範囲の説明」（`docs/04` §3.2 / `F-006 AC-2` と同じ規律）。
  'projects.list.partnerScopeNotice':
    'この一覧には、御社に公開された案件のみが表示されます。',
  // 🔴 `docs/04` §S-010 状態バッジ:「後任募集は既定の並びで上位に置く」（`F-045` の還流）。
  //    並び順は常時 1 行で説明する（`F-015 AC-3` の決定性を利用者にも見えるようにする）。
  'projects.list.orderNote':
    '後任募集 → 募集中 → 充足 の順に、同じ状態のなかでは更新日の新しい順に表示しています。',
  // ⚠️ `docs/04` §S-010 の検索条件のうち、本リリースで効かないもの（docs/05 §6.4「#25 の
  //    実装の決着」）。**押しても効かない入力欄を描くより、いま何ができないのかを書く。**
  // ✅ 2026-10-15: **単価レンジを外した**（実装したため。`#25` に `priceMin` / `priceMax` が入った）。
  //    🔴 **キーは動かしていない**（`U-22` の凍結。値だけを変えた）。
  // ✅ **2026-10-16: 「リモート可否」を外した**（稼働形態の絞り込みを実装したため）。
  //    🔴 **できないことだけを書く**（できるようになったものを残すと、画面が嘘をつく）。
  'projects.list.searchComingSoon':
    'スキル要件での絞り込みは、後続のリリースで行えます。',
  // ✅ 2026-10-16: 人間の明示指示「『案件を登録』ボタンは『新規案件登録』にして」。
  'projects.list.register': '新規案件登録',
  'projects.list.readOnlyNote': '案件の登録は、閲覧のみの権限では行えません。',
  'projects.list.column.name': '案件名',
  'projects.list.column.status': 'ステータス',
  'projects.list.panel.status.changeToOpen': 'ステータスを募集中に変更',
  'projects.list.panel.status.changeToClosed': 'ステータスを終了に変更',
  'projects.list.panel.status.saved': '変更しました',
  'projects.list.panel.status.failed': '変更できませんでした。もう一度お試しください。',
  'projects.list.panel.copy.action': 'サマリをコピー',
  'projects.list.panel.copy.copied': 'コピーしました',
  'projects.list.panel.copy.failed': 'コピーできませんでした。本文を選択してコピーしてください。',
  'projects.list.column.mustRequirements': '必須要件の要約',
  'projects.list.column.unitPrice': '単価レンジ',
  'projects.list.column.purchaseUnitPrice': '想定仕入単価',
  'projects.list.columnToggle.hide.purchaseUnitPrice': '想定仕入単価を隠す',
  'projects.list.columnToggle.show.purchaseUnitPrice': '想定仕入単価を表示',
  'projects.basic.endClientName': 'エンドクライアント',
  'projects.basic.upperCompanyName': '上位会社',
  'projects.basic.category': 'カテゴリ',
  'projects.basic.businessOverview': '業務概要',
  'projects.basic.remoteMode': '稼働形態',
  'projects.basic.unitPrice': '卸単価',
  'projects.basic.purchaseUnitPrice': '想定仕入単価',
  'projects.basic.location': '勤務地/最寄駅',
  'projects.basic.startDate': '開始時期',
  'projects.basic.endDate': '終了時期',
  'projects.basic.headcount': '募集人数',
  'projects.basic.distributionLimit': '商流制限',
  'projects.basic.publicMemo': '公開メモ',
  'projects.basic.remarks': '備考',
  'projects.basic.assignee': '担当者',
  'projects.basic.updatedOn': '更新日',
  'projects.basic.legacyPriceRange': '卸単価の補足（従来のレンジ）',
  'projects.basic.remarksNote': '内部用の備考です。単価の幅や交渉条件の補足を記載してください。',
  'projects.list.column.wholesaleUnitPrice': '卸単価',
  'projects.list.column.startDate': '開始日',
  // ✅ **2026-10-15: `勤務地・リモート` → 2 列に分けた**（[Issue #101](https://github.com/Festal-KM/SES-Platform/issues/101)
  //    の回答 C「値の表記を短くする（勤務地と稼働形態を分けて `埼玉` + Badge）」）。
  //    🔴 **キーは動かしていない**（`U-22` の凍結。値だけを短くし、列を 1 つ足した）。
  'projects.list.column.location': '勤務地',
  'projects.list.column.remoteMode': '稼働形態',
  'projects.list.column.headcount': '募集人数',
  'projects.list.column.updatedOn': '更新日',
  // 🔴 ホストのみの 9 列目（`docs/04` §S-010「🔴 取引先にはこの列を出さない」）。
  'projects.list.column.visibility': '公開先の設定状況',
  // --- ✅ SP-22 段④: 副カラム（案件の要点パネル）---
  // 🔴 操作列の語。`docs/04` §7.8 の統一語（「一覧の行の中身を確かめる操作」= `内容を見る`）に
  //    従う。**`詳細` を使わない** —— `詳細` は画面（`S-011`）を指す語であり、要点パネルは
  //    判断材料の全量ではない（同節の 🔴）。
  'projects.list.column.action': '操作',
  'projects.list.panel.open': '内容を見る',
  // ✅✅ **2026-10-16（人間の明示指示「右側の案件の要点は案件サマリに文言を変更して」）。**
  //    🔴 **キーは動かしていない**（`U-22` の凍結。値だけを変えた）。
  //    ⚠️ **上の 🔴「`詳細` を使わない」はこの 2 行には効かない** —— 語を決めたのは人間であり、
  //       §7.8 の統一語より人間の明示指示が優先する（`CLAUDE.md` §8.6）。
  'projects.list.panel.title': '案件サマリ',
  // 🔴 **「内容を見る」を書かない** —— 操作列はこの日に消えており（人間の明示指示
  //    「操作列もいらない。列をクリックしたら右側エリアに表示されるようにする」）、
  //    **画面に無い操作を案内すると嘘になる**。
  'projects.list.panel.empty': '行をクリックすると、ここに案件サマリが出ます。',
  // ✅✅ **2026-10-16（人間の明示指示「案件サマリのボタンは、詳細を開くだけでよい」）。**
  //    🔴 **語も `詳細を開く` にする**（指示の語そのもの）。`編集する` /
  //       `この案件に合う人材を探す` は**画面から外した**（キーは凍結なので残す）。
  'projects.list.panel.detail': '詳細を開く',
  // ⚠️ 以下 2 つは**もう描いていない**（`U-22` の凍結によりキーは消せない）。
  //    行き先は `S-011`（詳細）からそのまま辿れる。
  'projects.list.panel.edit': '編集する',
  'projects.list.panel.candidates': 'この案件に合う人材を探す',
  // ============================================================================
  // ✅✅ 2026-10-16（人間の明示指示「タイル内にタブを設置して、基本情報とコピペ用サマリ」）
  // ============================================================================
  // 🔴 **語は指示そのものである。**
  'projects.list.panel.tab.basic': '基本情報',
  'projects.list.panel.tab.copy': 'コピペ用サマリ',
  // 🔴 **「そのまま貼れる」ことを書く**（人間の指示「LINE やメールとかにそのままコピペできる
  //    形式のテキストにする」）。何に使う面なのかが語だけでは分からない。
  'projects.list.panel.copy.hint': 'LINE やメールにそのまま貼り付けられる形式です。',
  // 🔴 **できないことを黙って隠さない**（`projects.list.searchComingSoon` と同じ規律）。
  //    人間の指示は「案件登録時に生成され、情報がアップデート都度生成される。人が書き換えて
  //    保存も可能」である。**保存できる列がまだ無い**ので、いまは案件の情報から毎回組んでいる。
  'projects.list.panel.copy.generatedNote':
    'いまは案件の情報から自動で組んでいます。書き換えて保存できるようにする作業は後続です。',
  // 🔴 **コピペ用サマリの組み立ての部品**（`lib/projects/copy-summary.ts`）。
  //    記号も語であり、画面・モジュールにベタ書きしない（`CLAUDE.md` §3.5）。
  'projects.search.expressionSeparator': '：',
  'projects.search.keywordTotalLimit': '詳細検索の条件が長すぎます。キーワードを減らしてください。',
  'projects.search.keywordLimit': 'キーワードは1グループ10個、1個200文字以内で入力してください。',
  'projects.search.addKeyword': 'キーワードを追加',
  'projects.search.removeKeyword': 'キーワードを解除',
  'projects.search.groupMode': 'グループ内',
  'projects.search.modeOR': 'いずれかに一致（OR）',
  'projects.search.modeAND': 'すべてに一致（AND）',
  'projects.search.addKeywordHint': 'Enterで追加',
  'projects.list.pagination.range': '{total}件中 {from}–{to}件を表示',
  'projects.list.pagination.size': '1ページの表示件数',
  'projects.list.pagination.sizeValue': '{count}件',
  'projects.list.pagination.nav': '案件一覧のページ切り替え',
  'projects.list.pagination.first': '最初のページへ',
  'projects.list.pagination.previous': '前のページへ',
  'projects.list.pagination.last': '最後のページへ',
  'projects.list.pagination.page': 'ページ',
  'projects.list.pagination.ellipsis': '…',
  'projects.list.pagination.loading': '案件一覧を読み込み中…',
  'projects.list.pagination.failed': 'ページを切り替えられませんでした。もう一度お試しください。',
  'projects.search.keywordGuide': 'キーワードを入力して Enter または［追加］で登録。グループ内は OR / AND を選択、グループ同士は AND で結合されます。',
  'projects.search.firstKeyword': '最初のキーワードを追加',
  'projects.search.keywordInput': 'キーワードを入力',
  'projects.search.conditionPreview': '検索条件のイメージ',
  'projects.search.noKeywords': 'キーワード未設定',
  'projects.search.openParenthesis': '(',
  'projects.search.closeParenthesis': ')',
  'projects.search.expression': '検索式',
  'projects.search.groupCountSuffix': 'グループ',
  'projects.search.or': 'OR',
  'projects.search.advancedLead': 'キーワードをグループ化して、AND/OR条件で検索できます。',
  'projects.search.advancedHint': 'グループ内はAND/ORを選択。グループ同士はANDで結合します。',
  'projects.search.advancedTargets': '検索対象：案件名・業務概要・スキル・公開メモ（部分一致）。自社ユーザーは内部備考も対象。',
  'projects.search.skillTarget': '必須・尚可スキルを対象',
  'projects.search.addTerm': '追加',
  'projects.search.remove': '削除',
  'projects.search.title': '案件検索',
  'projects.search.band.FULL': '1.0人月',
  'projects.search.band.HALF_TO_FULL': '0.5～1.0人月',
  'projects.search.band.UNDER_HALF': '0.5人月未満',
  'projects.search.all': 'すべて',
  'projects.search.phaseShort.PLANNING': '企画',
  'projects.search.phaseShort.REQUIREMENTS': '要件定義',
  'projects.search.phaseShort.BASIC_DESIGN': '基本設計',
  'projects.search.phaseShort.DETAIL_DESIGN': '詳細設計',
  'projects.search.phaseShort.INTEGRATION_TEST': '結合テスト',
  'projects.search.phaseShort.SYSTEM_TEST': 'システムテスト',
  'projects.search.phaseShort.OPERATIONS': '運用/保守',
  'projects.search.multiOR': '複数選択・OR検索',
  'projects.search.submit': 'この条件で検索',
  'projects.search.clearAll': 'すべての条件をクリア',
  'projects.search.saved': '保存した条件',
  'projects.search.save': '条件を保存',
  'projects.search.group': 'グループ',
  'projects.search.legacyUtilization': '以前の稼働率の範囲を適用中',
  'projects.search.cancel': 'キャンセル',
  'projects.search.cancelHint': '編集中の変更を取り消す',
  'projects.search.examples': '検索例',
  'projects.search.basic': '基本検索',
  'projects.search.advanced': '詳細検索',
  'projects.search.phase': '開発フェーズ',
  'projects.search.phasePlaceholder': '開発フェーズを選択',
  'projects.search.categoryPlaceholder': 'カテゴリを選択',
  'projects.search.method': '開発方式',
  'projects.search.utilizationPercent': '稼働率（%）',
  'projects.search.utilization': '稼働率',
  'projects.search.utilizationMin': '稼働率の下限',
  'projects.search.utilizationMax': '稼働率の上限',
  'projects.search.groups': 'キーワード条件',
  'projects.search.addGroup': 'キーワードグループを追加',
  'projects.search.removeGroup': 'この条件を削除',
  'projects.search.any': '指定なし',
  'projects.search.keywordPlaceholder': 'Java | Springboot',
  'projects.search.hint': '同じ行のキーワードは | で区切るとOR検索、行を追加するとAND検索になります。案件名・業務概要・スキル・公開メモを部分一致で検索します。自社ユーザーは内部備考も対象です。',
  'projects.search.keywordGroup': 'キーワード',
  'projects.search.and': 'AND',
  'projects.search.method.WATERFALL': 'ウォーターフォール',
  'projects.search.method.AGILE': 'アジャイル',
  'projects.search.phase.PLANNING': '企画',
  'projects.search.phase.REQUIREMENTS': '要件定義',
  'projects.search.phase.BASIC_DESIGN': '基本設計／外部設計',
  'projects.search.phase.DETAIL_DESIGN': '詳細設計／内部設計／プログラム設計',
  'projects.search.phase.INTEGRATION_TEST': 'IT／結合テスト',
  'projects.search.phase.SYSTEM_TEST': 'ST／システムテスト',
  'projects.search.phase.OPERATIONS': '運用/保守',
  'projects.copy.project': '案件',
  'projects.copy.content': '内容',
  'projects.copy.skills': 'スキル',
  'projects.copy.required': '[必須]',
  'projects.copy.preferred': '[尚可]',
  'projects.copy.period': '期間',
  'projects.copy.place': '場所',
  'projects.copy.recruitment': '募集',
  'projects.copy.distribution': '商流',
  'projects.copy.notes': '備考',
  'projects.copy.bullet': '・',
  'projects.copy.periodSeparator': '～',
  'projects.copy.parenthesisOpen': '（',
  'projects.copy.parenthesisClose': '）',
  'projects.list.panel.copy.labelOpen': '【',
  'projects.list.panel.copy.labelClose': '】',
  // 🔴 一覧の行は必須要件を上位 3 件しか持たない。**超過を黙って落とさない**
  //    （`copy-summary.ts` の 🔴）。`+2` の記号は文章の中では読めないので語に組み直す。
  'projects.list.panel.copy.moreOpen': '（ほか ',
  'projects.list.panel.copy.moreClose': ' 件）',
  // 🔴 語は「貼られた先で読む人」に向けたものである（一覧の列見出しより具体的に書く
  //    —— `必須要件の要約` は社内の列名であって、送られた相手には通じない）。
  'projects.list.panel.copy.label.name': '案件名',
  'projects.list.panel.copy.label.status': 'ステータス',
  'projects.list.panel.copy.label.mustRequirements': '必須要件',
  'projects.list.panel.copy.label.unitPrice': '単価',
  'projects.list.panel.copy.label.startDate': '開始時期',
  'projects.list.panel.copy.label.location': '勤務地',
  'projects.list.panel.copy.label.remoteMode': '稼働形態',
  'projects.list.panel.copy.label.headcount': '募集人数',
  // --- 🔴 列表示切替（`T-22-06`。`docs/04` §7.1「既定 8 列 + 操作列。9 列目以降は列表示切替に格納する」）---
  // 🔴 **項目の語は「いまの状態に対する操作」で書く** —— メニューの項目はチェックの印を持たない
  //    （§5-13）ため、`公開先の設定状況` とだけ書くと開いても表示中か非表示中か分からない。
  'projects.list.columnToggle.trigger': '表示する列',
  // ✅ 2026-10-15: 既定で格納する 2 列（人間の決定）。🔴 **1 クリックで戻せる**。
  'projects.list.columnToggle.hide.mustRequirements': '「必須要件の要約」の列を隠す',
  'projects.list.columnToggle.show.mustRequirements': '「必須要件の要約」の列を表示する',
  'projects.list.columnToggle.hide.visibility': '「公開先の設定状況」の列を隠す',
  'projects.list.columnToggle.show.visibility': '「公開先の設定状況」の列を表示する',
  // 🔴 0 件は「0 社に公開中」ではなく**状態の語**で出す（`F-014 AC-2` の既定に気づかせる）。
  'projects.list.visibility.unset': '未設定',
  'projects.list.visibility.publishedTo': '社に公開中',
  // 🔴 T-12-10（`docs/04` §S-010 改訂 14 / `F-014 AC-9`）: 3 値目。**同じ 0 社でも原因が違う**
  //    （設定し忘れ / 検査で落ちた）。列は 1 語であり、理由・原因の欄・指摘は `S-011` で読む。
  'projects.list.visibility.autoRevoked': '公開を解除（検査）',
  'projects.list.requirements.separator': '、',
  'projects.list.requirements.yearsOrMore': '年以上',
  // --- 検索条件（`docs/04` §S-010 セクション 1）---
  'projects.list.search.legend': '検索条件',
  // ✅ **2026-10-15（人間の指示 + 受領画像「自社案件管理_案件一覧.png」）: 語を短くし、
  //    何を探せるかはプレースホルダに移した**（画像の検索欄は虫眼鏡 + プレースホルダだけである）。
  //    🔴 **キーは動かしていない**（`U-22` の凍結。値だけを変えた）。
  //    🔴 **画像の「企業名」は書かない** —— `#25` の `q` は案件名と外部公開用の記載しか見ない。
  'projects.list.search.q': 'フリーワード',
  // ✅✅ **2026-10-16（人間の明示指示「プレースホルダーは『案件名・キーワードで検索』、
  //    曖昧検索ができるようにする」）。語をそのまま使う。**
  // 🔴 **「曖昧検索」はすでに成立している** —— 述語は `ILIKE '%…%'`（部分一致・大文字小文字
  //    を区別しない）であり、空白区切りの複数語は AND、対象列は案件名と外部公開用の記載の OR
  //    である（`packages/db/src/search/free-word.ts`）。**実装を増やしていない。**
  'projects.list.search.qPlaceholder': '案件名・キーワードで検索',
  // ✅ 2026-10-16: 受領モックの語に合わせた（旧「案件の状態」）。🔴 キーは動かしていない。
  'projects.list.search.status': 'ステータス',
  'projects.list.search.statusAll': 'すべて',
  'projects.list.search.startFrom': '開始日（この日以降）',
  // ✅ 2026-10-16: 受領モックの語に合わせた（旧「勤務地（都道府県）」）。選択肢が都道府県
  //    であることは中を開けば分かる（ラベルに書くと 4 列の帯で折り返す）。
  'projects.list.search.prefecture': '勤務地',
  'projects.list.search.prefectureAll': 'すべて',
  // ✅ 2026-10-15: 単価レンジ。🔴 **人材一覧（`engineers.list.search.price*`）と同じ語である**
  //    —— 同じ条件が画面ごとに別の名前で出ると、同じものだと分からない（`docs/04` §7.8）。
  'projects.list.search.priceMin': '単価（下限）',
  'projects.list.search.priceMax': '単価（上限）',
  // ✅ **2026-10-15: 受領画像どおり「下限 〜 上限 + 単位」の 1 つの欄に組んだ**（上の 2 つは
  //    **欄ごとの読み上げの語**として残る —— 塊のラベルは 1 つしか無いため）。
  //    🔴 **単位は「円」である**（画像は「万円」だが、送信値は `#25` の query と同じ円である。
  //    [Issue #115](https://github.com/Festal-KM/SES-Platform/issues/115)）。
  'projects.list.search.price': '単価（月額）',
  'projects.list.search.priceMinPlaceholder': '下限なし',
  'projects.list.search.priceMaxPlaceholder': '上限なし',
  'projects.list.search.priceRangeSeparator': '〜',
  'projects.list.search.priceUnit': '円',
  // ✅ **2026-10-15: 一覧の表だけの万円表記**（`#101` の C）。
  //    🔴 **円表記の語（`projects.unitPrice.unit` ほか）は残してある** —— 金額を確定させる
  //    面（詳細 / 承認 / 提案）と**入力欄は円のまま**である（[#115](https://github.com/Festal-KM/SES-Platform/issues/115) の回答）。
  'projects.list.unitPrice.manYen': '万円',
  'projects.list.unitPrice.orMore': '万円以上',
  'projects.list.unitPrice.orLess': '万円以下',
  // ============================================================================
  // ✅ 2026-10-16（人間の明示指示。案件一覧の検索機能）
  // ============================================================================
  // 🔴 **稼働形態の語は一覧の `稼働形態` 列と同じ `projects.remoteMode.*` を使う**（絞り込みと
  //    列で語が違うと、選んだ値がどの列に効いたのか分からない）。ここに置くのは「すべて」と
  //    ラベルだけである。
  'projects.list.search.remoteMode': '稼働形態',
  // ============================================================================
  // ✅✅ 2026-10-16（受領モック `デザインモック/自社案件管理_案件一覧.png` の絞り込み。
  //     Issue #113「設計から改訂して」が列を足す承認）
  // ============================================================================
  // 🔴 **語はモックそのものである。** 勝手に言い換えない（モックが一次資料である）。
  'projects.list.search.category': 'カテゴリ',
  'projects.list.search.categoryAll': 'すべて',
  'projects.list.search.sourceKind': '案件区分',
  'projects.list.search.sourceKindAll': 'すべて',
  'projects.list.search.parallelOk': '並行可否',
  'projects.list.search.parallelOkAll': 'すべて',
  'projects.list.search.startWithin': '開始時期',
  'projects.list.search.startWithinAll': 'すべて',
  // ============================================================================
  // ✅✅ 2026-10-16（人間の明示指示「スキル（リストから複数選択できる、or 検索）」）
  // ============================================================================
  // 🔴 **「複数選べる」と「いずれかに一致」を画面に書く。** `<select multiple>` は
  //    操作の仕方（Ctrl / ⌘ を押しながら、またはドラッグ）が見た目から分からず、
  //    **OR か AND かはもっと分からない**。書かないと、選んだのに 0 件になった利用者が
  //    絞り込みの不具合と区別できない。
  'projects.list.search.skill': 'スキル',
  // ✅✅ **2026-10-16（人間の明示指示「スキルの部分はポップアップや Tip で選択肢を表示して、
  //    選択させるような形で、表示させるのはバッチ風の表示にするのがいい」）。**
  // 🔴 **1 つも選んでいないときの引き金の語**。空の引き金にすると「壊れている」と
  //    「何も選んでいない」の区別が付かない。他の欄の「すべて」と同じ語にする。
  'projects.list.search.skillAll': 'すべて',
  // ✅✅ **2026-10-18（人間の明示指示「選択したらバッジで表示するようにして」+ 受領画像の `×`）。**
  // 🔴 読み上げは「Java を外す」になる（辞書の語 + この語）。`×` だけを読み上げても
  //    **どのスキルを外すのか分からない**。
  'projects.list.search.skillRemove': 'を外す',
  'projects.list.search.skillHint':
    'スキルは複数選べます（選んだいずれかを要件に持つ案件が出ます）。',
  // 🔴 辞書に 1 件も無いときの語（選択肢が空の `<select>` を黙って置かない）。
  'projects.list.search.skillEmpty': 'スキル辞書に登録がありません。',
  // ✅✅ **2026-10-19（人間の明示指示「スキル選択部分は添付のようなデザインにして」+ 受領モック）:
  //    ポップアップの中の検索欄。**
  // 🔴 **読み上げの語（`skillSearchLabel`）を別に持つ** —— 見えるラベルを持たない欄であり、
  //    プレースホルダは読み上げのラベルの代わりにならない（`CLAUDE.md` §13.3 の
  //    「劣化はさせても遮断しない」と同じ判断。フリーワード欄が `sr-only` のラベルを
  //    残しているのと揃える）。
  'projects.list.search.skillSearchLabel': 'スキルを名前で絞り込む',
  'projects.list.search.skillSearchPlaceholder': 'スキルを検索…',
  // 🔴 空のパネルを出さない（絞り込んだ結果が 0 件なのか、壊れたのか分からない）。
  'projects.list.search.skillNoMatch': '該当するスキルがありません。',
  // ==========================================================================
  // ✅✅ 2026-10-19: 検索エリアの改修（人間の指示書 `BizOrch_SearchArea_ClaudeCode.md`）
  // ==========================================================================
  // 🔴 指示書 §2 の 3 層（ヘッダ / 本文 / 条件バー）の語。
  // 🔴 **既存のキーを 1 つも改名・削除していない**（`U-22` の凍結。追加のみ）。
  'projects.list.search.tabsLabel': '検索エリアの切り替え',
  'projects.list.search.tabSearch': '検索条件',
  'projects.list.search.tabSaved': '保存した条件',
  'projects.list.search.save': '条件を保存',
  'projects.list.search.collapse': '折りたたむ',
  'projects.list.search.expand': '展開する',
  // 🔴 条件バー（指示書 §4）。
  'projects.list.search.selectedLabel': '選択中の条件',
  'projects.list.search.selectedEmpty': '条件は指定されていません',
  // 🔴 **「未適用」は「検索結果がまだ以前の条件のまま」という意味である**（指示書 §6）。
  'projects.list.search.pending': '未適用',
  'projects.list.search.pendingHint':
    '一覧はまだ以前の条件の結果です。「検索」を押すとこの条件が適用されます。',
  // 🔴 読み上げは「Python を解除」になる（対象の語 + これ）。
  'projects.list.search.chipRemove': 'を解除',
  'projects.list.search.chipOverflow': '表示しきれない条件を開く',
  'projects.list.search.fieldSeparator': '：',
  // 🔴 スキルの複数選択（指示書 §3）。
  'projects.list.search.skillPlaceholder': 'スキルを選択',
  'projects.list.search.skillOverflow': '選んだスキルをすべて見る',
  'projects.list.search.skillSelectedCount': '件選択',
  'projects.list.search.skillModeAll': 'すべて',
  'projects.list.search.skillModeSelected': '選択中',
  'projects.list.search.skillSelectedSummary': '件選択中',
  'projects.list.search.skillClearSelection': '選択をクリア',
  // 🔴 単一選択のプルダウン（2026-10-19 の人間の指示「プルダウンの UI が要素によって
  //    異なるから、スキルのプルダウンと同じ UI にして」）。
  //    🔴 語は**項目に依らない共通**である（欄の名前は `Field` のラベルが持つ）。
  'projects.list.search.selectSearchLabel': '選択肢を名前で絞り込む',
  'projects.list.search.selectSearchPlaceholder': '絞り込む…',
  'projects.list.search.selectNoMatch': '該当する選択肢がありません。',
  // 🔴 適用中の保存条件をその場で上書きする（2026-10-19 の人間の指示）。
  'projects.list.search.overwriteCurrent': '条件を上書きする',
  // 🔴 保存した条件（指示書 §5）。
  'projects.list.search.savedTable.search': '保存条件名・スキルで絞り込み',
  'projects.list.search.savedTable.sort': '並び順',
  'projects.list.search.savedTable.sortRecent': '最近使った順',
  'projects.list.search.savedTable.sortUpdated': '更新が新しい順',
  'projects.list.search.savedTable.sortName': '名前順',
  'projects.list.search.savedTable.columnName': '条件名',
  'projects.list.search.savedTable.columnFilters': '保存した検索条件',
  'projects.list.search.savedTable.columnActions': '操作',
  'projects.list.search.savedTable.countSuffix': '件',
  'projects.list.search.savedTable.range': '{total}件中 {from}–{to}件を表示',
  'projects.list.search.savedTable.noResults': '該当する保存条件がありません。',
  'projects.list.search.savedTable.previous': '前へ',
  'projects.list.search.savedTable.next': '次へ',
  'projects.list.search.selectedSavedLabel': '選択中の保存条件',
  'projects.list.search.selectedSavedModified': '変更あり',
  'projects.list.search.savedApply': '適用',
  'projects.list.search.savedActive': '適用中',
  'projects.list.search.savedMenu': 'の操作メニュー',
  'projects.list.search.savedMenuButton': '操作',
  'projects.list.search.savedRename': '名前を変更',
  'projects.list.search.savedOverwrite': '現在の条件で上書き',
  'projects.list.search.savedRemove': '削除',
  'projects.list.search.savedEmpty': '保存した条件はまだありません。',
  'projects.list.search.savedEmptyAction': '現在の条件を保存',
  'projects.list.search.savedBroken':
    '保存した条件を読み込めませんでした（保存されていたデータが壊れています）。',
  // 🔴🔴 **ブラウザー保存であることを画面に明示する**（指示書 §5）——
  //    サーバ保存が完成したかのような UI にしない。
  'projects.list.search.savedStorageNote':
    '保存した条件はこのブラウザーに保存しています（他の端末とは同期されません）。',
  'projects.list.search.savedNoCondition': '条件なし',
  // 🔴 保存・名前変更・上書き・削除の確認（指示書 §5）。
  'projects.list.search.saveDialogTitle': '条件を保存',
  'projects.list.search.saveDialogNameLabel': '保存名',
  'projects.list.search.saveDialogNamePlaceholder': '例：Python 案件（リモート）',
  'projects.list.search.saveDialogConfirm': '保存',
  'projects.list.search.saveDialogBodyPrefix': '次の条件をこのブラウザーに保存します：',
  'projects.list.search.saveDialogBodyEmpty': '条件を 1 つも指定していません。',
  'projects.list.search.renameDialogTitle': '名前を変更',
  'projects.list.search.overwriteDialogTitle': '現在の条件で上書き',
  'projects.list.search.overwriteDialogConfirm': '上書き',
  'projects.list.search.overwriteDialogBodySuffix':
    '」を現在の条件で上書きします。元の条件には戻せません。',
  'projects.list.search.removeDialogTitle': '保存した条件を削除',
  'projects.list.search.removeDialogConfirm': '削除',
  'projects.list.search.removeDialogBodySuffix': '」を削除します。元には戻せません。',
  'projects.list.search.quoteOpen': '「',
  'projects.list.search.nameError': '保存名は 1〜40 文字で入力してください。',
  'projects.list.search.limitError': '保存できる条件は 30 件までです。',
  // 🔴 **失敗しているのに「保存しました」と表示しない**（指示書 §5）。
  'projects.list.search.writeError':
    'このブラウザーに保存できませんでした（保存領域の上限か、サイトデータが遮断されています）。',
  // 🔴 **操作ごとに語を分ける** —— 削除したのに「保存しました」と出ると、
  //    何が起きたのかが画面から読めない。
  'projects.list.search.savedDone': '保存しました。',
  'projects.list.search.renamedDone': '名前を変更しました。',
  'projects.list.search.overwrittenDone': '現在の条件で上書きしました。',
  'projects.list.search.removedDone': '削除しました。',
  'projects.list.search.summaryJoiner': '、',
  // 🔴 カテゴリの 12 個（2026-11-01。`PROJECT_CATEGORIES` と 1 対 1。写像は `lib/projects/labels.ts`）。
  'projects.category.PM_PMO': 'PM/PMO/コンサルティング系',
  'projects.category.BACKEND': 'バックエンド系',
  'projects.category.FRONTEND': 'フロントエンド系',
  'projects.category.CLOUD': 'クラウド系',
  'projects.category.NETWORK': 'ネットワーク系',
  'projects.category.ON_PREMISES': 'オンプレミス系',
  'projects.category.DATA_AI': 'データサイエンス/AI系',
  'projects.category.SECURITY': 'セキュリティ系',
  'projects.category.OPERATIONS': '運用保守系',
  'projects.category.HELPDESK': 'ヘルプデスク',
  'projects.category.SALES': '営業系',
  'projects.category.OTHER': 'その他',
  // 🔴 案件区分。**どこから来た案件かの分類であって所有者ではない**（`schema-value-sets.ts` の 🔴）。
  'projects.sourceKind.OWN': '自社案件',
  'projects.sourceKind.PARTNER': 'パートナー案件',
  'projects.parallelOk.true': '可',
  'projects.parallelOk.false': '不可',
  // 🔴 開始時期の区分（`PROJECT_START_WINDOWS`）。日付の範囲への変換は `resolveStartWindow` の 1 本。
  'projects.startWithin.IMMEDIATE': '即日',
  'projects.startWithin.THIS_MONTH': '今月',
  'projects.startWithin.NEXT_MONTH': '来月',
  'projects.startWithin.LATER': '再来月以降',
  'projects.list.search.remoteModeAll': 'すべて',
  // 🔴 **「募集中」は `projects.status.OPEN` と同じ語である**（2026-10-16 に状態が 2 値に
  //    なったので、チェックボックスは「終了を除く」と同義になった。Issue #98）。
  'projects.list.search.recruitingOnly': '募集中のみ',
  // 🔴 **次の行動を書く**（`docs/04` §S-010「0 件のときに次の行動を示す」と同じ規律）——
  //    「エラーです」だけでは、どちらを直せばよいか分からない。
  'projects.list.search.priceInverted': '単価の下限が上限を上回っています。どちらかを直してください。',
  'projects.list.search.submit': '検索',
  'projects.list.search.clear': '条件をクリア',
  // 🔴 `docs/04` §10.1 `S-010`: **初回空と絞込 0 を別文言にする。**
  'projects.list.empty.host.title': 'まだ案件が登録されていません。',
  'projects.list.empty.host.lead': '案件を登録すると、この一覧に表示されます。',
  // 🔴 取引先には「案件が無い」ではなく「**公開されていない**」と書く（ホストに案件が
  //    あるかどうかは取引先の知る範囲ではない。`F-014 AC-4` / `BR-07`）。
  'projects.list.empty.partner.title': '御社に公開された案件はまだありません。',
  'projects.list.empty.partner.lead':
    '案件が公開されると、この画面と通知でお知らせします。',
  'projects.list.filtered.empty.title': '条件に一致する案件はありません。',
  'projects.list.filtered.empty.lead': '条件を外すと、母集団のすべてが表示されます。',
  'projects.list.nextPage': '次のページ',
  'projects.list.firstPage': '最初のページに戻る',
  'projects.list.loading': '案件を読み込んでいます…',
  'projects.list.error.title': '検索を実行できませんでした。',
  'projects.list.error.lead': '指定した条件はそのまま残しています。もう一度お試しください。',
  'projects.list.error.retry': 'もう一度試す',

  // --- S-013 案件の公開範囲設定（docs/04 §S-013 / `F-014` / `F-020` / docs/05 §6.4 #28。T-06-06）---
  // 🔴 **越境経路 1 の入口の文言である。** ここで守るのは 3 つ:
  //    ①`F-014 AC-2`「既定は誰にも公開されない」——「全公開」「すべて選択」に相当する語を
  //      1 つも置かない（操作の側でも既定で広げない）
  //    ②`F-014 AC-3` / `BR-18`「ゲート FAIL を無視して公開する導線を作らない」——
  //      「了解のうえ公開」に相当する語を置かない
  //    ③🔴 **保留を「公開しました」と書かない**（`CLAUDE.md` §11.1 の「成功したように見えて
  //      実際には起きていない」を文言でも作らない）。ゲート本体は SP-07 であり、
  //      現時点で公開先の**追加**は成立しない。その事実をそのまま書く。
  'projects.visibilitySettings.title': '公開範囲の設定',
  'projects.visibilitySettings.breadcrumb': '公開範囲',
  'projects.visibilitySettings.lead':
    'この案件をどの取引先に見せるかを指定します。選んだ取引先だけが、案件の一覧・検索・通知でこの案件を見られるようになります。',
  'projects.visibilitySettings.section.current': '現在の公開状態',
  'projects.visibilitySettings.section.select': '公開先の選択',
  'projects.visibilitySettings.section.preview': '公開されたときの見え方',
  'projects.visibilitySettings.section.gate': '品質ゲート',
  'projects.visibilitySettings.section.execute': '公開の実行',
  'projects.visibilitySettings.current.empty':
    'この案件はまだどの取引先にも公開されていません。',
  'projects.visibilitySettings.current.column.partner': '取引先',
  'projects.visibilitySettings.current.column.publishedOn': '公開日',
  'projects.visibilitySettings.select.legend': '公開する取引先',
  // 🔴 `docs/04` §S-013:「すべて選択」を置かない（既定で広げないという設計を操作でも守る）。
  //    置いていないことを黙っていると「機能が足りない」と読まれるため、理由を書く。
  'projects.visibilitySettings.select.note':
    '公開先は 1 社ずつ選びます。まとめて選ぶ操作は用意していません（既定で広げないためです）。',
  'projects.visibilitySettings.select.publishedBadge': '公開中',
  'projects.visibilitySettings.select.suspendedBadge': '停止中',
  'projects.visibilitySettings.select.suspendedNote':
    '停止中の取引先にも公開範囲は設定できます（停止が止めるのは、その取引先の提案・チャットなどの操作です）。',
  'projects.visibilitySettings.select.empty.title': '取引先が登録されていません。',
  'projects.visibilitySettings.select.empty.lead':
    '先に取引先を招待すると、公開先として選べるようになります。',
  'projects.visibilitySettings.select.empty.link': '取引先を招待する',
  // 🔴 プレビューは「取引先の画面での見え方」を模す（`docs/04` §S-013 / §5-2）。
  'projects.visibilitySettings.preview.note':
    'ここに出ているものが、公開先の取引先に見えるすべてです。エンド企業名と自社単価は含まれません。',
  'projects.visibilitySettings.preview.warning.title':
    '外部に出る欄に、商流情報が含まれている可能性があります。',
  // 🔴 これは**警告であって合否ではない**（合否は品質ゲートが出す。`BR-61` と同じ規律）。
  'projects.visibilitySettings.preview.warning.lead':
    'これは文字列の照合による注意喚起です。公開してよいかどうかは品質ゲートが判定します。内容の修正は「案件を編集」から行えます。',
  'projects.visibilitySettings.preview.warning.field.name': '案件名',
  'projects.visibilitySettings.preview.warning.field.publicSummary': '外部公開用の記載',
  'projects.visibilitySettings.preview.warning.field.requirement': '要件（自由記述）',
  'projects.visibilitySettings.preview.warning.kind.endClientName': 'エンド企業名',
  'projects.visibilitySettings.preview.warning.kind.internalUnitPrice': '自社単価',
  // 🔴 ゲートの現状をそのまま書く（保留を成功と書かない）。
  // --- 🔴 T-12-10 `S-013` セクション 4（ゲート結果の履歴。`docs/04` 改訂 14 §S-013）---
  // 🔴 **実行の契機を 1 行で添える**（`公開の実行` / `公開欄の編集による再検査` + 実行日時）。
  //    契機が読めないと、`S-011` の帯から辿った利用者が「これは公開しようとしたときの古い結果では」
  //    と迷う。🔴 **どちらも同じ体裁で描き、層の並びも語も変えない。**
  'projects.visibilitySettings.gate.history.title': 'ゲート結果の履歴',
  'projects.visibilitySettings.gate.history.empty':
    'この案件のゲートはまだ 1 度も実行されていません。',
  'projects.visibilitySettings.gate.history.trigger.PUBLISH': '公開の実行',
  'projects.visibilitySettings.gate.history.trigger.RECHECK': '公開欄の編集による再検査',
  'projects.visibilitySettings.gate.history.current': '現在の内容に対する結果',
  // 🔴 保留は §5-3 の `検査中` と同じ表現（「修正して再実行」を促さない / `S-038` 導線を出さない）。
  'projects.visibilitySettings.gate.history.held': '検査中（AI の上限で保留）',
  // 🔴 層の並びも語も `S-020` / `S-023` と揃える（§5-3。**承認者・設定者が画面をまたいで
  //    同じ読み方をできることがゲートの成立条件**）。キーは画面別に持つ（`docs/04` の原則）。
  'projects.visibilitySettings.gate.layer.pii': 'PII 層',
  'projects.visibilitySettings.gate.layer.commerce': '商流層',
  'projects.visibilitySettings.gate.layer.consistency': '整合層',
  'projects.visibilitySettings.gate.verdict.PASS': '合格',
  'projects.visibilitySettings.gate.verdict.FAIL': '不合格',
  'projects.visibilitySettings.gate.verdict.RUNNING': '検査中',
  'projects.visibilitySettings.gate.verdict.HELD': '検査中',
  'projects.visibilitySettings.gate.pending.title':
    '公開の前に品質ゲート（PII 層・商流層・整合層）を実行します。',
  'projects.visibilitySettings.gate.pending.lead':
    'ゲートの実行は後続のリリースで有効になります。それまで、公開先の追加は保留され、この案件は取引先に表示されません。公開の解除はすぐに反映されます。',
  'projects.visibilitySettings.submit': '保存する',
  'projects.visibilitySettings.submitting': '送信しています…',
  // 🔴 `docs/04` §5-4:「公開解除は確認ステップ + 『作成済みの提案は残ります』」。
  'projects.visibilitySettings.revoke.confirm.title': '公開を解除しますか？',
  'projects.visibilitySettings.revoke.confirm.lead':
    '選択から外した取引先の一覧・検索・通知から、この案件が消えます。作成済みの提案は残ります。',
  'projects.visibilitySettings.revoke.confirm.submit': '解除して保存',
  'projects.visibilitySettings.revoke.confirm.cancel': 'キャンセル',
  'projects.visibilitySettings.result.pendingGate':
    '公開の要求を受け付けました。品質ゲートを通過するまで公開されません。',
  'projects.visibilitySettings.popup.all': '公開する',
  'projects.visibilitySettings.popup.partial': '一部公開する',
  'projects.visibilitySettings.popup.description': '公開するパートナー企業を選択してください。',
  'projects.visibilitySettings.popup.publishing': '公開処理中…',
  'projects.visibilitySettings.popup.published': '案件を公開しました。',
  'projects.visibilitySettings.popup.pending': '公開処理が続いています。公開状況を再読み込みして確認してください。',
  'projects.visibilitySettings.popup.notPublished': '案件を公開できませんでした。案件の内容と公開先を確認してください。',
  'projects.visibilitySettings.popup.noSelection': '公開するパートナー企業を1社以上選択してください。',
  'projects.visibilitySettings.result.noPublish': '公開範囲を更新しました。',
  'projects.visibilitySettings.error.save':
    '公開範囲を保存できませんでした。選択はそのまま残しています。もう一度お試しください。',
  // 🔴 `F-004 AC-7` / `docs/04` §S-013 権限差分: 停止中・解約手続き中は公開操作の導線を出さず、
  //    理由を表示する（理由の文言は `error.tenant.*` が持つ。ここは見出しだけ）。
  'projects.visibilitySettings.denied.title': '公開の操作を行えません。',
  'projects.visibilitySettings.backToDetail': '案件詳細へ戻る',
  'projects.visibilitySettings.editProject': '案件を編集',
  // 🔴 `docs/04` §10.1 `S-013`「選択変更の途中で離脱 → 確認」。
  //    `projects.leaveConfirm`（`S-012` の「入力内容」）と**キーを共有しない** —— 未保存なのは
  //    入力ではなく**公開先の選択**であり、片方だけ言い換えたくなったときに両方が動く
  //    （`docs/04` の画面別文言の原則。`lib/projects/labels.ts` 冒頭と同じ規律）。
  'projects.visibilitySettings.leaveConfirm':
    '公開先の選択が保存されていません。このページを離れますか？',

  // --- 匿名候補の丸め後の表示（docs/04 U-06 / `docs/02` A-04 / `F-017 AC-3`。T-08-02）---
  // 🔴 **`S-015`（取引先の開示プレビュー）と `S-016`（ホストの候補一覧）が同じ語を使う。**
  //    `docs/04` §5-2 が「プレビューはホストの候補一覧と同じ体裁」と定めているため、
  //    画面別にキーを分けない（分けると「プレビューでは違う語に見える」ずれが生まれる）。
  // 🔴 区分 → キーの写像は `apps/web/lib/anonymize/labels.ts` が持つ
  //    （`Record<区分, MessageKey>`。区分が増えたらコンパイラが割り当てを強制する）。
  // 🔴 **具体値（`7 年` / `65 万円` / `渋谷区` / `2026-09-16`）に相当する語を 1 つも置かない。**
  //    ここに「◯年◯か月」「◯円」のような細かい単位を足すことは、丸めの粒度を変えることと
  //    同義であり、`docs/03` §4.13.1 の改訂と再承認を要する（`CLAUDE.md` §8.6）。
  'anonymousCandidate.yearsBand.LT_1Y': '1 年未満',
  'anonymousCandidate.yearsBand.Y1_3': '1〜3 年',
  'anonymousCandidate.yearsBand.Y3_5': '3〜5 年',
  'anonymousCandidate.yearsBand.Y5_10': '5〜10 年',
  'anonymousCandidate.yearsBand.GTE_10Y': '10 年以上',
  'anonymousCandidate.availabilityBand.IMMEDIATE': '即日',
  'anonymousCandidate.availabilityBand.THIS_MONTH': '当月中',
  'anonymousCandidate.availabilityBand.NEXT_MONTH': '翌月',
  'anonymousCandidate.availabilityBand.MONTH_AFTER_NEXT': '翌々月',
  'anonymousCandidate.availabilityBand.THREE_MONTHS_OR_LATER': '3 か月以降',
  // 🔴 単位は**万円**である（円ではない）。10 万円刻みの区分そのものを表す語であり、
  //    台帳の単価（`engineers.unitPrice.unit` = 円）とキーを共有しない。
  'anonymousCandidate.priceBand.unit': '万円',
  'anonymousCandidate.priceBand.orMore': '万円以上',
  'anonymousCandidate.remoteMode.FULL_REMOTE': 'フルリモート可',
  'anonymousCandidate.remoteMode.PARTIAL_REMOTE': '一部リモート可',
  'anonymousCandidate.remoteMode.ONSITE_ONLY': '常駐のみ',
  'anonymousCandidate.valueNone': '—',
  // 開示プレビューの項目名（`docs/04` §S-015 セクション 4 / §5-2 の例示と同じ並び）。
  'anonymousCandidate.field.skills': 'スキル',
  'anonymousCandidate.field.years': '経験年数',
  'anonymousCandidate.field.price': '単価レンジ',
  'anonymousCandidate.field.availability': '稼働可能時期',
  'anonymousCandidate.field.location': '勤務地・リモート可否',
  'anonymousCandidate.field.updatedOn': '更新日',

  // --- S-016 候補検索とマッチング候補（案件起点）（docs/04 §S-016 / `F-009` / `F-017` / docs/05 §6.5 #30。T-08-05）---
  // 🔴 T2（モバイル閲覧可）。列は間引くが**遮断しない**（`CLAUDE.md` §13.3）。
  // 🔴 `F-017 AC-7` / `F-009 AC-2` / `F-030 AC-4`: **スコア・順位・重み・一致度に相当する語を 1 つも置かない。**
  // 🔴 **共有候補の件数を別に出す語を置かない**（`docs/04` §S-016 空状態「共有候補 0 件」と出さない）。
  // 🔴 **煽らない。** 空状態は事実だけを述べる（`S-015` と同じ規律）。
  'candidates.title': '候補検索',
  'candidates.breadcrumb.current': '候補を探す',
  // 🔴 何が混在し、何が開示されていないかを一覧の上で 1 行で示す（`docs/04` §S-016 目的 / `F-017 AC-6`）。
  'candidates.lead.host':
    'この一覧には、自社台帳の人材と、取引先が共有可にした人材（共有候補）が同じ基準で並びます。共有候補は丸めた 5 項目のみで表示され、提案が作成されるまで実名・所属会社名・スキルシート・経歴は開示されません。',
  // 🔴 `F-006 AC-2` と同じ規律（見える範囲を常時示す）。取引先には共有候補が存在しないことを匂わせる語も置かない。
  'candidates.lead.partner': 'この一覧には、御社が登録した人材のみが表示されます。',
  'candidates.section.project': '対象案件の要件',
  'candidates.section.detail': '選択した候補',
  'candidates.project.open': '案件詳細を開く',
  // 🔴 `docs/04` §3.2 項目 2「一覧の母集団を 1 行で明示」。ホストは**混在した総件数だけ**を出す。
  'candidates.population.host': '候補',
  'candidates.population.hostScope': '（自社台帳と共有候補）',
  'candidates.population.partner': '御社が登録した人材',
  'candidates.population.unit': '件',
  // 🔴 並び順の説明（`docs/04` §S-016 Phase 1「画面上部に並び順の説明を 1 行置く」）。`S-005` と同じ 2 通り。
  'candidates.orderNote': '更新日の新しい順に表示しています。',
  'candidates.orderNote.fit':
    '指定した条件（稼働可能時期・勤務地）に合う候補を先に、そのうえで更新日の新しい順に表示しています。',
  // 🔴 共有候補への条件の効き方（`docs/05` §4.6 線引き表 #8）。フィルタ帯の直下に 1 行。
  'candidates.anonymousFilterNote':
    '共有候補には、開示されている 5 項目（スキル・経験年数・単価レンジ・稼働可能時期・勤務地・リモート可否）に関する条件だけが、表示と同じ丸めた区分に対して適用されます。フリーワードと稼働状況は共有候補には適用されません。',
  // 🔴 「条件をクリア」ではない —— 本画面の既定は空ではなく案件の要件である（`docs/04` §S-016 実装の補足）。
  'candidates.search.reset': '案件の要件に戻す',
  'candidates.column.kind': '種別',
  'candidates.column.name': '表示名',
  'candidates.column.skills': 'スキル',
  'candidates.column.years': '経験年数',
  'candidates.column.unitPrice': '単価レンジ',
  'candidates.column.availability': '稼働可能時期',
  'candidates.column.location': '勤務地・リモート',
  'candidates.column.updatedOn': '更新日',
  'candidates.kind.own': '自社',
  // 🔴 匿名候補の表示名は**この一語だけ**（`docs/04` §S-016「氏名・所属会社名・社内 ID を持たない」）。
  'candidates.kind.anonymous': '共有候補',
  // 🔴 `docs/04` §S-016 空状態: 初回空（台帳が空）→ `S-007` / `S-008` への導線。絞込 0 件 → 条件の解除導線。
  'candidates.empty.title': '候補になる人材が登録されていません。',
  'candidates.empty.lead': '人材を登録すると、この一覧から探せるようになります。',
  'candidates.empty.register': '人材を登録',
  'candidates.filtered.empty.title': '条件に一致する候補はいません。',
  'candidates.filtered.empty.lead': '効いている条件を 1 つずつ外して、対象を広げられます。',
  'candidates.detail.select': '行を選ぶと、ここに候補の詳細を表示します。',
  'candidates.detail.openEngineer': '人材の詳細を開く',
  // ✅ T-09-01: 自社候補から `S-020`（提案の作成）へ。提案先を決めて作成し、その時点の情報を凍結する。
  'candidates.detail.createProposal': '提案を作成',
  'candidates.detail.createProposal.viewer': '提案の作成は営業担当・管理者が行います。',
  'candidates.detail.anonymousNote':
    '共有候補は丸めた 5 項目のみが開示されています。実名・所属会社名・スキルシート・経歴は、提案が作成されるまで開示されません。',
  'candidates.detail.field.availabilityStatus': '稼働状況',
  'candidates.nextPage': '次のページ',
  'candidates.firstPage': '最初のページに戻る',
  // --- S-016 右パネルの案件提案フォーム（docs/04 §S-016「匿名候補で『案件提案を送る』」/ `F-018` / docs/05 §6.5 #31。T-08-06）---
  // 🔴 **単価・見積・値引きに相当する入力欄の語を置かない**（`F-017 AC-4` / `BR-58`）。入力はメッセージと期限の 2 つだけ。
  // 🔴 「依頼を送ると実名が分かる」に相当する語を置かない —— 開示は取引先の応諾で初めて起きる（`F-018 AC-3`）。
  'candidates.request.open': '案件提案を送る',
  'candidates.request.title': '案件提案',
  'candidates.request.lead':
    'この共有候補の所属先に、この案件への提案を依頼します。取引先が応諾すると提案（下書き）が作成され、その時点で実名・所属会社名・スキルシートが開示されます。取引先には断る自由があり、辞退の理由は開示されません。',
  'candidates.request.message.label': '依頼メッセージ',
  // 🔴 何を書いてはならないかを入力欄の直下で先に伝える（送ってから 422 で知るより前に）。
  'candidates.request.message.hint':
    '開始時期の希望や面談可能な時期などを書きます。単価・エンド企業名は書けません（含まれていると送信できません）。',
  'candidates.request.expiresAt.label': '返答期限',
  'candidates.request.expiresAt.hint': '期限を過ぎると依頼は自動的に期限切れになります（最長 30 日）。',
  'candidates.request.submit': '依頼を送る',
  'candidates.request.submitting': '送信しています…',
  'candidates.request.cancel': 'キャンセル',
  'candidates.request.sent': '案件提案を送りました。返答は案件提案の一覧で確認できます。',
  'candidates.request.openList': '案件提案の一覧を開く',
  'candidates.request.error.notFound':
    'この候補には依頼を送れませんでした。共有が解除されたか、一覧が古くなっています。候補一覧を再読込してください。',
  'candidates.request.error.expiresAt': '返答期限は現在より後、かつ 30 日以内の日付にしてください。',
  'candidates.request.error.generic': '案件提案を送れませんでした。依頼は作成されていません。もう一度お試しください。',
  // 🔴 `VIEWER` / 停止中のテナントには導線そのものが無い（`docs/04` §S-016 権限差分）。理由の表示だけを置く。
  'candidates.request.unavailable.viewer': '案件提案の送信は、営業担当・管理者のみが行えます。',
  // ✅ T-11-12: `lg` 以上 `xl` 未満で右パネルがテーブルに重なるドロワーになる（docs/04 §S-016 列幅配分）。閉じる操作を明示的に置く。
  'candidates.detail.close': '閉じる',

  // --- S-017 案件提案の一覧（docs/04 §S-017 / `F-018` / docs/05 §6.5 #32 / #35。T-08-06）---
  // 🔴 T1（モバイル完結）。取り下げはモバイルで押せる。判断材料（案件名・状態・期限）を隠さない（`CLAUDE.md` §13.3）。
  // 🔴 `DECLINED` / `EXPIRED` / `WITHDRAWN_BY_HOST` は別の語（`F-018 AC-5`。「失効」にまとめない）。
  // 🔴 **辞退の理由に相当する語をホスト側に置かない**（`F-018 AC-1`）。
  // 🔴 **煽らない。** 空状態は事実だけを述べる（`S-015` と同じ規律）。
  'proposalRequests.title': '案件提案',
  'proposalRequests.open': '案件提案の一覧を開く',
  'proposalRequests.breadcrumb.home': 'ホーム',
  'proposalRequests.breadcrumb.current': '案件提案',
  // 🔴 `docs/04` §3.2 項目 2「一覧の母集団を 1 行で明示」。
  'proposalRequests.detail.backToRow': '選択した行に戻る',
  'proposalRequests.lead.host': 'この一覧には、自社が送った案件提案が表示されます。取引先の社名は、応諾されて提案が作成された時点で開示されます。',
  'proposalRequests.lead.partner': 'この一覧には、御社の人材に届いた案件提案のみが表示されます。',
  'proposalRequests.filter.legend': '状態で絞り込む',
  'proposalRequests.filter.all': 'すべて',
  'proposalRequests.filter.apply': '絞り込む',
  'proposalRequests.state.REQUESTED': '返答待ち',
  'proposalRequests.state.ACCEPTED': '応諾',
  // 🔴 T-10-01: `S-019` の `proposals.list.requestState.DECLINED` と同じ語（docs/04 §10.1 = 「依頼を辞退」）。
  //    `S-017` だけ「辞退」にすると、`Proposal` の `WITHDRAWN`（辞退）と同じ語が画面をまたいで別の概念を指す。
  'proposalRequests.state.DECLINED': OUTCOME_LABELS.DECLINED,
  'proposalRequests.state.EXPIRED': '期限切れ',
  'proposalRequests.state.WITHDRAWN_BY_HOST': '取り下げ',
  'proposalRequests.column.project': '案件',
  'proposalRequests.column.candidate': '候補',
  'proposalRequests.column.createdAt': '依頼日',
  'proposalRequests.column.remaining': '期限までの残り',
  'proposalRequests.column.state': '状態',
  'proposalRequests.column.updatedAt': '最終更新',
  // ✅ SP-22 段④（提案まわり。2026-10-03）: 操作列（`docs/04` §7.1「既定 8 列 + 操作列」/ §7.8 の統一語）。
  'proposalRequests.column.action': '操作',
  'proposalRequests.panel.open': '内容を見る',
  // ✅ SP-22 段④: 件数バーの母集団の 1 行（`docs/04` §3.2 項目 2 / `Toolbar` の `population`）。
  // 🔴 **件数を入れない。** `GET /api/proposal-requests`（#32）は総件数を返さず、
  //    かつ取引先に件数を見せる必要が無い（`HANDOFF.md` §3.3「件数は他社情報の示唆になりうる」）。
  'proposalRequests.population.host': '自社が送った案件提案',
  'proposalRequests.population.partner': '御社の人材に届いた案件提案',
  // 🔴 並び順は**サーバが確定させている**（`PROPOSAL_REQUEST_ORDER_BY` = `createdAt desc`）。
  //    選べる形にしない（`?sort=` は既存 API に無い。`HANDOFF.md` §5）。
  'proposalRequests.orderNote': '依頼日の新しい順に表示しています。',
  // 🔴 ホストの候補列は「共有候補（匿名）」の一語だけ（`docs/04` §S-017。応諾後の実名は `Proposal` 側で読む）。
  'proposalRequests.candidate.anonymous': '共有候補（匿名）',
  // 🔴 取引先で、自社に公開されていない案件（`projects` の C4 で行が消える）。存在は依頼自体が示しているので隠さない。
  'proposalRequests.project.notShared': '（案件名は公開されていません）',
  'proposalRequests.remaining.prefix': '残り ',
  'proposalRequests.remaining.days': ' 日',
  'proposalRequests.remaining.hours': ' 時間',
  'proposalRequests.remaining.minutes': ' 分',
  'proposalRequests.remaining.lessThanMinute': '1 分未満',
  'proposalRequests.remaining.expired': '期限を過ぎました',
  // 🔴 終端状態（応諾・辞退・取り下げ・期限切れ）では残り時間を出さない（意味が無い）。
  'proposalRequests.remaining.none': '—',
  'proposalRequests.empty.host': '案件提案はまだありません。',
  'proposalRequests.empty.hostLead': '案件の候補検索で共有候補を選ぶと、案件提案を送れます。',
  'proposalRequests.empty.openProjects': '案件一覧を開く',
  'proposalRequests.empty.partner': '返答が必要な案件提案はありません。',
  'proposalRequests.filtered.empty': '条件に一致する依頼はありません。',
  'proposalRequests.detail.select': '行を選ぶと、ここに依頼の内容を表示します。',
  'proposalRequests.detail.title': '選択した依頼',
  'proposalRequests.detail.message': '依頼メッセージ',
  'proposalRequests.detail.expiresAt': '返答期限',
  'proposalRequests.detail.createdAt': '依頼日時',
  // 🔴 T-08-07: 取引先の行から `S-018`（応諾・辞退）へ進む導線。
  'proposalRequests.detail.partnerRespond': 'この依頼に返答する',
  'proposalRequests.withdraw': '取り下げる',
  'proposalRequests.withdraw.confirmTitle': 'この案件提案を取り下げますか',
  'proposalRequests.withdraw.confirmLead': '取り下げると、取引先はこの依頼に応諾できなくなります。同じ候補に同じ案件で再度依頼を送ることはできません。',
  'proposalRequests.withdraw.confirmSubmit': '取り下げる',
  'proposalRequests.withdraw.confirmCancel': 'キャンセル',
  'proposalRequests.withdraw.submitting': '取り下げています…',
  'proposalRequests.withdraw.error': '取り下げられませんでした。依頼の状態は変わっていません。',
  // 🔴 422（`REQUESTED` 以外からの取り下げ）。状態が動いたことを伝え、画面の再読込を促す。
  'proposalRequests.withdraw.error.state': 'この依頼は既に返答待ちではありません。一覧を再読込して現在の状態をご確認ください。',
  'proposalRequests.deniedTitle': '案件提案の操作を行えません。',
  'proposalRequests.nextPage': '次のページ',
  'proposalRequests.firstPage': '最初のページに戻る',

  // --- S-018 案件提案の詳細と応諾・辞退（取引先）（docs/04 §S-018 / `F-018` `F-019` / docs/05 §6.5 #33 / #34。T-08-07）---
  // 🔴 T1（モバイル完結）。判断材料（案件の要件・単価レンジ・開始日・依頼メッセージ・返答期限・開示される項目）を隠さない
  //    （`CLAUDE.md` §13.3 / `docs/04` §S-018 デバイス別）。
  // 🔴 **辞退を躊躇させる語を置かない**（`BR-57`「断る自由」）。理由は任意で、非開示を入力欄の直下に明記する。
  // 🔴 **開示が起きる瞬間を明示する**（`F-018 AC-3`）。応諾の確認ステップは開示される 3 項目を列挙する。
  'proposalRequests.respond.title': '案件提案の詳細',
  'proposalRequests.respond.breadcrumb.list': '案件提案',
  'proposalRequests.respond.backToList': '案件提案の一覧に戻る',
  'proposalRequests.respond.notFound': '指定された案件提案は見つかりません。',
  'proposalRequests.respond.section.request': '依頼の内容',
  'proposalRequests.respond.section.engineer': '対象の自社エンジニア',
  'proposalRequests.respond.section.disclosure': '応諾するとどうなるか',
  'proposalRequests.respond.section.actions': '返答',
  'proposalRequests.respond.field.project': '案件',
  'proposalRequests.respond.field.message': '依頼メッセージ',
  'proposalRequests.respond.field.expiresAt': '返答期限',
  'proposalRequests.respond.field.createdAt': '依頼日時',
  'proposalRequests.respond.field.respondedAt': '返答日時',
  'proposalRequests.respond.requirements.must': '必須要件',
  'proposalRequests.respond.requirements.nice': '尚可要件',
  'proposalRequests.respond.requirements.empty': '登録された要件はありません。',
  'proposalRequests.respond.requirements.column.requirement': '要件',
  'proposalRequests.respond.requirements.column.years': '経験年数',
  'proposalRequests.respond.openProject': '案件詳細を開く',
  'proposalRequests.respond.openEngineer': 'エンジニア詳細を開く',
  'proposalRequests.respond.engineer.missing': '対象のエンジニアは台帳から削除されています。',
  // 🔴 自社に公開されていない案件（`projects` の C4 で行が消える）。応諾できない事実と、辞退は可能である事実を並べる。
  'proposalRequests.respond.project.notShared':
    'この案件は御社に公開されていないため、応諾できません（辞退は可能です）。案件の内容はホストが公開した後に確認できます。',
  // 🔴 `F-018 AC-3`: 開示が起きる瞬間を明示する。
  'proposalRequests.respond.disclosure.lead':
    '応諾すると、この人材の氏名・貴社名・スキルシートがホストに開示され、提案（下書き）が作成されます。応諾するまでは、ホストにはスキル・経験年数・単価レンジ・稼働可能時期・勤務地の 5 項目だけが匿名で見えています。',
  'proposalRequests.respond.disclosure.item.name': '氏名',
  'proposalRequests.respond.disclosure.item.company': '貴社名（所属会社名）',
  'proposalRequests.respond.disclosure.item.skillSheet': 'スキルシート（最新の検査済みの版）',
  'proposalRequests.respond.accept': '応諾する',
  'proposalRequests.respond.accept.confirmTitle': '応諾して、次の項目をホストに開示しますか',
  'proposalRequests.respond.accept.confirmLead': '応諾は取り消せません。提案の下書きが 1 件作成され、以後は提案の流れに合流します。',
  'proposalRequests.respond.accept.confirmSubmit': '開示して応諾する',
  'proposalRequests.respond.accept.confirmCancel': 'キャンセル',
  'proposalRequests.respond.accept.submitting': '提案の下書きを作成しています…',
  'proposalRequests.respond.accept.done': '応諾しました。提案の下書きを作成しました。',
  // ✅ T-09-01: `S-020`（提案の作成・編集）が入った。下書きの ID を示したうえで編集画面へ送る。
  'proposalRequests.respond.accept.doneProposalId': '提案の下書き ID',
  'proposalRequests.respond.accept.doneNext':
    '提案先はまだ設定されていません。編集画面で提案先・条件・本文を整えると、レビューに出せます。',
  'proposalRequests.respond.openProposal': '提案の編集画面を開く',
  'proposalRequests.respond.decline': '辞退する',
  'proposalRequests.respond.decline.reasonLabel': '辞退の理由（社内向けの記録。任意）',
  // 🔴 `F-018 AC-1`: 非開示を入力欄の直下に明記する。
  'proposalRequests.respond.decline.reasonNote': 'この理由はホストには開示されません。貴社内の記録としてだけ保存されます。',
  'proposalRequests.respond.decline.submit': '辞退を確定する',
  'proposalRequests.respond.decline.cancel': 'キャンセル',
  'proposalRequests.respond.decline.submitting': '辞退を記録しています…',
  'proposalRequests.respond.decline.done': '辞退しました。理由はホストには開示されません。',
  'proposalRequests.respond.decline.recordedReason': '記録した理由（社内限定）',
  'proposalRequests.respond.decline.recordedReasonNone': '（理由は記録されていません）',
  // 状態別の専用文言（`docs/04` §10.1 `S-018`「期限切れ / 取り下げ済みの専用文言」）。
  'proposalRequests.respond.closed.ACCEPTED': 'この案件提案は応諾済みです。提案の下書きが作成されています。',
  'proposalRequests.respond.closed.DECLINED': 'この案件提案は辞退済みです。',
  'proposalRequests.respond.closed.EXPIRED': 'この案件提案は期限が切れました。応諾・辞退はできません。',
  'proposalRequests.respond.closed.WITHDRAWN_BY_HOST': 'この案件提案はホストにより取り下げられました。',
  // 🔴 422（`REQUESTED` 以外からの応諾・辞退）。競合（同時に取り下げ・期限切れ）を伝え、再読込を促す。
  'proposalRequests.respond.error.state': 'この依頼は既に返答待ちではありません。応諾・辞退は成立していません。再読込して現在の状態をご確認ください。',
  'proposalRequests.respond.error.projectNotShared': 'この案件は御社に公開されていないため、応諾できません。',
  'proposalRequests.respond.error.generic': '処理できませんでした。依頼の状態は変わっていません。',
  'proposalRequests.respond.viewerNotice': '応諾・辞退は営業担当・管理者が行います。',

  // --- S-020 提案の作成・編集（docs/04 §S-020 改訂 10 / `F-019` `F-020` `F-011` / docs/05 §6.5 #36 / #37 / #39 / #40。T-09-01）---
  // 🔴 **提案先が未設定の欄を無言で空にしない**（`docs/04` §S-020 改訂 10）。理由と次の行動まで書く。
  // 🔴 **ゲート FAIL を「無視して送信」する語を 1 つも置かない**（`BR-18` / `F-020 AC-2`）。直せるのは元データだけである。
  // 🔴 本文の由来は Phase 1 では `手入力` の 1 値（`proposal-drafter` は Phase 2 の `F-034`）。
  'proposals.editor.title.new': '提案の作成',
  'proposals.editor.title.edit': '提案の編集',
  'proposals.editor.breadcrumb.home': 'ホーム',
  'proposals.editor.breadcrumb.new': '提案の作成',
  'proposals.editor.breadcrumb.edit': '提案の編集',
  'proposals.editor.notFound': '指定された提案は見つかりません。',
  'proposals.editor.newTargetMissing': '提案を作成する案件とエンジニアが指定されていません。候補検索から「提案を作成」を選んでください。',
  'proposals.editor.section.target': '対象',
  'proposals.editor.section.terms': '提案条件',
  'proposals.editor.section.content': '本文',
  'proposals.editor.section.attachment': '添付（スキルシートの版）',
  'proposals.editor.section.gate': 'ゲート結果',
  'proposals.editor.section.sendingDomain': '送信元ドメインの状態',
  'proposals.editor.field.project': '案件',
  'proposals.editor.field.engineer': 'エンジニア',
  'proposals.editor.field.affiliation': '所属',
  'proposals.editor.field.owner': '作成した会社',
  'proposals.editor.owner.host': '自社',
  'proposals.editor.field.recipientCompanyName': '提案先の会社名',
  'proposals.editor.field.recipientEmail': '提案先の担当者メールアドレス',
  'proposals.editor.field.offeredUnitPrice': '提示単価（月額・円）',
  'proposals.editor.field.offeredStartDate': '開始日',
  'proposals.editor.field.workStyle': '稼働形態',
  'proposals.editor.field.subject': '件名',
  'proposals.editor.field.body': '本文',
  'proposals.editor.field.skills': 'スキル（凍結）',
  'proposals.editor.field.unitPriceRange': '単価レンジ（凍結）',
  'proposals.editor.field.availableFrom': '稼働可能時期（凍結）',
  'proposals.editor.field.careerCount': '経験内容（凍結）',
  'proposals.editor.field.state': '状態',
  'proposals.editor.required': '必須',
  'proposals.editor.project.notShared': '（案件名は公開されていません）',
  'proposals.editor.valueNone': '—',
  'proposals.editor.careerCount.unit': ' 行',
  // 凍結の予告（新規）と凍結情報の表示（編集）。`docs/04` §S-020「凍結情報の表示」/ `F-019 AC-2`。
  'proposals.editor.freeze.previewLead':
    '作成すると、このエンジニアの現在の情報（氏名・所属・スキル・単価レンジ・稼働可能時期・経験内容・最新の検査済みスキルシート）がこの提案に凍結されます。以後の台帳の更新はこの提案に反映されません。',
  'proposals.editor.freeze.careersPrefix': '経験内容 ',
  'proposals.editor.freeze.careersSuffix': ' 行を凍結します。',
  'proposals.editor.freeze.careersZero':
    '経験内容が 0 行です。凍結は遡れないため、経験内容を提案に含めるにはエンジニアの編集画面で登録してから作成してください（0 行のままでも作成できます）。',
  'proposals.editor.freeze.noticePrefix': 'この提案には ',
  'proposals.editor.freeze.noticeSuffix': ' 時点の情報が使われます。以後の台帳の更新はこの提案に反映されません。',
  'proposals.editor.freeze.frozenCareersPrefix': '経験内容 ',
  'proposals.editor.freeze.frozenCareersSuffix': ' 行を凍結済み',
  'proposals.editor.openEngineer': 'エンジニアの編集画面を開く',
  // 🔴 `docs/04` §S-020 改訂 10: 経路 4 由来の `DRAFT` は提案先が未設定の状態で開く。
  'proposals.editor.recipient.missing': '提案先が未設定です。ゲート実行の前に設定してください。',
  'proposals.editor.recipient.originRequest':
    'この提案は案件提案の応諾で作成されました。依頼の時点では提案先が決まっていないため、ここで設定します。',
  'proposals.editor.recipient.note': '提案先は下書きの間だけ設定・変更できます。',
  'proposals.editor.body.origin.manual': '手入力',
  'proposals.editor.body.originLabel': '本文の由来',
  'proposals.editor.body.mobileNote': 'モバイルでも編集できますが、本文の編集はタブレット以上の画面を推奨します。',
  // 添付（`F-011 AC-1` / `F-019 AC-3`）。**CLEAN の版だけが選択肢に現れる**。
  'proposals.editor.attachment.none': '添付しない',
  'proposals.editor.attachment.versionPrefix': '版 ',
  'proposals.editor.attachment.cleanOnly': '検査済み（CLEAN）の版だけが選択肢に現れます。検査中・隔離の版は添付できません。',
  'proposals.editor.attachment.empty': '共有できるスキルシートがありません（検査中または未登録）。',
  'proposals.editor.attachment.openSheets': 'スキルシートの取込を開く',
  'proposals.editor.attachment.frozenUnknown': '凍結時点の版が添付されています（貴社の台帳ではないため版の詳細は表示されません）。',
  'proposals.editor.attachment.frozenNone': '添付はありません。',
  // 操作。
  'proposals.editor.create': '提案を作成する',
  'proposals.editor.creating': '提案を作成しています…',
  'proposals.editor.save': '下書きを保存',
  'proposals.editor.saving': '保存しています…',
  'proposals.editor.saved': '下書きを保存しました。',
  'proposals.editor.requestGate': 'レビューに出す',
  'proposals.editor.requestingGate': 'レビューを依頼しています…',
  'proposals.editor.gateRequested': 'レビューを依頼しました。検査の結果は下に表示されます。',
  // 🔴 T-09-11: 検査不合格（`GATE_FAILED`）から修正へ戻る唯一の導線（#48 `GATE_FAILED → DRAFT`。`docs/04` §S-020「修正 → 再実行のみ」）。
  //    「無視して送信」に相当する語を含めない（`BR-18` / `F-020 AC-2`）。
  'proposals.editor.reopenDraft': '修正する（下書きに戻す）',
  'proposals.editor.reopeningDraft': '下書きに戻しています…',
  'proposals.editor.reopenDraftLead':
    '検査で不合格のため差し戻されています。下書きに戻して元データを修正し、あらためてレビューに出してください。不合格のまま承認・送信へ進む操作はありません。',
  'proposals.editor.cancel': '候補検索に戻る',
  'proposals.editor.backToRequests': '案件提案の一覧に戻る',
  // 🔴 T-09-03: レビューに出した後の判断材料は `S-021` で見る（`docs/04` §S-020「レビュー依頼 → S-021」）。
  'proposals.editor.openApproval': '承認画面を開く',
  'proposals.editor.unsavedNote': '保存していない変更があります。レビューに出す前に保存してください。',
  'proposals.editor.readOnly.prefix': 'この提案は「',
  'proposals.editor.readOnly.suffix': '」のため、内容を編集できません。編集できるのは下書きの間だけです。',
  'proposals.editor.viewerNotice': '提案の編集・レビュー依頼は営業担当・管理者が行います。',
  'proposals.editor.deniedTitle': '提案の操作を行えません。',
  'proposals.editor.error.validation': '入力内容をご確認ください。',
  'proposals.editor.error.notEditable': 'この提案は下書きではないため保存できません。再読込して現在の状態をご確認ください。',
  'proposals.editor.error.generic': '処理できませんでした。提案の内容は変わっていません。',
  'proposals.editor.error.notClean': '選択した版は検査済み（CLEAN）ではないため添付できません。',
  'proposals.editor.error.gateAlreadyCompleted': 'この内容の検査はすでに完了しています。内容を修正すると、あらためて検査できます。',
  // ゲート結果（docs/05 §11.7 `GateResultView`。`docs/04` §S-020「不合格と警告を視覚的に別物にする」）。
  'proposals.editor.gate.notRequested': 'まだレビューに出していません。',
  'proposals.editor.gate.running': '検査中',
  'proposals.editor.gate.held': 'AI が上限到達で停止しているため検査を実行できません。上限がリセットされると自動的に再開します。整合層の機械照合の結果は確定して残ります。',
  'proposals.editor.gate.heldResetAtPrefix': '再開予定: ',
  'proposals.editor.gate.layer.pii': 'PII 層',
  'proposals.editor.gate.layer.commerce': '商流層',
  'proposals.editor.gate.layer.consistency': '整合層',
  'proposals.editor.gate.verdict.PASS': '合格',
  'proposals.editor.gate.verdict.FAIL': '不合格',
  'proposals.editor.gate.verdict.RUNNING': '検査中',
  'proposals.editor.gate.aiFailed': '検査を完了できなかったため送信できません。時間をおいてレビューを再依頼してください。',
  'proposals.editor.gate.findingsTitle': '指摘（不合格の原因。元データの修正が必要です）',
  'proposals.editor.gate.warningsTitle': '警告（合否には影響しません）',
  'proposals.editor.gate.warningLabel': '警告',
  'proposals.editor.gate.findingsEmpty': '指摘はありません。',
  'proposals.editor.gate.field.subject': '件名',
  'proposals.editor.gate.field.body': '本文',
  'proposals.editor.gate.field.snapshot': '凍結情報（経験内容）',
  'proposals.editor.gate.field.attachment': '添付',
  'proposals.editor.gate.field.public_summary': '公開用の記載',
  'proposals.editor.gate.field.project_name': '案件名',
  'proposals.editor.gate.field.requirement': '要件',
  'proposals.editor.gate.field.contract_document': '契約書',
  'proposals.editor.gate.failedLead': '1 層でも不合格の提案は承認・送信へ進めません。該当箇所を修正してから、あらためてレビューに出してください。',
  'proposals.editor.gate.passedLead': '全層が合格しました。承認者の確認を待っています。',
  // 送信元ドメイン（`U-04`）。
  'proposals.editor.sendingDomain.verifiedPrefix': '送信元: ',
  'proposals.editor.sendingDomain.verifiedSuffix': '（検証済み）',
  'proposals.editor.sendingDomain.unverified': '送信元ドメインが未設定です。取引先へ送信するには送信ドメインの検証が必要です。',
  'proposals.editor.sendingDomain.open': '送信ドメインの設定を開く',
  'proposals.editor.sendingDomain.partnerNote': '送信元ドメインはホストが設定します。',
  'proposals.editor.sendingDomain.notRequired': 'この環境では送信元ドメインの検証は不要です（共通ドメインで送信されます）。',
  // 状態の語（`docs/04` §S-019 の 14 語。`packages/i18n` に集約する。T-09-09 の一覧も同じキーを使う）。
  'proposals.state.DRAFT': '下書き',
  'proposals.state.GATE_RUNNING': '検査中',
  // 🔴 4 つの「うまくいかなかった」のうち `Proposal` の 3 語は `glossary.ts` の `OUTCOME_LABELS`（T-10-01）。
  'proposals.state.GATE_FAILED': OUTCOME_LABELS.GATE_FAILED,
  'proposals.state.APPROVAL_PENDING': '承認待ち',
  'proposals.state.APPROVED': '承認済み',
  'proposals.state.SUBMITTING': '送信中',
  'proposals.state.SUBMITTED': '送信済み',
  'proposals.state.SUBMIT_FAILED': OUTCOME_LABELS.SUBMIT_FAILED,
  'proposals.state.INTERVIEW_SCHEDULED': '面談日程調整中',
  'proposals.state.INTERVIEWED': '面談実施済み',
  'proposals.state.RESULT_PENDING': '結果待ち',
  'proposals.state.WON': '決定',
  'proposals.state.LOST': OUTCOME_LABELS.LOST,
  // `WITHDRAWN`（こちらから辞退）は 4 つの「うまくいかなかった」に入らない。`DECLINED`（依頼を辞退）と別の語。
  'proposals.state.WITHDRAWN': GLOSSARY.decline,

  // --- S-021 提案の承認（docs/04 §S-021 / §6.1 / `F-021` `F-020` / docs/05 §6.5 #41 / #42 / §11.5。T-09-03）---
  // 🔴 **判断材料（ゲートの指摘・警告・提案先・単価・エンジニアの要点）を表示しないまま承認する導線を作らない**
  //    （`F-021 AC-4` / `BR-49`。モバイルでも同じ）。
  // 🔴 **「不合格」と「警告」は別の語**（`docs/02` `ui-design` 申し送り 5）。警告のみでは送信を止めない。
  // 🔴 **「無視して承認」「警告を無視して進む」に相当する語を 1 つも置かない**（`BR-18`）。直せるのは元データだけ。
  // 🔴 **一括承認に相当する語を置かない**（本画面は 1 件の承認。一括は `S-019`（T-09-09）で、モバイルでは既定の操作にしない。`BR-50`）。
  'proposals.approval.title': '提案の承認',
  'proposals.approval.breadcrumb.home': 'ホーム',
  'proposals.approval.breadcrumb.current': '提案の承認',
  'proposals.approval.notFound': '指定された提案は見つかりません。',
  'proposals.approval.section.header': '判断材料',
  'proposals.approval.section.gate': 'ゲート結果',
  'proposals.approval.section.preview': '送信先別プレビュー（提案先に届く内容）',
  'proposals.approval.section.attachment': '添付',
  'proposals.approval.section.sendingDomain': '送信元ドメインの状態',
  'proposals.approval.section.actions': '承認',
  'proposals.approval.field.recipient': '提案先',
  'proposals.approval.field.engineer': 'エンジニア',
  'proposals.approval.field.affiliation': '所属区分',
  'proposals.approval.field.owner': '作成した会社',
  'proposals.approval.field.project': '案件',
  'proposals.approval.field.unitPrice': '提示単価（月額・円）',
  'proposals.approval.field.startDate': '開始日',
  'proposals.approval.field.workStyle': '稼働形態',
  'proposals.approval.field.skills': 'スキル（凍結）',
  'proposals.approval.field.careerCount': '経験内容（凍結）',
  'proposals.approval.field.createdBy': '作成者',
  'proposals.approval.field.elapsed': '経過時間',
  'proposals.approval.field.state': '状態',
  'proposals.approval.field.approver': '承認者',
  'proposals.approval.valueNone': '—',
  'proposals.approval.unitPriceUnset': '未設定（承認前に確認してください）',
  'proposals.approval.recipientUnset': '未設定',
  'proposals.approval.projectNotShared': '（案件名は公開されていません）',
  'proposals.approval.affiliation.host': '自社',
  'proposals.approval.affiliation.partner': '取引先',
  'proposals.approval.owner.host': '自社',
  'proposals.approval.createdByUnknown': '—',
  'proposals.approval.elapsed.minutesSuffix': ' 分',
  'proposals.approval.elapsed.hoursSuffix': ' 時間',
  'proposals.approval.elapsed.daysSuffix': ' 日',
  'proposals.approval.elapsed.justNow': '1 分未満',
  'proposals.approval.careerCount.unit': ' 行',
  'proposals.approval.frozenNotice.prefix': 'ここに表示する内容は ',
  'proposals.approval.frozenNotice.suffix': ' 時点で凍結された情報です。以後の台帳の更新は反映されていません。',
  // ゲート結果（`S-020` と同じ見せ方。docs/04 §5-3「5 種すべてで同じ見せ方」）。
  'proposals.approval.gate.layer.pii': 'PII 層',
  'proposals.approval.gate.layer.commerce': '商流層',
  'proposals.approval.gate.layer.consistency': '整合層',
  'proposals.approval.gate.verdict.PASS': '合格',
  'proposals.approval.gate.verdict.FAIL': '不合格',
  'proposals.approval.gate.verdict.RUNNING': '検査中',
  'proposals.approval.gate.running': '検査中です。結果が確定すると自動で表示されます。',
  'proposals.approval.gate.held': 'AI が上限到達で停止しているため検査を実行できません。上限がリセットされると自動的に再開します。整合層の機械照合の結果は確定して残ります。',
  'proposals.approval.gate.heldResetAtPrefix': '再開予定: ',
  'proposals.approval.gate.aiFailed': '検査を完了できなかったため承認できません。作成者がレビューを再依頼すると、あらためて検査されます。',
  'proposals.approval.gate.findingsTitle': '指摘（不合格の原因。元データの修正が必要です）',
  'proposals.approval.gate.findingsEmpty': '指摘はありません。',
  'proposals.approval.gate.warningsTitle': '警告（整合層の AI 指摘。合否には影響しません）',
  'proposals.approval.gate.warningsEmpty': '警告はありません。',
  'proposals.approval.gate.warningLabel': '警告',
  'proposals.approval.gate.warningsNote': '警告は承認を止めません。承認者が内容を確認したうえで判断してください。',
  'proposals.approval.gate.field.subject': '件名',
  'proposals.approval.gate.field.body': '本文',
  'proposals.approval.gate.field.snapshot': '凍結情報（経験内容）',
  'proposals.approval.gate.field.attachment': '添付',
  'proposals.approval.gate.field.public_summary': '公開用の記載',
  'proposals.approval.gate.field.project_name': '案件名',
  'proposals.approval.gate.field.requirement': '要件',
  'proposals.approval.gate.field.contract_document': '契約書',
  'proposals.approval.gate.offsetUnknown': '（箇所を特定できませんでした）',
  'proposals.approval.gate.failedLead': '検査で不合格のため承認できません。作成者が元データを修正すると再度検査されます。',
  'proposals.approval.gate.passedLead': '全層が合格しています。判断材料を確認のうえ承認してください。',
  'proposals.approval.gate.notRequested': 'この提案はまだレビューに出されていません。',
  // 送信先別プレビュー（docs/04 §5-2「提案先に届くメールの見え方をそのまま模す」）。
  'proposals.approval.preview.lead': '提案先に届く内容をそのまま表示しています。単価・エンド企業名・他社名と検出された箇所は色を付けて示します。',
  'proposals.approval.preview.subject': '件名',
  'proposals.approval.preview.body': '本文',
  'proposals.approval.preview.subjectEmpty': '（件名がありません）',
  'proposals.approval.preview.bodyEmpty': '（本文がありません）',
  'proposals.approval.preview.attachmentLabel': '添付',
  'proposals.approval.preview.attachmentNone': '添付はありません。',
  'proposals.approval.preview.highlightBlock': '指摘（不合格）',
  'proposals.approval.preview.highlightWarn': '警告',
  'proposals.approval.preview.end': 'プレビューはここまでです。',
  // 添付（`F-019 AC-3`: 添付されているのは CLEAN の版だけ）。
  'proposals.approval.attachment.present': '検査済み（CLEAN）のスキルシートの版が添付されています。',
  'proposals.approval.attachment.versionPrefix': '版 ',
  'proposals.approval.attachment.none': '添付はありません。',
  'proposals.approval.attachment.viewNote': 'スキルシートの閲覧・ダウンロードは監査ログに記録されます。',
  // 送信元ドメイン（`U-04`。承認はできるが送信できない旨）。
  'proposals.approval.sendingDomain.unverifiedNote': '送信元ドメインが未検証です。承認はできますが、検証が完了するまで送信はできません。',
  // 承認者欄（docs/04 §S-021「自動承認された提案の見え方」/ `F-021 AC-5`）。
  'proposals.approval.approver.system': 'システム（全層 PASS のため自動承認）',
  'proposals.approval.approver.unknownUser': 'ホストの承認者',
  'proposals.approval.approver.auditLink': '監査ログを開く',
  // 状態別の案内。
  'proposals.approval.state.approved.prefix': 'この提案はすでに承認されました（',
  'proposals.approval.state.approved.suffix': '）。',
  'proposals.approval.state.draft': 'この提案は下書きです。作成者がレビューに出すと、検査の後に承認できるようになります。',
  'proposals.approval.state.gateRunning': 'この提案は検査中です。結果が確定すると承認できるようになります。',
  'proposals.approval.state.gateFailed': '検査で不合格のため承認できません。作成者が元データを修正すると再度検査されます。',
  'proposals.approval.state.other.prefix': 'この提案は「',
  'proposals.approval.state.other.suffix': '」のため、承認・却下の操作はありません。',
  // アクション（承認 / 却下）。
  // ⚠️ 送信ジョブ（`F-022`。T-09-06）が入るまで、承認は送信を伴わない。「承認して送信」の語は T-09-06 で切り替える
  //    （押した瞬間に「送信済み」と見せない規律の裏返しで、起きないことを語に含めない）。
  'proposals.approval.action.approve': '承認する',
  'proposals.approval.action.approving': '承認しています…',
  'proposals.approval.action.approved': '承認しました。',
  'proposals.approval.action.reject': '却下（差し戻し）',
  'proposals.approval.action.rejectReasonLabel': '却下の理由（作成者に伝わります）',
  'proposals.approval.action.rejectSubmit': '却下して差し戻す',
  'proposals.approval.action.rejecting': '差し戻しています…',
  'proposals.approval.action.rejected': '却下しました。提案は下書きに戻りました。',
  'proposals.approval.action.rejectCancel': 'キャンセル',
  'proposals.approval.action.scrollRequired': '承認・却下は、プレビューの末尾まで確認すると選べるようになります。',
  'proposals.approval.action.openEditor': '提案の内容を開く',
  'proposals.approval.action.backHome': 'ホームに戻る',
  'proposals.approval.viewerNotice': '承認・却下はホストの営業担当・管理者が行います。',
  'proposals.approval.partnerNotice': 'ホスト宛の最終承認・却下はホスト側が行います。ここでは内容とゲート結果を確認できます。',
  'proposals.approval.deniedTitle': '承認・却下を行えません。',
  'proposals.approval.error.validation': '却下の理由を入力してください。',
  'proposals.approval.error.stale': '内容が変更されたため再検証が必要です。承認は成立していません。作成者があらためてレビューに出すと承認できます。',
  'proposals.approval.error.state': 'この提案は承認待ちではありません。承認・却下は成立していません。再読込して現在の状態をご確認ください。',
  'proposals.approval.error.forbidden': 'この操作を行う権限がありません。',
  'proposals.approval.error.generic': '処理できませんでした。提案の状態は変わっていません。',
  // 🔴 T-09-06: 送信（`F-022` / docs/05 §6.5 #43 / §10.2 / §10.4 / §10.5）。承認後の primary を「承認する」から切り替える。
  //    🔴 **押した瞬間に「送信済み」と見せない**（docs/05 §6.5 T-09-03 の決着）—— 202 は「受け付けた」であり、確定は
  //    送信ジョブが行う。文言は「受け付けた」「送信中」「送信済み」を区別する。
  //    🔴 「保留を無視して送る」「失敗したので再送する」の余地を文言でも作らない（`BR-21` / `BR-22`）。
  'proposals.approval.action.submit': '送信する',
  'proposals.approval.action.submitting': '送信を受け付けています…',
  'proposals.approval.action.submitRequested': '送信を受け付けました。送信中です。完了するとこの画面に反映されます。',
  'proposals.approval.action.submitLead': '承認済みの内容をそのまま提案先へ送信します。送信は 1 回だけ行われ、取り消せません。',
  'proposals.approval.action.submitScrollRequired': '送信は、プレビューの末尾まで確認すると選べるようになります。',
  'proposals.approval.state.submitting': 'この提案は送信中です。完了するとこの画面に反映されます。',
  'proposals.approval.state.submitted.prefix': 'この提案は送信済みです（',
  'proposals.approval.state.submitted.suffix': '）。',
  'proposals.approval.state.submitFailed':
    '送信に失敗しました。届いている可能性があるため、自動では再送しません。再送は送信失敗の一覧から人間の操作で行います。',
  // 🔴 T-09-08: `SUBMIT_FAILED` のときだけ描く `S-022` への導線（`docs/04` §S-021「送信失敗 → `S-022` への導線」）。
  'proposals.approval.action.openSendFailures': '送信失敗の一覧へ',
  'proposals.approval.sendHold.title': '送信は保留中です。',
  'proposals.approval.sendHold.sincePrefix': '保留開始: ',
  'proposals.approval.sendHold.openSendingDomain': '送信元ドメインの設定を開く',
  'proposals.approval.sendHold.openUsage': '利用量と上限を確認する',
  'proposals.approval.error.submitState': 'この提案は承認済みではないため送信できません。再読込して現在の状態をご確認ください。',
  'proposals.approval.error.sendBlocked':
    '送信ジョブを積めませんでした。同じ送信の失敗記録が残っています。運営者が確認するまで送信できません。',

  // --- 送信の保留（docs/05 §10.4 の `sendHold.{reasonKey}`。7 値 = `SEND_HOLD_REASON_KEYS`。T-09-06）---
  // 🔴 「壊れている」ではなく「保留中」として理由と次の一手を示す（`docs/04` `S-036` / `S-037` の規律）。
  // 🔴 `RATE_LIMIT`（テナントの利用量 = `S-038` へ導線あり）と `PROVIDER_QUOTA`（送信基盤 = 環境全体の制約。**お客様側の設定では
  //    解消しない**ため `S-038` への導線を出さない。`F-059 AC-7`）を混同しない。
  // 🔴 `GATE_STALE` だけは自動復帰しない（§10.5）。「あらためて送信してください」と人間の操作を求める。
  'sendHold.RATE_LIMIT': '本日のメール送信数が上限に達しているため保留中です。上限が回復すると自動で送信されます。',
  'sendHold.DOMAIN_UNVERIFIED': '送信元ドメインが未検証のため保留中です。検証が完了すると自動で送信されます。',
  'sendHold.ESIGN_DISCONNECTED': '電子署名が未接続のため保留中です。接続が完了すると自動で送信されます。',
  'sendHold.TENANT_SUSPENDED': '組織が停止中のため保留中です。停止が解除されると自動で送信されます。',
  // 🔴 T-10-01: 「送信を見送りました」と書かない —— 「見送り」は `LOST`（先方に見送られた）の語であり、保留を同じ語で呼ばない（docs/02 §7.11）。
  'sendHold.GATE_STALE':
    '承認後に内容または前提が変わった、あるいは送信までに時間が経ちすぎたため、送信を保留しました。自動では再送しません。内容の確認後にあらためて送信してください。',
  'sendHold.AI_COST_LIMIT': 'AI 利用の 1 日の上限に達しているため保留中です。上限が回復すると自動で送信されます。',
  'sendHold.PROVIDER_QUOTA': '送信基盤の混雑により保留中。お客様側の設定では解消しません。自動で再送されます。',

  // --- S-022 送信失敗一覧と再送（docs/04 §S-022 / `F-023` / docs/05 §6.5 #44 / §10.6。T-09-08）---
  // 🔴 **自動再送に相当する語を 1 つも置かない**（`F-023 AC-1` / `BR-22`）。「再試行」「自動で再送」「一括再送」の文言が無ければ
  //    画面にも作れない（`CLAUDE.md` §3.5 が文言を 1 箇所に集める副次的な効能）。
  // 🔴 **「応答不明」を「失敗」と同じ語にしない**（`docs/04` §S-022 失敗理由の語）—— 再送の判断が変わる。
  // 🔴 「空であることが正常」と分かる文言にする（`docs/04` §S-022 空状態）。
  'sendFailures.title': '送信失敗一覧',
  'sendFailures.breadcrumb.home': 'ホーム',
  'sendFailures.breadcrumb.current': '送信失敗一覧',
  'sendFailures.lead':
    '送信に失敗した提案（送信失敗）だけを表示します。保留中の提案・検査で不合格の提案・見送りになった提案はここには含まれません。再送は自動では行われず、人間の操作でのみ行います。',
  'sendFailures.summary.countPrefix': '未対応: ',
  'sendFailures.summary.countSuffix': ' 件',
  'sendFailures.summary.oldestPrefix': '最も古い失敗からの経過: ',
  'sendFailures.column.recipient': '提案先',
  'sendFailures.column.engineer': 'エンジニア',
  'sendFailures.column.project': '案件',
  'sendFailures.column.failureKind': '失敗理由',
  'sendFailures.column.lastAttemptAt': '最終試行日時',
  'sendFailures.column.elapsed': '経過時間',
  'sendFailures.column.attemptCount': '試行回数',
  // ✅ SP-22 段④（提案まわり。2026-10-03）: 操作列（`docs/04` §7.1「既定 8 列 + 操作列」/ §7.8 の統一語）。
  // 🔴 ここは**失敗の内容を見る**導線であって再送ではない（再送は §7.6 のとおり確認ステップを伴う別操作）。
  'sendFailures.column.action': '操作',
  'sendFailures.panel.open': '内容を見る',
  // 🔴 並び順は**サーバが確定させている**（`listProposals` に `order: 'UPDATED_ASC'` を渡す =
  //    `updated_at` **昇順** = **失敗が古い順**。`apps/web/lib/proposals/send-failures.ts` の
  //    `SEND_FAILURE_LIST_ORDER` / `docs/05` §6.5 #44）。選べる形にしない。
  // 🔴 **「新しい順」と書かない**（2026-10-03 のレビュー指摘 = 実害）。`S-022` の目的は
  //    「`SUBMIT_FAILED` を放置させない」であり、**最上行が「最も古い = 最も長く放置されていて
  //    最も危ない」**ことが唯一の読み方である。逆を書くと優先順位の読みが反転する。
  // 🔴 このキーは `send-failure-rows.ts` が `SEND_FAILURE_ORDER_NOTE_KEYS[SEND_FAILURE_LIST_ORDER]`
  //    で引く。並びを変えるとその表がコンパイルエラーになるので、文言だけが取り残されない。
  'sendFailures.orderNote': '最終試行の古い順（放置が長い順）に表示しています。',
  // 🔴 件数バーの母集団の 1 行。**件数を入れない**（件数は `sendFailures.summary.count*` が持つ。
  //    同じ数字を 2 箇所に出すと、どちらが正かを読み手が確かめなければならなくなる）。
  // 🔴 **母集団を過大に述べない**（2026-10-03 のレビュー指摘）。この表は `state: ['SUBMIT_FAILED']` の
  //    1 条件であり、`GATE_FAILED` / `LOST` / `DECLINED` / 保留中の `APPROVED` は出ない（`F-024 AC-2`）。
  'sendFailures.population': '送信に失敗した提案（自社）',
  'sendFailures.attemptCountSuffix': ' 回',
  'sendFailures.valueNone': '—',
  'sendFailures.failureKind.UNKNOWN': '応答不明（到達したか確認できない）',
  'sendFailures.failureKind.DOMAIN_UNVERIFIED': '送信元ドメインが未検証',
  'sendFailures.failureKind.AUTH': '認証エラー',
  'sendFailures.failureKind.RECIPIENT': '宛先アドレスが無効',
  'sendFailures.failureKind.RATE': '送信上限に達した',
  'sendFailures.failureKind.PROVIDER': '外部サービスの障害',
  'sendFailures.failureKind.RESERVATION_CONFLICT': '試行の記録に競合（この実行では送信していません）',
  'sendFailures.failureKind.OTHER': '送信に失敗した',
  'sendFailures.failureKind.NONE': '失敗理由の記録がありません',
  'sendFailures.note.unknown':
    '応答不明は「失敗」とは別です。送信要求は外部に届いた可能性があります。再送の前に、先方に届いていないことを必ず確認してください。',
  'sendFailures.note.reservationConflict':
    '同じ試行の記録が別の実行に取られていました。試行の記録（成功していないか）を確認してから再送してください。',
  'sendFailures.note.repeated': '繰り返し失敗しています。運営に問い合わせてください。',
  'sendFailures.empty': '送信に失敗した提案はありません。',
  'sendFailures.empty.lead': 'この一覧が空であることが正常な状態です。送信に失敗した提案が発生すると、ここに表示されます。',
  'sendFailures.error.title': '送信失敗の一覧を取得できませんでした。',
  'sendFailures.error.retry': 'もう一度試す',
  'sendFailures.loading': '送信失敗の一覧を読み込んでいます…',
  'sendFailures.detail.title': '選択した提案',
  'sendFailures.detail.select': '行を選ぶと、ここに失敗の理由と再送の操作を表示します。',
  'sendFailures.detail.failureKind': '失敗理由',
  'sendFailures.detail.failureKindRaw': '種別コード',
  'sendFailures.detail.lastAttemptAt': '最終試行日時',
  'sendFailures.detail.attemptCount': '試行回数',
  'sendFailures.detail.unitPrice': '提示単価',
  'sendFailures.detail.openApproval': '提案の内容を確認する',
  'sendFailures.detail.openDetail': '提案の詳細を見る',
  'sendFailures.detail.openSendingDomain': '送信元ドメインを設定する',
  'sendFailures.resend': '再送する',
  'sendFailures.resend.confirmTitle': 'この提案は先方に届いている可能性があります。',
  'sendFailures.resend.confirmLead':
    '届いていないことを確認してから再送してください。再送すると、承認済みの内容がそのまま提案先へもう一度送られます。',
  'sendFailures.resend.acknowledge': '先方に届いていないことを確認しました',
  'sendFailures.resend.reasonLabel': '再送の理由（提案の履歴に残ります）',
  'sendFailures.resend.confirmSubmit': '確認のうえ再送する',
  'sendFailures.resend.confirmCancel': 'キャンセル',
  'sendFailures.resend.submitting': '再送を受け付けています…',
  'sendFailures.resend.error.validation': '確認のチェックと再送の理由の両方が必要です。',
  'sendFailures.resend.error.state': 'この提案は送信失敗の状態ではありません。再読込して現在の状態をご確認ください。',
  'sendFailures.resend.error.forbidden': '再送を行う権限がありません。',
  'sendFailures.resend.error.sendBlocked':
    '送信ジョブを積めませんでした。同じ送信の失敗記録が残っています。運営者が確認するまで送信できません。',
  'sendFailures.resend.error.generic': '再送を受け付けられませんでした。提案の状態は変わっていません。',
  'sendFailures.viewerNotice': '再送はホストの営業担当・管理者が行います。',
  'sendFailures.deniedTitle': '再送を行えません。',
  'sendFailures.attempt.title': '試行ごとの記録',
  'sendFailures.attempt.status.RESERVED': '予約済み（確定していません）',
  'sendFailures.attempt.status.SUCCEEDED': '成功（相手に届いています）',
  'sendFailures.attempt.status.FAILED': '失敗',
  'sendFailures.attempt.status.UNKNOWN': '応答不明（届いた可能性があります）',

  // --- S-019 提案一覧（docs/04 §S-019 / `F-024 AC-2` `AC-3` / docs/05 §6.5 #45。T-09-09）---
  // 🔴 T2（モバイル閲覧可）。**4 つの「うまくいかなかった」は別の語・別の区分**（`GATE_FAILED` = 差し戻し（検査で不合格）/
  //    `SUBMIT_FAILED` = 送信失敗 / `LOST` = 見送り / 案件提案の `DECLINED` = 依頼を辞退。`BR-23` / `BR-60`）。いずれか 2 つを
  //    1 つの語にまとめた文言（「失敗」「失効」）は存在しない。状態の語そのものは `proposals.state.*`（S-020 と共通）。
  // 🔴 案件提案の 5 状態は**別のブロック**の語（`proposals.list.requestState.*`）。`DECLINED` を `Proposal` の `WITHDRAWN`（辞退）と
  //    同じ語にしない（`docs/04` §S-019「区分名も別の語にする」）。
  // 🔴 保留（`APPROVED` + 保留理由）は `SUBMIT_FAILED` と別の語（docs/05 §10.4「失敗率の指標に混入させない」）。
  // 🔴 一括承認・一括送信・自動再送に相当する語を持たない（`BR-50`。一括承認は本タスクでは置かない）。
  'proposals.list.title': '人材提案一覧',
  // ⚠️ T-22-09: 同上（入口は `SummaryStrip` の `進行中の提案` の値）。🔴 キーは消さない（`U-22`）。
  'proposals.list.open': '提案の一覧を開く',
  'proposals.list.breadcrumb.home': 'ホーム',
  'proposals.list.breadcrumb.current': '人材提案一覧',
  // 🔴 `docs/04` §3.2 項目 2「一覧の母集団を 1 行で明示」。件数は境界適用後（自社スコープ内。`F-004 AC-4`）。
  'proposals.list.lead.host': 'この一覧には、自社と取引先が作成したすべての提案が表示されます。',
  'proposals.list.lead.partner': 'この一覧には、御社が作成した提案のみが表示されます。',
  'proposals.list.total.prefix': '該当 ',
  'proposals.list.total.suffix': ' 件',
  'proposals.list.filter.legend': '絞り込み',
  'proposals.list.filter.states': '提案の状態（複数選択可）',
  'proposals.list.filter.q': '提案先・案件名で検索',
  'proposals.list.filter.apply': '絞り込む',
  'proposals.list.filter.clear': '条件を解除する',
  'proposals.list.filter.countPrefix': '（',
  'proposals.list.filter.countSuffix': '）',
  // 🔴 案件提案（`ProposalRequest`）の件数は提案と別のブロック。導線は `S-017`（案件提案の一覧）へ。
  'proposals.list.requests.title': '案件提案（提案とは別の区分）',
  'proposals.list.requests.lead': '案件提案は、応諾されて提案が作成されるまで提案ではありません。内訳は案件提案の一覧で確認できます。',
  'proposals.list.requests.open': '案件提案の一覧を開く',
  'proposals.list.requestState.REQUESTED': '返答待ち',
  'proposals.list.requestState.ACCEPTED': '応諾',
  'proposals.list.requestState.DECLINED': OUTCOME_LABELS.DECLINED,
  'proposals.list.requestState.WITHDRAWN_BY_HOST': '取り下げ',
  'proposals.list.requestState.EXPIRED': '期限切れ',
  'proposals.list.column.recipient': '提案先',
  'proposals.list.column.engineer': 'エンジニア',
  'proposals.list.column.project': '案件',
  'proposals.list.column.state': '状態',
  'proposals.list.column.unitPrice': '単価',
  'proposals.list.column.createdBy': '作成者',
  'proposals.list.column.updatedAt': '最終更新',
  'proposals.list.column.elapsed': '経過時間',
  'proposals.list.owner.host': '自社',
  'proposals.list.recipient.unset': '提案先が未設定',
  'proposals.list.project.notShared': '（案件名は公開されていません）',
  'proposals.list.engineer.unknown': '（凍結情報なし）',
  'proposals.list.createdBy.unknown': '—',
  'proposals.list.valueNone': '—',
  // 🔴 保留の注記。`SUBMIT_FAILED`（送信失敗）とは別の語・別の印。
  'proposals.list.hold.badge': '送信を保留中',
  // 🔴 `検査中` / `送信中` の行の進行中の表現。`送信中` は片道であり自動で `承認済み` に戻らない（`F-022 AC-2`）。
  'proposals.list.inProgress': '進行中',
  'proposals.list.stuckSubmitting': '送信中のまま 30 分以上経過しています。運営側でも検知されています。',
  // 🔴 `SUBMIT_FAILED` が 1 件以上あるときだけ描く `S-022` への導線。
  'proposals.list.openSendFailures': '送信失敗の一覧へ',
  'proposals.list.empty': 'まだ提案がありません。',
  'proposals.list.empty.lead': '案件の候補検索から提案を作成できます。',
  'proposals.list.empty.openProjects': '案件一覧を開く',
  'proposals.list.filtered.empty': '条件に一致する提案はありません。',
  'proposals.list.nextPage': '次のページ',
  'proposals.list.firstPage': '最初のページに戻る',
  'proposals.list.error.title': '提案の一覧を取得できませんでした。',
  'proposals.list.error.retry': 'もう一度試す',
  'proposals.list.loading': '提案の一覧を読み込んでいます…',

  // --- S-023 提案の詳細と履歴（docs/04 §S-023 / `F-024` `F-025` / docs/05 §6.5 #46 / #47。T-09-09）---
  // 🔴 T2（モバイル閲覧可）。状態と単価は折りたたみの外（`docs/04` §S-023 デバイス別）。
  // 🔴 履歴は `ProposalEvent` の `kind` と `note` の接頭辞ごとに描き分ける（遷移 / 承認 / 再送 / 送信失敗 / 下書きの更新 / メモ）。
  //    自動承認は「システム（全層 PASS のため）」（`F-021 AC-5`）。
  // 🔴 「最新の情報に更新する」に相当する語を持たない（凍結内容は台帳の現在値で上書きしない。`F-019 AC-5`）。
  // 🔴 取引先には承認者・送信試行・作成会社の語を出さない（型に無いので描く枝が書けない）。
  'proposals.detail.title': '提案の詳細と履歴',
  'proposals.detail.breadcrumb.home': 'ホーム',
  'proposals.detail.breadcrumb.list': '人材提案一覧',
  'proposals.detail.breadcrumb.current': '詳細',
  'proposals.detail.notFound': 'この提案は見つかりません。URL をご確認ください。',
  'proposals.detail.partnerNotice': 'この画面には、御社が作成した提案の内容と履歴が表示されます。',
  'proposals.detail.section.header': '概要',
  'proposals.detail.section.hold': '送信の保留',
  'proposals.detail.section.timeline': '履歴',
  'proposals.detail.section.frozen': '凍結内容',
  'proposals.detail.section.gate': 'ゲート結果',
  'proposals.detail.section.actions': '次の操作',
  'proposals.detail.section.note': 'メモを追加',
  'proposals.detail.field.state': '状態',
  'proposals.detail.field.approver': '承認者',
  'proposals.detail.field.submittedAt': '送信日時',
  'proposals.detail.field.sendAttempts': '送信試行',
  'proposals.detail.field.lastFailure': '最終失敗理由',
  'proposals.detail.sendAttempts.none': '送信試行はありません。',
  'proposals.detail.sendAttempts.countSuffix': ' 回',
  'proposals.detail.sendAttempts.lastPrefix': '最終: ',
  'proposals.detail.attemptStatus.RESERVED': '予約済み',
  'proposals.detail.attemptStatus.SUCCEEDED': '成功',
  'proposals.detail.attemptStatus.FAILED': '失敗',
  'proposals.detail.attemptStatus.UNKNOWN': '応答不明',
  'proposals.detail.timeline.actor.system': 'システム',
  'proposals.detail.timeline.actor.systemAutoApprove': 'システム（全層 PASS のため）',
  'proposals.detail.timeline.actor.unknownUser': '（不明な利用者）',
  'proposals.detail.timeline.kind.created': '提案を作成',
  'proposals.detail.timeline.kind.transition': '状態の変更',
  'proposals.detail.timeline.kind.approval': '承認',
  'proposals.detail.timeline.kind.reject': '却下（下書きに差し戻し）',
  'proposals.detail.timeline.kind.resend': '再送',
  'proposals.detail.timeline.kind.sendFailure': OUTCOME_LABELS.SUBMIT_FAILED,
  'proposals.detail.timeline.kind.draftUpdated': '下書きを更新',
  'proposals.detail.timeline.kind.note': 'メモ',
  'proposals.detail.timeline.kind.other': '記録',
  'proposals.detail.timeline.transition.arrow': ' → ',
  'proposals.detail.timeline.approval.gatePrefix': '検査 #',
  'proposals.detail.timeline.resend.reasonPrefix': '理由: ',
  'proposals.detail.timeline.sendFailure.kindPrefix': '種別: ',
  'proposals.detail.timeline.draftUpdated.fieldsPrefix': '変更した項目: ',
  'proposals.detail.timeline.attachmentPrefix': '添付の版: ',
  'proposals.detail.frozen.careers.middle': ' 時点の経験内容 — ',
  'proposals.detail.frozen.careers.suffix': ' 行',
  'proposals.detail.frozen.careers.empty': '凍結された経験内容はありません（0 行）。',
  'proposals.detail.frozen.subject': '件名',
  'proposals.detail.frozen.body': '本文',
  'proposals.detail.frozen.empty': '（未入力）',
  'proposals.detail.frozen.attachment': '添付',
  'proposals.detail.frozen.attachment.present': 'スキルシートの版を添付',
  'proposals.detail.frozen.attachment.none': '添付なし',
  // 🔴 状態に応じた導線。**「ゲートの FAIL を無視して送信」に相当する語は無い**（`BR-18`）。
  'proposals.detail.action.openEditor': '下書きを編集する',
  // 🔴 T-09-03 の申し送り: 却下（#42）で `DRAFT` に戻った提案は、内容を変えずに再依頼すると 422 `GATE_ALREADY_COMPLETED` になる
  //    （`review_gates` の DONE / PASS 行が残るため。docs/05 §11.10 ⑤）。事実をそのまま伝える。
  'proposals.detail.action.rejectedLead': 'この提案は却下されて下書きに戻っています。内容を変更してからレビューに出してください。',
  'proposals.detail.action.gateFailedLead': '検査で不合格のため差し戻されています。元データを修正してから、あらためてレビューに出してください。',
  'proposals.detail.action.openApproval': '承認画面を開く',
  'proposals.detail.action.openSubmit': '送信する（承認画面）',
  'proposals.detail.action.openSendFailures': '送信失敗の一覧へ',
  'proposals.detail.action.openInterview': '商談の記録（面談・結果）',
  'proposals.detail.action.none': 'この状態で行える操作はありません。',
  'proposals.detail.note.label': 'メモ（提案の履歴に残ります）',
  'proposals.detail.note.lead': 'メモは状態を変えません。誰が・いつ・何をしたかの記録として履歴に残ります。',
  'proposals.detail.note.submit': 'メモを追加する',
  'proposals.detail.note.submitting': '追加しています…',
  'proposals.detail.note.added': 'メモを追加しました。',
  'proposals.detail.note.viewerNotice': '閲覧専用のロールではメモを追加できません。',
  'proposals.detail.note.forbiddenNotice': 'この提案にメモを残せるのは、作成者とホストの営業担当・管理者です。',
  'proposals.detail.note.error.validation': 'メモを入力してください（2,000 文字以内）。',
  'proposals.detail.note.error.forbidden': 'この提案にメモを残す権限がありません。',
  'proposals.detail.note.error.generic': 'メモを追加できませんでした。提案の状態は変わっていません。',
  'proposals.detail.deniedTitle': 'メモの追加を行えません。',
  // ✅ T-12-14 ②③: `S-023` セクション 4「ゲート結果の履歴」（実行ごと。docs/05 §6.5 #40b / `F-020 AC-7`）と、
  //    履歴タイムライン・履歴の折りたたみ（docs/04 §10.3 の共通規約「直近 10 行 + 「すべて表示」」）。
  // 🔴 「すべて表示」に件数を混ぜない（「他 N 件」は `F-004 AC-3` / `AC-4` の走査が禁じる語）。
  'proposals.detail.showAll': 'すべて表示',
  'proposals.detail.gateHistory.section': 'ゲート結果の履歴',
  'proposals.detail.gateHistory.lead': '実行ごとの層別結果です。再実行しても上書きされず、履歴として残ります。',
  'proposals.detail.gateHistory.executedAt.prefix': '実行日時: ',
  // 🔴 HELD は「未実行」であり不合格ではない（`F-027 AC-5` / `CLAUDE.md` §4.2「失敗と保留を混同しない」）。
  'proposals.detail.gateHistory.held.prefix': '上限到達で未実行（保留開始: ',
  'proposals.detail.gateHistory.held.suffix': '）',
  'proposals.detail.gateHistory.matchesCurrent': '現在の内容に対する結果',
  'proposals.detail.gateHistory.previousContent': '以前の内容に対する結果',
  // 🔴 整合層の機械照合の合否（`findings`）と AI の警告（`aiWarnings`）は別の見出し（`CLAUDE.md` §3.3 第 3 層 / docs/02 申し送り 5）。
  'proposals.detail.gateHistory.warningsTitle': 'AI の警告（合否に影響しません）',
  // 🔴 `aiFailed` は PII 層・商流層の不合格とは別物（判定不能）。「検査を完了できなかった」の語で区別する（`S-021` と同じ）。
  'proposals.detail.gateHistory.aiFailed': '検査を完了できなかった実行です（AI の応答が得られませんでした）。元データの不備による不合格ではありません。',

  // --- S-024 商談結果の記録（docs/04 §S-024 / `F-025` / docs/05 §6.5 #48。T-09-10）---
  // 🔴 T1（モバイル完結）。面談日程の確定・面談実施・結果待ち・結果の確定（決定 / 見送り）・辞退を、
  //    人間の操作で #48 に記録する。🔴 **結果はシステムが自動で確定しない**（`F-025 AC-1`）—— 「期限で自動的に」
  //    「未返答のため自動で見送り」に相当する語を 1 つも置かない。
  // 🔴 「見送り」（`LOST`）は「送信失敗」「検査で不合格」「依頼を辞退」と別の語（`F-025 AC-3` / `BR-23`）。
  //    状態の語そのものは `proposals.state.*`。
  // 🔴 `note` の組み立てに使う語（`note.*`）は #48 の `note` にそのまま入り、`S-023` の履歴に自由記述として描かれる
  //    （接頭辞ではない。`events.ts` の分類の印〔`REVIEW_GATE:` 等〕と衝突しない日本語の語にする）。
  'proposals.interview.title': '商談結果の記録',
  'proposals.interview.breadcrumb.home': 'ホーム',
  'proposals.interview.breadcrumb.list': '人材提案一覧',
  'proposals.interview.breadcrumb.detail': '提案の詳細',
  'proposals.interview.breadcrumb.current': '商談結果の記録',
  'proposals.interview.notFound': 'この提案は見つかりません。URL をご確認ください。',
  'proposals.interview.lead':
    '面談の日程・実施・結果は、電話や対面で決まった事実を人が記録します。システムが結果を自動で確定することはありません。',
  'proposals.interview.partnerNotice': '御社が作成した提案について、面談実施と辞退を記録できます。面談日程の確定と結果の確定はホストが行います。',
  'proposals.interview.section.summary': '対象の提案',
  'proposals.interview.section.recent': '直近の履歴',
  'proposals.interview.section.operations': '次に記録できる操作',
  'proposals.interview.field.state': '現在の状態',
  'proposals.interview.recent.empty': '履歴はまだありません。',
  'proposals.interview.recent.openDetail': '履歴をすべて見る（提案の詳細）',
  'proposals.interview.backToDetail': '提案の詳細へ戻る',
  // 操作（ボタンの語）。状態ごとに出るのは遷移表と立場で決まる（`interview-rows.ts`）。
  'proposals.interview.operation.SCHEDULE': '面談日程を確定する',
  'proposals.interview.operation.INTERVIEWED': '面談実施を記録する',
  'proposals.interview.operation.RESULT_PENDING': '結果待ちにする',
  'proposals.interview.operation.WON': '決定を記録する',
  'proposals.interview.operation.LOST': '見送りを記録する',
  'proposals.interview.operation.WITHDRAWN': '辞退を記録する',
  // 入力欄。
  'proposals.interview.input.scheduledAt': '面談日時',
  'proposals.interview.input.interviewedOn': '面談実施日',
  'proposals.interview.input.memo': '要点（任意）',
  'proposals.interview.input.reason': '理由の要点（任意）',
  'proposals.interview.input.memoHint': 'ここに書いた内容だけが履歴に残ります。単価・本文・氏名は自動では含まれません。',
  'proposals.interview.notePreview': '履歴に残る記録',
  'proposals.interview.notePreview.none': '（記録の本文なし。状態の変更だけが履歴に残ります）',
  // 🔴 `note` の組み立て（画面が組む自由記述。接頭辞ではない）。
  'proposals.interview.note.scheduled': '面談日程: ',
  'proposals.interview.note.interviewed': '面談実施: ',
  'proposals.interview.note.won': '結果: 決定',
  'proposals.interview.note.lost': `結果: ${OUTCOME_LABELS.LOST}`,
  'proposals.interview.note.withdrawn': GLOSSARY.decline,
  'proposals.interview.note.separator': ' / ',
  'proposals.interview.note.reasonOpen': '（',
  'proposals.interview.note.reasonClose': '）',
  'proposals.interview.submit': '記録する',
  'proposals.interview.submitting': '記録しています…',
  'proposals.interview.cancel': 'キャンセル',
  // 🔴 終端（決定 / 見送り / 辞退）は戻れないので確認ステップを置く。
  'proposals.interview.confirm.title': 'この記録は取り消せません',
  'proposals.interview.confirm.lead.WON': '決定として確定します。確定後にこの提案の状態を変えることはできません。',
  'proposals.interview.confirm.lead.LOST': '見送りとして確定します。確定後にこの提案の状態を変えることはできません。',
  'proposals.interview.confirm.lead.WITHDRAWN': '辞退として記録します。記録後にこの提案の状態を変えることはできません。',
  'proposals.interview.confirm.submit': '確定する',
  'proposals.interview.confirm.cancel': 'キャンセル',
  'proposals.interview.recorded': '記録しました。',
  'proposals.interview.recorded.statePrefix': '現在の状態: ',
  // 終端・記録できない状態の注記。
  'proposals.interview.closed.WON': 'この提案は「決定」として記録されています。',
  // 🔴 `F-025 AC-2`: `WON` は稼働（`Assignment`）を登録できる状態になる。Phase 1 は記録のみで、接続は Phase 2（`F-042`）。
  'proposals.interview.closed.WON.assignmentNote': '稼働の登録（契約満了日と延長確認の管理）は Phase 2 で接続されます。ここでは結果の記録までを行います。',
  'proposals.interview.closed.LOST': 'この提案は「見送り」として記録されています。',
  'proposals.interview.closed.WITHDRAWN': 'この提案は「辞退」として記録されています。',
  'proposals.interview.notRecordable': 'この提案はまだ送信されていないため、商談の記録はできません。送信後にこの画面から記録できます。',
  'proposals.interview.operations.none': 'いまの立場で記録できる操作はありません。',
  'proposals.interview.viewerNotice': '閲覧専用のロールでは商談結果を記録できません。',
  'proposals.interview.deniedTitle': '商談結果の記録を行えません。',
  // エラー（応答コード / HTTP 状態で選ぶ）。
  'proposals.interview.error.validation': '入力内容をご確認ください。',
  'proposals.interview.error.state.prefix': 'この操作はいまの状態では実行できません（現在: ',
  'proposals.interview.error.state.suffix': '）。実行できる操作を読み直しました。',
  'proposals.interview.error.forbidden': 'この操作を行う権限がありません。',
  'proposals.interview.error.conflict': 'いまは記録を行えません。提案の状態は変わっていません。',
  'proposals.interview.error.generic': '記録できませんでした。提案の状態は変わっていません。',

  // --- S-015 匿名共有の設定（取引先）（docs/04 §S-015 / `F-016` / docs/05 §6.4 #29。T-08-02 → T-11-11 で 1 表 + 検索 + ページング）---
  // 🔴 **煽らない。** 「共有すると案件が見つかりやすくなります」に相当する語を 1 つも置かない
  //    （`docs/04` §S-015 空状態。共有は既定オフで、主導権は最後まで取引先にある）。
  // 🔴 **「一括で共有可にする」に相当する語を置かない**（`F-016 AC-1` / `BR-53`）。
  //    文言が無ければ画面にも作れない（`CLAUDE.md` §3.5 が文言を 1 箇所に集める副次的な効能）。
  'engineerShares.title': '匿名共有の設定',
  'engineerShares.open': '匿名共有の設定を開く',
  // 🔴 パンくずの語は画面群ごとに持つ（`engineers.breadcrumb.*` / `projects.breadcrumb.*` と
  //    同じ規律。キーを共有すると、片方だけ言い換えたくなったときに両方が動く）。
  'engineerShares.breadcrumb.home': 'ホーム',
  'engineerShares.breadcrumb.current': '匿名共有の設定',
  // 🔴 `docs/04` §S-015 セクション 1「説明ブロック（常設）」の本文そのもの。
  //    非開示の列挙に**経験内容**が入っているのは 2026-09-10 の Issue #35 = A による
  //    （`F-008 AC-7` / `BR-55`）。列挙を削らないこと —— 取引先は自分で確かめる術を失う。
  'engineerShares.lead':
    '共有可にすると、ホストの候補一覧に匿名で表示されます。実名・貴社名・スキルシート・経験内容（従事期間・役割・業務内容・使用技術）は、貴社が提案を作成するまで開示されません。いつでも解除でき、解除した時点で表示されなくなります。',
  // 🔴 T-11-11（`docs/04` 改訂 12 / `U-15`）: 「共有中の一覧」「共有していない一覧」の 2 表を 1 表 + 共有状態フィルタに改めた。
  //    旧 `engineerShares.section.shared` / `.notShared` はその改訂で撤去し、一覧の見出しは `.section.list` の 1 つになった。
  // 🔴 SP-22 段④: **母集団の 1 行**（`docs/04` §3.2 項目 2 / `Toolbar` の `population`）。
  //    🔴 **件数を含めない** —— `docs/04` §S-015 と `docs/05` §4.8 が総件数・残件数・「あと N 件」を
  //    禁じている（この画面は `total` を持たない）。語は母集団の範囲だけを肯定形で述べる。
  'engineerShares.population': '御社が登録した人材',
  // 🔴 SP-22 段④: **並び順の説明**（件数バーの右端。`S-005` / `S-010` と同じ形）。
  //    🔴 `docs/04` §S-015 の「並び順は決定的」の 2 通りをそのまま書く（選べる形にはしない ——
  //    `?sort=` は `#29` の query に無い）。
  'engineerShares.orderNote.shared': '共有開始日の新しい順に表示しています。',
  'engineerShares.orderNote.default': '更新日の新しい順に表示しています。',
  'engineerShares.section.list': '人材の一覧',
  'engineerShares.section.preview': '開示プレビュー',
  'engineerShares.column.name': '氏名（貴社内の表示）',
  'engineerShares.column.state': '共有状態',
  'engineerShares.column.sharedOn': '共有開始日',
  'engineerShares.column.proposalRequestCount': '受け取った案件提案',
  'engineerShares.column.availability': '稼働可能時期',
  'engineerShares.column.action': '操作',
  'engineerShares.countUnit': '件',
  // 🔴 空状態（`docs/04` §S-015）。**「共有しないと機会が来ない」と書かない。**
  'engineerShares.shared.empty': '共有している人材はいません。',
  // 🔴 `docs/04` §S-015（2026-09-17）の 4 通りの空状態。`共有していない`・条件なし・0 件は事実のみを述べる。
  'engineerShares.notShared.empty': '登録されている人材はすべて共有中です。',
  'engineerShares.shared.empty.showNotShared': '共有していない人材を表示',
  'engineerShares.filtered.empty': '条件に一致する人材はいません。',
  'engineerShares.filtered.activeFilters': '効いている条件',
  'engineerShares.filtered.removeSuffix': 'を外す',
  'engineerShares.ledger.empty': '人材がまだ登録されていません。',
  'engineerShares.ledger.register': '人材を登録する',
  'engineerShares.preview.select': '人材を選ぶと、ホストに表示される内容をここで確認できます。',
  // 🔴 `docs/04` §5-2:「丸める前の値を並置して見せない」。何が出ないかを本文で明示する。
  'engineerShares.preview.note':
    'ホストに表示されるのは次の 5 項目だけです。値はいずれも丸めた後のものです。',
  'engineerShares.preview.careersNote': '経歴は開示されません。',
  // 🔴 [Issue #88] **共有していない人材のプレビューを「公開されている」と読める形にしない。**
  //    同じ器を共有中と未共有の両方に使うため、**どちらであるかを 1 行で言い切る**
  //    （時制だけが違う 2 文であり、片方を消すと「いま見えているのか」が分からなくなる）。
  'engineerShares.preview.stateShared': 'ホストにはいま、次のように表示されています。',
  'engineerShares.preview.stateNotShared':
    'この人材はまだ共有していません。共有可にすると、ホストには次のように表示されます。',
  // 共有可にする確認ステップ（`docs/04` §S-015「操作と結果」）。
  'engineerShares.share': '共有可にする',
  'engineerShares.share.confirmTitle': 'この内容がホストに表示されます',
  'engineerShares.share.confirmSubmit': '共有可にする',
  'engineerShares.share.confirmCancel': 'キャンセル',
  'engineerShares.share.submitting': '設定しています…',
  // 解除（確認は 1 段。`docs/04` §S-015「解除は安全側の操作」）。
  'engineerShares.revoke': '共有を解除する',
  'engineerShares.revoke.confirmTitle': '共有を解除しますか',
  'engineerShares.revoke.confirmLead':
    '解除した時点で、ホストの候補一覧に表示されなくなります。あとから共有可に戻せます。',
  'engineerShares.revoke.confirmSubmit': '解除する',
  'engineerShares.revoke.confirmCancel': 'キャンセル',
  'engineerShares.revoke.submitting': '解除しています…',
  'engineerShares.error.save': '設定を変更できませんでした。',
  // 🔴 「反映まで数分かかります」に相当する語を置かない（`docs/04` §S-015 非同期処理の表現）。
  //    キャッシュを持たない設計であり、解除は即時に反映される。
  'engineerShares.error.retryNote': '設定は変わっていません。もう一度お試しください。',
  'engineerShares.deniedTitle': '共有の設定を変更できません。',
  // --- T-11-11: 検索条件（氏名 / 稼働可能時期 / 共有状態）とカーソルページング（`docs/04` §S-015 改訂 12）---
  // 🔴 3 条件が最小で最大（スキル・単価・勤務地を足さない。探索は `S-005` の領分）。
  // 🔴 総件数・残件数・「あと N 件」に相当する語を置かない（`docs/05` §4.8。`S-005` #15 と同じ契約）。
  'engineerShares.search.legend': '検索条件',
  'engineerShares.search.q': '氏名',
  'engineerShares.search.availableBy': '稼働可能時期（この日までに稼働可能）',
  'engineerShares.search.shared': '共有状態',
  'engineerShares.search.submit': '検索',
  'engineerShares.search.clear': '条件を解除',
  'engineerShares.filter.shared': '共有中',
  'engineerShares.filter.notShared': '共有していない',
  'engineerShares.filter.all': 'すべて',
  // 一覧の「共有状態」列。🔴 `共有中` フィルタ中に解除した行はその場に残し `解除しました` と示す（次の検索で消える）。
  'engineerShares.state.shared': '共有中',
  'engineerShares.state.notShared': '未共有',
  'engineerShares.state.revokedNow': '解除しました',
  'engineerShares.state.deleted': '削除済み',
  // 「次の 50 件」（取得済みの行の下に追加。無限スクロールにしない）。
  'engineerShares.loadMore': '次の 50 件',
  'engineerShares.loadMore.loading': '取得しています…',
  'engineerShares.loadMore.error': '続きを取得できませんでした。',
  'engineerShares.loadMore.retry': 'もう一度試す',
  // 🔴 `CURSOR_MODE_MISMATCH`（400。docs/05 §6.4「#29 の改訂」）。画面は条件を変えるたびにカーソルを捨てるので、
  //    利用者が通常操作でここへ到達することはない（改竄・流用した URL への応答）。
  'error.engineerShares.cursorModeMismatch':
    '一覧の続きの位置が共有状態の条件と合いません。最初のページから表示し直してください。',

  // --- 都道府県（JIS X 0401。コードの出所は `@ses/domain` の `PREFECTURE_CODES`）---
  // 🔴 コードと文言キーの対応は `apps/web/lib/format/prefectures.ts` の `PREFECTURE_MESSAGE_KEYS`
  //    （`Record<PrefectureCode, MessageKey>`）が持つ（T-06-01 で `lib/engineers/labels.ts` から
  //    移した。案件〔`S-012`〕も同じ写像を使うため、機能モジュールに置かない）。
  //    全 47 件が空でない表示名を引けることは `apps/web/lib/engineers/labels.test.ts` が確認する
  //    （検証は移さない —— 台帳の他の値集合と同じテストで一緒に見るほうが、片方だけ更新される事故が減る）。
  //    突き合わせを本パッケージに置かないのは `@ses/i18n` に `@ses/domain` への依存を足さないためである。
  'prefecture.01': '北海道',
  'prefecture.02': '青森県',
  'prefecture.03': '岩手県',
  'prefecture.04': '宮城県',
  'prefecture.05': '秋田県',
  'prefecture.06': '山形県',
  'prefecture.07': '福島県',
  'prefecture.08': '茨城県',
  'prefecture.09': '栃木県',
  'prefecture.10': '群馬県',
  'prefecture.11': '埼玉県',
  'prefecture.12': '千葉県',
  'prefecture.13': '東京都',
  'prefecture.14': '神奈川県',
  'prefecture.15': '新潟県',
  'prefecture.16': '富山県',
  'prefecture.17': '石川県',
  'prefecture.18': '福井県',
  'prefecture.19': '山梨県',
  'prefecture.20': '長野県',
  'prefecture.21': '岐阜県',
  'prefecture.22': '静岡県',
  'prefecture.23': '愛知県',
  'prefecture.24': '三重県',
  'prefecture.25': '滋賀県',
  'prefecture.26': '京都府',
  'prefecture.27': '大阪府',
  'prefecture.28': '兵庫県',
  'prefecture.29': '奈良県',
  'prefecture.30': '和歌山県',
  'prefecture.31': '鳥取県',
  'prefecture.32': '島根県',
  'prefecture.33': '岡山県',
  'prefecture.34': '広島県',
  'prefecture.35': '山口県',
  'prefecture.36': '徳島県',
  'prefecture.37': '香川県',
  'prefecture.38': '愛媛県',
  'prefecture.39': '高知県',
  'prefecture.40': '福岡県',
  'prefecture.41': '佐賀県',
  'prefecture.42': '長崎県',
  'prefecture.43': '熊本県',
  'prefecture.44': '大分県',
  'prefecture.45': '宮崎県',
  'prefecture.46': '鹿児島県',
  'prefecture.47': '沖縄県',

  // --- F-064 AC-10 削除予告メール（docs/05 §9.7 `tenant.closing-notify`。T-10-12）---
  // 🔴 本文に載せるのは**テナント名・削除予定日・返却画面の URL**だけ（`operational-mail-params.ts` が組み立てる）。
  //    件数の内訳・エンジニア名・連絡先・単価を載せない（メールは監査もアクセス制御もできない場所。docs/05 §16.2）。
  //    プレースホルダを持たず、値との連結は組み立て側が行う（`usage.remaining.prefix` 等と同じ作法）。
  'email.tenantClosingNotice.subject': 'データ削除の予告 — 解約手続き中のテナントのデータは削除予定日に削除されます',
  'email.tenantClosingNotice.greeting.suffix': ' ご担当者様',
  'email.tenantClosingNotice.lead.ENTERED':
    '解約手続きに入ったため、次の日付にこのテナントのデータ（エンジニアの連絡先・スキルシート原本・チャット本文）を削除します。削除後は復元できません。',
  'email.tenantClosingNotice.lead.D7':
    '削除予定日まで 7 日を切りました。次の日付にこのテナントのデータ（エンジニアの連絡先・スキルシート原本・チャット本文）を削除します。削除後は復元できません。',
  'email.tenantClosingNotice.purgeDate.prefix': '削除予定日: ',
  'email.tenantClosingNotice.purgeDate.suffix': '（日本時間）',
  'email.tenantClosingNotice.export.lead': '削除までの間、データの返却（CSV）は次のページから行えます。',
  'email.tenantClosingNotice.contact': 'ご不明な点は、本サービスの運営者までお問い合わせください。',

  // --- S-042 データの返却と保持期間（docs/04 §S-042 / F-064 AC-5〜AC-8。T-10-09）---
  // 🔴 セクション 1（保持期間の設定）は Phase 2（F-046）であり、Phase 1 では描かない（文言も置かない）。
  //    金額の語を置かない（静的テスト #18 の `retention.*` 走査は無いが、返却画面に請求の話は無い）。
  'retention.title': 'データの返却と保持期間',
  'retention.breadcrumb.home': 'ホーム',
  'retention.breadcrumb.settings': '設定',
  'retention.lead': '解約手続き中は、預かったデータを返却（CSV）してから、期限到来時にシステムが個人情報を削除します。',
  'retention.readOnlyNote': '削除は期限到来時にシステムが実行します。この画面から削除を実行することはできません。',
  'retention.banner.closing.prefix':
    '解約手続き中です。新しいデータの作成はできません。返却と閲覧のみ実行できます。あと ',
  'retention.banner.closing.suffix': ' 日で削除されます',
  'retention.banner.suspended':
    '利用停止中です。閲覧はできますが、提案の送信・承認・契約書の送付はできません。データは削除されていません。',
  'retention.section.schedule': '削除予定のデータ',
  'retention.schedule.empty': '削除予定のデータはありません',
  'retention.schedule.lead':
    '削除予定日に次のデータが削除されます。件数は、この画面を開いている利用者に見える範囲（自社が登録したもの）です。',
  'retention.schedule.column.kind': '対象種別',
  'retention.schedule.column.count': '件数',
  'retention.schedule.column.scheduledOn': '削除予定日',
  'retention.schedule.unit': '件',
  'retention.schedule.kind.engineers': 'エンジニアの氏名・連絡先・生年月日・現所属・補足情報',
  'retention.schedule.kind.skill_sheets': 'スキルシートの原本',
  'retention.schedule.kind.skill_sheet_extractions': 'スキルシートの抽出結果',
  'retention.schedule.kind.engineer_careers': 'エンジニアの経歴（行ごと）',
  'retention.schedule.kind.users': '利用者のメールアドレス・氏名・資格情報',
  'retention.schedule.kind.invitations': '招待のメールアドレス',
  'retention.schedule.kind.partner_companies': '取引先担当者の氏名・連絡先',
  'retention.schedule.kind.engineer_snapshots': '提案時点のエンジニア情報（氏名・現所属・経歴）',
  'retention.schedule.kind.proposals': '提案先のメールアドレス・件名・本文・下書き',
  'retention.schedule.kind.proposal_events': '提案履歴のメモ・添付',
  'retention.schedule.kind.proposal_requests': '案件提案の本文・辞退理由',
  'retention.schedule.kind.review_gates': '品質ゲートの指摘（抜粋）',
  'retention.schedule.kind.match_candidates': 'マッチングの根拠文',
  'retention.schedule.kind.messages': 'チャットの本文・添付',
  'retention.schedule.kind.chat_user_statuses': 'チャットのひとこと状態',
  'retention.schedule.kind.chat_saved_messages': 'チャットの保存済み（行ごと）',
  'retention.schedule.kind.chat_thread_announcements': 'チャットのアナウンス（行ごと）',
  'retention.schedule.kind.chat_message_templates': 'チャットの自分の定型文',
  'retention.schedule.kind.chat_threads': 'チャットのグループ名',
  'retention.schedule.kind.contract_documents': '契約書のファイル・差し込み結果・署名者',
  'retention.schedule.kind.contract_templates': '契約テンプレートのファイル',
  'retention.schedule.kind.contracts': '契約書送付の失敗本文',
  'retention.schedule.kind.extension_reviews': '延長確認の根拠データ・要約',
  'retention.schedule.kind.notifications': '通知の見出し・差し込み値',
  'retention.schedule.kind.email_dispatches': 'メール送信記録の宛先・失敗本文',
  'retention.schedule.kind.send_attempts': '送信試行の失敗詳細',
  'retention.schedule.kind.data_export_requests': '返却データ（生成済みの CSV 一式）',
  'retention.schedule.kind.calendar_events': 'カレンダーの予定',
  'retention.schedule.kind.engineer_publications': '人材の公開範囲',
  'retention.schedule.kind.engineer_publication_profiles': '公開された匿名人材情報',
  'retention.schedule.kind.project_candidate_ai_runs': 'AI候補検索の一時データ',
  'retention.schedule.kind.intake_ai_runs': '登録AIの一時データ',
  'retention.section.export': 'データの返却（CSV）',
  'retention.export.lead':
    'エンジニア台帳・案件・提案履歴・稼働を CSV 一式（ZIP）で返却します。取引先が持ち込んだ人材のうち、提案として開示されていないものは含まれません。',
  'retention.export.notClosing': '返却データの生成は、解約手続き中のテナントで実行できます。',
  'retention.export.generate': '返却データを生成する',
  'retention.export.generating': '生成しています（データ量により数分かかります）',
  'retention.export.generated': '生成が完了しました',
  'retention.export.download': 'ダウンロード',
  'retention.export.downloading': 'ダウンロードの準備をしています',
  'retention.export.failed': '生成できませんでした',
  'retention.export.retry': 'もう一度試す',
  'retention.export.requestFailed': '返却データの生成を受け付けられませんでした。時間をおいてもう一度お試しください。',
  'retention.export.downloadFailed': 'ダウンロードの準備ができませんでした。時間をおいてもう一度お試しください。',
  'retention.export.expired': '有効期限が切れています。再生成してください。',
  'retention.section.history': '実行履歴',
  'retention.history.empty': '返却データはまだ生成されていません',
  'retention.history.column.requestedAt': '依頼日時',
  'retention.history.column.status': '状態',
  'retention.history.column.expiresAt': 'ダウンロード期限',
  'retention.history.column.action': '操作',
  'retention.status.QUEUED': '生成待ち',
  'retention.status.RUNNING': '生成中',
  'retention.status.READY': '生成済み',
  'retention.status.FAILED': '失敗',
  'retention.status.EXPIRED': '期限切れ',
  'retention.summary.heading': 'データの返却と保持期間',
  'retention.open': 'データの返却と保持期間を開く',
  // ==========================================================================
  // S-031 チャット（越境経路 3。F-038 / docs/04 §S-031）
  // ==========================================================================
  // 🔴 **未読・お気に入り・添付・絵文字・メンションの語を 1 つも置かない。** いずれも実体が無く、
  //    文言を置くと「あるはずの機能」として読まれる（docs/04 §7.8「準備中 / 近日公開を使わない」と
  //    同じ理由で、**無いものは語ごと置かない**）。
  // 🔴 **他社の存在を示唆する語を置かない**（「他の取引先」「全社のやり取り」など）。
  // 🔴 **描かれない語を置かない**（2026-10-07 に 5 キーを削除: `chat.description` /
  //    `chat.threads.heading` / `chat.threads.orderNote` / `chat.threads.column.counterparty` /
  //    `chat.compose.legend`）。母集団の 1 行は `chat.threads.population`、相手の見出しは
  //    `chat.panel.counterparty`、入力の見出しは `chat.compose.label` が既に持っており、
  //    2 本目を置くと**どちらが正か分からない重複**になる。並び順の注記（`orderNote`）は
  //    実装の `ORDER BY` と食い違っても誰も気づけない（`HANDOFF.md` §6-13 の実害）ため、
  //    **順序は表の並びそのもので示す**。🔴 **死んだ文言は `i18n-key-freeze` のベースラインに
  //    入ると削除できなくなる**ので、入る前に消す。
  'chat.title': 'チャット',
  'chat.breadcrumb.home': 'ホーム',
  'chat.loading': '読み込んでいます',
  'chat.error.title': 'チャットを取得できませんでした',
  'chat.error.retry': 'もう一度試す',
  // 🔴 母集団の 1 行（docs/04 §3.2-2）。**件数を含めない**（件数は他社の示唆になりうる）。
  'chat.threads.population': 'DM・グループと、取引先とのチャットを新しい順に表示しています。',
  'chat.threads.label': 'スレッド一覧',
  // 🔴 「開始できます」と書かない（スレッドを起こす導線が実装されていない。無い導線を約束しない）。
  'chat.threads.empty': 'やり取りはまだありません。',
  'chat.threads.more': '以前のスレッドを読み込む',
  'chat.threads.column.target': '対象',
  'chat.threads.column.lastMessage': '最終更新',
  // ✅ 2026-10-14（チャットレーン）: 一覧を会社ごとの木にし、会社とのやり取りを「チャット」、
  //    案件ごとのやり取りを「スレッド」と呼ぶ（キーは凍結。値だけを変えた）。
  'chat.thread.kind.PROJECT': 'スレッド',
  'chat.thread.kind.COMPANY': 'チャット',
  'chat.thread.kind.DM': 'DM',
  'chat.thread.kind.GROUP': 'グループ',
  'chat.thread.noMessages': 'まだ発言がありません',
  'chat.thread.unknownName': '（表示できません）',
  // 🔴 不存在・他社・他テナントで**同じ文言**（docs/05 §4.8「見えない ＝ 存在しない」）。
  'chat.thread.missing': '選択したスレッドは表示できません。一覧から選び直してください。',
  'chat.select.prompt': '一覧からスレッドを選んでください。',
  'chat.backToList': 'スレッド一覧へ戻る',
  // ✅ 2026-10-14（チャットレーン）: 会話を右に並べて開く（最大 3 列。URL の `?pane=`）。
  'chat.pane.openBeside': '右に並べる',
  'chat.pane.close': '閉じる',
  'chat.pane.drop': 'スレッドをここにドラッグすると、右に並べて開きます',
  // ✅ 2026-10-14（チャットレーン）: 一覧の検索・並べ替えと、会社ごとの木。
  'chat.threads.search.label': 'スレッドを検索',
  'chat.threads.search.placeholder': '会社名・案件名で検索',
  'chat.threads.search.submit': '表示',
  'chat.threads.search.empty': '条件に合うチャット・スレッドはありません。',
  'chat.threads.search.clear': '検索をやめる',
  'chat.threads.sort.label': '並べ替え',
  'chat.threads.sort.recent': '更新が新しい順',
  'chat.threads.sort.company': '会社名順',
  'chat.tree.noChat': 'チャットはまだありません',
  // ✅ 2026-10-14: 要返信の印と、返信が早い取引先（🔴 ホストにだけ。良いところだけを出す）。
  'chat.thread.awaitingReply': '要返信',
  // ✅ 2026-10-16: 既読・未読。
  'chat.thread.unread': '未読',
  'chat.thread.draft': '下書き',
  // ✅ 2026-10-16: ピン留め・ミュート（自分の表示の設定）。
  'chat.threads.pinned': 'ピン留め',
  // ✅ 2026-10-19（#128）: 人単位の部屋（DM・グループ）と連絡先。
  'chat.people.favorites': 'お気に入り',
  'chat.people.favoritesEmpty': '会話をピン留めすると、ここに表示されます。',
  'chat.people.newConversation': '＋ 新しい会話',
  'chat.people.newConversationShort': '＋ 新規',
  // ✅ 2026-10-19（v2）: 左の絞り込みの列と、種類の札。
  'chat.rail.collapseToggle': '絞り込みの列を開閉',
  'chat.pane.resize': '会話の幅を調節',
  // ✅ 2026-11-01: スレッド一覧の右端の境目。
  'chat.list.resize': '一覧の幅を調節',
  'chat.rail.label': '会話の絞り込み',
  'chat.rail.menu': '絞り込み',
  'chat.rail.menuClose': '絞り込みを閉じる',
  'chat.rail.mark.all': '全',
  'chat.rail.mark.unread': '未',
  'chat.rail.mark.awaiting': '返',
  'chat.rail.mark.dm': '人',
  'chat.rail.mark.group': 'G',
  'chat.rail.mark.contacts': '＋',
  'chat.panel.open': '情報',
  'chat.panel.close': '情報を閉じる',
  'chat.rail.all': 'すべて',
  'chat.rail.unread': '未読',
  'chat.rail.awaiting': '要返信',
  'chat.rail.dm': 'DM',
  'chat.rail.group': 'グループ',
  'chat.rail.companies': '取引先',
  'chat.rail.projects': '案件スレッド',
  'chat.rail.openContacts': '連絡先を開く',
  'chat.rail.backToAll': 'すべてに戻る',
  'chat.rail.personEmpty': 'この人との会話はまだありません。「DM を開く」で始められます',
  // ✅ 2026-10-22（紺野）: 保存済み（本人だけの栞）と自分の定型文。旧「要返信」の語（chat.rail.awaiting ほか）は画面から外したが、キーは残す。
  'chat.rail.saved': '保存済み',
  'chat.rail.mark.saved': '保',
  'chat.message.bookmark': '保存',
  'chat.message.unbookmark': '保存を外す',
  'chat.message.bookmarked': '保存済み',
  'chat.saved.title': '保存済み',
  'chat.saved.description': '保存した発言は自分だけに表示されます。閲覧できなくなった会話の発言は表示されません。',
  'chat.saved.empty': '保存した発言はありません。発言の操作から「保存」を選ぶと、ここに表示されます。',
  'chat.saved.removedBody': 'この発言は削除されました',
  'chat.saved.truncated': '古い保存は表示していません',
  'chat.saved.open': 'この会話を開く',
  // ✅ 2026-10-26（紺野の決定 2026-10-22）: アナウンス（LINE のアナウンス。部屋の上部に大事な発言を 1 件固定して出す）。
  'chat.announcement.label': 'アナウンス',
  'chat.announcement.set': 'アナウンスにする',
  'chat.announcement.unset': 'アナウンスを外す',
  'chat.announcement.clear': '外す',
  'chat.announcement.jump': 'アナウンスの発言へ移動',
  'chat.announcement.setBySuffix': 'さんが設定',
  'chat.announcement.notLoadedSuffix': 'の発言です。まだ読み込んでいないので、会話の上の「以前のメッセージを読み込む」から表示できます',
  'chat.announcement.failed': 'アナウンスを変更できませんでした。もう一度お試しください',
  // ✅ 2026-10-27（紺野の決定「軽い版」）: 引用して返信（F-038 ⑬）と、自分宛ての @ の印（F-038 ⑭）。
  'chat.quote.action': '引用して返信',
  'chat.quote.chipPrefix': '引用: ',
  'chat.quote.remove': '引用を外す',
  'chat.quote.label': '引用',
  'chat.quote.jump': '引用元の発言へ移動',
  'chat.quote.unavailable': 'この発言は表示できません',
  'chat.mention.mark': '@',
  'chat.mention.unread': '自分宛てのメンションがあります',
  'chat.mention.toYou': '自分宛て',
  'chat.compose.template.own': '自分の定型文',
  'chat.compose.template.fixed': 'よく使う文面',
  'chat.compose.template.manage': '定型文を編集…',
  'chat.template.title': '自分の定型文',
  'chat.template.description': '入力欄から選んで使えます。自分だけに表示されます。',
  'chat.template.countUnit': '件',
  'chat.template.empty': '自分の定型文はまだありません。下の欄から作れます',
  'chat.template.newHeading': '新しい定型文',
  'chat.template.editHeading': '定型文を直す',
  'chat.template.label': '見出し（30 文字まで）',
  'chat.template.labelPlaceholder': '例: 面談のお礼',
  'chat.template.body': '本文（1000 文字まで）',
  'chat.template.bodyPlaceholder': '例: 本日はお時間をいただきありがとうございました。',
  'chat.template.note': '単価・エンド企業名などは書かないでください',
  'chat.template.create': '定型文を作る',
  'chat.template.update': '変更を保存',
  'chat.template.edit': '直す',
  'chat.template.delete': '削除',
  'chat.template.deleteTitle': '定型文を削除',
  'chat.template.deleteConfirm': 'この定型文を削除します。元に戻せません。',
  'chat.template.needLabel': '見出しを入れてください',
  'chat.template.needBody': '本文を入れてください',
  'chat.template.limit': '定型文は 50 件までです。使わないものを削除してから作ってください',
  'chat.template.failed': '保存できませんでした。もう一度お試しください。',
  'chat.toast.templateSaved': '定型文を保存しました',
  'chat.toast.templateDeleted': '定型文を削除しました',
  'chat.tag.external': '外部',
  'chat.tag.project': '案件',
  'chat.people.contacts': '連絡先',
  'chat.people.recent': '最近やり取りした人',
  'chat.people.rooms': 'DM・グループ',
  'chat.people.roomsEmpty': 'DM・グループはまだありません。連絡先から相手を選ぶと始められます',
  // ✅ 2026-10-26（#166 の 7）: 上限で読み切れなかったときの案内（黙って消さない）。
  'chat.people.roomsTruncated': 'DM・グループが多いため、新しい 300 件だけを表示しています。ピン留めした会話はいつも表示されます。',
  'chat.people.contactsTruncated': '連絡先が多いため、名前順の最初の 500 人だけを表示しています。',
  'chat.people.openDm': 'DM を開く',
  'chat.people.openDmFailed': 'DM を開けませんでした',
  'chat.people.memberUnit': '人',
  'chat.group.heading': 'グループを作る',
  'chat.group.name': 'グループの名前',
  'chat.group.namePlaceholder': '例: 金融系 Web 基盤の相談',
  'chat.group.members': 'メンバー（自分は自動で入ります）',
  'chat.group.submit': 'グループを作る',
  'chat.group.needName': 'グループの名前を入れてください',
  'chat.group.needMembers': 'メンバーを 1 人以上選んでください',
  'chat.group.failed': 'グループを作れませんでした（取引先は 1 社まで・自社の人を 1 人以上）',
  // ✅ 2026-10-22（紺野「グループ作るがダサい」）: 一覧の列が切り替わる「新しいグループ」画面（`f=newgroup`）。
  'chat.group.title': '新しいグループ',
  'chat.group.back': '連絡先に戻る',
  'chat.group.search': '名前・会社で絞り込む',
  'chat.group.selected': '選んだ人',
  'chat.group.selectedNone': '下の一覧から、入れたい人を押してください',
  'chat.group.remove': 'を外す',
  'chat.group.partnerLimit': 'ほかの取引先の人は同じグループに入れられません（取引先は 1 社まで）',
  'chat.group.noMatch': '当てはまる人がいません',
  'chat.group.entry': '名前を付けて、何人かでまとめて話す',
  // ✅ 2026-11-01（紺野の決定。F-038 改訂 17 / S-031 改訂 48）: グループに後から人を足す。
  'chat.groupAdd.open': 'メンバーを追加',
  'chat.groupAdd.title': 'メンバーを追加',
  'chat.groupAdd.back': '会話に戻る',
  'chat.groupAdd.search': '名前・会社で絞り込む',
  'chat.groupAdd.selected': '追加する人',
  'chat.groupAdd.selectedNone': '下の一覧から、追加したい人を押してください',
  'chat.groupAdd.alreadyIn': '参加中',
  'chat.groupAdd.history': '追加した人が読める過去の発言',
  'chat.groupAdd.historyAll': 'これまでの発言をすべて',
  'chat.groupAdd.historyJoined': '追加した時から',
  'chat.groupAdd.historyDate': '日付を指定',
  'chat.groupAdd.historyDateLabel': 'この日から読めるようにする',
  'chat.groupAdd.historyNote': 'ここで選んだ時点より前の発言は、追加した人には表示されません。あとから変えることはできません。',
  'chat.groupAdd.quoteNote': 'ほかの人が古い発言を引用して返信すると、引用した部分は追加した人にも見えます。',
  'chat.groupAdd.internalOnly': 'このグループは社内だけの部屋なので、取引先の人は追加できません',
  'chat.groupAdd.partnerOnly': 'このグループに追加できるのは、自社の人とこの取引先の人だけです',
  'chat.groupAdd.submit': '追加する',
  'chat.groupAdd.needMembers': '追加する人を 1 人以上選んでください',
  'chat.groupAdd.needDate': '日付を選んでください',
  'chat.groupAdd.futureDate': '今日より後の日付は選べません',
  'chat.groupAdd.limit': 'グループに入れるのは 50 人までです',
  'chat.groupAdd.failed': 'メンバーを追加できませんでした。時間をおいてもう一度お試しください',
  'chat.groupAdd.rejected': '追加できない人が含まれています（人数は 50 人まで・部屋の取引先の決まりに合う人だけ）',
  'chat.groupAdd.noMatch': '当てはまる人がいません',
  'chat.groupAdd.truncated': '人が多いため、一部だけを表示しています。名前で絞り込んでください',
  'chat.toast.membersAdded': 'メンバーを追加しました',
  'chat.announcement.outsideWindow': 'この部屋のアナウンスは、参加前の発言なので変更できません',
  'chat.people.self': '自分',
  'chat.panel.members': 'メンバー',
  'chat.panel.roomNote': 'この部屋はメンバーだけが読めます',
  // ✅ 2026-10-16: 会話の書き出し（CSV）。
  'chat.export.link': '書き出す（CSV）',
  'chat.export.sentAt': '日時',
  'chat.export.sender': '送信者',
  'chat.export.company': '会社',
  'chat.export.body': '本文',
  'chat.thread.pin': 'ピン留め',
  'chat.thread.unpin': 'ピン留めを外す',
  'chat.thread.mute': 'ミュート',
  'chat.thread.unmute': 'ミュートを解除',
  // ✅ 2026-10-16: リアクション（業務の短い語。絵文字は使わない）。
  'chat.reaction.OK': '了解',
  'chat.reaction.THANKS': 'ありがとう',
  'chat.reaction.CHECKING': '確認します',
  'chat.reaction.DONE': '対応済み',
  // ✅ 2026-10-22（紺野）: 絵文字のリアクションの読み上げ名（絵文字そのものは `apps/web/lib/chat/reactions.ts`）。
  'chat.reaction.THUMBS_UP': 'いいね',
  'chat.reaction.PRAY': 'お願いします',
  'chat.reaction.TADA': 'おめでとう',
  'chat.reaction.SMILE': 'にっこり',
  'chat.reaction.JOY': '笑い',
  'chat.reaction.EYES': '見ています',
  'chat.reaction.BOW': 'お辞儀',
  'chat.reaction.SWEAT': '汗',
  'chat.reaction.CHECK': 'チェック',
  'chat.reaction.HEART': 'ハート',
  'chat.reaction.FIRE': '炎',
  'chat.reaction.CLAP': '拍手',
  'chat.reaction.add': 'リアクション',
  // ✅ 2026-10-16: 自分の発言の編集・削除。
  'chat.message.edit': '編集',
  'chat.message.delete': '削除',
  'chat.message.edited': '編集済み',
  'chat.message.deleted': 'この発言は削除されました',
  'chat.message.save': '保存',
  'chat.message.cancel': 'キャンセル', // docs/04 §7.8: 取消は「キャンセル」1 語
  'chat.message.deleteTitle': '発言を削除',
  // ✅ 2026-10-20: 操作の結果のトースト。
  'chat.toast.kind': '完了',
  'chat.toast.dismiss': '閉じる',
  'chat.toast.groupCreated': 'グループを作りました',
  'chat.toast.openGroup': 'グループを開く',
  'chat.toast.statusSaved': 'ひとこと状態を更新しました',
  'chat.toast.statusCleared': 'ひとこと状態を消しました',
  'chat.toast.backToChat': 'チャットへ',
  'chat.message.deleteConfirm': 'この発言を削除しますか？',
  'chat.message.deleteConfirmYes': '削除する',
  'chat.message.editFailed': '保存できませんでした。もう一度お試しください。',
  'chat.threads.filter.unread': '未読のみ',
  'chat.messages.unreadFrom': 'ここから未読',
  'chat.message.markUnread': 'ここから未読にする',
  // ✅ 2026-10-19（#128）: DM の既読表示（相手が最後に読んだ位置の自分の発言の下だけ。グループ等には出さない）。
  'chat.message.read': '既読',
  'chat.tree.fastReply': '返信が早い',
  'chat.threads.search.messageHits': '本文で見つかった発言',
  'chat.tree.truncated': '古いスレッドは表示していません（新しい順に 1,000 件まで）。',
  'chat.messages.heading': 'やり取り',
  'chat.messages.label': 'メッセージ一覧',
  'chat.messages.empty': 'このスレッドにはまだ発言がありません。',
  'chat.messages.older': '以前のメッセージを読み込む',
  'chat.messages.olderLoading': '読み込んでいます',
  'chat.messages.olderFailed': '以前のメッセージを読み込めませんでした。もう一度お試しください。',
  'chat.message.purged': '本文は削除されています',
  'chat.message.own': '自社',
  'chat.compose.label': 'メッセージ',
  'chat.compose.placeholderSuffix': ' へのメッセージ',
  'chat.compose.placeholder': 'メッセージを入力',
  'chat.compose.memberHint': 'この部屋のメンバーにだけ表示されます。',
  'chat.compose.hint': 'このスレッドの参加会社にだけ表示されます。',
  // ✅ 2026-10-22（紺野「こういうチャット枠が必要だよね」= GitHub のコメント欄）: 書式ボタン・書く／プレビュー・@。
  'chat.compose.toolbar': '書式',
  // ✅ 2026-10-23: 案件だけを貼った発言の、一覧の 2 段目（案件名は出さない）。
  'chat.snippet.projectShared': '案件を共有しました',
  // ✅ 2026-10-22（紺野「スマホ版おわってる」）: スマホの会話の見出しの「…」。
  'chat.header.menu': 'その他の操作',
  'chat.compose.format.bold': '太字',
  'chat.compose.format.italic': '斜体',
  'chat.compose.format.code': 'コード',
  'chat.compose.format.link': 'リンク',
  'chat.compose.format.bullet': '箇条書き',
  'chat.compose.format.ordered': '番号',
  'chat.compose.format.quote': '引用',
  'chat.compose.mention': '@ 名前',
  'chat.compose.mentionEmpty': 'メンションできる相手がいません。',
  // ✅ 2026-10-23（紺野）: 入力欄の行頭で「/」を打つと出る小さなメニューと、案件を貼る小窓。
  'chat.compose.slash.label': '入力の補助',
  'chat.compose.slash.project': '案件を貼る',
  'chat.compose.slash.template': '定型文',
  'chat.compose.project.title': '貼る案件を選ぶ',
  'chat.compose.project.search': '案件名で絞り込む',
  'chat.compose.project.hint': '取引先がいる部屋では、その取引先に公開済みの案件だけを貼れます',
  'chat.compose.project.loading': '案件を読み込んでいます',
  'chat.compose.project.empty': '貼れる案件がありません',
  'chat.compose.project.failed': '案件を読み込めませんでした。もう一度お試しください。',
  'chat.compose.project.attached': '貼る案件',
  'chat.compose.project.remove': '貼る案件を外す',
  'chat.compose.project.close': '案件の選択を閉じる',
  'chat.compose.project.notPastable': 'この相手には貼れない案件です。',
  // ✅ 2026-10-23（紺野）: 発言の中の案件カード。🔴 単価・エンド企業名は出さない（相手が誰でも）。
  'chat.projectCard.label': '案件',
  'chat.projectCard.hidden': '表示できません',
  'chat.projectCard.start': '開始',
  'chat.projectCard.location': '勤務地',
  'chat.projectCard.must': '必須',
  'chat.projectCard.nice': '尚可',
  'chat.projectCard.countUnit': '件',
  'chat.projectCard.open': '案件詳細を開く',
  'chat.projectCard.quote': '条件を引用',
  // ✅ 2026-10-29（紺野）: 案件カードの「案件詳細を開く」はチャットを離れずに右の欄（スマホは全画面）で開く。
  'chat.projectPanel.loading': '読み込んでいます',
  'chat.projectPanel.failed': 'この案件は表示できません',
  'chat.projectPanel.openPage': '案件のページで開く',
  'chat.projectPanel.close': '閉じる',
  'chat.projectPanel.status': '状態',
  'chat.projectPanel.headcount': '募集人数',
  'chat.projectPanel.headcountUnit': '名',
  'chat.projectPanel.summary': '案件の概要',
  'chat.compose.write': '書く',
  'chat.compose.preview': 'プレビュー',
  'chat.compose.previewEmpty': 'プレビューする内容がありません',
  'chat.compose.markdownHint': '**太字** や - 箇条書き などの書き方が使えます',
  'chat.compose.submit': '送信',
  'chat.compose.submitting': '送信しています',
  'chat.compose.failed': '送信できませんでした。もう一度お試しください。',
  'chat.compose.threadMissing': 'このスレッドは表示できなくなりました。一覧から選び直してください。',
  // 🔴 操作できないときはボタンを描かず理由を置く（UI_GUIDELINES §7 / BR-44）。
  'chat.compose.notAllowed': '閲覧専用の権限のため、メッセージを送信できません。',
  // ✅ 2026-10-14（チャットレーン）: 会話の操作の改修（コピー・続きを読む・最新へ・残り文字数・再送・定型文）。
  'chat.message.copy': 'コピー',
  'chat.message.copied': 'コピーしました',
  'chat.message.readMore': '続きを読む',
  'chat.message.readLess': '折りたたむ',
  'chat.message.actions': 'メッセージの操作',
  'chat.messages.toLatest': '最新のメッセージへ',
  'chat.messages.first': 'まだメッセージはありません。',
  'chat.compose.remainingBefore': '残り',
  'chat.compose.remainingAfter': '文字',
  'chat.compose.retry': 'もう一度送る',
  // ✅ 2026-10-14: 新着の自動表示と送信の取り消し。
  'chat.messages.newArrived': '新しいメッセージがあります',
  'chat.compose.pending': 'まもなく送信します',
  'chat.compose.undo': '取り消す',
  'chat.compose.sendNow': '今すぐ送る',
  // ✅ 2026-10-29（F-038 ⑮）: 送った発言をその場で出す（5 秒の取り消し待ちをやめた）。上の 3 つは使わなくなったが、キーは消さない（追加のみ）。
  'chat.compose.outbox.sending': '送信中',
  'chat.compose.outbox.uploading': 'アップロード中',
  'chat.compose.outbox.failed': '送れませんでした',
  'chat.compose.outbox.resend': '再送',
  'chat.compose.outbox.discard': '取り消す',
  // ✅ 2026-10-29（F-038 ⑯）: 左の列の並び替え（この端末に覚える）。
  'chat.rail.reorder': '並び替え',
  'chat.rail.reorderDone': '完了',
  'chat.rail.reorderReset': '最初の並びに戻す',
  'chat.rail.reorderLabel': '左の列の並び',
  'chat.rail.reorderHint': '並びはこの端末に保存されます',
  'chat.rail.reorderMoveUp': 'を上へ',
  'chat.rail.reorderMoveDown': 'を下へ',
  // ✅ 2026-10-29（F-038 ⑰）: この会話の中を検索する。
  'chat.search.open': 'この会話を検索',
  'chat.search.close': '検索を閉じる',
  'chat.search.label': 'この会話の発言を検索',
  'chat.search.placeholder': '発言の本文で検索',
  'chat.search.hint': '2 文字以上で検索します',
  'chat.search.loading': '検索しています',
  'chat.search.empty': '見つかりませんでした',
  'chat.search.failed': '検索できませんでした。もう一度お試しください',
  'chat.search.results': '検索結果（新しい順・50 件まで）',
  'chat.search.notLoaded': 'この発言の位置まで読み込めませんでした',
  'chat.compose.template.label': '定型文を入れる',
  'chat.compose.template.placeholder': '定型文を選ぶ',
  'chat.compose.template.interview': '面談日程の候補',
  'chat.compose.template.interview.body': '面談日程の候補をお送りします。\n・\n・\n・\nご都合のよい日時をお知らせください。',
  'chat.compose.template.extension': '契約延長の確認',
  'chat.compose.template.extension.body': '稼働中の案件について、契約満了後も延長できるかお知らせください。',
  'chat.compose.template.status': '提案状況の確認',
  'chat.compose.template.status.body': '提案中の件について、現在の選考状況をお知らせください。',
  'chat.compose.template.thanks': 'お礼',
  'chat.compose.template.thanks.body': 'ご対応ありがとうございます。',
  'chat.panel.heading': 'スレッド情報',
  'chat.panel.target': '対象',
  'chat.panel.counterparty': '相手',
  'chat.panel.project.open': '案件を開く',
  'chat.panel.noProject': '案件には紐づいていません',
  'chat.panel.participants': '参加会社',
  'chat.panel.participant.host': 'ホスト企業',
  'chat.panel.participant.partner': '取引先企業',
  'chat.panel.participant.joined': '参加',
  'chat.panel.participant.left': '退出',
  'chat.panel.participant.active': '参加中',
  // ✅ 2026-10-19（#128 §7.1 ①）: ひとこと状態。🔴 自由文が商流情報の通り道にならないよう、入力欄の下に注意書きを常に出す。
  'chat.status.open': '状態を設定',
  'chat.status.label': 'ひとこと状態',
  'chat.status.placeholder': '例: 商談中 / 移動中・16 時以降に返信',
  'chat.status.note': '単価・エンド企業名などは書かないでください',
  'chat.status.save': '保存',
  'chat.status.clear': '消す',
  'chat.status.failed': '状態を保存できませんでした',
  'chat.status.current': '自分の状態',
  // ✅ 2026-10-22（紺野「ステータスなんかおかしくね」）: 左の列のいちばん上に移し、よく使う言い回しを押すだけで入れられるようにした。
  'chat.status.presets': 'よく使う',
  'chat.status.preset.meeting': '商談中',
  'chat.status.preset.moving': '移動中',
  'chat.status.preset.conference': '会議中',
  'chat.status.preset.remote': '在宅勤務',
  'chat.status.preset.off': '本日休み',
  // ✅ 2026-10-27（`F-038` 改訂 12 ⑫ / `docs/04` §S-031 改訂 44）: ファイル（社内だけの部屋から）。
  //    🔴 ファイル名は出さない（保存しない）。「PDF・1.2 MB」のように種類と大きさで出す。
  'chat.attachment.add': 'ファイルを添える',
  'chat.attachment.note': '個人情報（氏名・連絡先など）の扱いに注意してください',
  // ✅ 2026-10-27（`CLAUDE.md` §3.3 改訂。#182）: 取引先がいる部屋でも送れるようにしたので、どの部屋でもこちらを常に出す。
  //    🔴 スキルシートは提案（越境経路 2）で送る。チャット添付をスキルシートの抜け道にしない。
  'chat.attachment.noteWithSkillSheet': '個人情報（氏名・連絡先など）の扱いに注意してください。スキルシートは提案から送ってください',
  'chat.attachment.selected': '添付',
  'chat.attachment.remove': '添付を外す',
  'chat.attachment.scanning': 'ファイルを検査しています',
  'chat.attachment.blocked': 'このファイルは送れませんでした（安全性の検査で問題が見つかりました）',
  // ✅ 2026-10-27（レビュー）: 検査そのものができなかった（UNSCANNABLE / FAILED）ときは「問題が見つかった」と書かない。
  'chat.attachment.unscannable': 'このファイルは送れませんでした（ファイルを確認できませんでした。別の形式で送り直してください）',
  'chat.attachment.open': '開く',
  'chat.attachment.openNewTab': '別タブで開く',
  'chat.attachment.openFailed': 'ファイルを開けませんでした。もう一度お試しください。',
  'chat.attachment.unsupported': 'このファイルは添えられません（画像・PDF・Word・Excel・CSV・テキスト、20 MB まで）',
  'chat.attachment.uploadFailed': 'ファイルを送れませんでした。もう一度お試しください。',
  'chat.attachment.imageAlt': '添えられた画像',
  'chat.attachment.pdfTitle': '添えられた PDF',
  'chat.attachment.type.image': '画像',
  'chat.attachment.type.pdf': 'PDF',
  'chat.attachment.type.docx': 'Word',
  'chat.attachment.type.xlsx': 'Excel',
  'chat.attachment.type.csv': 'CSV',
  'chat.attachment.type.txt': 'テキスト',
  'chat.attachment.type.other': 'ファイル',
  'chat.attachment.unit.byte': 'B',
  'chat.attachment.unit.kilo': 'KB',
  'chat.attachment.unit.mega': 'MB',
  'chat.attachment.separator': '・',
  'chat.attachment.files.heading': 'ファイル',
  'chat.attachment.files.empty': 'まだファイルはありません',
  'chat.attachment.files.loading': '読み込み中…',
  'chat.attachment.files.failed': 'ファイルの一覧を読み込めませんでした',
  'chat.attachment.files.more': 'さらに表示',
  // ✅ 2026-10-30（紺野の決定。F-038 改訂 16 ⑲⑳）: 連絡先と「新しいグループ」の人の選び方を 2 つのタブにした（LINE と同じ）。
  'chat.people.tabs.label': '人の探し方',
  'chat.people.tab.company': '会社から探す',
  'chat.people.tab.name': '名前から探す',
  'chat.people.noMatch': '当てはまる人がいません',
  'chat.people.search.placeholder': '名前・会社名で探す',
  'chat.people.search.label': '連絡先を探す',
  // ==========================================================================
  // ✅ 2026-10-14（人間の明示指示）: `カレンダー` と `パートナー連携` の 4 画面（いずれも準備中）
  // ==========================================================================
  // 🔴 **中身はまだ無い**（人間の指示「タブ内のコンテンツについては準備中という表記でよいです」）。
  //    画面は実在し、ナビから到達でき、**準備中であることだけを述べる**。
  // 🔴 **`Phase N` の印（`UNAVAILABLE`）とは別物である** —— あちらは「押せない項目」であり、
  //    こちらは「押せて、開いて、まだ中身が無い画面」である。混ぜると利用者が取るべき行動が
  //    分からなくなる（`lib/shell/nav.ts` 冒頭の 🔴 と同じ区別）。
  // 🔴 **「いつ使えるようになるか」を書かない**（Phase も日付も約束しない。守れない約束を
  //    文言に置かない）。
  'shell.preparing.description': 'この画面は準備中です。準備ができ次第お知らせします。',
  'calendar.title': 'カレンダー',
  'calendar.view.label': '表示期間',
  'calendar.view.month': '月',
  'calendar.view.week': '週',
  'calendar.view.day': '日',
  'calendar.today': '今日',
  'calendar.previous': '前へ',
  'calendar.next': '次へ',
  'calendar.new': '予定を作成',
  'calendar.edit': '予定を編集',
  'calendar.save': '保存',
  'calendar.cancel': 'キャンセル',
  'calendar.delete': '削除',
  'calendar.delete.title': '予定を削除',
  'calendar.delete.description': 'このタブに保存した予定を削除します。',
  'calendar.event.title': '予定名',
  'calendar.event.date': '日付',
  'calendar.event.start': '開始時刻',
  'calendar.event.end': '終了時刻',
  'calendar.event.allDay': '終日',
  'calendar.event.meeting': '会議URL',
  'calendar.event.meetingUnavailable': 'GoogleまたはTeamsカレンダーを連携するとURLを発行できます。設定は{link}',
  'calendar.event.meetingSettingsLink': 'こちら',
  'calendar.repeat.label': '繰り返し',
  'calendar.repeat.none': '繰り返さない',
  'calendar.repeat.daily': '毎日',
  'calendar.repeat.weekly': '毎週 {weekday}',
  'calendar.repeat.monthly': '毎月 同じ週・曜日',
  'calendar.repeat.yearly': '毎年 同じ日付',
  'calendar.repeat.weekdays': '毎週平日（月〜金）',
  'calendar.repeat.custom': 'カスタム',
  'calendar.repeat.interval': '繰り返す間隔',
  'calendar.repeat.unit': '間隔の単位',
  'calendar.repeat.unit.day': '日ごと',
  'calendar.repeat.unit.week': '週間ごと',
  'calendar.repeat.unit.month': 'か月ごと',
  'calendar.repeat.unit.year': '年ごと',
  'calendar.repeat.weekday': '曜日',
  'calendar.repeat.end': '終了条件',
  'calendar.repeat.never': '終了日なし',
  'calendar.repeat.until': '終了日を指定',
  'calendar.repeat.count': '回数を指定',
  'calendar.repeat.series': '変更や削除はシリーズ全体に適用されます。',
  'calendar.repeat.error': '繰り返しの間隔、曜日、終了条件を確認してください。',
  'calendar.event.memo': 'メモ',
  'calendar.event.memoPrivate': 'メモは自分だけに表示されます。',
  'account.calendarConnections.title': 'カレンダー連携',
  'account.calendarConnections.status': 'GoogleカレンダーとTeamsカレンダーの連携は準備中です。',
  'calendar.event.meetingConfigure': '会議URLを設定',
  'calendar.event.invitees': '参加者を招待',
  'calendar.guests.placeholder': 'ゲストを追加',
  'calendar.guests.hint': '同じ所属のユーザーを名前またはメールアドレスで検索できます。',
  'calendar.guests.empty': '一致するユーザーがいません。',
  'calendar.guests.loading': 'ゲストを検索中',
  'calendar.guests.error': 'ゲストを検索できませんでした。',
  'calendar.guests.remove': '{name}を招待から外す',
  'calendar.guests.limit': '招待できるゲストは30人までです。',
  'calendar.event.inviteesHint': '同じ所属のアカウント名かメールアドレスを、カンマで区切って入力します。',
  'calendar.error.invitees': '同じ所属の有効なアカウントを、重複しない名前またはメールアドレスで指定してください。',
  'calendar.event.meetingHint': '発行済みの Teams または Google Meet の参加URLを入力できます。',
  'calendar.event.join': '会議に参加',
  'calendar.event.empty': '予定はありません。',
  'calendar.event.range': '{start}〜{end}',
  'calendar.view.range': '{start}〜{end}',
  'calendar.error.title': '予定名を入力してください。',
  'calendar.error.time': '終了時刻は開始時刻より後にしてください。',
  'calendar.error.meeting': 'Teams または Google Meet の参加URLを入力してください。',
  'calendar.error.storage': '予定の変更を保存できませんでした。',
  'calendar.grid.slot': '{day} {time}に予定を作成',
  'calendar.grid.jump': '表示する日付',
  'calendar.grid.zone': 'JST',
  'calendar.team.title': '所属内のカレンダー',
  'calendar.team.empty': '表示期間に共有された予定はありません。',
  'calendar.team.share': '同じ所属に予定の件名と日時を共有する',
  'calendar.team.search': '予定・担当者を検索',
  'calendar.team.loading': '予定を読み込み中',
  'calendar.team.loadError': '予定を読み込めませんでした。',
  'calendar.mini.label': 'ミニカレンダー',
  'calendar.mini.previous': '前の月',
  'calendar.mini.next': '次の月',
  'calendar.grid.details': '予定の詳細',
  'calendar.grid.close': '閉じる',
  'calendar.preview.storage': '試用中の予定はこのタブに保存されます。タブを閉じると消えます。',
  'calendar.preview.meeting': 'Teams・Google アカウントからの会議URL発行は準備中です。',
  'calendar.breadcrumb.home': 'ホーム',
  // 🔴 画面の見出しは**単独で読んで分かる語**にする（サイドバーでは群名が母集団を担うが、
  //    パンくずと `<title>` には群名が出ない）。
  'partners.breadcrumb.home': 'ホーム',
  'partners.directory.company': '会社名',
  'partners.directory.representative': '代表者名',
  'partners.directory.distribution': '配信用アドレス',
  'partners.directory.copy': '{field}をコピー',
  'partners.directory.invoiceRegistrationNumber': '適格請求書発行事業者登録番号',
  'partners.directory.licenses': '許認可情報',
  'partners.directory.dispatchLicenseNumber': '労働者派遣事業者許可番号',
  'partners.directory.hasPrivacyMark': 'Pマーク取得有無',
  'partners.directory.hasIsms': 'ISMS取得有無',
  'partners.directory.headOfficeAddress': '本店所在地',
  'partners.directory.businessDescription': '事業内容',
  'partners.directory.paymentTerms': '基本支払サイト',
  'partners.directory.certified': '取得あり',
  'partners.directory.notCertified': '取得なし',
  'partners.directory.editBasics': '基本情報を編集',
  'partners.directory.memberPhone': '電話番号',
  'partners.directory.openCompanyChat': '会社チャットを開く',
  'partners.directory.openIndividualChat': '個人チャットを開く',
  'partners.directory.memberChat': 'チャット',
  'partners.directory.autoSaving': '保存中',
  'partners.directory.statusManagement': 'ステータス管理',
  'partners.directory.publication': '公開ステータス',
  'partners.directory.ndaColumn': '秘密保持契約',
  'partners.directory.nda': '秘密保持契約締結',
  'partners.directory.masterAgreement': '基本契約',
  'partners.directory.signed': '締結済み',
  'partners.directory.unsigned': '締結前',
  'partners.directory.signedOn': '締結日',
  'partners.directory.documentUrl': '契約書保管リンク',
  'partners.directory.openDocument': '契約書を開く',
  'partners.directory.invalid': '入力内容を確認してください。登録番号はTと数字13桁、契約書保管リンクはHTTPまたはHTTPSで入力してください。',
  'partners.directory.saved': '保存しました',
  'partners.directory.billing': '請求アドレス',
  'partners.directory.status': 'ステータス',
  'partners.directory.public': '公開中',
  'partners.directory.private': '非公開',
  'partners.directory.save': '保存',
  'partners.directory.manage': '公開設定・請求先の編集',
  'partners.directory.search': '会社名で検索',
  'partners.directory.submit': '検索',
  'partners.directory.count': '{count}社',
  'partners.directory.empty': '登録されているパートナーはありません。',
  'partners.directory.noResults': '会社名に一致するパートナーはありません。',
  'partners.directory.clear': '検索条件をクリア',
  'partners.directory.detail': '会社詳細',
  'partners.directory.basics': '会社の基本情報',
  'partners.directory.members': '所属ユーザー',
  'partners.directory.noMembers': '所属ユーザーはまだいません。',
  'partners.companies.title': 'パートナー一覧',
  'partners.projects.title': '案件一覧',
  'engineers.publication.title': '公開状況',
  'engineers.publication.count': '{count}社に公開中',
  'engineers.publication.revoke': '公開を解除',
  'engineers.publication.revokeConfirm': '公開先から外した取引先は、この人材を閲覧できなくなります。続けますか？',
  'engineers.publication.revoked': '人材の公開を解除しました。',
  'engineers.publication.published': '人材を公開しました。',
  'engineers.publication.received': '公開された人材',
  'engineers.publication.search': 'スキルで検索',
  'engineers.publication.empty': '該当する人材はありません。',
  'engineers.publication.skills': 'スキル',
  'engineers.publication.years': '経験年数',
  'engineers.publication.price': '単価レンジ',
  'engineers.publication.availability': '稼働可能時期',
  'engineers.publication.location': '勤務地・リモート可否',
  'partners.engineers.title': 'パートナーの人材一覧',
  'partners.engineers.column.workLocation': '勤務地・リモート可否',
  'partners.list.basicSearch': '基本検索',
  'partners.list.openDetail': '詳細を開く',
  'partners.list.all': 'すべて',
  'partners.list.remote': 'リモート可否',
  'partners.list.count': '{count}件',
  'partners.list.search': '検索',
  'partners.list.clear': '検索条件をクリア',
  'partners.list.noResults': '検索条件に一致する項目はありません。',
  'partners.projects.company': '会社名',
  'partners.projects.search': '案件名で検索',
  'partners.projects.empty': '募集中の案件はありません。',
  'partners.engineers.search': '提案先の案件名・勤務地で検索',
  'partners.engineers.empty': 'パートナーから提出された提案に人材情報はありません。',
  'partners.engineers.years': '{years}年',
  'partners.list.preparing': '一覧データの公開は準備中です。',
  'error.dataExport.notAllowed': '返却データの生成は、解約手続き中のテナントでのみ実行できます。',
  'error.dataExport.notReady': '返却データはまだダウンロードできません。生成の完了をお待ちください。',
  'error.dataExport.expired': '返却データの有効期限が切れています。再生成してください。',
} as const;

/** 🔴 文言キーの単一の出所。存在しないキーはコンパイルエラーになる。 */
export type MessageKey = keyof typeof ja;

const CATALOGS: Readonly<Record<Locale, Readonly<Record<MessageKey, string>>>> = { ja };

/**
 * 文言を引く。🔴 キーは `MessageKey` に限られるため、未定義キーの参照はコンパイルで落ちる。
 */
export function t(key: MessageKey, locale: Locale = DEFAULT_LOCALE): string {
  return CATALOGS[locale][key];
}

/** 表示側（クライアントコンポーネント）へ丸ごと渡すためのカタログ。 */
export function catalog(locale: Locale = DEFAULT_LOCALE): Readonly<Record<MessageKey, string>> {
  return CATALOGS[locale];
}
