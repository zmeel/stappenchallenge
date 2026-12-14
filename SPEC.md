# Stap: functionele specificatie

Stap is een webapplicatie voor een stappenchallenge in teamverband. Deelnemers
registreren hun dagelijkse stappen; iedereen kan alle scores zien.

## 1. Rollen

| Rol           | Mag                                                                                                                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bezoeker**  | Inloggen, registreren (met uitnodigingscode).                                                                                                                                                      |
| **Deelnemer** | Aansluiten bij een team (eenmalig), teamnaam wijzigen van het eigen team, eigen stappen invoeren, alle scores en teams bekijken.                                                                   |
| **Admin**     | Alles wat een deelnemer mag, plus: instellingen beheren, teams aanmaken/verwijderen, deelnemers van team wisselen of uit een team halen, wachtwoorden resetten, admin-rechten toekennen/intrekken. |

- De **eerste gebruiker** die zich registreert wordt automatisch admin en heeft
  geen uitnodigingscode nodig.
- Een admin kan zichzelf geen admin-rechten afnemen (er blijft altijd minstens één admin).

## 2. Instellingen (alleen admin)

| Instelling               | Type               | Standaard               | Toelichting                                                                                                   |
| ------------------------ | ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| Max. deelnemers per team | geheel getal 1–100 | 5                       | Wordt verlaagd onder het huidige aantal leden? Bestaande leden blijven, nieuwe aanmeldingen worden geweigerd. |
| Startdatum challenge     | datum              | vandaag                 | Eerste dag waarop stappen kunnen worden ingevoerd.                                                            |
| Einddatum challenge      | datum              | vandaag + 27 dagen      | Moet ≥ startdatum zijn.                                                                                       |
| Uitnodigingscode         | tekst 4–40 tekens  | willekeurig gegenereerd | Vereist bij registratie (hoofdletterongevoelig).                                                              |
| Invoer vergrendeld       | ja/nee             | nee                     | Na afloop: niemand kan nog stappen wijzigen.                                                                  |

## 3. Teams

- De admin maakt teams aan met één klik; de naam is automatisch `Team N`, waarbij
  N het eerstvolgende vrije nummer is.
- Een team kan alleen verwijderd worden als het leeg is.
- **Aansluiten**: een deelnemer zonder team kiest een team dat nog plek heeft.
  Daarna kan alleen de admin de deelnemer verplaatsen of uit het team halen.
- **Teamnaam wijzigen**: ieder lid van het team mag dit. Regels: 2–40 tekens,
  wordt getrimd, uniek (hoofdletterongevoelig).
- Volle teams worden getoond maar zijn niet selecteerbaar.

## 4. Stappen invoeren

Het invoerscherm is een Excel-achtig raster, omdat deelnemers vaak meerdere
dagen achteraf invullen.

### Raster

- **Desktop/tablet**: rijen = weken (ma t/m zo), kolommen = dagen, rechts een
  weektotaal. Onderaan het totaal over de hele challenge.
- **Mobiel** (< 640 px): per week een verticale lijst met één invoerveld per dag.
- Het raster beslaat de challengeperiode. Dagen buiten de periode zijn leeg en
  niet bewerkbaar; dagen na vandaag (Europe/Amsterdam) zijn vergrendeld.
- Lege dagen in het verleden krijgen een subtiele markering ("nog invullen").

### Bediening

- `Tab` / `Shift+Tab`: volgende/vorige dag.
- `Enter` / `Shift+Enter`: zelfde dag volgende/vorige week (zoals Excel omlaag/omhoog).
- Pijltjestoetsen: navigeren tussen cellen.
- **Plakken** van meerdere waarden (bijv. een kolom of rij uit Excel) vult
  vanaf de actieve cel opeenvolgende bewerkbare dagen.
- Invoer accepteert `12345`, `12.345` en `12 345`.
- Een cel leegmaken verwijdert de invoer voor die dag.

### Opslaan

- **Automatisch** bij het verlaten van een cel (blur) of na plakken.
- Per cel een status: opslaan… / ✓ opgeslagen / ⚠ fout (met uitleg).
- Validatie (client én server): geheel getal 0–100.000.

## 5. Inzicht

- **Klassement teams**: gesorteerd op **totaal aantal stappen** (som van alle
  leden). Toont ook aantal leden en gemiddelde per lid als extra info.
- **Klassement individueel**: alle deelnemers, gesorteerd op totaal.
- **Teampagina**: leden met hun totaal en hun stappen van de afgelopen 7 dagen.
- Iedereen (ingelogd) kan alle teams en alle scores zien.

## 6. Accounts

- Registratie: naam (2–60 tekens), e-mailadres (uniek), wachtwoord (min. 8 tekens),
  uitnodigingscode.
- Inloggen met e-mail + wachtwoord. Sessie via httpOnly-cookie, 30 dagen geldig.
- Wachtwoord vergeten: de admin reset het en krijgt eenmalig een tijdelijk
  wachtwoord te zien (geen e-mailserver nodig op de NAS).
- Gebruiker kan eigen wachtwoord wijzigen.

## 7. Niet-functionele eisen

- **Taal**: volledig Nederlands. Getallen met duizendtalscheiding (12.345).
- **Toegankelijkheid**: WCAG 2.1 AA-contrast, volledig met toetsenbord te bedienen,
  zichtbare focus, labels op alle invoervelden.
- **Mobile-first**: aanraakdoelen ≥ 44 px, numeriek toetsenbord bij stappeninvoer.
- **Beveiliging**: wachtwoorden met Argon2id, sessietokens gehasht opgeslagen,
  autorisatie altijd server-side gecontroleerd, alle invoer gevalideerd met Zod.
- **Hosting**: Docker-container op een NAS; SQLite-database op een volume.

## 8. Datamodel

```
users         id, name, email (uniek), password_hash, is_admin, team_id → teams, created_at
teams         id, name (uniek), created_at
step_entries  user_id → users, date (YYYY-MM-DD), steps, updated_at   PK(user_id, date)
sessions      id (sha256 van token), user_id → users, expires_at
settings      id = 1, max_team_size, start_date, end_date, invite_code, entry_locked
```

## 9. Pagina's

| Route               | Wie                   | Inhoud                                                          |
| ------------------- | --------------------- | --------------------------------------------------------------- |
| `/inloggen`         | bezoeker              | Inlogformulier                                                  |
| `/registreren`      | bezoeker              | Registratieformulier                                            |
| `/`                 | ingelogd              | Overzicht: eigen totaal, teampositie, snelkoppeling naar invoer |
| `/stappen`          | deelnemer             | Stappenraster                                                   |
| `/klassement`       | ingelogd              | Team- en individueel klassement                                 |
| `/teams/[id]`       | ingelogd              | Teampagina (+ naam wijzigen voor leden)                         |
| `/team-kiezen`      | deelnemer zonder team | Teamkeuze                                                       |
| `/account`          | ingelogd              | Wachtwoord wijzigen, uitloggen                                  |
| `/admin`            | admin                 | Instellingen                                                    |
| `/admin/teams`      | admin                 | Teams aanmaken/verwijderen                                      |
| `/admin/deelnemers` | admin                 | Deelnemers beheren                                              |

## 10. Buiten scope (voor nu)

E-mailnotificaties, koppeling met stappentellers/apps, meerdere challenges tegelijk.
