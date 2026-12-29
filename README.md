# CashFlow

A responsive personal finance workspace built with React, Vite, Lucide and Supabase. The interface adapts to phones, tablets and desktops, with light and dark themes.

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

- Overview with available funds, spending charts and category breakdowns
- Expense history, quick daily entry and category management
- Calendar reports with daily details and monthly heatmaps
- Recurring bills, loans, savings goals and 50/30/20 budgeting
- Optional financial challenges with saved progress
- Profile preferences, responsive navigation and installable web app
- Email authentication, optional authenticator verification and a local demo

Archived categories remain visible on historical expenses. Loans count toward fixed commitments during their installment months. Changing currency changes display units without converting amounts.

## Screen guide

The gallery contains 47 screenshots of the local demo with sample data. Phone captures are 390 pixels wide and desktop captures are 1440 pixels wide. Some workflow captures reflect changes made during testing. Select an image to open it at full size.

### Sign in

Sign in with email or configured providers, create an account, recover a password, explore the local demo or install the app. The desktop savings illustration uses sample figures.

[![Sign in on phone](docs/screenshots/auth-phone.png)](docs/screenshots/auth-phone.png)
[![Sign in on desktop](docs/screenshots/auth-desktop.png)](docs/screenshots/auth-desktop.png)

### Overview

Available funds account for spending, unpaid bills and the monthly savings plan. Hide the balance with the eye button. Switch the spending chart between seven days and month to date, and open recent expenses. Desktop adds fixed commitments, safe daily spending and category shares.

[![Overview on phone](docs/screenshots/overview-phone.png)](docs/screenshots/overview-phone.png)
[![Overview on desktop](docs/screenshots/overview-desktop.png)](docs/screenshots/overview-desktop.png)

### Expenses

Search notes and category names, filter by month and category, and select a transaction to edit. Phone tabs switch between history and daily entry. Desktop shows both.

[![Expenses on phone](docs/screenshots/expenses-phone.png)](docs/screenshots/expenses-phone.png)
[![Expenses on desktop](docs/screenshots/expenses-desktop.png)](docs/screenshots/expenses-desktop.png)

### Reports

Use the shared month selector to switch periods. **Cash flow** shows your remaining salary and savings. **Spending** opens the calendar and category heatmap. **Payments** compares cash, UPI and credit usage.

Navigate months with arrows or swipe the calendar. The summary shows monthly spending and averages. Select a date to open its daily breakdown.

[![Reports on phone](docs/screenshots/reports-phone.png)](docs/screenshots/reports-phone.png)
[![Reports on desktop](docs/screenshots/reports-desktop.png)](docs/screenshots/reports-desktop.png)

### Fixed bills

Add and edit recurring bills and loans. A bill can have a monthly due day. Active loan installments count toward fixed commitments.

[![Fixed bills on phone](docs/screenshots/bills-phone.png)](docs/screenshots/bills-phone.png)
[![Fixed bills on desktop](docs/screenshots/bills-desktop.png)](docs/screenshots/bills-desktop.png)

### Budget

Use Edit income in Budget to update salary. The daily spending limit is calculated automatically. The planner calculates 50% needs, 30% wants and 20% savings, and compares fixed commitments with the needs target.

[![Budget on phone](docs/screenshots/budget-phone.png)](docs/screenshots/budget-phone.png)
[![Budget on desktop](docs/screenshots/budget-desktop.png)](docs/screenshots/budget-desktop.png)

### Challenges

The main page shows enrolled challenges and progress. Take challenge opens the catalog. The information button explains each challenge.

[![Challenges on phone](docs/screenshots/challenges-phone.png)](docs/screenshots/challenges-phone.png)
[![Challenges on desktop](docs/screenshots/challenges-desktop.png)](docs/screenshots/challenges-desktop.png)

### Add expense

Use the phone plus button or desktop Add expense. Enter an amount, category, date and optional note. Saving updates spending totals.

[![Add expense on phone](docs/screenshots/add-expense-phone.png)](docs/screenshots/add-expense-phone.png)
[![Add expense on desktop](docs/screenshots/add-expense-desktop.png)](docs/screenshots/add-expense-desktop.png)

### Edit expense

Select a transaction to change its amount, category, date or note. Save changes or confirm deletion to remove it.

[![Edit expense on phone](docs/screenshots/edit-expense-phone.png)](docs/screenshots/edit-expense-phone.png)
[![Edit expense on desktop](docs/screenshots/edit-expense-desktop.png)](docs/screenshots/edit-expense-desktop.png)

### Manage categories

Create categories with names and colors, edit them, or archive them. Archived categories remain on historical expenses and can be restored.

[![Manage categories on phone](docs/screenshots/categories-phone.png)](docs/screenshots/categories-phone.png)
[![Manage categories on desktop](docs/screenshots/categories-desktop.png)](docs/screenshots/categories-desktop.png)

### Daily entry

Choose Today or Yesterday, enter an amount beside a category and save. Each save creates an expense on the selected date.

[![Daily entry on phone](docs/screenshots/daily-entry-phone.png)](docs/screenshots/daily-entry-phone.png)
[![Daily entry on desktop](docs/screenshots/daily-entry-desktop.png)](docs/screenshots/daily-entry-desktop.png)

### Monthly breakdown

Select the heatmap or View all to see all categories with amounts and percentages. The 100 squares represent rounded percentage shares.

[![Monthly breakdown on phone](docs/screenshots/monthly-breakdown-phone.png)](docs/screenshots/monthly-breakdown-phone.png)
[![Monthly breakdown on desktop](docs/screenshots/monthly-breakdown-desktop.png)](docs/screenshots/monthly-breakdown-desktop.png)

### Daily breakdown

Select a calendar day to see its total and category heatmap. Expand Transactions to list expenses, open one to edit, or add an expense for that date.

[![Daily breakdown on phone](docs/screenshots/daily-breakdown-phone.png)](docs/screenshots/daily-breakdown-phone.png)
[![Daily breakdown on desktop](docs/screenshots/daily-breakdown-desktop.png)](docs/screenshots/daily-breakdown-desktop.png)

### Previous month

The previous-month arrow opens historical spending. Today returns to the current month.

[![Previous month on phone](docs/screenshots/previous-month-phone.png)](docs/screenshots/previous-month-phone.png)
[![Previous month on desktop](docs/screenshots/previous-month-desktop.png)](docs/screenshots/previous-month-desktop.png)

### Loan form

Enter the loan name, monthly EMI, installment count and start date. Active installments contribute to fixed commitments.

[![Loan form on phone](docs/screenshots/add-loan-phone.png)](docs/screenshots/add-loan-phone.png)
[![Loan form on desktop](docs/screenshots/add-loan-desktop.png)](docs/screenshots/add-loan-desktop.png)

### Savings goal

Add a named target and saved amount. Edit the goal as savings grow to update its progress bar.

[![Savings goal on phone](docs/screenshots/savings-goal-phone.png)](docs/screenshots/savings-goal-phone.png)
[![Savings goal on desktop](docs/screenshots/savings-goal-desktop.png)](docs/screenshots/savings-goal-desktop.png)

### Challenge catalog

Browse the rupee savings challenge, no-spend days, emergency fund, weekly budget review and weekly savings. Read the description before joining.

[![Challenge catalog on phone](docs/screenshots/challenge-catalog-phone.png)](docs/screenshots/challenge-catalog-phone.png)
[![Challenge catalog on desktop](docs/screenshots/challenge-catalog-desktop.png)](docs/screenshots/challenge-catalog-desktop.png)

### Rupee challenge

Mark any number from 1 to 365 after saving that amount. Search or filter the grid. Marked amounts add toward the ₹66,795 target.

[![Rupee challenge on phone](docs/screenshots/rupee-challenge-phone.png)](docs/screenshots/rupee-challenge-phone.png)
[![Rupee challenge on desktop](docs/screenshots/rupee-challenge-desktop.png)](docs/screenshots/rupee-challenge-desktop.png)

### Joined challenges

After joining, a challenge appears on the main page with its saved progress. Open View progress to continue.

[![Joined challenges on phone](docs/screenshots/joined-challenge-phone.png)](docs/screenshots/joined-challenge-phone.png)
[![Joined challenges on desktop](docs/screenshots/joined-challenge-desktop.png)](docs/screenshots/joined-challenge-desktop.png)

### Profile

Set a display name, theme, accent and favorite categories. Choose phone dashboard cards and save preferences. Workspace settings provide financial, category, security and installation controls.

[![Profile on phone](docs/screenshots/profile-phone.png)](docs/screenshots/profile-phone.png)
[![Profile on desktop](docs/screenshots/profile-desktop.png)](docs/screenshots/profile-desktop.png)

### Dark preferences

Select Dark and an accent color, toggle dashboard cards and save preferences to apply the theme across the workspace.

[![Dark preferences on phone](docs/screenshots/dark-profile-phone.png)](docs/screenshots/dark-profile-phone.png)
[![Dark preferences on desktop](docs/screenshots/dark-profile-desktop.png)](docs/screenshots/dark-profile-desktop.png)

### Dark overview

Dark appearance applies to navigation, cards and charts. The selected accent controls interactive elements.

[![Dark overview on phone](docs/screenshots/dark-overview-phone.png)](docs/screenshots/dark-overview-phone.png)
[![Dark overview on desktop](docs/screenshots/dark-overview-desktop.png)](docs/screenshots/dark-overview-desktop.png)

### Dark reports

The calendar retains spending intensity and limit indicators, and the category heatmap retains category colors in dark mode.

[![Dark reports on phone](docs/screenshots/dark-reports-phone.png)](docs/screenshots/dark-reports-phone.png)
[![Dark reports on desktop](docs/screenshots/dark-reports-desktop.png)](docs/screenshots/dark-reports-desktop.png)

### Tablet overview

At tablet width, the sidebar remains visible and recent expenses and category breakdown stack to keep rows readable.

[![Tablet overview](docs/screenshots/overview-tablet.png)](docs/screenshots/overview-tablet.png)

## Credit usage and EMIs

Add credit cards, pay-later accounts and credit lines in Purchasing power with their limits and any opening debt. Select the payment method and account when logging an expense. Reports shows monthly usage by account type and individual account, along with current outstanding and available credit.

When adding a loan, select its expected EMI credit account. Log each installment from Payments this month to charge the account. Record repayments in the account details to restore available credit. Scheduled installments are reminders until logged.

The tracker models EMIs as monthly charges. If your lender blocks the full purchase amount upfront, this schedule will not match its available limit exactly. Include any existing debt in the opening balance unless it is already recorded as an expense. Balances are calculated from entries you record and do not sync with lenders.

## Monthly income and payments

In the salary prompt, choose whether you work shifts. Shift workers enter the total salary received each month. Other workers set a fixed monthly salary once. You can change this choice from the salary settings in Budget.

Overview, Budget and Fixed bills show monthly payment reminders. Use Log payment to record a bill, EMI or borrowing repayment and choose its actual payment method. You can also link an expense to a fixed payment in the expense form. A linked payment marks the reminder paid.

An expense with an exact matching name and amount is suggested as a fixed payment when there is one matching unpaid item. You can keep it as a regular expense instead.

Cash and UPI expenses reduce the cash balance. Credit purchases reduce the selected credit account's available limit. Recording a credit repayment reduces cash and restores credit.

Reports shows salary, paid and pending fixed expenses, cash spending, credit repayments, estimated credit bills and savings. Purchases on a linked credit card, pay-later account or credit line are estimated as a bill for the next calendar month. Unpaid bills carry forward, and repayments are applied to the oldest debt first. Set an opening balance due month when adding existing debt. Actual lender billing cycles and minimum payments may differ.

Set a monthly savings plan in Reports or Budget and record savings deposits there. The default suggestion is 20% of salary and can be changed to any amount, including zero. Recorded savings reduce available money once. Any remaining plan is reserved separately. A deposit can also update a selected savings goal.

Reports shows Cash used as the sum of cash and UPI expenses for the selected month, with each method shown separately. Credit purchases and credit repayments are excluded from this expense breakdown.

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
