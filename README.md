# Stap

Webapplicatie voor een stappenchallenge in teams. Deelnemers vullen hun
stappen in via een Excel-achtig raster; iedereen ziet het klassement.

- Functionele specificatie: [SPEC.md](SPEC.md)
- Richtlijnen voor ontwikkelaars: [CLAUDE.md](CLAUDE.md)

## Installeren op je NAS (Docker)

Werkt op elke NAS met Docker / Container Manager (Synology, QNAP, Unraid, …).

1. Kopieer deze map naar je NAS, bijvoorbeeld naar `/volume1/docker/stap`.
2. Controleer `ORIGIN` in `docker-compose.yml`: dat moet het adres zijn waarmee je
   Stap opent (nu `https://stap.zmeel.nl`, zie [Reverse proxy](#reverse-proxy-https)).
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

### Reverse proxy (HTTPS)

Stap draait achter een reverse proxy op **https://stap.zmeel.nl**:

- Laat de proxy `https://stap.zmeel.nl` doorsturen naar `http://localhost:3000`
  (of naar het IP-adres van de NAS, poort 3000).
- `ORIGIN` in `docker-compose.yml` moet precies `https://stap.zmeel.nl` zijn.
  Open je Stap via een ander adres (bijvoorbeeld het IP-adres), dan werken
  inloggen en opslaan daar niet. Dat is bewust: zo blijft het inlogcookie veilig.
- Draait de proxy op de NAS zelf (zoals de reverse proxy van Synology DSM), dan
  kun je de poort afschermen met `'127.0.0.1:3000:3000'` in plaats van
  `'3000:3000'`. Stap is dan alleen nog via HTTPS bereikbaar.

## Ontwikkelen

```bash
npm install
npm run dev
```

Zie [CLAUDE.md](CLAUDE.md) voor alle commando's en codeerregels.
