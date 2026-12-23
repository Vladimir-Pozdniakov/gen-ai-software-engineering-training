// Fake agent command for the runner tests. It replaces the Claude CLI.
import fs from 'node:fs';
import path from 'node:path';

const name = process.env.PIPELINE_AGENT_NAME;
const bug = process.env.PIPELINE_BUG_DIR;
const scenario = process.env.FAKE_SCENARIO || 'ok';
const eventsFile = process.env.FAKE_EVENTS;

const log = (kind) => fs.appendFileSync(eventsFile, `${kind} ${bug.slice(-3)} ${name}\n`);
const write = (rel, text) => {
  fs.mkdirSync(path.dirname(rel), { recursive: true });
  fs.writeFileSync(rel, text);
};

log('START');
if (name === 'security-verifier' || name === 'unit-test-generator') {
  await new Promise((resolve) => setTimeout(resolve, 150));
}

if (name === 'bug-researcher') write(`${bug}/research/codebase-research.md`, '# research\n');
if (name === 'research-verifier') {
  const result = scenario === 'verifier-fail' ? 'FAIL' : 'PASS';
  write(`${bug}/research/verified-research.md`, `## Verification Summary\nResult: ${result}\n`);
}
if (name === 'bug-planner') write(`${bug}/implementation-plan.md`, '# plan\n');
if (name === 'bug-fixer') {
  const result = scenario === 'fixer-fail' ? 'FAIL' : 'PASS';
  write('src/changed.js', `export const changed = '${bug}';\n`);
  write(`${bug}/fix-summary.md`, `## Overall Status\nResult: ${result}\n`);
}
if (name === 'security-verifier') {
  if (scenario === 'security-edits-src') write('src/changed.js', 'export const hacked = true;\n');
  write(`${bug}/security-report.md`, '# security\n');
}
if (name === 'unit-test-generator') {
  write(`tests/bug-${bug.slice(-3)}.test.js`, '// generated\n');
  write(`${bug}/test-report.md`, '# tests\n');
}
log('END');
process.exit(scenario === 'agent-crash' && name === 'bug-researcher' ? 3 : 0);
