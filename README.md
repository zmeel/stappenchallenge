# Stap

Webapplicatie voor een stappenchallenge in teams. Deelnemers vullen hun
stappen in via een Excel-achtig raster; iedereen ziet het klassement.

- Functionele specificatie: [SPEC.md](SPEC.md)
- Richtlijnen voor ontwikkelaars: [CLAUDE.md](CLAUDE.md)

## Installeren op je NAS (Docker)

Werkt op elke NAS met Docker / Container Manager (Synology, QNAP, Unraid, …).

1. Kopieer deze map naar je NAS, bijvoorbeeld naar `/volume1/docker/stap`.
2. Open `docker-compose.yml` en zet `ORIGIN` op het adres waarmee je Stap opent,
   bijvoorbeeld `http://192.168.1.10:3000` of `https://stap.jouwdomein.nl`.
   Klopt dit adres niet, dan werken formulieren (inloggen, opslaan) niet.
3. Start de container:

   ```bash
   docker compose up -d --build
   ```

   Op een Synology kun je ook in **Container Manager → Project → Maken** de map
   kiezen; de `docker-compose.yml` wordt dan automatisch gebruikt.

4. Open Stap in je browser en **registreer je als eerste**: dat account wordt beheerder.
5. Ga naar **Beheer**, stel de start- en einddatum en teamgrootte in, maak teams aan
   en deel de uitnodiging (link + code) met de deelnemers.

### Bijwerken

```bash
docker compose up -d --build
```

Databasewijzigingen worden bij het opstarten automatisch doorgevoerd.

### Back-up

Alle gegevens staan in `./data/stap.db`. Maak een back-up door de container even
te stoppen en de map `data` te kopiëren:

```bash
docker compose stop && cp -r data data-backup-$(date +%F) && docker compose start
```

### Toegang van buitenaf

Wil je Stap ook buiten je thuisnetwerk gebruiken, zet er dan een reverse proxy met
HTTPS voor (bijvoorbeeld de ingebouwde reverse proxy van Synology DSM) en zet
`ORIGIN` op het `https://`-adres.

## Ontwikkelen

```bash
npm install
npm run dev
```

Zie [CLAUDE.md](CLAUDE.md) voor alle commando's en codeerregels.
