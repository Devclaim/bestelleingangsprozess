# Supabase einrichten

Diese Anleitung richtet ein neues Supabase-Projekt für den Proof of Concept ein. Supabase verwaltet die Benutzer selbst über `auth.users`; eine eigene Benutzer- oder Profiltabelle wird nicht angelegt.

## 1. Projekt erstellen

1. In Supabase ein neues Projekt erstellen.
2. Unter **Project Settings → API** die Project URL und den Publishable Key kopieren.
3. Die Beispieldatei kopieren und mit den Werten des Supabase-Projekts befüllen:

```bash
cp .env.example .env
```

```env
PUBLIC_SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=DEIN_PUBLISHABLE_KEY
```

## 2. Magic-Link-Login konfigurieren

1. Unter **Authentication → Sign In / Providers → Email** den E-Mail-Provider aktivieren.
2. **Allow new users to sign up** deaktivieren. Damit können sich nur vorher angelegte Benutzer anmelden.
3. Unter **Authentication → Users** die Benutzer für den PoC anlegen oder einladen.
4. Unter **Authentication → URL Configuration** eintragen:
   - Site URL: `http://localhost:5173`
   - Redirect URL: `http://localhost:5173/auth/confirm`
5. Unter **Authentication → Emails → Magic Link** den Link für den SvelteKit-Callback setzen:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">
  Anmelden
</a>
```

Die Anwendung fordert den Link später mit `signInWithOtp()` und `shouldCreateUser: false` an. Der Callback tauscht den Token gegen eine Supabase-Session aus.

## 3. Datenbank einrichten

Im Supabase-Dashboard den **SQL Editor** öffnen, ein neues Query anlegen und das folgende SQL einmal vollständig ausführen.

```sql
create type public.eingangsstatus as enum (
  'neu',
  'in_extraktion',
  'in_pruefung',
  'in_klaerung',
  'extraktionsfehler',
  'uebertragungsfehler',
  'uebermittelt'
);

create table public.bestelleingaenge (
  id uuid primary key default gen_random_uuid(),
  message_id text not null unique,
  absender text not null,
  empfaenger text not null,
  betreff text not null,
  textinhalt text,
  eingegangen_am timestamptz not null,
  angenommen_am timestamptz not null default now(),
  status public.eingangsstatus not null default 'neu',
  fehlergrund text,
  verarbeitungsversuche integer not null default 0
    check (verarbeitungsversuche >= 0)
);

create table public.anhaenge (
  id uuid primary key default gen_random_uuid(),
  bestelleingang_id uuid not null
    references public.bestelleingaenge(id) on delete cascade,
  dateiname text not null,
  dateityp text not null,
  groesse bigint not null check (groesse >= 0),
  storage_path text unique,
  pruefsumme text,
  erstellt_am timestamptz not null default now()
);

create table public.bestellungen (
  id uuid primary key default gen_random_uuid(),
  bestelleingang_id uuid not null unique
    references public.bestelleingaenge(id) on delete cascade,
  kundenname text,
  bestellnummer text,
  bestelldatum date,
  lieferadresse text,
  erp_id text unique,
  extraktion_rohdaten jsonb,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now()
);

create table public.bestellpositionen (
  id uuid primary key default gen_random_uuid(),
  bestellung_id uuid not null
    references public.bestellungen(id) on delete cascade,
  artikelnummer text,
  bezeichnung text,
  menge numeric check (menge is null or menge > 0),
  erstellt_am timestamptz not null default now()
);

create table public.statusverlauf (
  id uuid primary key default gen_random_uuid(),
  bestelleingang_id uuid not null
    references public.bestelleingaenge(id) on delete cascade,
  status_vorher public.eingangsstatus,
  status_nachher public.eingangsstatus not null,
  grund text,
  erstellt_am timestamptz not null default now()
);

create index bestelleingaenge_status_idx
  on public.bestelleingaenge(status);

create index bestelleingaenge_eingegangen_am_idx
  on public.bestelleingaenge(eingegangen_am desc);

create index anhaenge_bestelleingang_id_idx
  on public.anhaenge(bestelleingang_id);

create index bestellpositionen_bestellung_id_idx
  on public.bestellpositionen(bestellung_id);

create index statusverlauf_bestelleingang_id_idx
  on public.statusverlauf(bestelleingang_id, erstellt_am desc);
```

## 4. Row Level Security einrichten

Der PoC ist eine interne Anwendung: Alle eingeladenen und angemeldeten Benutzer dürfen die gemeinsamen Bestelldaten lesen und bearbeiten. Nicht angemeldete Benutzer erhalten keinen Zugriff. Löschen wird über die Supabase-API zunächst nicht erlaubt.

Den folgenden Block ebenfalls im SQL Editor ausführen:

```sql
alter table public.bestelleingaenge enable row level security;
alter table public.anhaenge enable row level security;
alter table public.bestellungen enable row level security;
alter table public.bestellpositionen enable row level security;
alter table public.statusverlauf enable row level security;

revoke all on table public.bestelleingaenge from anon, authenticated;
revoke all on table public.anhaenge from anon, authenticated;
revoke all on table public.bestellungen from anon, authenticated;
revoke all on table public.bestellpositionen from anon, authenticated;
revoke all on table public.statusverlauf from anon, authenticated;

grant select, insert, update on table public.bestelleingaenge to authenticated;
grant select, insert, update on table public.anhaenge to authenticated;
grant select, insert, update on table public.bestellungen to authenticated;
grant select, insert, update on table public.bestellpositionen to authenticated;
grant select, insert on table public.statusverlauf to authenticated;

create policy "Angemeldete Benutzer lesen Bestelleingaenge"
  on public.bestelleingaenge for select
  to authenticated using (true);

create policy "Angemeldete Benutzer erstellen Bestelleingaenge"
  on public.bestelleingaenge for insert
  to authenticated with check (true);

create policy "Angemeldete Benutzer bearbeiten Bestelleingaenge"
  on public.bestelleingaenge for update
  to authenticated using (true) with check (true);

create policy "Angemeldete Benutzer lesen Anhaenge"
  on public.anhaenge for select
  to authenticated using (true);

create policy "Angemeldete Benutzer erstellen Anhaenge"
  on public.anhaenge for insert
  to authenticated with check (true);

create policy "Angemeldete Benutzer bearbeiten Anhaenge"
  on public.anhaenge for update
  to authenticated using (true) with check (true);

create policy "Angemeldete Benutzer lesen Bestellungen"
  on public.bestellungen for select
  to authenticated using (true);

create policy "Angemeldete Benutzer erstellen Bestellungen"
  on public.bestellungen for insert
  to authenticated with check (true);

create policy "Angemeldete Benutzer bearbeiten Bestellungen"
  on public.bestellungen for update
  to authenticated using (true) with check (true);

create policy "Angemeldete Benutzer lesen Bestellpositionen"
  on public.bestellpositionen for select
  to authenticated using (true);

create policy "Angemeldete Benutzer erstellen Bestellpositionen"
  on public.bestellpositionen for insert
  to authenticated with check (true);

create policy "Angemeldete Benutzer bearbeiten Bestellpositionen"
  on public.bestellpositionen for update
  to authenticated using (true) with check (true);

create policy "Angemeldete Benutzer lesen Statusverlauf"
  on public.statusverlauf for select
  to authenticated using (true);

create policy "Angemeldete Benutzer erstellen Statusverlauf"
  on public.statusverlauf for insert
  to authenticated with check (true);
```

## 5. Privaten Storage-Bucket einrichten

Der Bucket wird später für PDF-Dateien und andere Originalanhänge verwendet. Der aktuelle Mock überträgt zunächst nur die Dateimetadaten.

```sql
insert into storage.buckets (id, name, public)
values ('bestelldokumente', 'bestelldokumente', false);

create policy "Angemeldete Benutzer lesen Bestelldokumente"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'bestelldokumente');

create policy "Angemeldete Benutzer laden Bestelldokumente hoch"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'bestelldokumente');

create policy "Angemeldete Benutzer aktualisieren Bestelldokumente"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'bestelldokumente')
  with check (bucket_id = 'bestelldokumente');
```

Dateien sollten später nach diesem Schema abgelegt werden:

```text
{bestelleingang_id}/{anhang_id}-{dateiname}
```

## 6. Einrichtung prüfen

Im SQL Editor kann geprüft werden, ob alle Tabellen existieren:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

Erwartet werden:

```text
anhaenge
bestelleingaenge
bestellungen
bestellpositionen
statusverlauf
```

Danach kann unter **Authentication → Users** geprüft werden, ob mindestens ein Testbenutzer vorhanden ist. Die Anwendung selbst wird im nächsten Schritt mit Supabase Auth und der Datenbank verbunden.

## Referenzen

- [Supabase: Magic-Link-Anmeldung](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Supabase: SvelteKit und Magic Links](https://supabase.com/docs/guides/getting-started/tutorials/with-sveltekit)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Storage-Zugriffsregeln](https://supabase.com/docs/guides/storage/security/access-control)
