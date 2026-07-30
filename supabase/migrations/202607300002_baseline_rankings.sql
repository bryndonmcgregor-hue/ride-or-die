alter table public.coasters
  add column source_name text,
  add column source_id text,
  add column source_rank smallint,
  add column source_score numeric(5,2),
  add column source_url text,
  add column source_updated_on date;

alter table public.coasters
  add constraint coasters_source_rank_check
    check (source_rank is null or source_rank between 1 and 10000),
  add constraint coasters_source_score_check
    check (source_score is null or source_score between 0 and 100),
  add constraint coasters_source_fields_check
    check (
      (source_name is null and source_id is null and source_rank is null and source_score is null and source_url is null)
      or
      (source_name is not null and source_id is not null and source_rank is not null and source_url is not null)
    );

create unique index coasters_source_identity_idx
  on public.coasters(source_name, source_id)
  where source_name is not null and source_id is not null;

create index coasters_source_ranking_idx
  on public.coasters(source_name, source_rank)
  where source_name is not null and source_rank is not null;

comment on column public.coasters.source_rank is
  'Imported baseline position from an attributed external ranking. Local Ride or Die ratings remain separate.';
