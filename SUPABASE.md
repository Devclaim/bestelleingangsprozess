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

Im Supabase-Dashboard den **SQL Editor** öffnen, ein neues Query anlegen und das folgende SQL einmal vollständig ausführen. Alle Bezeichner sind englisch, passend zum TypeScript-Code.

Eine E-Mail (`order_intakes`) kann mehrere Bestellungen (`orders`) erzeugen, z. B. zwei PDFs oder ein Sammel-PDF. Jede Bestellung merkt sich, ob sie aus dem E-Mail-Text oder aus einem bestimmten Anhang stammt.

```sql
create type public.intake_status as enum (
  'new',
  'extracting',
  'review',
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
```

## 4. Row Level Security einrichten

Der PoC ist eine interne Anwendung: Alle eingeladenen und angemeldeten Benutzer dürfen die gemeinsamen Bestelldaten lesen und bearbeiten. Nicht angemeldete Benutzer erhalten keinen Zugriff. Löschen wird über die Supabase-API zunächst nicht erlaubt.

Den folgenden Block ebenfalls im SQL Editor ausführen:

```sql
alter table public.order_intakes enable row level security;
alter table public.attachments enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.status_history enable row level security;

revoke all on table public.order_intakes from anon, authenticated;
revoke all on table public.attachments from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke all on table public.status_history from anon, authenticated;

grant select, insert, update on table public.order_intakes to authenticated;
grant select, insert, update on table public.attachments to authenticated;
grant select, insert, update on table public.orders to authenticated;
grant select, insert, update on table public.order_items to authenticated;
grant select, insert on table public.status_history to authenticated;

create policy "authenticated can read order_intakes"
  on public.order_intakes for select
  to authenticated using (true);

create policy "authenticated can insert order_intakes"
  on public.order_intakes for insert
  to authenticated with check (true);

create policy "authenticated can update order_intakes"
  on public.order_intakes for update
  to authenticated using (true) with check (true);

create policy "authenticated can read attachments"
  on public.attachments for select
  to authenticated using (true);

create policy "authenticated can insert attachments"
  on public.attachments for insert
  to authenticated with check (true);

create policy "authenticated can update attachments"
  on public.attachments for update
  to authenticated using (true) with check (true);

create policy "authenticated can read orders"
  on public.orders for select
  to authenticated using (true);

create policy "authenticated can insert orders"
  on public.orders for insert
  to authenticated with check (true);

create policy "authenticated can update orders"
  on public.orders for update
  to authenticated using (true) with check (true);

create policy "authenticated can read order_items"
  on public.order_items for select
  to authenticated using (true);

create policy "authenticated can insert order_items"
  on public.order_items for insert
  to authenticated with check (true);

create policy "authenticated can update order_items"
  on public.order_items for update
  to authenticated using (true) with check (true);

create policy "authenticated can read status_history"
  on public.status_history for select
  to authenticated using (true);

create policy "authenticated can insert status_history"
  on public.status_history for insert
  to authenticated with check (true);
```

## 5. Privaten Storage-Bucket einrichten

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
attachments
order_intakes
order_items
orders
status_history
```

Danach kann unter **Authentication → Users** geprüft werden, ob mindestens ein Testbenutzer vorhanden ist. Die Anwendung selbst wird im nächsten Schritt mit Supabase Auth und der Datenbank verbunden.

## Referenzen

- [Supabase: Magic-Link-Anmeldung](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Supabase: SvelteKit und Magic Links](https://supabase.com/docs/guides/getting-started/tutorials/with-sveltekit)
- [Supabase: Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase: Storage-Zugriffsregeln](https://supabase.com/docs/guides/storage/security/access-control)
