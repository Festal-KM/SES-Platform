// ✅ 2026-12-02（宮田の指示）: `proposal-drafter` の v1 は「エンジニア紹介文」のうち**経歴サマリ**の下書きに限る。
// 入力は経歴の行（期間・役割・業務内容・技術）とスキル名・経験年数だけ（マスキング済み）。
import type { PromptKit, RolePrompt } from './kit.js';

export type ProposalDrafterPromptInput<M extends string> = {
  readonly facts: M;
};

export const prompt = {
  role: 'proposal-drafter',
  version: 'proposal-drafter.v1',
  build<M extends string>(kit: PromptKit<M>, input: ProposalDrafterPromptInput<M>): RolePrompt<M> {
    return {
      system: kit.t`あなたは SES の営業資料に載せる、エンジニアの「経歴サマリ」の下書きを作る工程です。
入力の経歴（期間・役割・業務内容・技術）とスキル（名前と経験年数）だけを根拠に、日本語で 3〜6 行の経歴サマリを書いてください。
各行は「・」で始まる 1 文の箇条書きにし、1 行は 60 文字程度までにしてください。
事実だけを書き、入力に無い経験・成果・評価・人柄を補わないでください。誇張や形容（「優秀な」「豊富な」など）を使わないでください。
氏名・イニシャル・年齢・性別・所属会社名・顧客企業名・案件名の固有名・単価を書かないでください。入力に企業名が残っていても、文には書かず業種や規模の一般的な語に置き換えてください。
[名前] [所属会社] [企業名] [単価] などの伏せ字は、復元も推測もせず、文に含めないでください。
経験年数は入力の値を超えて書かないでください。
${kit.boundaryInstruction}`,
      user: kit.wrapUntrusted(input.facts),
    };
  },
} as const;
