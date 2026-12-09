# KisanCall Design System

## 1. Principles
1. **One screen, one question** for farmers: no sidebar, no tables, no competing panels.
2. **Show it, say it, press it:** every choice carries a number badge, an icon, and a short label.
3. **Look, don't read:** 1 to 3 word labels; long explanations live only in the spoken prompt card.
4. **Honest states:** loading, error, wrong OTP, restricted, out of stock, and success each have a calm, clear screen with an explicit End call and Change role path.
5. **Minimal:** one brand accent (`#166534`), flat surfaces, hairline borders, no gradients or decorative clutter.

## 2. Shared Tokens & Theme Scopes
Defined in `src/index.css` with Tailwind v4 `@theme`:
- `--color-bg`: `#FAF8F6` (overridden to `#F3F6F4` in `.theme-admin`)
- `--color-surface`: `#FFFFFF`
- `--color-surface-2`: `#F5F1EE` (overridden to `#EEF2EF` in `.theme-admin`)
- `--color-line`: `#E4DAD5` (overridden to `#DCE3DF` in `.theme-admin`)
- `--color-ink`: `#241916`
- `--color-ink-2`: `#5B4A44`
- `--color-brand`: `#166534` (white on brand = 7:1)
- `--color-brand-soft`: `#E3F4E8`
- `--color-earth`: `#9A3412` (small accents only)
- `--color-danger`: `#B91C1C`
- `--color-danger-soft`: `#FDECEC`
- `--color-warn-soft`: `#FFF4D6`
- `--color-warn-ink`: `#7A4B00`
- `--color-side`: `#0F2A1B` (administrator sidebar & login brand panel)

Use `brand` for one primary action per screen. Never rely on color alone to carry meaning (always icon + text).

## 3. Two Experiences
- **Farmer (`.theme-farmer`)**: warm `#FAF8F6`, large type (prompt 24–32px, choices 22px), min 56px targets, 72px dialpad keys, 3 languages (`en`, `te`, `hi`), full-viewport 3-column layout (`320px` live summary rail + center prompt/choices + `400px` dialpad) at `>= 1280px`.
- **Administrator (`.theme-admin`)**: cool `#F3F6F4`, compact data-first type (body 14px, tables 13px), min 40px targets, dark green `#0F2A1B` sidebar (`248px` desktop / `64px` rail / mobile drawer), top bar with mode pills, English only.

## 4. Typography & Indic Rules
- Google Fonts in `index.html` (`display=swap`): `Noto Sans` (400/500/600/700), `Noto Sans Telugu` (400/500/600/700), `Noto Sans Devanagari` (400/500/600/700), `DM Sans` (600/700), `IBM Plex Mono` (600).
- `<html lang>` dynamically tracks `en`, `te`, or `hi`.
- Indic text (`te`, `hi`): `leading-[1.7]`, zero `letter-spacing`, no `uppercase`, wrap naturally without ellipsis truncation. Minimum text size `13px` (farmer screen `16px`).

## 5. Shape, Motion & Accessibility
- 4px base grid; cards 1px border, `16px` radius, flat (one `shadow-sm` allowed on the dialpad); controls `12px` radius.
- Press feedback `active:scale-[0.97]` (`100ms ease-out`); step fade `200ms`; splash animation ~`1.8s` (static `600ms` under `prefers-reduced-motion`).
- Visible `3px` solid `brand` outline with `2px` offset on `:focus-visible`.
- `PromptCard` uses `role="status" aria-live="polite"`; desktop keyboard supports `0-9`, `*`, `#`, `Backspace`, and `Enter`; role cards are real `<button>` elements; mobile drawer traps focus and closes on `Escape`.
