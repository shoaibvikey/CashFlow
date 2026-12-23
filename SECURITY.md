# Security

CashFlow stores financial data in Supabase. Keep database passwords, service-role keys, private tokens and user data out of the repository and client bundle. Only a Supabase publishable or legacy anon key belongs in client configuration.

## Protections

- Row-level policies restrict records to their owner and require an elevated session for accounts with verified MFA.
- API roles have limited table and column privileges. Database checks constrain financial values and settings size.
- Production builds include a Content Security Policy and reject non-public Supabase keys.
- Auth uses PKCE. Password changes require recent authentication and new passwords must contain at least 12 characters.
- The build job has read-only repository permissions. Only the deployment job receives Pages and identity-token permissions.

## Operational limits

GitHub Pages does not support configuring custom HTTP security headers. The app uses a meta Content Security Policy, which cannot enforce frame-ancestors. A host supporting response headers can add frame-ancestors, HSTS and other headers. Inline styles remain permitted for dynamic UI styling.

Supabase CAPTCHA requires a configured CAPTCHA provider and client integration. Leaked-password checks require a qualifying Supabase plan. Enable these when available. Protect GitHub, Google and Supabase administrator accounts with MFA and review their access regularly.

PKCE links require the browser that initiated the flow to retain its verifier. If a password reset link is opened on another device, request a new link on that device.

The security hardening migration was applied to the production project through the SQL editor. For new projects, run all migrations in order. The final migration is intended to run once.

Report security issues privately to the repository owner.
