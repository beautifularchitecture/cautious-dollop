# Screen design

![Mockups of the scan, food result, allergen alert, cosmetic result and not-found screens](screens/mockups.png)

Source: [screens/mockups.html](screens/mockups.html). Products and ratings in the mockups are invented. These show layout and hierarchy; final visual design happens in M3.

## Principles

1. **Answer first.** Allergen alert and score are visible without scrolling.
2. **Readable at arm's length.** Score at 56 points, in high contrast.
3. **Never colour alone.** Number, word and filled ring always accompany it.
4. **Calm.** State facts. No alarm styling except a match with the user's own allergens.
5. **Thumb reach.** Main actions in the lower half.

## Navigation

Mobile tabs: **Scan** (opens first), **Search**, **History**, **You**.

```mermaid
flowchart LR
  ON[First run] --> SCAN[Scan]
  SCAN --> RES[Result]
  SCAN --> MAN[Type barcode]
  MAN --> RES
  SEARCH[Search] --> RES
  HIST[History and favourites] --> RES
  RES --> WHY[Why this score]
  RES --> SUB[Ingredient detail]
  RES --> ALT[Alternatives]
  ALT --> RES
  RES --> REP[Report a problem]
  SCAN --> NF[Not found]
  NF --> ADD[Add product]
  YOU[You] --> PROF[Allergens and diet]
  YOU --> ACC[Account and sync]
  YOU --> METH[How scoring works]
```

Web: search field and scan button on the home page; `/p/{gtin}/{name}`, `/ingredient/{id}`, `/method`, `/history`, `/profile`, `/account`, `/data` (licences and export). Above 900 px, the result uses two columns: identity, alert and score stay fixed on the left.

## Screens

| Screen | Contents | States to design |
|---|---|---|
| First run | Three short pages: what it does, optional allergens, camera reason. Skippable | – |
| Scan | Camera, frame, torch, "type barcode", last result | No permission, offline, still looking, shop-printed code |
| Result sheet | Name, alert, score, top two reasons; pull up for everything | The six states in [spec.md](spec.md) |
| Result, full | Order given in PR-1 | Loading, old saved copy, unreviewed |
| Why this score | Contributions as a receipt, missing data, formula version | Capped score |
| Ingredient detail | Name, purpose, rating, reason, sources, note on dose | Not yet rated |
| Search | Field, suggestions, filters, results with score | No results, offline |
| History | By day, filter by band, favourites | Empty, pending scans |
| Allergens and diet | Lists with switches; where it is stored | Sync on, sync off |
| Add product | Kind, three guided photos, confirm text, licence | Upload failed, resumed later |
| Account | Sign in, sync, export, delete | Signed out |
| How scoring works | Method, sources, limits, independence | – |

## Wording

| Situation | Text |
|---|---|
| Allergen listed | **Contains milk** – on your list |
| Possible traces | **May contain hazelnuts** – on your list |
| None matched | None of your allergens are listed in our data. Always check the pack. |
| No ingredient data | We have no ingredient list for this product. Check the pack. |
| Not found | We don't have this product yet. Add it with three photos. |
| Offline | You're offline. We'll look this up when you reconnect. |
| Not rated | We don't score alcohol. Here are the facts we have. |

Avoid: toxic, dangerous, chemical-free, clean, safe, guilt, bad food.

## Tokens

Defined once in `packages/tokens`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `ink` | `#14211F` | `#EEF3F2` | Text |
| `muted` | `#53635F` | `#A3B3AF` | Secondary text |
| `surface` | `#FFFFFF` | `#182321` | Cards |
| `canvas` | `#EEF2F1` | `#0E1615` | Background |
| `line` | `#D3DCD9` | `#2D3B38` | Dividers |
| `brand` | `#0B5563` | `#7CC7D6` | Actions, links |
| `great` | `#187547` | `#4CC486` | 75–100 |
| `good` | `#576F10` | `#A9C653` | 50–74 |
| `limited` | `#A85A00` | `#F0A546` | 25–49 |
| `poor` | `#B3261E` | `#FF8A80` | 0–24 |
| `alert` | `#7A1237` | `#F7A6C1` | Personal allergen match only |

`alert` differs from `poor` on purpose: "bad for you personally" is not "low score". Contrast of every pair is checked automatically in M3.

Type: the system font on each platform. Sizes 13, 15, 17, 22, 28, 56. Spacing in steps of 4. Touch targets at least 48. Movement under 250 ms, removed when the user asks for reduced motion.

## Accessibility

- On scan: vibrate, then announce "[name]. Contains milk, on your list. Score 43 of 100, Limited."
- The score is one element with a full label, not separate fragments
- Camera screen: manual entry is the first item for screen readers
- Large text stacks the score above the name; nothing is cut off
