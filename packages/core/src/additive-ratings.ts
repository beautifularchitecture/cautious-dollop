import type { Tier } from './types';

/**
 * DRAFT ratings, prepared from published authority opinions and not reviewed by a toxicologist.
 * Anything absent here falls back to the EFSA exposure finding in data/additives.json
 * (high -> 2, moderate -> 1, no -> 0), and otherwise shows as "not yet rated".
 */
type Group = { tier: Tier; reason: string; ids: string };

const GROUPS: Group[] = [
  { tier: 3, ids: 'e171', reason: 'EFSA concluded in 2021 that it can no longer be considered safe as a food additive, because damage to DNA could not be ruled out. The EU withdrew it in 2022. Food Standards Australia New Zealand reviewed it and kept it permitted.' },
  { tier: 3, ids: 'e249 e250', reason: 'Used to cure meat. IARC classes ingested nitrite, where it can form nitrosamines in the body, as probably carcinogenic to humans. EFSA found that some children exceed its guideline intake.' },
  { tier: 3, ids: 'e924', reason: 'IARC classes potassium bromate as possibly carcinogenic to humans. It is not permitted in food in the EU, and India withdrew its permission in 2016.' },
  { tier: 3, ids: 'e128', reason: 'Withdrawn from food in the EU in 2007 after EFSA found it breaks down into a substance that may cause cancer.' },
  { tier: 2, ids: 'e251 e252', reason: 'Nitrates can turn into nitrites in the body. IARC classes ingested nitrate, under conditions that form nitrosamines, as probably carcinogenic to humans.' },
  { tier: 2, ids: 'e102 e104 e110 e122 e124 e129', reason: 'In the EU, food containing this colour must carry a warning that it may have an adverse effect on activity and attention in children.' },
  { tier: 2, ids: 'e210 e211 e212 e213', reason: 'EFSA set a guideline intake in 2016 and found that some children who drink a lot of soft drinks exceed it.' },
  { tier: 2, ids: 'e220 e221 e222 e223 e224 e226 e227 e228', reason: 'EFSA said in 2022 that high consumers could have a safety concern. Sulphites can also trigger reactions in some people with asthma.' },
  { tier: 2, ids: 'e320', reason: 'IARC classes BHA as possibly carcinogenic to humans, based on animal studies. EFSA did not expect intakes to exceed its guideline.' },
  { tier: 2, ids: 'e338 e339 e340 e341 e343 e450 e451 e452', reason: 'EFSA set a combined guideline for phosphates in 2019 and estimated that many children, and adults with high intakes, exceed it.' },
  { tier: 2, ids: 'e407 e407a', reason: 'EFSA made its guideline intake temporary in 2018 because of gaps in the data, and estimated that some groups exceed it.' },
  { tier: 2, ids: 'e620 e621 e622 e623 e624 e625', reason: 'EFSA set a guideline for glutamates in 2017 and estimated that several groups exceed it. Food Standards Australia New Zealand considers it safe for most people.' },
  { tier: 2, ids: 'e927a', reason: 'A flour treatment agent that is not permitted in food in the EU or Australia.' },
  { tier: 1, ids: 'e950 e951 e952 e954 e955 e957 e959 e960 e961 e962 e969', reason: 'Approved as safe within guideline intake. WHO advised in 2023 against relying on sweeteners without sugar to control weight.' },
  { tier: 1, ids: 'e420 e421 e953 e964 e965 e966 e967 e968', reason: 'A sugar alcohol. Larger amounts can have a laxative effect.' },
  { tier: 1, ids: 'e200 e202 e203', reason: 'EFSA raised its guideline intake for sorbates in 2019. Only some high consumers come close to it.' },
  { tier: 1, ids: 'e319 e321', reason: 'EFSA considers it acceptable within its guideline intake. Some high consumers may approach that level.' },
  { tier: 1, ids: 'e120', reason: 'Made from insects. It causes allergic reactions in a small number of people.' },
  { tier: 1, ids: 'e127 e133', reason: 'A synthetic colour considered acceptable within its guideline intake.' },
  { tier: 1, ids: 'e150 e150c e150d', reason: 'Caramel colour made with ammonia. It can contain traces of by-products that authorities limit.' },
  { tier: 1, ids: 'e385', reason: 'Acceptable within its guideline intake. It binds minerals, and some high consumers may approach the guideline.' },
  { tier: 1, ids: 'e466 e433 e435', reason: 'Considered safe at permitted use. Early studies suggest some emulsifiers may affect gut bacteria; the evidence is still uncertain.' },
  { tier: 1, ids: 'e541', reason: 'Contains aluminium. People also take in aluminium from other foods, and EFSA advises limiting the total.' },
  { tier: 1, ids: 'e627 e631 e635', reason: 'A flavour enhancer that the body turns into uric acid. People with gout may be advised to limit it.' },
  { tier: 0, ids: 'e100 e101 e140 e141 e150a e150b e153 e160a e160b e160c e160d e160e e161b e162 e163 e170 e172', reason: 'A colour with no known concern at permitted use.' },
  { tier: 0, ids: 'e260 e261 e262 e263 e270 e280 e281 e282 e283 e290 e296 e297 e325 e326 e327 e330 e331 e332 e333 e334 e335 e336 e337 e350 e351 e352 e355 e500 e501 e503 e504 e507 e508 e509 e510 e511 e516 e524 e525 e526 e574 e575 e576 e577 e578', reason: 'An acid, salt or acidity regulator with no known concern at permitted use.' },
  { tier: 0, ids: 'e300 e301 e302 e304 e306 e307 e307a e307b e307c e308 e309 e315 e316 e392', reason: 'An antioxidant with no known concern at permitted use.' },
  { tier: 0, ids: 'e322 e442 e470 e470a e470b e471 e472 e472a e472b e472c e472d e472e e472f e475 e476 e477 e570', reason: 'An emulsifier or fat-based ingredient with no known concern at permitted use.' },
  { tier: 0, ids: 'e400 e401 e402 e403 e404 e405 e406 e410 e412 e413 e414 e415 e417 e418 e422 e424 e425 e428 e440 e460 e461 e462 e463 e464 e465 e468 e469', reason: 'A thickener, fibre or stabiliser with no known concern at permitted use.' },
  { tier: 0, ids: 'e14xx e1200 e1400 e1401 e1402 e1403 e1404 e1405 e1410 e1412 e1413 e1414 e1420 e1422 e1440 e1442 e1450 e1451', reason: 'A modified starch or carbohydrate with no known concern at permitted use.' },
  { tier: 0, ids: 'e234 e551 e552 e553 e553a e640 e641 e900 e900a e901 e902 e903 e904 e938 e941 e942 e948 e1100 e1101 e1102 e1103 e1104 e1105 e1520 e375 e445 e554 e572 e905 e920', reason: 'No known concern at permitted use.' },
];

export const ADDITIVE_RATINGS: Record<string, { tier: Tier; reason: string }> = {};
for (const g of GROUPS) for (const id of g.ids.split(' ')) ADDITIVE_RATINGS[id] = { tier: g.tier, reason: g.reason };
