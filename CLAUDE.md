# CLAUDE.md

Richtlijnen voor wie (mens of AI) aan **Stap** werkt. De functionele
specificatie staat in [SPEC.md](SPEC.md): lees die eerst.

## Stack

- **SvelteKit 3** (Svelte 5 runes) + **TypeScript 6**, `adapter-node`, Vite 8
  - De SvelteKit-configuratie staat in `vite.config.ts` (er is geen `svelte.config.js` meer).
  - Importeer uit `src/lib` via `#lib/...` mét extensie (`#lib/server/csrf.ts`); `$lib` bestaat niet meer.
  - `ORIGIN` in `.env` blijft het publieke adres; adapter-node leest het bij het starten.
- **SQLite** via `better-sqlite3` + **Drizzle ORM** (migraties in `drizzle/`)
- **Tailwind CSS 4** voor styling, design tokens in `src/app.css`
- **Zod** voor validatie, **@node-rs/argon2** voor wachtwoorden
- **Vitest** (unit) en **Playwright** (e2e)

## Commando's

```bash
npm install
npm run dev          # ontwikkelserver op http://localhost:5173
npm run check        # svelte-check + TypeScript
npm run lint         # ESLint + Prettier
npm test             # Vitest unit-tests
npm run test:e2e     # Playwright end-to-end (eigen Chromium: CHROMIUM_PATH=/pad/naar/chromium)
npm run db:generate  # nieuwe migratie na wijziging in schema.ts
npm run build        # productiebuild in build/
```

De database staat in `DATABASE_PATH` (standaard `./data/stap.db`). Migraties
draaien automatisch bij het opstarten van de server. Controleer een migratie die
tabellen ombouwt altijd op een kopie van een bestaande database: gegevens van
deelnemers mogen nooit verloren gaan.

**Challenges:** de actieve challenge is die met het hoogste id
(`getActiveChallenge()`). Teams en teamlidmaatschap horen bij een challenge;
stappen niet (die staan per datum). Geef in services en routes altijd expliciet
de challenge mee in plaats van aan te nemen dat er maar één is.

## Mappenstructuur

```
src/
  lib/
    server/          # alleen server-side: database, auth, businesslogica
      db/            # schema.ts, verbinding, migraties
      auth/          # wachtwoorden, sessies, guards
      services/      # één bestand per domein: challenges, teams, steps, settings, users, leaderboard
      validation.ts  # Zod-schema's
    shared/          # code voor client én server (datums, getalnotatie, stappen parsen)
    components/      # herbruikbare Svelte-componenten
  routes/            # pagina's; +page.server.ts roept alleen services aan
```

## Codeerregels

1. **Functies zijn maximaal 20 regels.** Wordt het langer, splits dan in goed
   benoemde hulpfuncties. Dit geldt ook voor `<script>`-blokken in Svelte.
   ESLint (`max-lines-per-function`) controleert dit automatisch.
2. **Leesbaarheid boven slimheid.** Beschrijvende namen
   (`findTeamWithFreeSpot`, niet `getT`). Geen geneste ternaries.
3. **Businesslogica hoort in `src/lib/server/services/`**, niet in routes of
   componenten. Routes doen: input valideren → service aanroepen → resultaat teruggeven.
4. **Autorisatie altijd server-side** met de guards uit `src/lib/server/auth/guards.ts`
   (`requireUser`, `requireAdmin`). Vertrouw nooit op verborgen knoppen. Elke `load` én
   elke action onder `/admin` roept zelf `requireAdmin(locals)` aan: een guard in
   `+layout.server.ts` beschermt de `__data.json` van een pagina niet. `hooks.server.ts`
   weigert `/admin` daarnaast centraal als vangnet.
5. **Alle invoer valideren met Zod** (`src/lib/server/validation.ts`).
6. **Datums zijn strings `YYYY-MM-DD`** in tijdzone Europe/Amsterdam; gebruik de
   helpers in `src/lib/shared/dates.ts`, nooit losse `new Date()`-rekenkunde.
7. **UI-teksten in het Nederlands**; code, namen en commentaar in het Engels.
8. Commentaar legt uit _waarom_, niet _wat_.
9. Nieuwe businesslogica krijgt een Vitest-test.

## Design

- Mobile-first, aanraakdoelen ≥ 44 px, zichtbare focusring.
- Kleuren alleen via de tokens in `src/app.css` (één accentkleur, neutrale grijzen).
- Getallen altijd met `formatSteps()` (12.345). Gebruik `tabular-nums` in tabellen.
- Contrast WCAG AA; nooit alleen kleur gebruiken om status aan te geven.

## Deployment (NAS)

Zie `README.md`: `docker compose up -d` bouwt de image en bewaart de database in
het volume `./data`.
