# Stap

Webapplicatie voor een stappenchallenge in teams. Deelnemers vullen hun
stappen in via een Excel-achtig raster; iedereen ziet het klassement.

- Functionele specificatie: [SPEC.md](SPEC.md)
- Richtlijnen voor ontwikkelaars: [CLAUDE.md](CLAUDE.md)

## Installeren op je NAS (Docker)

Werkt op elke NAS met Docker / Container Manager (Synology, QNAP, Unraid, …).

1. Kopieer deze map naar je NAS, bijvoorbeeld naar `/volume1/docker/stap`.
2. Maak je eigen instellingen aan door `.env.example` te kopiëren naar `.env`:

   ```bash
   cp .env.example .env
   sudo chmod 600 .env
   ```

   `chmod 600` zorgt dat alleen de eigenaar `.env` kan lezen. Op een Synology geeft de
   gedeelde map `docker` standaard iedereen leesrechten, en nieuwe bestanden erven dat.
   `chmod` zet het bestand om naar gewone Linux-rechten, zodat die ACL niet meer geldt.

   Vul in `.env` bij `ORIGIN` het adres in waarmee je Stap opent en bij `STAP_PORT`
   de poort waar je reverse proxy naartoe stuurt (zie [Reverse proxy](#reverse-proxy-https)).
   `.env` staat niet in Git, dus je adres komt niet op GitHub. Vul bij een nieuwe
   installatie ook `STAP_ADMIN_SETUP_CODE` in (minstens 8 tekens): die code heb je
   straks nodig om het beheerdersaccount aan te maken.

3. Maak eenmalig het netwerk naar Notities (zie
   [Inlogpogingen in Notities](#inlogpogingen-in-notities)) en start de container:

   ```bash
   docker network create --subnet 172.16.90.0/24 notities-api
   docker compose up -d --build
   ```

   Op een Synology kun je ook in **Container Manager → Project → Maken** de map
   kiezen; de `docker-compose.yml` wordt dan automatisch gebruikt.

4. Scherm de database af zodra de container de map `data` heeft aangemaakt. De
   container draait als gebruiker 1000, dus die blijft eigenaar en houdt toegang:

   ```bash
   sudo chown -R 1000:1000 data && sudo chmod -R go-rwx data
   ```

   Controleer het op een Synology; de uitvoer moet `It's Linux mode` bevatten:

   ```bash
   sudo /usr/syno/bin/synoacltool -get data/stap.db
   ```

   Staan er nog ACL-regels, voer dan de `chmod` van hierboven opnieuw uit.

5. Open Stap in je browser en **registreer je als eerste** met de beheerderscode uit
   `.env`: dat account wordt beheerder. Daarna mag de code uit `.env`; bestaande
   installaties met al een beheerder hebben hem niet nodig.
6. Ga naar **Beheer**, stel de start- en einddatum en teamgrootte in, maak teams aan
   en deel de uitnodiging (link + code) met de deelnemers.

### Elk jaar een nieuwe challenge

Ga naar **Beheer → Challenge → Nieuwe challenge starten**. De huidige challenge wordt
vergrendeld en verhuist naar het archief (**Klassement → Eerdere challenges**). Maak
daarna nieuwe teams aan; iedereen kiest opnieuw een team. Accounts blijven bestaan.

### Bijwerken

```bash
docker compose up -d --build
```

Databasewijzigingen worden bij het opstarten automatisch doorgevoerd.

### Back-up

Alle gegevens staan in `./data/stap.db`. Maak een back-up door de container even
te stoppen en de map `data` te kopiëren. Een kopie in de gedeelde map is anders weer
voor iedereen leesbaar, daarom volgt er een `chmod`:

```bash
docker compose stop
sudo cp -a data data-backup-$(date +%F)
sudo chmod -R go-rwx data-backup-$(date +%F)
docker compose start
```

### Reverse proxy (HTTPS)

Stap draait achter een reverse proxy met HTTPS op de NAS zelf (bijvoorbeeld de
reverse proxy van Synology DSM):

- Laat de proxy je adres (`ORIGIN`) doorsturen naar `http://localhost:<STAP_PORT>`.
- `ORIGIN` in `.env` moet precies het adres zijn waarmee je Stap opent, inclusief
  `https://` en zonder `/` aan het eind. Open je Stap via een ander adres (bijvoorbeeld
  het IP-adres), dan werken inloggen en opslaan daar niet. Dat is bewust: zo blijft
  het inlogcookie veilig.
- De poort is alleen bereikbaar vanaf de NAS zelf (`127.0.0.1`), dus Stap is alleen
  via HTTPS te bereiken. Binnen de container draait Stap op poort 3000; dat getal
  hoef je nergens aan te passen.

### Inlogpogingen in Notities

Zet `NOTITIES_URL=http://notities:8080` en `NOTITIES_API_TOKEN` (het token van Stap uit
`NOTITIES_LOG_TOKENS` van Notities) in `.env` en voer `docker compose up -d` uit. Stap
praat met Notities via het Docker-netwerk `notities-api`, niet over het thuisnetwerk;
maak dat eenmalig aan met `sudo docker network create --subnet 172.16.90.0/24 notities-api`
(ook als je Notities niet gebruikt, anders start Stap niet). Staat de DSM-firewall aan,
sta dan het subnet `172.16.90.0/24` toe. Elke
inlogpoging komt dan als regel in de notitie _Inlogpogingen Stap_, bijvoorbeeld
`2026-12-17 09:30:12 · Stap · mislukt · jan@voorbeeld.nl · 203.0.113.7`. Het wachtwoord
wordt nooit verstuurd. Is Notities onbereikbaar, dan werkt inloggen gewoon.

Het adres van de bezoeker komt uit de header `X-Forwarded-For` die de reverse proxy
toevoegt (`ADDRESS_HEADER` in `docker-compose.yml`). Ontbreekt die, dan staat er
"onbekend adres".

### Problemen oplossen

**`SqliteError: unable to open database file`**: de container mag niet schrijven in
de map `data`. Normaal regelt de container dit zelf; lukt dat niet, voer dan in de
projectmap uit:

```bash
sudo chown -R 1000:1000 data && sudo chmod -R go-rwx data && docker compose up -d
```

**`Formulier geweigerd` (of `Cross-site POST form submissions are forbidden`)**: het
adres in je browser komt niet precies overeen met `ORIGIN` in `.env`. De melding toont
beide adressen. Let op `http` vs. `https` en `www.`. Controleer wat de container
gebruikt:

```bash
docker compose logs stap | grep "verwacht bezoekers"
```

Pas zo nodig `.env` aan en start opnieuw met `docker compose up -d`.

## Ontwikkelen

```bash
npm install
npm run dev
```

Zie [CLAUDE.md](CLAUDE.md) voor alle commando's en codeerregels.
