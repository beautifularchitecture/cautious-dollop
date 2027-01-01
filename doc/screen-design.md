# Screen design

The built app is the reference. The mockups below came first and differ in details: results open as a full page rather than a sheet, and products are added by typing rather than photos.

![Mockups of the scan, food result, allergen alert, cosmetic result and not-found screens](screens/mockups.png)

Source: [screens/mockups.html](screens/mockups.html). Products and ratings in the mockups are invented. 

## Principles

1. **Answer first.** Allergen alert and score are visible without scrolling.
2. **Readable at arm's length.** Score at 56 points, in high contrast.
3. **Never colour alone.** Number, word and filled ring always accompany it.
4. **Calm.** State facts. No alarm styling except a match with the user's own allergens.
5. **Thumb reach.** Main actions in the lower half.

## Navigation

Tabs: **Scan**, **Search**, **History**, **You**. A product opens over them with a back arrow and a star for favourites. On a wide screen the same column is centred.

## Wording

| Situation | Text |
|---|---|
| Allergen listed | **Contains milk** – on your list |
| Possible traces | **May contain hazelnuts** – on your list |
| None matched | None of your allergens are listed in our data. That isn't a guarantee. Always check the pack. |
| No ingredient data | We have no ingredient list for this product. Check the pack. |
| Not found | We don't have this product yet. Copy the details from the pack. |
| Offline | You're offline. We'll look this up when you reconnect. |
| Not rated | We don't score alcohol. Here are the facts we have. |

Avoid: toxic, dangerous, chemical-free, clean, safe, guilt, bad food.

## Tokens

Defined in `apps/mobile/src/theme.ts`.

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

`alert` differs from `poor` on purpose: "bad for you personally" is not "low score".

Type: the system font on each platform. Sizes 13, 15, 17, 22, 28, 56. Spacing in steps of 4. Touch targets at least 48. Movement under 250 ms, removed when the user asks for reduced motion.
