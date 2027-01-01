# Deployment

Pushing to `main` deploys to production; pushing to `test` deploys to the Railway test
environment, which runs on a copy of the production database. The **Build** workflow
(`.github/workflows/build.yml`) type-checks and builds every pull request and every push to
`main` or `test`. After a successful build of either branch, **Deploy to railway**
(`deploy.yml`) runs `railway up`, and Railway builds the `Dockerfile` and deploys it.

Which Railway environment `railway up` deploys to depends on the token: a Railway project
token belongs to one environment. The deploy job picks the GitHub environment from the
branch (`main` → `production`, `test` → `test`), and each GitHub environment holds its own
secrets:

- `RAILWAY_TOKEN`: a project token for that Railway environment (Railway: project settings →
  Tokens)
- `SERVICE_NAME`: the site's service in Railway

Set them with `gh secret set RAILWAY_TOKEN --env test` (and the same for
`SERVICE_NAME`). Neither Railway environment has a GitHub source connected to the service:
deploys only come from this workflow, so a deploy always waits for a passing build.
Deploys to one environment run one at a time. While one runs, only the newest waiting deploy
is kept: GitHub cancels older waiting ones, which is fine because the newest has their commits
too. A production deploy doesn't wait for the previous run's test sync (below).

`deploy.yml` runs on `workflow_run`, so GitHub uses the copy on `main`; `build.yml` runs from
the branch that was pushed, so `test` needs a `build.yml` that lists `test`. Bring `test` up
to date with `main` (merge or reset it) before using it.

## Branches: main and test

`test` is `main` plus whatever is being tried out. Work goes from a feature branch to `test`
and, separately, from the feature branch to `main`; `main` is merged into `test`, never the
other way around.

1. Branch from `main`. Test a migration locally first (`pnpm db:migrate`, see
   [database.md](database.md)).
2. A migration goes to `main` on its own, in a PR before the feature that needs it. It has to
   work with the code that is running anyway, so production is unaffected until the feature
   ships.
3. Pull `test`, merge the feature branch into it, and push: test deploys it.
4. Open the PR from the feature branch to `main`.

After every successful production deploy, **Deploy to railway** merges `main` into `test` and
deploys test (its `sync-test` job). When the merge leaves `test`'s files as they were, for
instance because the branch was merged into `test` before its PR reached `main`, the merge is
still pushed but test isn't deployed again. So `test` moves on by itself: pull it before merging into
it. The job merges with git itself: GitHub's merge API reported conflicts that weren't there when a
branch had been merged into `test` before `main`. When `main` and `test` really conflict, nothing is
merged or deployed; the job opens an issue that names the files, labelled `test-sync`, assigned to whoever has commits on `test` that aren't on `main` and
whoever merged into `main`, and comments on it while the conflict lasts. Merge `main` into
`test` by hand (or reset `test`) to resolve it; the next automatic merge closes the issue. This
merge is pushed with the workflow's own token, which doesn't start Build, so the job deploys
test itself. Railway's build of the `Dockerfile` runs `pnpm build`, so a merge that doesn't
build still doesn't go live. If the test deploy fails after the merge, re-run the job once the
cause is fixed: on a re-run it deploys `test` even when there is nothing new to merge or the
merge changed no files.

When `test` holds work that won't reach `main`, reset it: `git push --force origin main:test`.

Build enforces two of these rules, and a red Build blocks both the merge into `main` (it is a
required check) and the deploy:

- A PR from `test` into `main` fails.
- A push to `test` fails when `migrations/` has a file that isn't on `main`, or differs from
  `main`'s copy. So the test database only gets migrations that production already has.

## Database migrations

The site's Railway service has `pnpm db:migrate` as its **pre-deploy command** (Settings →
Deploy). Railway runs it in the new image before that version goes live, with the same
variables as the site; if it fails, the deploy stops and the running version stays up. The
image contains `migrations/` and `scripts/migrate.ts` for this (see the `Dockerfile`), and
starts the server with `CMD`, which the pre-deploy command replaces. Each Railway environment
has its own variables, so in the test environment the migrations run against the test
database. After copying production into the test database again, the next `test` deploy
reapplies any migrations that are on `test` but not yet on `main`.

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
