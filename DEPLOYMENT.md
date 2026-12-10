# Portfolio and product deployment

## Portfolio

Import this repository into Vercel with the Next.js preset. Run the lockfile install and `pnpm build` from the repository root. Keep `www.akxost.com` as the canonical production host and redirect `akxost.com` to it. Configure `RESEND_API_KEY` and `CONTACT_EMAIL` when the live contact form should send email.

Work links to verified live project sites using `src/lib/data/work-live-sites.ts`. Verify the destination serves the intended project before adding it. Projects without a live site can use the built-in Open Circuit demo, a loopback demo during local review, or a hosted sample. For hosted samples, set `WORK_DEMO_URLS` before building. Use a JSON object whose keys match Work project slugs and whose values are the HTTPS URLs of first-party sample routes.

```json
{
  "cohortlab": "https://cohortlab.akxost.com/"
}
```

Add a URL after its sample route is confirmed live and safe for the public. The portfolio accepts HTTPS subdomains of `akxost.com`. The sample site's frame policy must include `https://www.akxost.com` as an allowed ancestor. For a third-party custom domain, link to the public product page from Work. Keep sample and live account routes separate.

## Hosting by project

| Project | Deployable surface | Runtime and search notes |
| --- | --- | --- |
| Open Circuit | Portfolio Next.js route `/demos/hackathon` | Fictional New Delhi event. Registrations, results, and the moderated wall persist in the visitor's browser. Use the Work entry and sample route for public indexing. A real event needs organizer authentication, shared storage, and email delivery. |
| Eight Snowflake Buildathon games | Import each game directory into a separate Next.js project. Use its local package lock. | Games play with sample telemetry when no Snowflake credentials are configured. Shared analytics need restricted server-side credentials. Each game has a dedicated root canonical, social preview, and sitemap. |
| Chrono Explorers | Next.js web game. Keep `mobile/` as a separate Expo build. | Record progress locally. Public launch and play pages have their own metadata. The parent dashboard is excluded from indexing. |
| Big Buck | Next.js property site and browser-local Broker Desk. | Set `SITE_URL` to the real public origin. The root is indexable. Synthetic property detail pages and broker workspace are excluded from indexing. |
| CohortLab | Astro preset with output `dist/`. | The browser processes user CSVs. The public page has a canonical, sitemap, and share image. |
| API Contract Desk, Reconcile Desk | Static sites. Use each folder as the Vercel root with the Other preset. | Comparison runs entirely in the browser. Use the canonical configured in each folder or update its HTML, robots, and sitemap to the domain you attach. |
| Roamline, Patchbay | Next.js public site and safe sample routes. | Studio and account routes need their own privacy boundaries. Keep real user routes outside the sitemap. |
| Tool Selector, Catalog Cleaner | Next.js sites with public landing pages and authenticated workspaces. | Configure documented database, authentication, and storage variables before enabling hosted accounts. Set `SITE_URL` for the production canonical and verify tenant isolation before accepting customer data. |
| Carpool PG2 | Vercel Next.js site with the sample at `/demo`. | Live rides require the documented Postgres, sign-in, and resident approval setup. Work links to the existing hosted site. |
| Budget 2025 | Vercel Next.js project. Public entry is `/landing`. | Set the production site URL and configure private MongoDB, Auth.js, and any mail providers you enable. The public page is the only sitemap entry. Cron requests need `CRON_SECRET`. |
| ZenIMF | Vercel Next.js project. | Use the project’s canonical production origin and verify the locked production build before release. |
| Link Awesome | Next.js project with browser-local editing. | Configure its production URL for indexable canonical and social metadata. |
| Vastutva | Expo web export for the sample plus separate native builds. | Configure the public origin and serve the cross-origin isolation headers required by its storage runtime. The compass sample can also open in its own tab. |
| RakshaAI / Open Router | Deploy the built React static site and sample. Host the FastAPI service separately if enabled. | The sample guides visitors through fictional cases. Production API, database, voice, and authenticated workflows require separate staging checks. |
| EmployeeGenAI Attendance | Publish only the verified static `Attendance/demo` subtree for portfolio review. | The demo uses fictional records and simulated checks. The original attendance service and private face-profile data require separate deployment and access controls. |
| God of Photon, Akxost OS, Routine Forge | Hosted documentation or sample landing. The developer, desktop, and Swift workflows run on a compatible machine. | Keep private execution state, credentials, and native integrations outside the public preview. |
| Invoice Generator, Interview Dojo | Public overview or a disposable sample. | Full applications with local SQLite need persistent storage. A volatile Vercel function filesystem cannot hold the user database. |
| Shiftfair, Barwise, Pressroom, DiffGuard, AI Friendliness Benchmark, Tokenmax | Deploy the public static landing folder from each repository. | Keep local planner, report, collector, CLI, and real data processing behind their intended runtime boundaries. |
| Comqui | Keep the sample reservation service on a loopback Node process for review. | A hosted reservation service needs a durable shared database and service authentication before taking real orders. |
| Verve, Flair, Relume, Voxa | Deploy each app's own web project and build Expo separately. | Configure the canonical for each real subdomain. Use the app's web sign-in and database variables only where the public product enables those flows. |

## Before pointing DNS

- Run a frozen dependency install and the production build in a clean checkout. Check the locked dependencies against current security advisories and patch impacted releases.
- Verify the production URL, redirects, page title, description, canonical, Open Graph and Twitter assets, robots directives, and sitemap. Use one canonical URL per public page and keep private routes out of the sitemap.
- Set the custom domain in Vercel, apply the DNS record Vercel assigns, and wait for HTTPS issuance. Load the production URL directly and from Work before enabling its embed.
- Exercise public flows with sample data at desktop and phone sizes. Validate private workflows independently using disposable credentials and fixtures.
- Verify the public site or domain property in Search Console after DNS goes live, then submit its production sitemap. Search indexing depends on the deployed crawlable site.

Full native packages require the local iOS and Android toolchains and signing. No cloud build is required for the local Expo JavaScript exports.
