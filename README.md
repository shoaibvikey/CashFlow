# CashFlow

A responsive personal finance workspace built with React, Vite, Lucide and Supabase. The layout follows the purple navigation, cards and forms used by Taskflow.

## Run locally

Use Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:5173. The development server also prints a network address that a phone on the same Wi-Fi can open while the computer and server are running.

## Supabase

The CashFlow project is configured in the local `.env.local` using its public publishable key. The key is intended for browser use. Never put a database password or service role key in a Vite environment variable.

For another Supabase project, copy `.env.example` to `.env.local` and supply the project URL and publishable key. Run the SQL files in `supabase/migrations` in filename order in the SQL Editor. The CashFlow project already has the migrations applied.

Email and password sign-in, signup confirmation, password recovery and optional authenticator verification are implemented. The database policies restrict records to their owner and require an elevated session for accounts with a verified authenticator.

Google and GitHub sign-in are available after configuring those providers in Supabase Authentication and setting `VITE_GOOGLE_AUTH_ENABLED=true` or `VITE_GITHUB_AUTH_ENABLED=true` at build time.

The Supabase Site URL is set to `https://shoaibvikey.github.io/CashFlow/`. The deployed address and local development addresses are in the redirect allow list under Authentication → URL Configuration. Add your local network address if it changes. Configure an email provider for production delivery.

## Features

- Overview with monthly available funds, spending chart, fixed commitments and category breakdown
- Daily entry for today or yesterday, expense editing and deletion, category management and history filters
- Calendar, day-wise and monthly reports, with a configurable daily spending limit
- Mobile bottom navigation, quick expense sheets and swipeable calendar months
- Profile preferences, favorite categories, dark mode and accent colors
- Savings goals and upcoming payments with optional monthly bill due days
- Recurring bills, loans and installment schedules
- Income settings, currency display and 50/30/20 budget planning
- Responsive navigation, account authentication and a separate local demo workspace

Archived categories remain visible on historical expenses. Loans count toward fixed commitments during their installment months. Changing currency changes display units without converting amounts.

## Production build

```sh
npm run build
npm run preview
```

Deploy the `dist` directory to a static host with the two public Supabase environment variables set at build time. Signed-in data requires an internet connection. Demo changes are stored only in the current browser.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`. It can also be run from the Actions tab.

Live site at [CashFlow](https://shoaibvikey.github.io/CashFlow/).

GitHub Pages requires a public repository on GitHub Free. Private repository Pages deployment requires a supporting paid plan. A Pages website is publicly accessible.

1. In the repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with the Supabase project URL and publishable key. Optional provider flags can be added as described above.
3. Push to `main` or run the deployment workflow. The deployment URL appears in the workflow result.
4. In Supabase **Authentication → URL Configuration**, set the Site URL to the deployed Pages address and add the same address, including the repository path and trailing slash, to Redirect URLs.

The Vite configuration detects GitHub Actions and uses the repository name as the Pages base path. If deploying to a custom domain at its root, change the production base to `/`.

For subsequent changes, run the following from the project folder.

```sh
git add .
git commit -m "Describe your changes"
git push origin main
```

The deployment workflow runs automatically after the push once Pages is enabled.
