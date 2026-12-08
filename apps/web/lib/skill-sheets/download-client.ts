// apps/web/lib/skill-sheets/download-client.ts
// ✅ 2026-12-04: スキルシートのダウンロード URL を発行する（#20）。`S-008` の版一覧と `S-006` のスキルシートカードが
//    **同じ 1 本**を通す（呼び出しを画面ごとに書き分けない）。
//
// 🔴 サーバは短命な署名付き URL を返すだけであり、`skill_sheet.download` の記録は URL を出す前に済んでいる
//    （`issueDownloadUrl`）。可否（`CLEAN` かつ `VIEWER` でない）もサーバが判定する —— 画面は導線を出し分けるだけ。
// 🔴 失敗したら `null`（別タブを開いて空振りさせない）。

/** 発行できたら URL、できなければ `null`。 */
export async function requestSkillSheetDownloadUrl(skillSheetId: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/skill-sheets/${skillSheetId}/download-url`);
    if (!response.ok) return null;
    const body = (await response.json()) as { readonly url?: unknown };
    return typeof body.url === 'string' ? body.url : null;
  } catch {
    return null;
  }
}
