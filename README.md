# Tyler & Daisey's Kitchen — iPhone app

A home-screen web app: own icon, opens full screen, syncs between both phones, sign-in required.

## What's in here
- `index.html` — the whole app (recipes, plan, list, cook mode, timers)
- `config.js` — your Supabase URL and anon key go here
- `manifest.webmanifest`, `sw.js`, the icon PNGs — what makes it install and open like an app
- `schema.sql` — database, security rules and photo storage (already run)
- `ai-function.ts` — the Supabase Edge Function `ai` that holds your Anthropic API key (already deployed)

## One-time setup (about 15 minutes)

### 1. Supabase (saving and sign-in)
1. Create a free account and a new project at supabase.com.
2. **SQL Editor → New query**: paste all of `supabase/schema.sql`, then **Run**.
3. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up" and anonymous sign-ins.
4. **Authentication → Users → Add user → Create new user**: one for Tyler and one for Daisey (email + password, tick "Auto confirm").
5. **Edge Functions → Deploy a new function → Via editor**: name it `ai`, paste `supabase/functions/ai/index.ts`, deploy. Leave "Verify JWT" on.
6. **Edge Functions → Secrets**: add `ANTHROPIC_API_KEY` with your key from console.anthropic.com.
7. **Project Settings → API**: copy the Project URL and the `anon` `public` key into `config.js`.

### 2. Hosting (GitHub Pages)
1. Put these files in a GitHub repository and enable **Settings → Pages → Deploy from branch → main / root**.
2. The app lives at `https://<your-username>.github.io/<repo>/`.

### 3. On each iPhone
1. Open the app's address in **Safari**.
2. Tap **Share → Add to Home Screen → Add**.
3. Open **Kitchen** from the home screen and sign in once.

## Good to know
- Only the two accounts you create can sign in; the database refuses everyone else.
- Recipe photos are stored with random names and are viewable by anyone who has a photo's exact link.
- AI features (photo/paste sorting, suggest amounts) bill your Anthropic API account per use — pennies for normal use.
- Timers ring while the app is open. iPhones pause web apps in the background, so a timer that finishes while the app is closed rings when you come back to it.
- After changing files, bump `V` in `sw.js` so phones pick up the update.
