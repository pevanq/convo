create table public.translation_server_response (
  user_id uuid null default gen_random_uuid (),
  session_id uuid null,
  created_at timestamp with time zone not null default now(),
  input_tokens smallint null,
  output_tokens smallint null,
  total_tokens smallint null,
  translation_text text not null,
  id uuid not null default gen_random_uuid (),
  constraint translation_server_response_pkey primary key (id),
  constraint translation_server_response_session_id_fkey foreign KEY (session_id) references transcription_sessions (id)
) TABLESPACE pg_default;