import common from '../data/cosmetic-common.json';
import type { CosmeticIngredientResult, Tier } from './types';

/**
 * DRAFT watch list, from EU cosmetics law and published authority opinions; not expert-reviewed.
 * EU law is the reference because it is the most detailed. A product can be legal in Australia or India
 * and still contain something the EU restricts.
 */
type Row = [tier: Tier, purpose: string, concern: string, reason: string, names: string];
const ROWS: Row[] = [
  [3, 'Fragrance', 'Reproductive hazard', 'Classified in the EU as presumed toxic to reproduction and prohibited in cosmetics there since March 2022.', 'butylphenyl methylpropional'],
  [3, 'Fragrance', 'Allergy', 'A strong skin allergen, prohibited in EU cosmetics.', 'hydroxyisohexyl 3-cyclohexene carboxaldehyde|atranol|chloroatranol'],
  [3, 'Anti-dandruff', 'Reproductive hazard', 'Classified in the EU as presumed toxic to reproduction and prohibited in cosmetics there since March 2022.', 'zinc pyrithione'],
  [3, 'Preservative', 'Cancer, allergy', 'IARC classes formaldehyde as carcinogenic to humans, mainly when inhaled. It is prohibited in EU cosmetics.', 'formaldehyde|methylene glycol|quaternium-15'],
  [3, 'Preservative', 'Hormone activity', 'Prohibited in EU cosmetics since 2014 because there was not enough data to show it is safe.', 'isopropylparaben|isobutylparaben|phenylparaben|benzylparaben|pentylparaben'],
  [3, 'Skin lightener', 'Skin damage', 'Prohibited in EU skin creams. In many countries it is available only as a medicine.', 'hydroquinone'],
  [3, 'Silicone', 'Environment, reproduction', 'Suspected of harming fertility and prohibited in EU cosmetics. It also persists in the environment.', 'cyclotetrasiloxane'],
  [3, 'Plasticiser', 'Hormone activity', 'Classified in the EU as toxic to reproduction and prohibited in cosmetics.', 'dibutyl phthalate|diethylhexyl phthalate|benzyl butyl phthalate'],
  [3, 'Various', 'Poisoning', 'Mercury compounds are prohibited in cosmetics in most countries.', 'mercury|mercurous chloride|calomel|ammoniated mercury'],
  [2, 'Preservative', 'Allergy', 'A common cause of skin allergy. The EU prohibits it in leave-on products and limits it strictly in rinse-off ones.', 'methylisothiazolinone|methylchloroisothiazolinone'],
  [2, 'Preservative', 'Allergy', 'Releases small amounts of formaldehyde, a known skin allergen.', 'dmdm hydantoin|imidazolidinyl urea|diazolidinyl urea|2-bromo-2-nitropropane-1,3-diol|bronopol|sodium hydroxymethylglycinate'],
  [2, 'Antibacterial', 'Hormone activity', 'Under scrutiny for hormone activity. The EU limits how much can be used and in which products.', 'triclosan|triclocarban'],
  [2, 'Preservative', 'Hormone activity', 'Under scrutiny for hormone activity. The EU limits the amount and does not allow it in leave-on products for the nappy area of young children.', 'propylparaben|butylparaben|sodium propylparaben|sodium butylparaben'],
  [2, 'UV filter', 'Hormone activity', 'Under scrutiny for hormone activity. The EU lowered the permitted amount in 2022.', 'benzophenone-3|oxybenzone|homosalate'],
  [2, 'UV filter', 'Hormone activity', 'Permitted, but under review for possible hormone activity.', 'ethylhexyl methoxycinnamate|octinoxate|4-methylbenzylidene camphor'],
  [2, 'Antioxidant', 'Cancer', 'IARC classes BHA as possibly carcinogenic to humans, based on animal studies.', 'bha|butylated hydroxyanisole'],
  [2, 'Silicone', 'Environment', 'Persists in the environment. The EU restricts it in products.', 'cyclopentasiloxane|cyclohexasiloxane|cyclomethicone'],
  [2, 'Hair dye', 'Allergy', 'A strong skin allergen found in permanent hair dyes. Always do the patch test.', 'p-phenylenediamine|toluene-2,5-diamine|toluene-2,5-diamine sulfate|resorcinol|p-aminophenol|m-aminophenol'],
  [2, 'Absorbent', 'Cancer', 'IARC classed talc as probably carcinogenic to humans in 2024. Concern is mainly about breathing it in and genital use.', 'talc'],
  [2, 'Preservative', 'Irritation, allergy', 'Can cause skin allergy. The EU limits the amount and does not allow it in products for children under three, with some exceptions.', 'iodopropynyl butylcarbamate'],
  [2, 'Foaming agent', 'Cancer', 'IARC classes coconut oil diethanolamine condensate as possibly carcinogenic to humans, based on animal studies.', 'cocamide dea|lauramide dea|cocamide diethanolamine'],
  [1, 'Fragrance', 'Allergy', 'A mixture whose contents are not listed. It can cause reactions in people with fragrance allergy.', 'parfum|fragrance|perfume|aroma|flavor|flavour'],
  [1, 'Fragrance', 'Allergy', 'A fragrance allergen that EU law requires to be named on the label. It matters mainly to people who are sensitised.', 'linalool|limonene|citronellol|geraniol|citral|coumarin|eugenol|isoeugenol|farnesol|benzyl benzoate|benzyl cinnamate|benzyl salicylate|cinnamal|cinnamyl alcohol|amyl cinnamal|hexyl cinnamal|amylcinnamyl alcohol|anise alcohol|hydroxycitronellal|alpha-isomethyl ionone|methyl 2-octynoate|evernia prunastri extract|evernia furfuracea extract'],
  [1, 'Preservative', 'Allergy', 'A permitted preservative that is also a fragrance allergen.', 'benzyl alcohol'],
  [1, 'Preservative', 'Hormone activity', 'A paraben that EU scientists consider safe at permitted amounts.', 'methylparaben|ethylparaben|sodium methylparaben|sodium ethylparaben'],
  [1, 'Cleanser', 'Irritation', 'Can dry or irritate skin, especially in products that stay on for longer.', 'sodium lauryl sulfate|ammonium lauryl sulfate|tea-lauryl sulfate|tea-dodecylbenzenesulfonate'],
  [1, 'Foaming agent', 'Allergy', 'By-products in it cause allergy in a small number of people.', 'cocamidopropyl betaine'],
  [1, 'Preservative', 'Irritation', 'Permitted up to 1% in the EU. Can irritate sensitive skin.', 'phenoxyethanol|chlorphenesin'],
  [1, 'UV filter', 'Environment, allergy', 'Permitted with limits. It can break down into benzophenone over time.', 'octocrylene'],
  [1, 'UV filter', 'Hormone activity', 'Permitted with limits; possible hormone activity has been raised.', 'ethylhexyl salicylate|octisalate'],
  [1, 'Antioxidant', 'Hormone activity', 'The EU limits how much can be used after a safety review in 2021.', 'bht|butylated hydroxytoluene'],
  [1, 'Colour, UV filter', 'Inhalation', 'Fine on skin. The concern is breathing in the powder or a spray.', 'titanium dioxide|ci 77891'],
  [1, 'Exfoliant', 'Irritation', 'Useful for acne, but can irritate. The EU limits the amount.', 'salicylic acid|glycolic acid'],
  [1, 'Skin conditioning', 'Irritation', 'Vitamin A can irritate skin and adds to total vitamin A intake. Ask a doctor about it in pregnancy.', 'retinol|retinyl palmitate|retinyl acetate'],
  [1, 'Skin lightener', 'Irritation', 'The EU limits it to 1% in face and hand creams.', 'kojic acid'],
  [1, 'pH adjuster', 'Irritation', 'Can irritate, and can form unwanted by-products with some other ingredients.', 'triethanolamine|diethanolamine'],
  [1, 'Solvent', 'Irritation', 'Can dry sensitive skin when high on the list.', 'alcohol denat|alcohol denat.'],
  [0, 'Antiperspirant', '', 'EU scientists concluded in 2023 that aluminium in antiperspirants is safe at the amounts used.', 'aluminum chlorohydrate|aluminum sesquichlorohydrate|aluminium chlorohydrate'],
];

const LIST = new Map<string, Omit<CosmeticIngredientResult, 'name'>>();
for (const [tier, purpose, concern, reason, names] of ROWS) {
  for (const n of names.split('|')) LIST.set(n, { tier, purpose, concern: concern || undefined, reason });
}
const COMMON = new Set(common as string[]);

const clean = (s: string) => s.toLowerCase().replace(/\[nano\]|\(nano\)/g, '').replace(/[*_•†°]/g, '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');

function rate(name: string): Omit<CosmeticIngredientResult, 'name'> {
  const c = clean(name);
  const inner = [...c.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]!.trim());
  const outer = c.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const candidates = [c, outer, ...inner, ...outer.split(/\s*\/\s*/)];
  for (const k of candidates) { const hit = LIST.get(k); if (hit) return hit; }
  return candidates.some((k) => COMMON.has(k)) ? { tier: 0 } : { tier: null };
}

/** Split an INCI list on commas, but not on those inside names such as `1,2-hexanediol`. */
export function readCosmeticIngredients(text: string): CosmeticIngredientResult[] {
  const body = text.replace(/\s+/g, ' ').replace(/^.*?\bingredients?\s*(?:\([^)]*\))?\s*[:：]\s*/i, '');
  const seen = new Set<string>();
  const out: CosmeticIngredientResult[] = [];
  for (const part of body.split(/\s*(?:[;•·\n]|,(?!\d)|,(?=\d+\s?%))\s*/)) {
    const name = part.replace(/[*_]/g, '').trim().replace(/\.$/, '');
    const key = clean(name);
    if (key.length < 2 || key.length > 90 || seen.has(key)) continue;
    seen.add(key);
    out.push({ name, ...rate(name) });
  }
  return out;
}
