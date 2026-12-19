# Stap: functionele specificatie

Stap is een webapplicatie voor een stappenchallenge in teamverband. Deelnemers
registreren hun dagelijkse stappen; iedereen kan alle scores zien.

## 1. Rollen

| Rol           | Mag                                                                                                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bezoeker**  | Inloggen, registreren (met uitnodigingscode).                                                                                                                                                               |
| **Deelnemer** | Per challenge aansluiten bij een team (eenmalig), teamnaam wijzigen van het eigen team, eigen stappen invoeren, alle scores en teams bekijken.                                                              |
| **Admin**     | Alles wat een deelnemer mag, plus: challenges beheren en starten, teams aanmaken/verwijderen, deelnemers van team wisselen of uit een team halen, wachtwoorden resetten, admin-rechten toekennen/intrekken. |

- De **eerste gebruiker** die zich registreert wordt automatisch admin. In plaats van de
  uitnodigingscode vult die de **beheerderscode** in: de waarde van `STAP_ADMIN_SETUP_CODE`
  (minstens 8 tekens) uit `.env`. Zonder die instelling kan niemand het eerste account
  aanmaken, zodat een vreemde een nieuwe installatie niet als eerste kan overnemen.
- Een admin kan zichzelf geen admin-rechten afnemen (er blijft altijd minstens één admin).

## 2. Challenges (alleen admin)

Er is altijd precies **één actieve challenge**: de meest recent gestarte. Alle
eerdere challenges staan in het **archief** en zijn alleen nog te bekijken.

### Instellingen van de actieve challenge

| Instelling               | Type               | Standaard                 | Toelichting                                                                                                   |
| ------------------------ | ------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Naam                     | tekst 2–60 tekens  | `Stappenchallenge <jaar>` | Bijvoorbeeld "Stappenchallenge 2027".                                                                         |
| Startdatum               | datum              | vandaag                   | Eerste dag waarop stappen kunnen worden ingevoerd.                                                            |
| Einddatum                | datum              | vandaag + 27 dagen        | Moet ≥ startdatum zijn.                                                                                       |
| Max. deelnemers per team | geheel getal 1–100 | 5                         | Wordt verlaagd onder het huidige aantal leden? Bestaande leden blijven, nieuwe aanmeldingen worden geweigerd. |
| Invoer vergrendeld       | ja/nee             | nee                       | Na afloop: niemand kan nog stappen wijzigen.                                                                  |

- De periodes van challenges mogen elkaar **niet overlappen**.

### Nieuwe challenge starten

- De admin vult naam, start- en einddatum en teamgrootte in. De startdatum moet
  **na de einddatum** van de huidige challenge liggen.
- De huidige challenge wordt dan automatisch **vergrendeld en gearchiveerd**.
- De nieuwe challenge begint **zonder teams**: de admin maakt nieuwe teams aan en
  iedere deelnemer kiest opnieuw een team. Accounts blijven bestaan.
- Stappen worden per datum bewaard; een challenge telt alleen de stappen binnen
  haar eigen periode.

### Algemene instelling

| Instelling       | Type              | Standaard               | Toelichting                                                                                   |
| ---------------- | ----------------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| Uitnodigingscode | tekst 8–40 tekens | willekeurig gegenereerd | Vereist bij registratie (hoofdletterongevoelig). Geldt voor de hele site, niet per challenge. |

## 3. Teams

- Teams horen bij één challenge. De admin maakt teams aan in de actieve challenge;
  de naam is automatisch `Team N`, waarbij N het eerstvolgende vrije nummer binnen
  die challenge is.
- Een team kan alleen verwijderd worden als het leeg is.
- **Aansluiten**: een deelnemer zonder team in de actieve challenge kiest een team
  dat nog plek heeft.
  Daarna kan alleen de admin de deelnemer verplaatsen of uit het team halen.
- **Teamnaam wijzigen**: ieder lid van het team mag dit, zolang de challenge actief
  is. Regels: 2–40 tekens, wordt getrimd, uniek binnen de challenge
  (hoofdletterongevoelig).
- Volle teams worden getoond maar zijn niet selecteerbaar.

## 4. Stappen invoeren

Het invoerscherm is een Excel-achtig raster, omdat deelnemers vaak meerdere
dagen achteraf invullen.

### Raster

- **Desktop/tablet**: rijen = weken (ma t/m zo), kolommen = dagen, rechts een
  weektotaal. Onderaan het totaal over de hele challenge.
- **Mobiel** (< 640 px): per week een verticale lijst met één invoerveld per dag.
- Het raster beslaat de periode van de actieve challenge. Dagen buiten de periode zijn leeg en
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

- **Klassement teams** (actieve challenge): gesorteerd op **totaal aantal stappen**
  (som van alle leden, alleen binnen de challengeperiode). Toont ook aantal leden en
  gemiddelde per lid als extra info.
- **Klassement individueel**: alle deelnemers van de actieve challenge, gesorteerd op totaal.
- **Teampagina**: leden met hun totaal en hun stappen van de laatste 7 dagen van de
  challenge (tot en met vandaag).
- **Archief**: lijst van eerdere challenges met winnaar en totaal; per challenge het
  eindklassement van teams en deelnemers en de teampagina's (alleen lezen).
- Iedereen (ingelogd) kan alle teams en alle scores zien.

## 6. Accounts

- Registratie: naam (2–60 tekens), e-mailadres (uniek), wachtwoord (min. 8 tekens),
  uitnodigingscode.
- Inloggen met e-mail + wachtwoord. Sessie via httpOnly-cookie, 30 dagen geldig.
- Elke inlogpoging (gelukt of mislukt) gaat optioneel naar Notities (`POST /api/log`, met
  `NOTITIES_URL` en `NOTITIES_API_TOKEN`) als `Stap · gelukt|mislukt · <e-mail> · <adres>`,
  in de notitie `NOTITIES_LOG_NOTE` (standaard _Inlogpogingen Stap_). Nooit het wachtwoord.
  Verstuurd zonder te wachten (time-out 5 s); een fout komt alleen in het log.
- Wachtwoord vergeten: de admin reset het en krijgt eenmalig een tijdelijk
  wachtwoord te zien (geen e-mailserver nodig op de NAS).
- Gebruiker kan eigen wachtwoord wijzigen. Daarna zijn alle andere sessies van die
  gebruiker beëindigd; het huidige apparaat blijft ingelogd.
- **Te veel pogingen**: na 5 mislukte inlogpogingen voor een e-mailadres, of 20 vanaf één
  adres, binnen 15 minuten volgt de melding _Te veel pogingen. Probeer het over 15 minuten
  opnieuw._ (HTTP 429), ook bij het juiste wachtwoord. Een geslaagde inlog wist de teller
  van het e-mailadres. Registreren: maximaal 10 geweigerde pogingen (zoals een verkeerde
  code) per adres per 15 minuten. De tellers staan in het geheugen; een herstart wist ze.
- Bij een onbekend e-mailadres controleert de server toch een wachtwoord-hash, zodat de
  reactietijd niet verraadt welke adressen een account hebben.

## 7. Niet-functionele eisen

- **Taal**: volledig Nederlands. Getallen met duizendtalscheiding (12.345).
- **Toegankelijkheid**: WCAG 2.1 AA-contrast, volledig met toetsenbord te bedienen,
  zichtbare focus, labels op alle invoervelden.
- **Mobile-first**: aanraakdoelen ≥ 44 px, numeriek toetsenbord bij stappeninvoer.
- **Beveiliging**: wachtwoorden met Argon2id, sessietokens gehasht opgeslagen,
  autorisatie altijd server-side gecontroleerd (elke admin-`load` en -action roept
  `requireAdmin` aan, en `hooks.server.ts` weigert `/admin` voor niet-admins, ook
  `__data.json`), alle invoer gevalideerd met Zod. Headers: Content-Security-Policy
  (alleen eigen scripts met nonce, `frame-ancestors 'none'`), `X-Content-Type-Options:
nosniff`, `X-Frame-Options: DENY` en `Referrer-Policy: same-origin`.
- **Hosting**: Docker-container op een NAS; SQLite-database op een volume.

## 8. Datamodel

```
challenges    id, name, start_date, end_date, max_team_size, entry_locked, created_at
teams         id, challenge_id → challenges, name, created_at     uniek(challenge_id, name)
team_members  challenge_id → challenges, user_id → users, team_id → teams
                                                                    PK(challenge_id, user_id)
users         id, name, email (uniek), password_hash, is_admin, created_at
step_entries  user_id → users, date (YYYY-MM-DD), steps, updated_at   PK(user_id, date)
sessions      id (sha256 van token), user_id → users, expires_at
settings      id = 1, invite_code

De actieve challenge is die met het hoogste id.
```

## 9. Pagina's

| Route               | Wie                   | Inhoud                                                          |
| ------------------- | --------------------- | --------------------------------------------------------------- |
| `/inloggen`         | bezoeker              | Inlogformulier                                                  |
| `/registreren`      | bezoeker              | Registratieformulier                                            |
| `/`                 | ingelogd              | Overzicht: eigen totaal, teampositie, snelkoppeling naar invoer |
| `/stappen`          | deelnemer             | Stappenraster                                                   |
| `/klassement`       | ingelogd              | Team- en individueel klassement                                 |
| `/archief`          | ingelogd              | Eerdere challenges                                              |
| `/archief/[id]`     | ingelogd              | Eindklassement van een eerdere challenge                        |
| `/teams/[id]`       | ingelogd              | Teampagina (+ naam wijzigen voor leden)                         |
| `/team-kiezen`      | deelnemer zonder team | Teamkeuze                                                       |
| `/account`          | ingelogd              | Wachtwoord wijzigen, uitloggen                                  |
| `/admin`            | admin                 | Actieve challenge, nieuwe challenge starten, uitnodigingscode   |
| `/admin/teams`      | admin                 | Teams aanmaken/verwijderen                                      |
| `/admin/deelnemers` | admin                 | Deelnemers beheren                                              |

## 10. Buiten scope (voor nu)

E-mailnotificaties, koppeling met stappentellers/apps, meerdere actieve challenges tegelijk.
