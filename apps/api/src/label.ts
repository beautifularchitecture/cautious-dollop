import { joinIngredientLabel, readNutritionTable, type LabelTable } from '@kuya/core';

export type Part = 'ingredients' | 'nutrition';
/** Sends a question and a picture (a data: address) to a model, and returns its reply. */
export type Ask = (model: string, input: Record<string, unknown>) => Promise<unknown>;

const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const PROMPTS: Record<Part, string> = {
  nutrition: `Transcribe the nutrition table in this photo. Reply with JSON only:
{"title":"text above the table, such as Per 100 g","serving":"the serving size as printed","headings":["text of each number column, left to right"],"rows":[{"name":"row name as printed","cells":["each cell as printed, with its unit, left to right"]}]}
Copy exactly what is printed. Use "" for an empty cell and "?" for anything you cannot read clearly. Never calculate or guess a value. If there is no nutrition table, reply {"title":"","serving":"","headings":[],"rows":[]}.`,
  ingredients: `Transcribe the ingredient list in this photo. Reply with JSON only:
{"ingredients":"the complete English ingredient list, word for word","allergens":"any English 'contains', 'may contain' or 'made in a facility that also processes' statement, word for word, or empty","cut_off":true if any part of the list runs past the edge of the photo or is hidden, otherwise false}
Copy exactly what is printed, including numbers and percentages. Write [?] in place of any word you cannot read clearly. Never add, guess, translate or complete anything. If there is no English ingredient list, reply {"ingredients":"","allergens":"","cut_off":false}.`,
};

function reply(raw: unknown): Record<string, unknown> | null {
  const r = raw as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null;
  const content = r?.response ?? r?.choices?.[0]?.message?.content;
  if (content && typeof content === 'object') return content as Record<string, unknown>;
  const text = String(content ?? '');
  try { return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return null; }
}
const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

/** Transcribe one part of a label. The model only copies; choosing and checking the figures happens in our own code. */
export async function readLabel(ask: Ask, part: Part, image: string) {
  const raw = await ask(MODEL, {
    messages: [{ role: 'user', content: [{ type: 'text', text: PROMPTS[part] }, { type: 'image_url', image_url: { url: image } }] }],
    max_tokens: part === 'nutrition' ? 1500 : 1000, temperature: 0, chat_template_kwargs: { enable_thinking: false },
  });
  const r = reply(raw);
  if (part === 'ingredients') {
    // Half a list could hide an allergen, so the app warns about it.
    const cutOff = r?.cut_off === true || r?.cut_off === 'true';
    return { ingredients: r ? joinIngredientLabel(str(r.ingredients), str(r.allergens)) : null, cutOff };
  }
  const table: LabelTable = {
    title: str(r?.title), serving: str(r?.serving),
    headings: Array.isArray(r?.headings) ? r.headings.map(str) : [],
    rows: Array.isArray(r?.rows) ? r.rows.slice(0, 60).map((x: { name?: unknown; cells?: unknown }) => ({ name: str(x?.name), cells: Array.isArray(x?.cells) ? x.cells.map(str) : [] })) : [],
  };
  return readNutritionTable(table);
}
