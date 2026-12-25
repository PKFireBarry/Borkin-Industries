# Preview demo

A copy of the real app where every outside service is swapped for a fake at
build time (see `next.config.ts`): sign-in, database, file storage, payments,
email and analytics. All data is made up and lives in the visitor's own cookies.

It is built only on the `claude/preview` branch preview (or locally with
`DEMO_MODE=1`), never when `VERCEL_ENV` is `production` or the branch is `main`.

Checks: `node demo/safety.test.mjs`.

## Testing with it

The Demo button also skips time (start a visit now, or jump ahead a day or two
and run the daily payment job) and lists the emails each step would have sent.
