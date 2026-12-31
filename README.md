# DevTrack

GitHub developer analytics built with Next.js, TypeScript, Tailwind CSS, PostgreSQL, Octokit, Recharts and the Vercel AI SDK.

Public features include username search, repository filtering, language breakdowns, recent public activity, comparisons, browser-local bookmarks and light/dark themes. Configured accounts add a dashboard and database-backed bookmarks. Optional AI reports provide summaries, insights and recommendations from real public metrics.

## Run locally

Use Node.js 22 and npm. From this directory:

    npm ci
    cp .env.example .env.local
    npm run dev

Open http://localhost:3000. Public exploration needs no credentials. Sign-in and reports show unavailable states until configured. Live profiles need GitHub network access; featured cards use dated public snapshots.

## Database and GitHub sign-in

1. Provision PostgreSQL, including a Supabase PostgreSQL connection if desired. Set DATABASE_URL to a server-side connection owned by a dedicated application role. Do not grant browser clients access to this role or schema.
2. Apply schema.sql with a database client. For example, after exporting DATABASE_URL in your shell, run:

       psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f schema.sql

   The schema can be applied repeatedly. psql does not load .env.local automatically.

3. Generate SESSION_KEY with openssl rand -hex 32 and put the resulting 64 hexadecimal characters in .env.local. Keep the same key across server instances. When rotating it, delete existing rows in devtrack.sessions because they contain tokens encrypted with the old key.
4. Register a GitHub App, enable expiring user access tokens, generate a client secret and set the callback to http://localhost:3000/api/callback. Configure GH_CLIENT_ID and GH_CLIENT_SECRET with the app's user authorization credentials. The implementation uses authorization-code sign-in with state and PKCE, without installation tokens or a GitHub App private key.
5. Set APP_URL=http://localhost:3000 exactly, without a trailing slash. Optional GH_APP_SLUG enables the repository-access management link. Configure only necessary GitHub App permissions and install it for repositories the account explicitly chooses to share.
6. Restart the server and verify connect, dashboard, save/remove and sign-out with test accounts. Check that each account sees only its own saved developers.

The app requests no OAuth scopes. Private repository access depends on the GitHub App's permissions, installation selection and the user's own access. Tokens stay server-side, encrypted at rest with AES-256-GCM. Session cookies map to hashed, expiring database records. Sessions last at most eight hours. Automatic token refresh is not implemented; users reconnect when needed.

## Optional AI reports

Set server-only OPENAI_API_KEY and AI_MODEL to credentials and a model identifier available to your project, then restart. Database-backed sign-in must also work. Open a public profile and choose Generate report. Reports can be downloaded as text. Generation is limited to one request per minute per account. Only fresh public GitHub metrics are sent to the model; private repository data is excluded.

Live OAuth, private access and model generation have not been verified with real credentials in this workspace. Test them in the target environment before launch.

## Data limits

- Public repositories: up to 100 recently updated owned repositories, including forks. Stars are summed over that sample. The public repository total comes from GitHub's user record.
- Dashboard: additionally includes up to 100 accessible private repositories. Authenticated results never enter the shared public cache.
- Languages: primary-language counts per repository, rather than code bytes or time spent programming.
- Activity: up to 100 latest public events grouped into 30 UTC days. Push events are not commit counts. Unavailable activity is distinct from an empty result.
- Public lookups use anonymous GitHub requests and their rate limits, even for signed-in visitors. Public cache entries last five minutes and are local to each server process.
- Featured cards show snapshot dates. A failed live lookup for a featured developer can return a snapshot with a visible notice. Other failures show retryable errors.

Refresh genuine featured data and avatars with npx tsx snapshot.ts when GitHub access and quota permit.

## Validation

    npm test
    npm run build
    npx playwright install chromium --only-shell
    npm run dev

In a second terminal, run npm run test:browser. For another port, use BASE_URL=http://localhost:3100 npm run test:browser.

The browser suite expects unconfigured sign-in. It checks mobile overflow, bookmarks after reload, theme interaction, sign-in fallback, public search, filtering, comparisons and anonymous API boundaries. Its live octocat lookup requires network access and GitHub quota. Core tests cover usernames, real snapshot consistency, UTC event aggregation and PostgreSQL schema/account isolation using PGlite.

## Deploy

Use a Next.js Node.js host with PostgreSQL connectivity, such as Vercel or a Node.js server. API routes require a running backend. Install with npm ci, build with npm run build, and serve with npm start. Configure the host's port as needed.

Set variables from .env.example in the host's secret settings and apply schema.sql separately. Use HTTPS. APP_URL must exactly match the public origin, without a trailing slash. Update the GitHub App callback to https://your-domain/api/callback. Use separate credentials, databases and session keys for separate environments; instances of the same environment share the database and session key.

Allow outbound connections to GitHub and, for reports, OpenAI. Allow sufficient execution time for API calls and generation. Verify credentialed flows, account isolation, anonymous endpoint access, origin rejection for writes and session expiry after deployment. Add platform request limits and monitoring before high-traffic operation. The included tests do not replace live integration checks.

## Structure

- app/Client.tsx: navigation, search, account state and bookmarks.
- app/ui.tsx: cards, charts, filters and reports.
- app/api/[...path]/route.ts: public and authenticated endpoints.
- lib/github.ts: GitHub requests and public-only caching.
- lib/model.ts: analytics and username validation.
- lib/auth.ts: authorization, sessions and encrypted token storage.
- schema.sql: accounts, sessions and saved developers.
- tests/: core/PostgreSQL checks and browser checks.

## Browsing improvements

The featured collection supports name/bio search, language filters, sorting and loading more profiles. Recent searches stay in the current browser and can be cleared. Repository lists support name/description search, language filters, sorting and incremental loading. Corrupt or blocked preference storage no longer prevents the interface from initializing.

Run npm run test:usability against a running app (BASE_URL can select a different origin). This suite uses real snapshot fixtures and mocked profile/session responses to check these interactions without live GitHub quota. npm run test:browser retains the live public lookup check.

## Workspace and analytics

The interface now includes a desktop sidebar, persistent grid/list views, quick language presets and a two-profile comparison tray. Open quick search with Ctrl+K or Command+K. Appearance settings support light, dark and system modes with blue, violet and emerald accents. Browser preferences stay local.

Profiles have Overview, Repositories, Activity and AI report tabs. Activity supports 7-, 14- and 30-day windows, event-type selection and a daily data table. Windows end at the date returned by GitHub or the displayed snapshot date. Repository filters include language, star threshold, sorting and, on an authenticated dashboard, visibility.

Use the share controls to copy profile/comparison links. Public-profile exports include only sampled public repositories, recomputed public star totals and public events, even when initiated from the personal dashboard. Saved-developer lists can be searched and exported separately.

The comparison page shows public metrics and sample dates before independently browsable profiles. It does not score developer skill. AI reports remain unavailable without configured credentials.

Run npm run test:experience against a running server for the workspace, modal, preference, comparison, export, activity and responsive-layout checks. These browser checks use genuine snapshot fixtures and mocked API responses. Core analytics tests also verify that private repository data is excluded from public exports.
