# Besökarrapporter för brevlådor – backend för Lovable (Supabase)

Ön `src/islands/BrevladaRapportera.tsx` skickar `multipart/form-data` med `POST` till `import.meta.env.VITE_RAPPORT_URL`.
Saknas variabeln loggas rapporten i konsolen och besökaren ser "Tack!". Ingenting sparas då.

## Fält som ön skickar

| Fält | Typ | Kommentar |
|---|---|---|
| `typ` | `fel_tid` \| `borttagen` \| `ny_lada` | alltid |
| `lada_id` | text, t.ex. `osm-n123456` | vid `fel_tid` och `borttagen` |
| `plats` | text | vid `ny_lada` |
| `lat`, `lon`, `noggrannhet_m` | tal (valfria) | vid `ny_lada`, från "Använd min position" |
| `vardag`, `lordag` | `HH:MM` eller tomt | inte vid `borttagen` |
| `foto` | bild (valfri) | `image/*` |
| `epost` | text (valfri) | |
| `kommun`, `sida` | text | kommunnamn (eller slug från nära mig) och sökväg |

`webbplats` är en fälla för robotar och skickas aldrig (ön avbryter om den är ifylld).

## Rekommenderad koppling

Peka `VITE_RAPPORT_URL` på en Supabase Edge Function (`/functions/v1/brevlada-rapport`). Funktionen:

1. Validerar fälten (typ i listan, tider `^\d{2}:\d{2}$`, `lada_id` `^osm-[nwr]\d+$`, foto högst 5 MB och `image/jpeg|png|webp|heic`).
2. Begränsar takten per IP, till exempel högst 10 rapporter per timme (hasha IP:n med ett salt och spara aldrig IP:n i klartext).
3. Laddar upp fotot till Storage-bucketen `brevlada-foton` (privat) och sparar sökvägen.
4. Gör en `insert` i `brevlada_rapporter` med anon-nyckeln, så att RLS-policyn nedan gäller även här.
5. Svarar `201`. Ön visar "Tack!" bara vid `2xx`.

Det går också att posta direkt till PostgREST, men då kan bilden inte följa med och det finns ingen takt­begränsning. Edge Function rekommenderas.

## Tabell (SQL)

```sql
create type brevlada_rapport_typ as enum ('fel_tid', 'borttagen', 'ny_lada');
create type brevlada_rapport_status as enum ('ny', 'godkand', 'avvisad', 'dubblett');

create table public.brevlada_rapporter (
  id            uuid primary key default gen_random_uuid(),
  skapad        timestamptz not null default now(),
  typ           brevlada_rapport_typ not null,
  lada_id       text check (lada_id ~ '^osm-[nwr][0-9]+$'),
  plats         text check (char_length(plats) <= 200),
  lat           double precision check (lat between 55 and 70),
  lon           double precision check (lon between 10 and 25),
  noggrannhet_m integer,
  vardag        text check (vardag ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  lordag        text check (lordag ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  foto_sokvag   text,
  epost         text check (char_length(epost) <= 200),
  kommun        text check (char_length(kommun) <= 80),
  sida          text check (char_length(sida) <= 200),
  ip_hash       text,
  -- moderering
  status        brevlada_rapport_status not null default 'ny',
  granskad_av   uuid references auth.users(id),
  granskad      timestamptz,
  kommentar     text,
  constraint ratt_falt check (
    (typ in ('fel_tid', 'borttagen') and lada_id is not null) or
    (typ = 'ny_lada' and plats is not null)
  )
);

create index on public.brevlada_rapporter (status, skapad desc);
create index on public.brevlada_rapporter (lada_id);
```

## RLS: bara insert för allmänheten

```sql
alter table public.brevlada_rapporter enable row level security;

-- Anonyma och inloggade besökare får BARA lägga till nya rapporter, och bara med status 'ny'.
create policy "rapport_insert" on public.brevlada_rapporter
  for insert to anon, authenticated
  with check (status = 'ny' and granskad_av is null and granskad is null);

-- Inga select/update/delete-policyer för anon/authenticated: ingen kan läsa andras rapporter (e-post!).
-- Moderatorer arbetar via service_role (Lovables admin) eller en egen roll:
create policy "rapport_moderator" on public.brevlada_rapporter
  for all to authenticated
  using (exists (select 1 from public.moderatorer m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.moderatorer m where m.user_id = auth.uid()));

-- Storage: bucketen brevlada-foton är privat. Bara insert för anon, läsning för moderatorer.
```

(`public.moderatorer(user_id uuid primary key)` är en enkel lista över vilka som får moderera.)

## Moderering

1. Adminvyn listar `status = 'ny'`, äldst först, med lådans nuvarande data (från `brevlador/<kommunkod>.json`), karta och foto.
2. Moderatorn väljer **Godkänn**, **Avvisa** (med kommentar) eller **Dubblett**. `granskad_av` och `granskad` sätts.
3. Tumregler:
   - `fel_tid` godkänns om fotot visar skylten, eller om minst två oberoende rapporter (olika `ip_hash`) anger samma tid.
   - `borttagen` godkänns med foto, eller med två oberoende rapporter. Lådan döljs inte förrän rapporten är godkänd.
   - `ny_lada` kräver foto eller en exakt plats som går att kontrollera.
4. E-post används bara för att ställa frågor om rapporten och raderas när rapporten är avgjord (eller efter 90 dagar).

## Tillbaka in i datan (`kalla: "rapport"`)

Datapipelinen (`data-pipeline/run.mjs`) läser godkända rapporter efter OSM-steget, till exempel via Supabase REST med service-nyckeln från `.env`:

```
GET /rest/v1/brevlada_rapporter?status=eq.godkand&select=*
```

och tillämpar dem på `Brevlada`-objekten (se `src/data/types.ts`):

- **fel_tid:** sätt `tomning.vardag` / `tomning.lordag` till rapportens tider, `tomningRa` till en OSM-lik sträng (`Mo-Fr 17:00; Sa 11:00`), `kontrollerad` till granskningsdatumet och `kalla: "rapport"`.
- **borttagen:** ta bort lådan ur `brevlador/<kommunkod>.json` och `brevlador-min.json`. Spara den i en egen lista (`borttagna.json`) med datum, så att kommunsidan senare kan visa "nyligen borttagna lådor".
- **ny_lada:** skapa en låda med id `rap-<uuid>`, koordinater från moderatorn, `kalla: "rapport"`, och kommun/län via samma punkt-i-polygon som OSM-lådorna.
- Den senaste godkända rapporten per låda vinner. Om OSM senare får ett nyare `check_date` än rapportens granskningsdatum vinner OSM.
- `kommuner.json`, `lan.json` och `meta.json` räknas om som vanligt, och kommunsidan visar "Från besökarrapport" på raden.

**Licens:** OSM-data är ODbL. Rapporter som kombineras med OSM-lådor blir en del av en härledd databas, så om den delas ut ska den delas under ODbL. Det bästa är att också föra in godkända ändringar i OpenStreetMap, med fotot som underlag, så att rättelsen hjälper alla.
