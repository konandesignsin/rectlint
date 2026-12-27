# Aesthetic Anchors

Pick **one** domain-matched anchor before writing UI code, copy its `:root` tokens into your stylesheet, and lock them in your design contract. Adjust only the single `--accent` when the brand requires a specific hue (keep WCAG AA `>= 4.5:1` for text on both `--bg` and `--surface`).

---

## 1. Swiss Editorial

**Best for:** publishing, essays, journalism, design monographs, cultural institutions.

```css
:root {
  color-scheme: light;
  --bg: #fbfbfa;
  --surface: #f2f1ed;
  --ink: #141413;
  --muted: #57534e;
  --border: #d6d3cd;
  --accent: #c2410c;
  --radius: 2px;
  --shadow: none;
}
```

- **Typography:** Display/headings in `Newsreader` or `Source Serif 4` (fallback `Georgia, serif`); UI/body in `Inter` or `Helvetica Neue` (fallback `system-ui, sans-serif`); tight display tracking (`-0.025em`).
- **Radius & shadow:** Sharp `2px` corners (or `0px` for strict print rules). Zero drop shadows; separate sections with `1px` hairline rules and generous vertical whitespace.

---

## 2. Industrial Monochrome

**Best for:** CLIs, developer tools, build infrastructure, observability, engineering portfolios.

```css
:root {
  color-scheme: light;
  --bg: #ffffff;
  --surface: #f4f4f5;
  --ink: #18181b;
  --muted: #52525b;
  --border: #e4e4e7;
  --accent: #18181b;
  --radius: 6px;
  --shadow: none;
}

@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --bg: #0f0f11;
    --surface: #18181b;
    --ink: #f4f4f5;
    --muted: #a1a1aa;
    --border: #27272a;
    --accent: #f4f4f5;
  }
}
```

- **Typography:** UI/headings in `Geist` or `Inter` (fallback `system-ui, sans-serif`); metrics, versions, flags, and code in `JetBrains Mono` or `ui-monospace, SFMono-Regular, Menlo, monospace`.
- **Radius & shadow:** Consistent `6px` cards/inputs/buttons (`4px` nested chips). Flat surfaces with `1px` borders; zero ambient glows.

---

## 3. Precision SaaS

**Best for:** B2B dashboards, billing/finance ops, analytics, workflow platforms.

```css
:root {
  color-scheme: light;
  --bg: #fcfcfd;
  --surface: #f3f5f8;
  --ink: #111827;
  --muted: #4b5563;
  --border: #dfe3ea;
  --accent: #0f52ba;
  --radius: 8px;
  --shadow: 0 1px 2px rgba(17, 24, 39, 0.06);
}
```

- **Typography:** UI/body in `Inter` or `IBM Plex Sans` (fallback `system-ui, sans-serif`) with `font-variant-numeric: tabular-nums` on tables and KPIs; mono only for IDs/keys.
- **Radius & shadow:** Consistent `8px` panels/controls (`6px` nested buttons). Single restrained `1px` elevation shadow reserved for floating menus/popovers; cards stay flat with `1px` borders.

---

## 4. Warm Editorial

**Best for:** consumer products, reading apps, studios, hospitality, independent commerce.

```css
:root {
  color-scheme: light;
  --bg: #f9f6f0;
  --surface: #f0ebe0;
  --ink: #1f1a16;
  --muted: #5c5146;
  --border: #ddd5c7;
  --accent: #1f6f5b;
  --radius: 10px;
  --shadow: 0 1px 3px rgba(31, 26, 22, 0.06);
}
```

- **Typography:** Headings in `Fraunces` or `Lora` (fallback `Georgia, serif`); body/UI in `Plus Jakarta Sans` or `Inter` (fallback `system-ui, sans-serif`).
- **Radius & shadow:** Soft `10px` containers (`8px` buttons/inputs). Subtle warm tint elevation only on interactive cards or drawers; avoid cold grey borders.

---

## 5. Technical Docs

**Best for:** API references, SDK handbooks, RFC archives, developer knowledge bases.

```css
:root {
  color-scheme: light;
  --bg: #ffffff;
  --surface: #f6f8fa;
  --ink: #1f2328;
  --muted: #59636e;
  --border: #d8dee4;
  --accent: #0969da;
  --radius: 6px;
  --shadow: none;
}
```

- **Typography:** Body/UI in `Inter` or `system-ui, -apple-system, sans-serif`; code blocks, endpoints, and parameter names in `JetBrains Mono` or `ui-monospace, Menlo, Consolas, monospace`.
- **Radius & shadow:** Uniform `6px` callouts, code blocks, and inline controls. Flat layout built on clear typographic hierarchy, sticky TOC rails, and `65ch` reading measure.

---

## 6. Hardware Spec

**Best for:** hardware products, audio gear, robotics, spec sheets, aerospace/automotive.

```css
:root {
  color-scheme: dark;
  --bg: #111315;
  --surface: #181b1f;
  --ink: #e9edf1;
  --muted: #98a2ad;
  --border: #2a3038;
  --accent: #e59326;
  --radius: 4px;
  --shadow: none;
}
```

- **Typography:** Headings in `Space Grotesk` or `IBM Plex Sans` (fallback `system-ui, sans-serif`); dimensions, tolerances, serials, and tables in `IBM Plex Mono` or `ui-monospace, monospace` with `tabular-nums`.
- **Radius & shadow:** Crisp machined `4px` corners. Zero soft drop shadows; use stepped slate luminance (`#111315` -> `#181b1f`) and crisp `1px` keylines.
