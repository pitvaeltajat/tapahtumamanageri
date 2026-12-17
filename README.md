# Partio Tapahtumat

Sovellus partiolippukunnan tapahtumien lisäämiseen ja tarkasteluun. Tapahtumat tallennetaan **AWS DynamoDB:hen** ja synkronoidaan **Google-kalenteriin**.

- **Käyttöliittymä:** suomi
- **Koodi:** englanti
- **Teknologia:** Vite + React (TypeScript) -frontend ja Express (TypeScript) -backend

## Ominaisuudet

- **Lisää tapahtuma** (etusivu) – kentät: Mitä?, Tarkennus, Alkaa, Loppuu, Kenelle?, Ilmoittautuminen, Lisätiedot. Vahvistuspainike.
- **Tarkastele tapahtumia** – lista, jossa voi muokata ja poistaa tapahtumia.
- **Muokkaa tapahtumaa** – olemassa olevan tapahtuman muokkaus.
- **Iframe-sivu** (`/iframe`) – julkinen tekstimuotoinen lista tapahtumista aikajärjestyksessä, tarkoitettu upotettavaksi toiselle sivulle.
- Tapahtumat tallennetaan DynamoDB:hen ja synkronoidaan Google-kalenteriin.

## Rakenne

```
partio-tapahtumat/
├── client/          # Vite + React (TypeScript) -frontend
├── server/          # Express (TypeScript) -backend
├── scripts/
│   └── create-table.sh   # tuotannon DynamoDB-taulun luontiskripti
├── docker-compose.yml    # paikallinen DynamoDB
├── .env.example
└── vercel.json
```

## Aloitus

Tarvitset Node.js:n (22 tai uudempi) ja Dockerin. AWS- tai Google-tunnuksia ei tarvita.

```bash
npm install
cp .env.example .env     # toimii sellaisenaan
docker compose up -d --wait   # paikallinen DynamoDB, portti 8100
npm run db:setup         # taulu, salasana ja esimerkkitapahtumat
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

Kirjaudu salasanalla `partio`. Paikallinen tietokanta on muistissa: kun kontti pysähtyy, aja `npm run db:setup` uudelleen.

`DYNAMODB_ENDPOINT` ohjaa sovelluksen paikalliseen tietokantaan. Niin kauan kuin se on asetettu, AWS:ään ei oteta yhteyttä.

### Google-kalenteri (vapaaehtoinen paikallisesti)

Ilman kalenteriasetuksia tapahtumat tallentuvat paikallisesti vain tietokantaan. Tuotannossa puuttuva asetus on virhe.

1. Luo palvelutili [Google Cloud Console](https://console.cloud.google.com/): _IAM & Admin → Service Accounts → Create Service Account_.
2. Ota käyttöön **Google Calendar API** projektissa.
3. Lataa palvelutilin JSON-avain projektin juureen nimellä `service-account-key.json` ja aseta `GOOGLE_SERVICE_ACCOUNT_KEY=./service-account-key.json`.
4. Jaa kohdekalenteri palvelutilin sähköpostiosoitteelle (oikeudella _"Make changes to events"_).
5. Aseta `GOOGLE_CALENDAR_ID`-ympäristömuuttuja kalenterin id:ksi (esim. `xxx@group.calendar.google.com`).

### Tuotannon DynamoDB-taulu

Taulu luodaan kerran. Vaatii AWS CLI:n ja konfiguroidut tunnukset. Poista ensin `DYNAMODB_ENDPOINT` käytöstä `.env`-tiedostosta, jotta salasana menee oikeaan tauluun.

```bash
DYNAMODB_TABLE=partio-tapahtumat ./scripts/create-table.sh
npm run set-admin-password -w server
```

Taulussa on:

- Avain: `pk` (HASH) = `"EVENT"`, `sk` (RANGE) = tapahtuman id
- GSI `startsAtIndex` alkamisajan mukaista lajittelua varten

## API

| Metodi | Polku              | Kuvaus                                 | Suojattu |
| ------ | ------------------ | -------------------------------------- | -------- |
| POST   | `/api/auth`        | Kirjaudu salasanalla                   | –        |
| POST   | `/api/auth/logout` | Kirjaudu ulos                          | –        |
| GET    | `/api/auth`        | Tarkista istunto                       | –        |
| GET    | `/api/events`      | Listaa tapahtumat (aikajärjestyksessä) | –        |
| GET    | `/api/events/:id`  | Yksittäinen tapahtuma                  | –        |
| POST   | `/api/events`      | Luo tapahtuma                          | kyllä    |
| PUT    | `/api/events/:id`  | Päivitä tapahtuma                      | kyllä    |
| DELETE | `/api/events/:id`  | Poista tapahtuma                       | kyllä    |

## Turvallisuus

- AWS- ja Google-tunnukset ovat vain backendissä, eivät koskaan selaimessa.
- Lisäys/muokkaus/poisto suojataan jaetulla salasanalla (httpOnly-eväste).
- Iframe-sivu on julkinen, jotta se voidaan upottaa lippukunnan sivulle.

## Vercel-julkaisu

Projekti sisältää `vercel.json`-tiedoston. Backend on Express-sovellus, joka voidaan ajaa Vercelin Node-runtime:ssa. Tarkempi julkaisukonfiguraatio voidaan viimeistellä myöhemmin.
