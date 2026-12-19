# Codex

A worldbuilding hub for every saga — lore wiki with templates, timeline, custom calendars, bonds graph, family trees, arcs, nested maps, per-group visibility.

- `index.html`, `app.js`, `style.css`, `config.js` — the site (plain HTML/CSS/JS, no build step)
- `netlify/functions/config.mjs` — serves `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Netlify environment variables
- `supabase/schema.sql` — run once in the Supabase SQL Editor

Without the environment variables the site runs in local mode, saving to the browser.
