import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  claudeRunner, loadAgents, parseAgentFile, runPipeline, selectBugs, splitList, violations,
} from '../scripts/pipeline-lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const fakeAgent = path.join(here, 'fixtures', 'fake-agent.mjs');

// Build a temporary app root that holds the real agents and skills and two bug folders.
function makeRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pipeline-test-'));
  fs.cpSync(path.join(appRoot, 'agents'), path.join(root, 'agents'), { recursive: true });
  fs.cpSync(path.join(appRoot, 'skills'), path.join(root, 'skills'), { recursive: true });
  for (const id of ['001', '002']) {
    fs.mkdirSync(path.join(root, 'context', 'bugs', id), { recursive: true });
    fs.writeFileSync(path.join(root, 'context', 'bugs', id, 'bug-context.md'), '# ticket\n');
  }
  fs.mkdirSync(path.join(root, 'src'));
  fs.writeFileSync(path.join(root, 'src', 'orders.js'), '// app\n');
  execFileSync('git', ['init', '-q'], { cwd: root });
  return root;
}

async function runWith(scenario, requested = []) {
  const root = makeRoot();
  const eventsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pipeline-events-'));
  const eventsFile = path.join(eventsDir, 'events.txt');
  fs.writeFileSync(eventsFile, '');
  const saved = { ...process.env };
  Object.assign(process.env, { FAKE_SCENARIO: scenario, FAKE_EVENTS: eventsFile });
  const lines = [];
  try {
    const result = await runPipeline({
      root,
      requested,
      run: claudeRunner({ command: process.execPath, prefixArgs: [fakeAgent], root }),
      log: (line) => lines.push(line),
    });
    const events = fs.readFileSync(eventsFile, 'utf8').trim().split('\n').filter(Boolean);
    return { result, events, lines, root };
  } finally {
    process.env = saved;
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(eventsDir, { recursive: true, force: true });
  }
}

test('splitList keeps commas inside parentheses', () => {
  assert.deepEqual(splitList('Read, Write(a,b), Bash(npm test)'), ['Read', 'Write(a,b)', 'Bash(npm test)']);
});

test('parseAgentFile reads the frontmatter keys', () => {
  const agent = parseAgentFile('---\nname: x\nmodel: m1\neffort: low\nskills: a.md, b.md\n---\nBody text');
  assert.equal(agent.model, 'm1');
  assert.deepEqual(agent.skills, ['a.md', 'b.md']);
  assert.equal(agent.body, 'Body text');
});

test('parseAgentFile rejects a file without a model', () => {
  assert.throws(() => parseAgentFile('---\nname: x\neffort: low\n---\nBody', 'x.agent.md'), /"model" is missing/);
});

test('real agent files declare name, model and effort', () => {
  const agents = loadAgents(appRoot);
  assert.equal(Object.keys(agents).length, 6);
  for (const agent of Object.values(agents)) {
    assert.ok(agent.name && agent.model && agent.effort);
  }
});

test('selectBugs rejects an unknown id', () => {
  const root = makeRoot();
  try {
    assert.throws(() => selectBugs(root, ['999']), /unknown bug id "999"/);
    assert.deepEqual(selectBugs(root, ['2']), ['002']);
    assert.deepEqual(selectBugs(root, []), ['001', '002']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('violations lists only writes outside the allowed paths', () => {
  const before = new Map([['src/a.js', '1'], ['tests/t.js', '1']]);
  const after = new Map([['src/a.js', '2'], ['tests/t.js', '1'], ['report.md', '1']]);
  assert.deepEqual(violations(before, after, ['report.md']), ['src/a.js']);
});

test('a full run goes through all agents in order and passes', async () => {
  const { result, events } = await runWith('ok', ['001']);
  assert.equal(result.ok, true);
  const starts = events.filter((e) => e.startsWith('START')).map((e) => e.split(' ')[2]);
  assert.deepEqual(starts.slice(0, 4), ['bug-researcher', 'research-verifier', 'bug-planner', 'bug-fixer']);
  assert.deepEqual(new Set(starts.slice(4)), new Set(['security-verifier', 'unit-test-generator']));
});

test('security and test agents run at the same time', async () => {
  const { events } = await runWith('ok', ['001']);
  const firstEnd = events.findIndex((e, i) => i >= 8 && e.startsWith('END'));
  const startsBeforeFirstEnd = events.slice(0, firstEnd).filter((e) => /START 001 (security|unit)/.test(e));
  assert.equal(startsBeforeFirstEnd.length, 2);
});

test('bugs run one after another in id order', async () => {
  const { result, events } = await runWith('ok');
  assert.equal(result.ok, true);
  const bugOrder = events.filter((e) => e.startsWith('START')).map((e) => e.split(' ')[1]);
  assert.deepEqual(bugOrder, ['001', '001', '001', '001', '001', '001', '002', '002', '002', '002', '002', '002']);
});

test('a FAIL from the verifier stops the bug before the planner', async () => {
  const { result, events } = await runWith('verifier-fail', ['001']);
  assert.equal(result.ok, false);
  assert.equal(result.outcomes[0].failedStep, 'research-verifier');
  assert.ok(!events.some((e) => e.includes('bug-planner')));
});

test('a FAIL from the fixer stops security and test agents', async () => {
  const { result, events } = await runWith('fixer-fail', ['001']);
  assert.equal(result.ok, false);
  assert.ok(!events.some((e) => e.includes('security-verifier') || e.includes('unit-test-generator')));
});

test('a failed bug stops the run and skips later bugs', async () => {
  const { result, events } = await runWith('verifier-fail');
  assert.equal(result.ok, false);
  assert.equal(result.outcomes.length, 1);
  assert.ok(!events.some((e) => e.includes(' 002 ')));
});

test('a non-zero agent exit code fails the step', async () => {
  const { result } = await runWith('agent-crash', ['001']);
  assert.equal(result.outcomes[0].failedStep, 'bug-researcher');
  assert.match(result.outcomes[0].reason, /code 3/);
});

test('the git guard fails a step that writes outside its allowed paths', async () => {
  const { result, lines } = await runWith('security-edits-src', ['001']);
  assert.equal(result.ok, false);
  assert.equal(result.outcomes[0].failedStep, 'security-verifier');
  assert.ok(lines.some((l) => l.includes('write outside allowed paths: src/changed.js')));
});
