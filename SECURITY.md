# Security

FinTrack uses Supabase Auth and row-level security to restrict financial records to their owners. Authenticator enrollment requires an elevated session to access protected data.

Keep database passwords, service role keys and private user data out of this repository. Only the public Supabase URL and publishable key belong in client configuration. Report security issues privately to the repository owner.
