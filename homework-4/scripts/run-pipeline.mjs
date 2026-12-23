#!/usr/bin/env node
// One command that runs the whole agent pipeline.
// Usage: npm run pipeline [-- <bug id>...] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_AGENTS, buildClaudeArgs, claudeRunner, loadAgents, runPipeline, selectBugs } from './pipeline-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const requested = args.filter((arg) => !arg.startsWith('--'));

function fail(message) {
  console.error(`pipeline error: ${message}`);
  process.exit(2);
}

let agents;
let bugs;
try {
  agents = loadAgents(root);
  bugs = selectBugs(root, requested);
} catch (error) {
  fail(error.message);
}

if (dryRun) {
  console.log(`Bugs: ${bugs.join(', ')}`);
  for (const name of ALL_AGENTS) {
    const agent = agents[name];
    const skills = agent.skills.length ? agent.skills.join(', ') : 'none';
    console.log(`- ${agent.name}: model=${agent.model} effort=${agent.effort} skills=${skills}`);
    console.log(`    tools=${agent.tools.join(' | ')}`);
    console.log(`    writes=${agent.writes.join(' | ')}`);
  }
  console.log(`Example command: claude ${buildClaudeArgs(agents['research-verifier'], `context/bugs/${bugs[0]}`, root).slice(0, 6).join(' ')} ...`);
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
const logFile = path.join(root, 'logs', `pipeline-${stamp}.log`);
const log = (line) => {
  console.log(line);
  fs.appendFileSync(logFile, `${line}\n`);
};
log.detail = (label, output) => {
  fs.appendFileSync(logFile, `\n----- ${label} output -----\n${output}\n-----\n\n`);
};

log(`Pipeline start. Bugs: ${bugs.join(', ')}`);
const result = await runPipeline({
  root,
  requested: bugs,
  run: claudeRunner({ command: process.env.PIPELINE_CLAUDE_CMD || 'claude', root }),
  log,
});
for (const outcome of result.outcomes) {
  log(`Bug ${outcome.bugId}: ${outcome.ok ? 'COMPLETE' : `FAILED at ${outcome.failedStep} (${outcome.reason})`}`);
}
log(result.ok ? 'Pipeline result: PASS' : 'Pipeline result: FAIL');
log(`Run log: ${path.relative(root, logFile)}`);
process.exit(result.ok ? 0 : 1);
