---
name: Switch Karle
description: A bank passbook, with a white page, black ink, one big number and a little saffron
---

# Switch Karle: design

Read this before you change anything a visitor sees. It is the one home for how the site looks. Colours, corners and fonts have their real values in `src/index.css` (`@theme`), with their contrast beside them; this file says what each one is for. What the product should do and feel like is in [PRODUCT.md](PRODUCT.md), and where the two differ, PRODUCT.md wins.

## House rules
<!-- Same block in every product's design file. Source: governance/design/house-rules.md in Kalpit's rules repo. Change it there first, then copy it here word for word. -->
Our own rules, learned from Apple, Google, Microsoft, IBM, Atlassian and Ant Design. Sizes are px on the web, dp on Android and pt on the Mac.

1. **This product's look comes first.** Follow the rest of this file. Never bring in another company's components, colours or style, unless this file names them as the base.
2. **Use the values that exist.** A new size, colour, corner or shadow needs a reason in the PR. If two places need it, add it to this file.
3. **Spacing comes from one scale:** 4, 8, 12, 16, 20, 24, 32, 48, 64. Use 2 only for fine alignment inside a control. Go for 4 to 8 inside a control, 12 to 16 between items in a group, 24 to 32 between groups, and 48 to 64 between page sections. Related things sit closer together than unrelated things.
4. **Few text sizes.** Use only the sizes listed in this file. Text people need to read is never below 12 on the web, 14 on Android or 11 on the Mac.
5. **Easy to tap.** The area that reacts is at least 44 x 44 on the web, 48 x 48 on Android and 28 x 28 on the Mac, with about 8 between neighbours. A small icon keeps its size and gets a bigger invisible area. Links inside a sentence are exempt. If 44 can't fit on the web, 24 x 24 is the floor.
6. **Easy to read.** Text has 4.5:1 contrast with what is behind it. Large text (24 and up, or 19 and up in bold), field borders, focus rings and icons that carry meaning have 3:1. Measure every new colour, in light and dark, and write the ratio next to it.
7. **Colour is never the only sign.** Add a word or an icon. One colour has one job.
8. **One main action per screen.** Make it stand out by style, not by size. A button that deletes or can't be undone is never the default, and it says what it will do.
9. **Every control has all its states:** normal, pressed, keyboard focus, off, busy and error, plus hover where there is a mouse. Never remove a focus ring without putting another one in its place.
10. **Forms:** the label stays visible above the field, and faded text inside a field is only an example. An error sits next to its field, says what is wrong and how to fix it, and keeps what the person typed. Don't show an error before they have finished typing.
11. **Design the quiet moments too:** empty, loading, done and failed. Loading must not make the page jump. Empty says what to do next. Progress is real, never made up.
12. **Motion explains a change, and is short** (under 300 ms unless this file names an exception). It stops when the device asks for less motion. Nothing important disappears on a timer unless people can still find it afterwards.
13. **Text can grow.** Every screen works 320 wide on the web, with text at 200%, and with words about 30% longer, as Hindi often is. Never fix the height of a box that holds text.
14. **Plain words, sentence case.** A button starts with a verb and names the result: "Save file", not "OK" or "Submit".
15. **Old code: fix what you touch.** Don't restyle a whole product to match these rules unless Kalpit asks for it.

**Before you call a screen done, look at it:** on the smallest and a normal screen, in light and dark if the product has both, with the keyboard only, with the longest text, and in its empty, busy and error states.

## The look: Passbook

- **A white page, black ink and big numbers.** The answer is the biggest thing on the screen. The design steps back and lets the number speak.
- **Saffron is a signature, not a fill.** It marks the one active or important thing. The main button is ink, not saffron.
- **Calm, for a worried person.** They are doing something frightening, about money. No confetti, no countdown pressure and no bright banners.
- **Bad news is plain.** The number that hurts comes first, in the same type as good news.
- **Leave out:** gradients, glass, stock photos, emoji, coloured card backgrounds for decoration, and shadows on cards.

## Colours

Light only.

| Name | Job |
|---|---|
| `ink`, `ink-soft`, `ink-faint` | Text, in three steps. `ink-faint` is the lightest allowed for reading |
| `card`, `paper` | White for the page and cards. `paper` for table heads, bands and switched-off parts |
| `line`, `line-strong` | Hairlines and the edge of a secondary button. Never the only edge of a field |
| `field` | The border of a field or a switched-off switch |
| `saffron`, `saffron-strong` | Text links, focus ring, the chosen option |
| `saffron-bright` | Marks with no text: the line under the active tab, the end-date marker. Never under text or as text |
| `leaf` | Money gained |
| `alarm` | Money lost, and errors |
| `amberflag` | A real caution, not a tip |
| `sample` | The "Example" tag |

Gain, loss and caution always carry a word or an icon as well.

## Text

Bricolage for page titles, section titles and the wordmark, Inter for the rest, Noto Sans Devanagari for Hindi. Figures use `tnum`, so digits line up.

| Use | Size |
|---|---|
| The answer | 40px, 48px from `sm` up |
| Page title | 28px, 36px from `sm` up |
| Section title on a page | 22px |
| Card or form heading | 18px |
| Body, fields, the verdict line | 16px. Never smaller in a field, because iPhones zoom in |
| Buttons, dense body text | 15px |
| Labels, links in lists | 14px |
| Hints and notes | 13px |
| Tags, the receipt, chart labels | 12px |

**Hindi is the same design.** Hindi runs longer and taller, so check every screen in both languages before it ships. No fixed heights, no text cut off, and no letter-spacing on Hindi. Small text is a step larger in Hindi: 12px shows as 13px, and 13px as 14px. `index.css` does this by class name.

## Layout and corners

- The page is at most `max-w-6xl` wide, with 16px side margins on a phone and 24px from `sm` up. Reading text stays under 65 characters a line.
- On a phone: question first, then the answer, then the details. On a wide screen the form and the answer sit side by side.
- Corners: 6px for controls (`rounded-xl`), 10px for cards (`rounded-2xl`), pills for status tags only.
- Cards in the page have a `line` border and no shadow. Shadows are for things that float over the page: menus, dialogs, notices and the search palette.

## Components

They are in `src/components/ui.tsx` and `buttonClass.ts`. Use them before you write a new one.

- **Buttons:** one `primary` (ink) per screen. `secondary`, `ghost` and `danger` are quieter. `dangerFill` is only for the last step of erasing something.
- **Fields:** `NumberField`, `MoneyField`, `DateField`, `TextField` and `Select` already wire the label, the hint and the focus ring for screen readers. A money field shows ₹, and a date is repeated in words.
- **The answer:** `ResultHero`. Before the first question is answered it shows one line saying what to fill in, never a made-up number.
- **Lists of figures:** `Ledger`, label left and figure right. Don't write "Label: ₹X" sentences.
- **The receipt:** `Receipt` under the answer, one line, with the law behind a tap.
- **Long explanations:** `Details`, closed by default.

## Known gaps (measured 23 December 2026)

Fix these when you touch the part, or when Kalpit asks. Delete the line once it is done.

- `index.css` defines named text sizes (`text-title`, `text-body` and so on) and no page uses them. Pages write sizes by hand, such as `text-[14px]`, and there are more than 20 different ones. The table above lists the sizes to keep. Next time the type is touched, set the named sizes to this table and use the names. Move the Hindi size rules at the bottom of `index.css` to the new names in the same change, or Hindi text shrinks.
- The tag in `ToolRow.tsx` is 11px. The floor is 12px.
- Several small buttons in `Tracker.tsx` are only 24px tall, against 44px, and some corners there are not 6 or 10px.
- The update notice in `Base.astro` has a saffron button. Main buttons are ink.
- `fix-my-profile` has pill-shaped buttons. Pills are for status tags.
