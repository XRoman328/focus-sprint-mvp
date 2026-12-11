# Focus

A private, Supabase-backed Pomodoro and focus task board built with Next.js, TypeScript, Tailwind CSS, dnd-kit, and Lucide. Email and password authentication is provided by Supabase Auth.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase setup

1. Create a Supabase project and enable email/password under **Authentication > Providers**.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). It creates the task and column tables and enables per-user Row Level Security policies.
3. Add the project URL and public publishable (or legacy anon) key to `frontend/.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-public-publishable-key
   ```

   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is also supported. Never use a `service_role` or secret key in this frontend.
4. In **Authentication > URL Configuration**, set the local Site URL to `http://localhost:3000` and allow that URL for email confirmation redirects. Add your deployed site URL there when you deploy.
5. Restart the dev server, create an account in the app, and confirm the email if confirmation is enabled.

Tasks, timer state, ordering, and renamed column titles are scoped to the signed-in user. Assignees are stored as text labels.

## Verification

```bash
npm run lint
npm test
npm run build
npm run test:e2e
```
