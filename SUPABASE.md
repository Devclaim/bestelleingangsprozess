# Supabase einrichten

Diese Anleitung richtet ein neues Supabase-Projekt für den Proof of Concept ein. Supabase verwaltet die Benutzer selbst über `auth.users`; eine eigene Benutzer- oder Profiltabelle wird nicht angelegt.

## 1. Projekt erstellen

1. In Supabase ein neues Projekt erstellen.
2. Unter **Project Settings → API Keys** die Project URL, den **Publishable Key** und einen **Secret Key** kopieren.
3. Die Beispieldatei kopieren und mit den Werten des Supabase-Projekts befüllen:

```bash
cp .env.example .env
```

```env
SUPABASE_URL=https://DEIN-PROJEKT.supabase.co
SUPABASE_PUBLISHABLE_KEY=DEIN_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=DEIN_SECRET_KEY
```

Alle drei Werte sind nur auf dem Server verfügbar. Der Browser spricht nie direkt mit Supabase, sondern immer über die SvelteKit-Anwendung.


## 2. Login konfigurieren

Der PoC nutzt die Anmeldung mit E-Mail-Adresse und Passwort. Es werden keine E-Mails verschickt.

1. Unter **Authentication → Sign In / Providers** den Provider **Email** aktiviert lassen.
2. **Allow new users to sign up** deaktivieren. Damit können sich nur vorher angelegte Benutzer anmelden.
3. Unter **Authentication → Users → Add user → Create new user** die Benutzer für den PoC anlegen: E-Mail-Adresse, Passwort und **Auto Confirm User** aktivieren.

Die Anmeldeseite prüft die Zugangsdaten serverseitig mit `signInWithPassword()`. Die Session wird als httpOnly-Cookie gespeichert.

## 3. Datenbank einrichten

Im Supabase-Dashboard den **SQL Editor** öffnen, ein neues Query anlegen und das folgende SQL einmal vollständig ausführen. Es legt Tabellen und Row Level Security in einem Schritt an. Alle Bezeichner sind englisch, passend zum TypeScript-Code.

Eine E-Mail (`order_intakes`) kann mehrere Bestellungen (`orders`) erzeugen, z. B. zwei PDFs oder ein Sammel-PDF. Jede Bestellung merkt sich, ob sie aus dem E-Mail-Text oder aus einem bestimmten Anhang stammt.

```sql
create type public.intake_status as enum (
  'new',
  'extracting',
  'transferring',
  'clarification',
  'extraction_failed',
  'transfer_failed',
  'transferred'
);

create type public.order_source as enum (
  'email_body',
  'attachment'
);

create table public.order_intakes (
  id uuid primary key default gen_random_uuid(),
  message_id text not null unique,
  sender text not null,
  recipient text not null,
  subject text not null,
  body text,
  received_at timestamptz not null,
  accepted_at timestamptz not null default now(),
  status public.intake_status not null default 'new',
  error_reason text,
  processing_attempts integer not null default 0
    check (processing_attempts >= 0)
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  intake_id uuid not null
    references public.order_intakes(id) on delete cascade,
  file_name text not null,
  content_type text not null,
  size bigint not null check (size >= 0),
  storage_path text unique,
  checksum text,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  intake_id uuid not null
    references public.order_intakes(id) on delete cascade,
  source public.order_source not null,
  attachment_id uuid
    references public.attachments(id) on delete set null,
  customer_name text,
  order_number text,
  order_date date,
  delivery_address text,
  erp_id text unique,
  extraction_raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source = 'email_body' or attachment_id is not null)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null
    references public.orders(id) on delete cascade,
  item_number text,
  description text,
  quantity numeric check (quantity is null or quantity > 0),
  created_at timestamptz not null default now()
);

create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  intake_id uuid not null
    references public.order_intakes(id) on delete cascade,
  status_before public.intake_status,
  status_after public.intake_status not null,
  reason text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index order_intakes_status_idx
  on public.order_intakes(status);

create index order_intakes_received_at_idx
  on public.order_intakes(received_at desc);

create index attachments_intake_id_idx
  on public.attachments(intake_id);

create index orders_intake_id_idx
  on public.orders(intake_id);

create index order_items_order_id_idx
  on public.order_items(order_id);

create index status_history_intake_id_idx
  on public.status_history(intake_id, created_at desc);

-- Row Level Security: signed-in users may read, insert and update, but not delete.
-- The intake API uses the secret key and bypasses RLS.
do $$
declare
  t text;
begin
  foreach t in array array['order_intakes', 'attachments', 'orders', 'order_items', 'status_history'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on table public.%I to authenticated', t);
    execute format(
      'create policy "authenticated full access" on public.%I for all to authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;

-- Status history is append-only.
revoke update on table public.status_history from authenticated;

-- Secret key (service_role): newer projects do not grant table access automatically.
grant select, insert, update, delete on all tables in schema public to service_role;
```

## 4. Privaten Storage-Bucket einrichten

Der Bucket wird später für PDF-Dateien und andere Originalanhänge verwendet. Der aktuelle Mock überträgt zunächst nur die Dateimetadaten.

```sql
insert into storage.buckets (id, name, public)
values ('order-documents', 'order-documents', false);

create policy "authenticated can read order-documents"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'order-documents');

create policy "authenticated can upload order-documents"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'order-documents');

create policy "authenticated can update order-documents"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'order-documents')
  with check (bucket_id = 'order-documents');
```

Dateien sollten später nach diesem Schema abgelegt werden:

```text
{intake_id}/{attachment_id}-{file_name}
```

## 5. Einrichtung prüfen

Im SQL Editor kann geprüft werden, ob alle Tabellen existieren:

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

Erwartet werden:

```text
attachments
order_intakes
order_items
orders
status_history
```

Danach kann unter **Authentication → Users** geprüft werden, ob mindestens ein Testbenutzer vorhanden ist. Die Anwendung selbst wird im nächsten Schritt mit Supabase Auth und der Datenbank verbunden.

## Referenzen

- [Supabase: Anmeldung mit Passwort](https://supabase.com/docs/guides/auth/passwords)
- [Supabase: Server-Side Auth für SvelteKit](https://supabase.com/docs/guides/auth/server-side/sveltekit)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Storage-Zugriffsregeln](https://supabase.com/docs/guides/storage/security/access-control)
