# School Website – Reference Design

This is a responsive, single-screen school homepage based on the reference image.

## Important
- The layout is designed to fit one screen without page scrolling.
- Desktop landscape screens use a wide 16:9-style composition.
- Phone portrait screens use a compact 9:16-style composition.
- School name and main text are configurable in `config.js`.
- No school abbreviation is hard-coded into the project branding.
- Login cards are visual placeholders until secure Supabase authentication and role-based access are connected.

## Change school details
Edit `config.js`:
- `name`
- `tagline`
- `headline`
- `description`
- `phone`
- `address`

## Publish with GitHub Pages
Upload the contents of this folder to the root of your repository. In repository Settings → Pages, publish the `main` branch from `/ (root)`.

## Supabase
The `SUPABASE_CONFIG` object is reserved for the public project URL and anon/publishable key. Never add a `service_role` key to frontend files. Student records must not be connected until database Row Level Security and role permissions are configured.

## Note on no scrolling
The page uses a fixed viewport and hides document overflow. On very small phones or unusually short screens, text and cards may be more compact to keep the complete homepage visible.
