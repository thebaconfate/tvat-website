# Deployment

Pushing to `main` deploys to production. The **Build** workflow
(`.github/workflows/build.yml`) type-checks and builds every pull request and every push to
`main`. After a successful build of `main`, **Deploy to railway** (`deploy.yml`) runs
`railway up`, and Railway builds the `Dockerfile` and deploys it.

## Database migrations

The site's Railway service has `pnpm db:migrate` as its **pre-deploy command** (Settings →
Deploy). Railway runs it in the new image before that version goes live, with the same
variables as the site; if it fails, the deploy stops and the running version stays up. The
image contains `migrations/` and `scripts/migrate.ts` for this (see the `Dockerfile`), and
starts the server with `CMD`, which the pre-deploy command replaces.

How migrations work: [database.md](database.md).

## Scheduled activity sync

Two schedulers sync the activities from the BSK ([activities.md](activities.md)) by calling
the site's sync endpoint. They overlap on purpose: GitHub's schedule is best effort, so when
it skips or delays a run, the cron-job.org job still syncs, and the other way around. A sync
that finds nothing new changes nothing, so running it twice is harmless.

- **cron-job.org:** a job that sends `POST https://www.tvat.be/api/activities/sync` with the
  header `x-sync-token: <SYNC_TOKEN>`, on the schedule set in the job. It doesn't retry
  within a run, so turn on its failure notifications to hear about failed runs.
- **GitHub Actions:** the **Sync activities** workflow
  (`.github/workflows/sync-activities.yml`) does the same with `curl` every hour. It can also
  be run by hand from the Actions tab, or with `gh workflow run sync-activities.yml`. A
  failed run shows up in the Actions tab, and GitHub emails about it. GitHub only runs
  scheduled workflows from the default branch, can start them late or drop them when it's
  busy, and disables them in a public repo after 60 days without commits (it emails a
  warning first; re-enable it from the Actions tab).

Both need `SYNC_TOKEN`, the same value in three places:

- on the site's Railway service, as a variable
- in the repo, as an Actions secret: `gh secret set SYNC_TOKEN`
- in the cron-job.org job, as the `x-sync-token` header

Make it a long random value (`openssl rand -hex 32`). When you change it, change it in all
three places. The first request to a sleeping (serverless) site may get a 502 while it wakes
up, Railway says; the workflow's `curl` retries for that, and the next run of either
scheduler catches up after a failed one.
