# How to run

## Requirements

- Node.js 22 or later
- Git
- The `claude` CLI, signed in. You need it only for the pipeline run.

The app has no npm dependencies. You do not run `npm install`.

## Run the tests

```bash
cd homework-4
npm test
```

In the fixed state all tests pass.

## Run the app

The API reads the key from the environment. Set `ORDERS_API_KEY` first.

```bash
cd homework-4
ORDERS_API_KEY=my-test-key PORT=3000 npm start
```

Send a request from a second terminal:

```bash
curl -H "x-api-key: my-test-key" "http://localhost:3000/orders?page=1&pageSize=2"
curl -H "x-api-key: my-test-key" http://localhost:3000/orders/2
curl -H "x-api-key: my-test-key" -d '{"name":"report.json"}' http://localhost:3000/export
```

## Run the pipeline

Always start from the before state. See "Restore the before state" below.

1. Show the plan of the run. This starts no agent:

   ```bash
   npm run pipeline -- --dry-run
   ```

2. Run all bugs:

   ```bash
   npm run pipeline
   ```

3. Run one bug:

   ```bash
   npm run pipeline -- 002
   ```

The runner prints one line for the start and one line for the end of each agent.
It writes a full log in `logs/`.
The exit code is 0 only if every selected bug completes.

A full run makes about 24 model calls. It takes several minutes.

## Read the results

Each bug folder `context/bugs/00N/` holds the artifacts of the run:

- `research/codebase-research.md`
- `research/verified-research.md`
- `implementation-plan.md`
- `fix-summary.md`
- `security-report.md`
- `test-report.md`

## Restore the before state

Use this to run the pipeline again.

```bash
git checkout homework-4-before -- homework-4/src
git clean -fd homework-4/context homework-4/tests/bug-001.test.js homework-4/tests/bug-002.test.js homework-4/tests/bug-003.test.js homework-4/tests/bug-004.test.js
rm -rf homework-4/logs homework-4/exports
```

Then run `npm test` in `homework-4/`. Four tests fail. These are the seeded bugs 001 and 002.

Alternative: check out the tag `homework-4-before` in a new clone.
