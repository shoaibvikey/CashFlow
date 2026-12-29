# CashFlow

CashFlow is a responsive personal finance workspace for tracking income, everyday spending, fixed commitments, savings and credit. It runs on phones, tablets and desktops, with a local demo and optional Supabase sign-in.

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

## Screen guide

These screenshots use sample data in the local demo. Phone captures are 390 pixels wide and desktop captures are 1440 pixels wide. Long pages are shown in full. Select any image to open it at its original size. The demo does not show account-only security controls.

### Overview

**Available to spend**

The balance starts with monthly income and accounts for fixed commitments, spending and savings. Use the eye control to hide the balance. The cards link to spending, fixed bills and the daily allowance. Payment reminders and recent expenses open the relevant workflow.

<a href="docs/screenshots/redesign/overview-phone.png"><img src="docs/screenshots/redesign/overview-phone.png" alt="Available to spend on phone" width="220"></a> <a href="docs/screenshots/redesign/overview-desktop.png"><img src="docs/screenshots/redesign/overview-desktop.png" alt="Available to spend on desktop" width="720"></a>

**Spending trend**

Switch between seven days and the month to compare spending. The category chart summarizes where money went.

<a href="docs/screenshots/redesign/overview-week-phone.png"><img src="docs/screenshots/redesign/overview-week-phone.png" alt="Spending trend on phone" width="220"></a> <a href="docs/screenshots/redesign/overview-week-desktop.png"><img src="docs/screenshots/redesign/overview-week-desktop.png" alt="Spending trend on desktop" width="720"></a>

### Expenses and categories

**Expense history**

Search notes and filter by month or category. Select a transaction to edit or delete it. Phone users can switch between History and Daily entry.

<a href="docs/screenshots/redesign/expenses-phone.png"><img src="docs/screenshots/redesign/expenses-phone.png" alt="Expense history on phone" width="220"></a> <a href="docs/screenshots/redesign/expenses-desktop.png"><img src="docs/screenshots/redesign/expenses-desktop.png" alt="Expense history on desktop" width="720"></a>

**Quick daily entry**

Choose a date and enter amounts beside categories for quick logging. Desktop shows this alongside history.

<a href="docs/screenshots/redesign/daily-entry-phone.png"><img src="docs/screenshots/redesign/daily-entry-phone.png" alt="Quick daily entry on phone" width="220"></a> <a href="docs/screenshots/redesign/daily-entry-desktop.png"><img src="docs/screenshots/redesign/daily-entry-desktop.png" alt="Quick daily entry on desktop" width="720"></a>

**Add an expense**

Enter an amount, category, date and optional note. UPI is the default. Choose cash, a credit card, pay later or a credit line when appropriate. Select the credit account to track its limit.

<a href="docs/screenshots/redesign/add-expense-phone.png"><img src="docs/screenshots/redesign/add-expense-phone.png" alt="Add an expense on phone" width="220"></a> <a href="docs/screenshots/redesign/add-expense-desktop.png"><img src="docs/screenshots/redesign/add-expense-desktop.png" alt="Add an expense on desktop" width="720"></a>

**Edit an expense**

Open a transaction to change its details or confirm deletion. A linked fixed payment can be edited here too.

<a href="docs/screenshots/redesign/edit-expense-phone.png"><img src="docs/screenshots/redesign/edit-expense-phone.png" alt="Edit an expense on phone" width="220"></a> <a href="docs/screenshots/redesign/edit-expense-desktop.png"><img src="docs/screenshots/redesign/edit-expense-desktop.png" alt="Edit an expense on desktop" width="720"></a>

**Manage categories**

Create or rename categories, select their colors and delete them. If a category is in use, choose a replacement for its expenses before deleting it.

<a href="docs/screenshots/redesign/categories-phone.png"><img src="docs/screenshots/redesign/categories-phone.png" alt="Manage categories on phone" width="220"></a> <a href="docs/screenshots/redesign/categories-desktop.png"><img src="docs/screenshots/redesign/categories-desktop.png" alt="Manage categories on desktop" width="720"></a>

### Reports

**Cash flow**

Select a month to see salary, fixed payments, spending, credit bills and the money left. Recorded savings and the remaining savings plan are shown separately.

<a href="docs/screenshots/redesign/cash-flow-phone.png"><img src="docs/screenshots/redesign/cash-flow-phone.png" alt="Cash flow on phone" width="220"></a> <a href="docs/screenshots/redesign/cash-flow-desktop.png"><img src="docs/screenshots/redesign/cash-flow-desktop.png" alt="Cash flow on desktop" width="720"></a>

**Set a savings plan**

Set the amount to reserve for the month. The default suggestion is 20% of income and can be changed, including to zero.

<a href="docs/screenshots/redesign/savings-plan-phone.png"><img src="docs/screenshots/redesign/savings-plan-phone.png" alt="Set a savings plan on phone" width="220"></a> <a href="docs/screenshots/redesign/savings-plan-desktop.png"><img src="docs/screenshots/redesign/savings-plan-desktop.png" alt="Set a savings plan on desktop" width="720"></a>

**Record savings**

Log an actual deposit with a date and optional note. Link a goal to update its progress. Select an entry to edit or remove it.

<a href="docs/screenshots/redesign/record-savings-phone.png"><img src="docs/screenshots/redesign/record-savings-phone.png" alt="Record savings on phone" width="220"></a> <a href="docs/screenshots/redesign/record-savings-desktop.png"><img src="docs/screenshots/redesign/record-savings-desktop.png" alt="Record savings on desktop" width="720"></a>

**Spending calendar**

The summary shows monthly spending and averages. Calendar color reflects daily spending. Select a date for details or use the month arrows to browse history.

<a href="docs/screenshots/redesign/spending-phone.png"><img src="docs/screenshots/redesign/spending-phone.png" alt="Spending calendar on phone" width="220"></a> <a href="docs/screenshots/redesign/spending-desktop.png"><img src="docs/screenshots/redesign/spending-desktop.png" alt="Spending calendar on desktop" width="720"></a>

**All categories**

Open the heatmap or View all for category totals and percentages. The 100 squares approximate percentage shares. The main view lists the top four categories.

<a href="docs/screenshots/redesign/monthly-breakdown-phone.png"><img src="docs/screenshots/redesign/monthly-breakdown-phone.png" alt="All categories on phone" width="220"></a> <a href="docs/screenshots/redesign/monthly-breakdown-desktop.png"><img src="docs/screenshots/redesign/monthly-breakdown-desktop.png" alt="All categories on desktop" width="720"></a>

**Daily breakdown**

Select a calendar date to see its total and category heatmap. Add an expense for that date from the dialog.

<a href="docs/screenshots/redesign/daily-breakdown-phone.png"><img src="docs/screenshots/redesign/daily-breakdown-phone.png" alt="Daily breakdown on phone" width="220"></a> <a href="docs/screenshots/redesign/daily-breakdown-desktop.png"><img src="docs/screenshots/redesign/daily-breakdown-desktop.png" alt="Daily breakdown on desktop" width="720"></a>

**Daily transactions**

Expand Transactions to list the entries for that day. Select an entry to edit it.

<a href="docs/screenshots/redesign/daily-transactions-phone.png"><img src="docs/screenshots/redesign/daily-transactions-phone.png" alt="Daily transactions on phone" width="220"></a> <a href="docs/screenshots/redesign/daily-transactions-desktop.png"><img src="docs/screenshots/redesign/daily-transactions-desktop.png" alt="Daily transactions on desktop" width="720"></a>

**Historical spending**

Previous month and Next month change the reporting period. Today returns to the current month.

<a href="docs/screenshots/redesign/previous-month-phone.png"><img src="docs/screenshots/redesign/previous-month-phone.png" alt="Historical spending on phone" width="220"></a> <a href="docs/screenshots/redesign/previous-month-desktop.png"><img src="docs/screenshots/redesign/previous-month-desktop.png" alt="Historical spending on desktop" width="720"></a>

**Payment methods**

Cash used combines cash and UPI, with each shown separately. Credit usage is grouped by card, pay later and credit line, with links to manage accounts.

<a href="docs/screenshots/redesign/payments-phone.png"><img src="docs/screenshots/redesign/payments-phone.png" alt="Payment methods on phone" width="220"></a> <a href="docs/screenshots/redesign/payments-desktop.png"><img src="docs/screenshots/redesign/payments-desktop.png" alt="Payment methods on desktop" width="720"></a>

### Fixed bills and loans

**Payments this month**

Review pending and paid bills, installments and borrowings. Log payment opens a prefilled expense and marks the linked obligation paid when saved.

<a href="docs/screenshots/redesign/bills-this-month-phone.png"><img src="docs/screenshots/redesign/bills-this-month-phone.png" alt="Payments this month on phone" width="220"></a> <a href="docs/screenshots/redesign/bills-this-month-desktop.png"><img src="docs/screenshots/redesign/bills-this-month-desktop.png" alt="Payments this month on desktop" width="720"></a>

**Usual bill amount**

When logging a recurring bill, the usual amount is selected. Check it against the actual bill before saving.

<a href="docs/screenshots/redesign/bill-payment-phone.png"><img src="docs/screenshots/redesign/bill-payment-phone.png" alt="Usual bill amount on phone" width="220"></a> <a href="docs/screenshots/redesign/bill-payment-desktop.png"><img src="docs/screenshots/redesign/bill-payment-desktop.png" alt="Usual bill amount on desktop" width="720"></a>

**Different monthly amount**

Choose Different amount and enter what you paid. Only this payment changes. The recurring bill keeps its usual amount for future months.

<a href="docs/screenshots/redesign/bill-payment-actual-phone.png"><img src="docs/screenshots/redesign/bill-payment-actual-phone.png" alt="Different monthly amount on phone" width="220"></a> <a href="docs/screenshots/redesign/bill-payment-actual-desktop.png"><img src="docs/screenshots/redesign/bill-payment-actual-desktop.png" alt="Different monthly amount on desktop" width="720"></a>

**Paid status**

The linked payment appears as paid for its month, with the actual amount used in spending and cash-flow calculations.

<a href="docs/screenshots/redesign/bills-paid-phone.png"><img src="docs/screenshots/redesign/bills-paid-phone.png" alt="Paid status on phone" width="220"></a> <a href="docs/screenshots/redesign/bills-paid-desktop.png"><img src="docs/screenshots/redesign/bills-paid-desktop.png" alt="Paid status on desktop" width="720"></a>

**Recurring bills**

Manage recurring commitments and edit their schedules. Bills can repeat monthly, quarterly, half-yearly or yearly.

<a href="docs/screenshots/redesign/recurring-bills-phone.png"><img src="docs/screenshots/redesign/recurring-bills-phone.png" alt="Recurring bills on phone" width="220"></a> <a href="docs/screenshots/redesign/recurring-bills-desktop.png"><img src="docs/screenshots/redesign/recurring-bills-desktop.png" alt="Recurring bills on desktop" width="720"></a>

**Add a bill**

Enter the usual amount, frequency, first billing month and optional due day. You can assign an expected credit account.

<a href="docs/screenshots/redesign/bill-form-phone.png"><img src="docs/screenshots/redesign/bill-form-phone.png" alt="Add a bill on phone" width="220"></a> <a href="docs/screenshots/redesign/bill-form-desktop.png"><img src="docs/screenshots/redesign/bill-form-desktop.png" alt="Add a bill on desktop" width="720"></a>

**Loan progress**

Open a loan to review its installment schedule and progress. Scheduled installments appear in the relevant months.

<a href="docs/screenshots/redesign/loans-phone.png"><img src="docs/screenshots/redesign/loans-phone.png" alt="Loan progress on phone" width="220"></a> <a href="docs/screenshots/redesign/loans-desktop.png"><img src="docs/screenshots/redesign/loans-desktop.png" alt="Loan progress on desktop" width="720"></a>

**Add a loan**

Enter the monthly EMI, installment count and first installment month. Optionally link the credit account used for the loan. Log each payment to update the account.

<a href="docs/screenshots/redesign/loan-form-phone.png"><img src="docs/screenshots/redesign/loan-form-phone.png" alt="Add a loan on phone" width="220"></a> <a href="docs/screenshots/redesign/loan-form-desktop.png"><img src="docs/screenshots/redesign/loan-form-desktop.png" alt="Add a loan on desktop" width="720"></a>

**Borrowed money**

Track money borrowed from someone and the month it must be repaid. It appears in this month’s payments when due.

<a href="docs/screenshots/redesign/borrowed-phone.png"><img src="docs/screenshots/redesign/borrowed-phone.png" alt="Borrowed money on phone" width="220"></a> <a href="docs/screenshots/redesign/borrowed-desktop.png"><img src="docs/screenshots/redesign/borrowed-desktop.png" alt="Borrowed money on desktop" width="720"></a>

**Add borrowing**

Enter the lender, amount, borrowing month, repayment month and paid status.

<a href="docs/screenshots/redesign/borrowing-form-phone.png"><img src="docs/screenshots/redesign/borrowing-form-phone.png" alt="Add borrowing on phone" width="220"></a> <a href="docs/screenshots/redesign/borrowing-form-desktop.png"><img src="docs/screenshots/redesign/borrowing-form-desktop.png" alt="Add borrowing on desktop" width="720"></a>

**Borrowing example**

The saved borrowing remains available to edit in the Borrowed tab.

<a href="docs/screenshots/redesign/borrowed-example-phone.png"><img src="docs/screenshots/redesign/borrowed-example-phone.png" alt="Borrowing example on phone" width="220"></a> <a href="docs/screenshots/redesign/borrowed-example-desktop.png"><img src="docs/screenshots/redesign/borrowed-example-desktop.png" alt="Borrowing example on desktop" width="720"></a>

### Budget and savings

**Monthly budget**

Edit income to set a fixed salary or indicate shift work. Shift workers are prompted for the salary received each month. The daily spending limit is calculated from income, commitments, spending and savings.

<a href="docs/screenshots/redesign/budget-phone.png"><img src="docs/screenshots/redesign/budget-phone.png" alt="Monthly budget on phone" width="220"></a> <a href="docs/screenshots/redesign/budget-desktop.png"><img src="docs/screenshots/redesign/budget-desktop.png" alt="Monthly budget on desktop" width="720"></a>

**Income settings**

Choose whether you work shifts and enter the applicable salary. Change the schedule from the income dialog when needed.

<a href="docs/screenshots/redesign/income-phone.png"><img src="docs/screenshots/redesign/income-phone.png" alt="Income settings on phone" width="220"></a> <a href="docs/screenshots/redesign/income-desktop.png"><img src="docs/screenshots/redesign/income-desktop.png" alt="Income settings on desktop" width="720"></a>

**Savings goal**

Set a target and the amount already saved. Goals can be edited or removed.

<a href="docs/screenshots/redesign/goal-form-phone.png"><img src="docs/screenshots/redesign/goal-form-phone.png" alt="Savings goal on phone" width="220"></a> <a href="docs/screenshots/redesign/goal-form-desktop.png"><img src="docs/screenshots/redesign/goal-form-desktop.png" alt="Savings goal on desktop" width="720"></a>

**Budget and goals**

The 50/30/20 guide estimates needs, wants and savings. The action plan compares commitments with income. Goal progress reflects the saved amount.

<a href="docs/screenshots/redesign/budget-goal-phone.png"><img src="docs/screenshots/redesign/budget-goal-phone.png" alt="Budget and goals on phone" width="220"></a> <a href="docs/screenshots/redesign/budget-goal-desktop.png"><img src="docs/screenshots/redesign/budget-goal-desktop.png" alt="Budget and goals on desktop" width="720"></a>

**Financial settings**

Change the display currency and financial preferences. Currency changes do not convert existing amounts.

<a href="docs/screenshots/redesign/financial-settings-phone.png"><img src="docs/screenshots/redesign/financial-settings-phone.png" alt="Financial settings on phone" width="220"></a> <a href="docs/screenshots/redesign/financial-settings-desktop.png"><img src="docs/screenshots/redesign/financial-settings-desktop.png" alt="Financial settings on desktop" width="720"></a>

### Purchasing power

**Credit accounts**

Track limits, outstanding balances and available credit for credit cards, pay-later accounts and credit lines.

<a href="docs/screenshots/redesign/purchasing-power-phone.png"><img src="docs/screenshots/redesign/purchasing-power-phone.png" alt="Credit accounts on phone" width="220"></a> <a href="docs/screenshots/redesign/purchasing-power-desktop.png"><img src="docs/screenshots/redesign/purchasing-power-desktop.png" alt="Credit accounts on desktop" width="720"></a>

**Add an account**

Choose the account type, limit and opening debt. An optional due month places existing debt in the payment schedule.

<a href="docs/screenshots/redesign/credit-form-phone.png"><img src="docs/screenshots/redesign/credit-form-phone.png" alt="Add an account on phone" width="220"></a> <a href="docs/screenshots/redesign/credit-form-desktop.png"><img src="docs/screenshots/redesign/credit-form-desktop.png" alt="Add an account on desktop" width="720"></a>

**Account details**

Open an account to inspect spending, logged EMIs, repayments and estimated bills.

<a href="docs/screenshots/redesign/credit-details-phone.png"><img src="docs/screenshots/redesign/credit-details-phone.png" alt="Account details on phone" width="220"></a> <a href="docs/screenshots/redesign/credit-details-desktop.png"><img src="docs/screenshots/redesign/credit-details-desktop.png" alt="Account details on desktop" width="720"></a>

**Record repayment**

Enter the amount and date of a repayment. It reduces outstanding debt and restores available credit.

<a href="docs/screenshots/redesign/credit-repayment-phone.png"><img src="docs/screenshots/redesign/credit-repayment-phone.png" alt="Record repayment on phone" width="220"></a> <a href="docs/screenshots/redesign/credit-repayment-desktop.png"><img src="docs/screenshots/redesign/credit-repayment-desktop.png" alt="Record repayment on desktop" width="720"></a>

### Financial challenges

**My challenges**

Only joined challenges appear here. Select Take challenge to browse the catalog.

<a href="docs/screenshots/redesign/challenges-phone.png"><img src="docs/screenshots/redesign/challenges-phone.png" alt="My challenges on phone" width="220"></a> <a href="docs/screenshots/redesign/challenges-desktop.png"><img src="docs/screenshots/redesign/challenges-desktop.png" alt="My challenges on desktop" width="720"></a>

**Challenge catalog**

Choose the rupee savings challenge, no-spend days, emergency fund, weekly budget review or weekly savings. Joining is optional.

<a href="docs/screenshots/redesign/challenge-catalog-phone.png"><img src="docs/screenshots/redesign/challenge-catalog-phone.png" alt="Challenge catalog on phone" width="220"></a> <a href="docs/screenshots/redesign/challenge-catalog-desktop.png"><img src="docs/screenshots/redesign/challenge-catalog-desktop.png" alt="Challenge catalog on desktop" width="720"></a>

**Challenge information**

The information button explains the goal and how to complete it.

<a href="docs/screenshots/redesign/challenge-info-phone.png"><img src="docs/screenshots/redesign/challenge-info-phone.png" alt="Challenge information on phone" width="220"></a> <a href="docs/screenshots/redesign/challenge-info-desktop.png"><img src="docs/screenshots/redesign/challenge-info-desktop.png" alt="Challenge information on desktop" width="720"></a>

**₹1–₹365 challenge**

Mark any number after saving that amount. Numbers can be completed in any order and add up to a ₹66,795 target.

<a href="docs/screenshots/redesign/rupee-challenge-phone.png"><img src="docs/screenshots/redesign/rupee-challenge-phone.png" alt="₹1–₹365 challenge on phone" width="220"></a> <a href="docs/screenshots/redesign/rupee-challenge-desktop.png"><img src="docs/screenshots/redesign/rupee-challenge-desktop.png" alt="₹1–₹365 challenge on desktop" width="720"></a>

**Saved progress**

Joined challenges show progress. Open one to log contributions, days or reviews as appropriate.

<a href="docs/screenshots/redesign/joined-challenge-phone.png"><img src="docs/screenshots/redesign/joined-challenge-phone.png" alt="Saved progress on phone" width="220"></a> <a href="docs/screenshots/redesign/joined-challenge-desktop.png"><img src="docs/screenshots/redesign/joined-challenge-desktop.png" alt="Saved progress on desktop" width="720"></a>

### Profile and appearance

**Profile preferences**

Set a display name, theme, accent and favorite categories. Choose which dashboard cards appear on mobile. Workspace settings link to financial settings, categories and installation.

<a href="docs/screenshots/redesign/profile-phone.png"><img src="docs/screenshots/redesign/profile-phone.png" alt="Profile preferences on phone" width="220"></a> <a href="docs/screenshots/redesign/profile-desktop.png"><img src="docs/screenshots/redesign/profile-desktop.png" alt="Profile preferences on desktop" width="720"></a>

**Dark theme**

Select Dark and save preferences to apply the theme throughout the app.

<a href="docs/screenshots/redesign/dark-profile-phone.png"><img src="docs/screenshots/redesign/dark-profile-phone.png" alt="Dark theme on phone" width="220"></a> <a href="docs/screenshots/redesign/dark-profile-desktop.png"><img src="docs/screenshots/redesign/dark-profile-desktop.png" alt="Dark theme on desktop" width="720"></a>

**Dark overview**

Cards, navigation and charts follow the selected theme and accent.

<a href="docs/screenshots/redesign/dark-overview-phone.png"><img src="docs/screenshots/redesign/dark-overview-phone.png" alt="Dark overview on phone" width="220"></a> <a href="docs/screenshots/redesign/dark-overview-desktop.png"><img src="docs/screenshots/redesign/dark-overview-desktop.png" alt="Dark overview on desktop" width="720"></a>

**Dark reports**

The calendar and category heatmap remain available in dark mode.

<a href="docs/screenshots/redesign/dark-spending-phone.png"><img src="docs/screenshots/redesign/dark-spending-phone.png" alt="Dark reports on phone" width="220"></a> <a href="docs/screenshots/redesign/dark-spending-desktop.png"><img src="docs/screenshots/redesign/dark-spending-desktop.png" alt="Dark reports on desktop" width="720"></a>

### Sign-in and installation

**Sign in**

Sign in, create an account, recover a password or open the local demo. Configured providers can also be shown. Signed-in data is stored in Supabase.

<a href="docs/screenshots/redesign/sign-in-phone.png"><img src="docs/screenshots/redesign/sign-in-phone.png" alt="Sign in on phone" width="220"></a> <a href="docs/screenshots/redesign/sign-in-desktop.png"><img src="docs/screenshots/redesign/sign-in-desktop.png" alt="Sign in on desktop" width="720"></a>

## How the numbers work

Cash and UPI purchases reduce available cash. Credit purchases reduce the selected account’s available limit. New credit purchases are estimated for the next calendar month, and unpaid bills carry forward. Repayments reduce cash and restore credit. Actual lender billing cycles and minimum payments can differ.

Fixed bills use their usual amount until a payment is logged with a different amount. That actual amount affects the selected payment only. Loan installments and borrowing repayments retain their scheduled amounts. Savings deposits reduce available money once, and the unrecorded part of the savings plan remains reserved.

The demo is stored in the current browser. Signed-in workspaces use Supabase and require an internet connection. Account security supports optional authenticator verification. Use Profile to manage it after signing in. Install CashFlow from Profile or your browser’s install menu when supported.

## Challenge details

- **Rupee savings** lets you mark any amount from ₹1 to ₹365 once.
- **No-spend days** tracks seven days without optional purchases. The days can be nonconsecutive.
- **Emergency fund** records contributions toward a target you choose.
- **Weekly budget review** tracks four distinct weeks of reviewing your spending.
- **Weekly savings** records a chosen amount once per week for twelve weeks.

## Account and installation

Create an account with email, confirm it using the email link, and sign in. Password recovery is available from the sign-in screen. After signing in, use the account menu or Profile to manage authenticator verification. The local demo does not connect to an account.

Install CashFlow from Profile or the browser’s install menu on supported devices. On iPhone or iPad, use Safari’s Share menu and Add to Home Screen. Installation requires HTTPS or localhost.

See [SECURITY.md](SECURITY.md) for protections and hosting limitations.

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
