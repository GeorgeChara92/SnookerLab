# Snookered

The snooker app on the App Store: live scoring, practice routines and plans, stats, an AI coach that
watches your cue action, the pro tour, friends and clubs, and a coach mode for people who teach.

- App Store: https://apps.apple.com/app/snookered/id6761587574
- Website: https://snookeredapp.com

## What's in this repo

| Path | What it is |
| --- | --- |
| `App.tsx`, `src/` | The Expo / React Native app (iOS first; an Android APK goes to testers) |
| `modules/snooker-ar/` | The native ARKit module behind Record a Snooker |
| `assets/` | App icons, routine reference images and the welcome-tour screenshots |
| `apps/legal-site/` | snookeredapp.com: React + Vite, prerendered, deployed by Vercel on every push to `master` |
| `apps/admin/` | Local-only admin dashboard (stats, routine layout builder). Runs on 127.0.0.1:5620 |
| `supabase/migrations/` | Every database change, in date order. This is the source of truth for the schema |
| `supabase/functions/` | Edge functions: AI clip analysis (Gemini), RevenueCat webhook and sync, pro tour polling, account deletion, coach approval |
| `supabase/seed/` | Demo and reviewer account data |
| `supabase/templates/` | Auth email templates |
| `docs/` | Notes that are still current: review compliance, subscriptions, routine sources, the website's Vercel setup |

`supabase/schema.sql` is an old snapshot from September 2026 and is not kept up to date. Use the
migrations instead.

## Working on the app

```powershell
npm install
npx expo start          # needs the development build (expo-dev-client) on your phone
npm run typecheck
npm test
```

Environment variables live in `.env` (copy `.env.example`). Never commit it.

## Releasing

- **Store build:** `eas build --platform ios --profile production --auto-submit`. The build number
  goes up by itself.
- **Fix without a store review (JavaScript only):** `eas update --branch production`. It only reaches
  builds with the same runtime version (the app version in `app.json`).
- **Android testers:** the `preview` profile builds an APK on the `preview` channel.

Database changes go in a new file in `supabase/migrations/` and are run in the Supabase SQL editor.
Functions deploy with `supabase functions deploy <name>`.
