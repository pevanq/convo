create table public.transcription_sessions (
  id uuid not null default extensions.uuid_generate_v4 (),
  user_id uuid not null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone null,
  source_language text not null,
  target_language text null,
  duration interval null,
  created_at timestamp with time zone null default now(),
  updated_at timestamp with time zone null default now(),
  session_total_tokens smallint null,
  session_name text null,
  session_all_text text null,
  constraint sessions_pkey primary key (id)
) TABLESPACE pg_default;

create index IF not exists idx_sessions_user_id on public.transcription_sessions using btree (user_id) TABLESPACE pg_default;

create index IF not exists idx_sessions_created_at on public.transcription_sessions using btree (created_at desc) TABLESPACE pg_default;

create trigger update_sessions_updated_at BEFORE
update on transcription_sessions for EACH row
execute FUNCTION update_updated_at_column ();