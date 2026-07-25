# i18n Implementation Plan — Turpo Frontend (Vite + React + TypeScript)

**Scope:** Translate the entire Turpo frontend, launch with English (default) + Kannada (`kn`), and set up an architecture that makes adding future languages cheap.

**Translation content strategy:** static JSON files in-repo, edited by devs/translators directly (no TMS).

---

## 1. Recommended Stack

| Package | Purpose |
|---|---|
| `i18next` | Core i18n engine (interpolation, pluralization, formatting) |
| `react-i18next` | React bindings — hooks, `<Trans>` component, Suspense support |
| `i18next-browser-languagedetector` | Detects/persists user's language (localStorage, navigator, `<html lang>`) |
| `i18next-resources-to-backend` | Lazy-loads locale JSON via dynamic `import()`, so Vite code-splits translation bundles automatically — no need for `i18next-http-backend` or serving files from `/public` |
| `i18next-parser` (dev) | Scans code for `t("key")` calls and auto-syncs JSON key files |
| `eslint-plugin-i18next` (dev) | Flags hardcoded JSX strings that should be translated |

This combination is the de facto standard for CSR React apps and works cleanly with Vite's bundler without extra config.

---

## 2. Folder Structure

```
src/
  i18n/
    index.ts              # i18next.init() config
    i18next.d.ts           # TypeScript module augmentation for typed keys
  locales/
    en/
      common.json          # buttons, labels, generic UI chrome
      nav.json
      auth.json
      dashboard.json
      errors.json
      validation.json
    kn/
      common.json
      nav.json
      auth.json
      dashboard.json
      errors.json
      validation.json
```

**Namespace strategy:** split by feature/route, not one giant file. This lets each route lazy-load only the translations it needs and keeps PR diffs reviewable. `common.json` holds cross-cutting strings (Save, Cancel, Loading…, etc.).

**Key naming convention:** nested, hierarchical, describes location not content —
`"login.title"`, `"login.submitButton"`, `"errors.network.title"` — never key-by-English-text (`"Click here to continue"` as a key), since that breaks the moment the English copy changes.

---

## 3. Phased Plan

| Phase | Goal | Rough effort* |
|---|---|---|
| 0. Audit | Inventory hardcoded strings, third-party text, dynamic content | 2–4 days |
| 1. Core setup | Install deps, wire up i18next, TS types, language detection | 1–2 days |
| 2. Extraction & migration | Replace hardcoded strings across the app with `t()` | Largest phase — scales with component count |
| 3. Kannada translation pass | Translate `en` → `kn`, native-speaker review | Parallel with Phase 2, once keys stabilize |
| 4. Locale-aware formatting | Dates, numbers, plurals via `Intl` | 1–2 days |
| 5. Font & layout QA | Kannada script rendering, text-overflow fixes | 2–4 days, ongoing during migration |
| 6. Language switcher & routing | UI to switch locale, decide URL strategy | 1–3 days |
| 7. CI guardrails | Missing-key checks, lint rule, extraction script | 1 day |
| 8. Testing & rollout | Pseudo-localization, E2E, staged rollout | 2–4 days |

*Effort is indicative for a mid-sized app (~50–150 components); scale accordingly.

---

## 4. Phase 0 — Audit

Before writing code:

- Grep the codebase for JSX text nodes, `alert()`/`confirm()` strings, `placeholder`, `aria-label`, `title` attributes, toast/notification copy, form validation messages, and error boundary text — these are the ones people forget.
- Check third-party components already in use (date pickers, tables, form libraries) for built-in locale support — most (e.g. date pickers) ship their own locale packs that need to be imported alongside your own.
- Check meta tags / document `<title>` — if you're using `react-helmet-async` or similar, these need translation too.
- Note any strings that are currently composed via string concatenation (`"Welcome, " + name`) — these need to move to interpolation (`t("welcome", { name })`) since word order differs across languages.
- Note any pluralized strings ("1 item" / "3 items") — these need i18next's plural key format, not manual `count === 1 ? ... : ...` logic.

Produce a checklist of routes/components as your extraction backlog for Phase 2.

---

## 5. Phase 1 — Core Setup

```bash
npm install i18next react-i18next i18next-browser-languagedetector i18next-resources-to-backend
npm install -D i18next-parser eslint-plugin-i18next
```

`src/i18n/index.ts`:

```ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import resourcesToBackend from "i18next-resources-to-backend";

export const SUPPORTED_LANGUAGES = ["en", "kn"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

i18n
  .use(
    resourcesToBackend((language: string, namespace: string) =>
      import(`../locales/${language}/${namespace}.json`)
    )
  )
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    supportedLngs: SUPPORTED_LANGUAGES,
    fallbackLng: "en",
    ns: ["common", "nav", "auth", "dashboard", "errors", "validation"],
    defaultNS: "common",
    interpolation: { escapeValue: false }, // React already escapes
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      caches: ["localStorage"],
      lookupLocalStorage: "turpo_lang",
    },
    react: { useSuspense: true },
  });

export default i18n;
```

Import once in `main.tsx`, before rendering the app:

```ts
import "./i18n";
```

Wrap the app root in `<Suspense>` (needed because translations load asynchronously via dynamic import):

```tsx
<Suspense fallback={<AppLoadingScreen />}>
  <App />
</Suspense>
```

**Sync `<html lang>` and text direction** whenever the language changes (also good for accessibility/SEO):

```ts
i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = i18n.dir(lng); // "ltr" for both en and kn
});
```

### TypeScript key safety

`src/i18n/i18next.d.ts`:

```ts
import "i18next";
import common from "../locales/en/common.json";
import nav from "../locales/en/nav.json";
import auth from "../locales/en/auth.json";
import dashboard from "../locales/en/dashboard.json";
import errors from "../locales/en/errors.json";
import validation from "../locales/en/validation.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof common;
      nav: typeof nav;
      auth: typeof auth;
      dashboard: typeof dashboard;
      errors: typeof errors;
      validation: typeof validation;
    };
  }
}
```

With this in place, `t("login.titel")` (typo) becomes a compile-time TypeScript error instead of a silent missing-key fallback in production.

---

## 6. Phase 2 — Extraction & Migration

Do this route-by-route or feature-by-feature, not as one giant PR — it's easier to review and to parallelize across the team.

**Before:**
```tsx
<button>Save changes</button>
<p>Welcome back, {user.name}!</p>
```

**After:**
```tsx
const { t } = useTranslation("dashboard");

<button>{t("actions.save")}</button>
<p>{t("welcomeBack", { name: user.name })}</p>
```

`locales/en/dashboard.json`:
```json
{
  "actions": { "save": "Save changes" },
  "welcomeBack": "Welcome back, {{name}}!"
}
```

### JSX with embedded markup/links

Use `<Trans>` rather than breaking a sentence into fragments (fragment-splitting breaks translatability for languages with different word order):

```tsx
<Trans i18nKey="auth.acceptTerms" ns="auth">
  I agree to the <Link to="/terms">Terms of Service</Link>.
</Trans>
```

### Pluralization

```json
{
  "itemCount_one": "{{count}} item",
  "itemCount_other": "{{count}} items"
}
```
```tsx
t("dashboard:itemCount", { count: items.length })
```
i18next resolves the correct plural form per-locale using CLDR plural rules automatically for both `en` and `kn`.

### Automate the boring part with `i18next-parser`

`i18next-parser.config.js`:
```js
module.exports = {
  locales: ["en", "kn"],
  output: "src/locales/$LOCALE/$NAMESPACE.json",
  input: ["src/**/*.{ts,tsx}"],
  keySeparator: ".",
  namespaceSeparator: ":",
  defaultNamespace: "common",
  createOldCatalogs: false,
  keepRemoved: false,
};
```
Run via `npx i18next-parser` — it scans for `t("...")` calls, adds new keys to `en/*.json` automatically, and flags/creates blank stubs in `kn/*.json` for translators to fill in. Run this in CI to catch keys that were added in code but never added to the locale files.

---

## 7. Phase 3 — Kannada Translation

- **Locale code:** use `kn` (ISO 639-1). Only move to `kn-IN` if you later need to distinguish regional variants — not necessary for a single-market launch.
- **Source of truth:** `en/*.json` is authoritative. Translators work from a diff of new/changed English keys, not the whole file each time.
- **Quality:** machine-translate as a first pass if needed for speed, but get a native Kannada speaker to review UI copy before launch — machine translation reliably gets short UI labels and idioms wrong (e.g. "Submit," "Cancel," error tone).
- **Glossary:** maintain a short `TRANSLATION_GLOSSARY.md` for product-specific terms (your product name, feature names, brand terminology) so translations stay consistent across namespaces and don't drift between translators.
- **Context for translators:** where a string is ambiguous in isolation (e.g. "Close" — a verb or adjective?), add an i18next context comment or split the key so context is unambiguous (`actions.close` vs `status.closed`).

---

## 8. Phase 4 — Locale-Aware Formatting

Don't hand-roll date/number formatting — use the `Intl` API, which already understands Kannada/Indian conventions:

```ts
new Intl.DateTimeFormat(i18n.language, { dateStyle: "long" }).format(date);
// en: "25 July 2026"   kn: renders month name in Kannada script

new Intl.NumberFormat(i18n.language === "kn" ? "kn-IN" : "en-IN").format(1234567);
// → uses Indian digit grouping (12,34,567) for both, since both target an Indian audience

new Intl.NumberFormat(i18n.language, { style: "currency", currency: "INR" }).format(amount);
```

Wrap these in small helpers (`formatDate()`, `formatCurrency()`) in a `src/i18n/format.ts` so the rest of the app never calls `Intl` directly — keeps formatting consistent and swappable.

---

## 9. Phase 5 — Font & Layout QA (Kannada-specific)

This is the phase teams most often underestimate. Concrete items:

- **Font:** ship a font that covers the Kannada Unicode block (U+0C80–U+0CFF) — **Noto Sans Kannada** is the standard choice and pairs well with most Latin UI fonts. Add it via `@font-face` or Google Fonts, and set a font-family fallback chain: `"YourUIFont", "Noto Sans Kannada", sans-serif`.
- **Line height:** Kannada glyphs (conjunct consonants, vowel marks) are taller than Latin glyphs and get visually clipped at typical Latin line-heights. Increase `line-height` for Kannada text — either globally when `document.documentElement.lang === "kn"`, or via a CSS custom property swapped on language change.
- **Text expansion:** Kannada strings often run 20–35% longer than the English equivalent. Audit fixed-width buttons, nav items, badges, and table headers for truncation/overflow once translated — this is a real QA pass, not a one-off check.
- **No RTL work needed** — Kannada is left-to-right, so `dir="ltr"` throughout; you can skip RTL logical-properties work unless another future language needs it.

---

## 10. Phase 6 — Language Switcher & Routing

**MVP approach (recommended starting point):** no URL change — a switcher component calls `i18n.changeLanguage()`, which is detected/persisted via `i18next-browser-languagedetector` (localStorage). Fast to ship, no routing changes required.

```tsx
function LanguageSwitcher() {
  const { i18n } = useTranslation();
  return (
    <select
      value={i18n.language}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      aria-label="Select language"
    >
      <option value="en">English</option>
      <option value="kn">ಕನ್ನಡ</option>
    </select>
  );
}
```

**Upgrade path (if SEO/shareable-links matter later):** path-based locale prefixes (`/en/...`, `/kn/...`) via React Router, so a shared link preserves language and search engines can index locale-specific pages. This is a bigger lift (route restructuring, redirects for unprefixed URLs) — worth planning for structurally now (e.g. keep language state outside route components) even if you don't build it in v1.

---

## 11. Phase 7 — CI Guardrails

1. **Missing/extra key check** — script that diffs key sets between `en/*.json` and `kn/*.json` per namespace, fails CI if they don't match:

```ts
// scripts/check-i18n-parity.ts
import fs from "fs";
import path from "path";

const NAMESPACES = ["common", "nav", "auth", "dashboard", "errors", "validation"];
let hasError = false;

for (const ns of NAMESPACES) {
  const en = JSON.parse(fs.readFileSync(`src/locales/en/${ns}.json`, "utf-8"));
  const kn = JSON.parse(fs.readFileSync(`src/locales/kn/${ns}.json`, "utf-8"));
  const flatten = (obj: object, prefix = ""): string[] =>
    Object.entries(obj).flatMap(([k, v]) =>
      typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]
    );
  const enKeys = new Set(flatten(en));
  const knKeys = new Set(flatten(kn));
  const missing = [...enKeys].filter((k) => !knKeys.has(k));
  if (missing.length) {
    hasError = true;
    console.error(`[${ns}] missing kn keys:`, missing);
  }
}
process.exit(hasError ? 1 : 0);
```

2. **`eslint-plugin-i18next`** — add `i18next/no-literal-string` to your ESLint config for `src/**/*.tsx` to catch newly-introduced hardcoded JSX text before it merges.
3. Run `i18next-parser` in CI in check-mode (fail if running it would change tracked files) so untranslated new strings can't slip through silently.

---

## 12. Phase 8 — Testing & Rollout

- **Pseudo-localization:** add a third "test" locale (e.g. `[Ẽx́áḿṕĺé ẃíth́ éx́ẃáñśíóñ]`) during development to catch hardcoded strings and layout breakage *before* real Kannada translations exist — much faster feedback loop than waiting for the translation pass.
- **Fallback behavior:** confirm `fallbackLng: "en"` actually renders English (not the raw key) for any `kn` key that's temporarily missing during rollout.
- **E2E smoke test:** one test per supported language that loads a couple of key pages and asserts translated text renders (not just that the page doesn't crash).
- **Staged rollout:** ship Kannada behind a simple flag/allowlist first (internal team, then beta users) so layout/translation issues surface before full exposure.
- **Ongoing monitoring:** log missing-key events (i18next fires a `missingKey` event) to your error tracker in production, so gaps get caught even if CI misses something.

---

## 13. Summary Checklist

- [ ] Install i18next stack, wire up config with lazy-loaded namespaces
- [ ] TypeScript module augmentation for typed keys
- [ ] Audit + backlog of components to migrate
- [ ] Extract strings namespace-by-namespace, using `<Trans>` for embedded markup
- [ ] Set up `i18next-parser` + CI parity check + ESLint rule
- [ ] Translate to Kannada, native-speaker review, glossary doc
- [ ] Add Noto Sans Kannada font, fix line-height and text-overflow for Kannada
- [ ] `Intl`-based date/number/currency formatting helpers
- [ ] Language switcher (localStorage-based MVP)
- [ ] Pseudo-localization pass, E2E language tests, staged rollout
- [ ] Production monitoring for missing keys

---

*Next language after Kannada is mostly “translate the JSON files” — the infrastructure above is designed to make that the only remaining step.*
