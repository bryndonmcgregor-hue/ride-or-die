# Ride or Die

A mobile-first roller coaster rating community built with React, Vite, Supabase, and Cloudflare Workers. The interface is what happens when Windows 95, a theme-park fan forum, and a questionable amount of neon share a dial-up connection.

The current MVP includes live coaster rankings, attributed baseline rankings, passwordless email sign-in, create/update reviews, seat preferences, optional ride dates, rating distributions, seat consensus, and row-level security for every user-owned write.

## Local development

```bash
npm install
npm run dev
```

The app uses local demo data until Supabase environment variables are present. With Supabase configured, coaster data and aggregate ratings load from PostgreSQL; authenticated reviews and swipes are persisted with Row Level Security.

## Supabase setup

1. Create a Supabase project.
2. Apply both files in `supabase/migrations` in timestamp order (or run `npx supabase db push` from a linked project).
3. Run `supabase/seed.sql` to add the prototype coaster records.
4. Copy `.env.example` to `.env.local`.
5. Add the project URL and publishable key from the Supabase Connect dialog.

The secret/service-role key and database password must never be placed in a Vite environment variable. User writes require a valid Supabase Auth session and are checked by PostgreSQL Row Level Security.

Before deploying, add the production Cloudflare Pages URL to Supabase Auth's Site URL and redirect allow list so magic links return users to the live app.

## Baseline ranking imports

External rankings are stored separately from Ride or Die's community rating. `source_rank` determines the default starting order while local review aggregates remain visibly labeled and independent.

Only import data that the source licenses or explicitly authorizes you to reuse. The template and field rules in `supabase/imports` are ready for an authorized CaptainCoaster API export or CSV; the repository intentionally does not include scraped CaptainCoaster data or third-party photos.

## Useful commands

```bash
npm run build
npm run lint
npm run deploy
```

`npm run deploy` requires a connected Cloudflare account. Do not deploy until the production Supabase environment and Worker secrets are configured.

## Prototype photo credits

- Night coaster — Vida Huang on Unsplash
- Wildfire at sunset — Drew Hastings on Unsplash
- Neon coaster — Aleksandr Popov on Unsplash
