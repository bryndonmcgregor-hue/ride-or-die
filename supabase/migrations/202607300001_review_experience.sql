alter table public.reviews
  add column review_title text
    check (review_title is null or char_length(review_title) <= 100),
  add column ridden_on date,
  add constraint reviews_user_profile_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

create index reviews_created_at_idx
  on public.reviews(created_at desc)
  where status = 'published';

create index reviews_coaster_rating_idx
  on public.reviews(coaster_id, rating)
  where status = 'published';

create policy "Users insert only sensible ride dates"
on public.reviews
as restrictive
for insert
to authenticated
with check (ridden_on is null or ridden_on <= current_date);

create policy "Users update only sensible ride dates"
on public.reviews
as restrictive
for update
to authenticated
using ((select auth.uid()) = user_id)
with check (ridden_on is null or ridden_on <= current_date);
