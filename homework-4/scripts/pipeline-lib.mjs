// Logic of the agent pipeline. The CLI in run-pipeline.mjs calls these functions.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Run order. Each name matches a file agents/<name>.agent.md.
export const SEQUENCE = ['bug-researcher', 'research-verifier', 'bug-planner', 'bug-fixer'];
export const PARALLEL = ['security-verifier', 'unit-test-generator'];
export const ALL_AGENTS = [...SEQUENCE, ...PARALLEL];

// ---------- frontmatter ----------

// Split a list on commas that are not inside parentheses.
export function splitList(value) {
  const items = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(current.trim());
  return items.filter(Boolean);
}

export function parseAgentFile(text, file = 'agent file') {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: frontmatter block is missing`);
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
  for (const key of ['name', 'model', 'effort']) {
    if (!meta[key]) throw new Error(`${file}: frontmatter key "${key}" is missing`);
  }
  return {
    name: meta.name,
    description: meta.description || '',
    model: meta.model,
    effort: meta.effort,
    tools: splitList(meta.tools || ''),
    skills: splitList(meta.skills || ''),
    writes: splitList(meta.writes || ''),
    body: match[2].trim(),
  };
}

// Load and validate every agent before any agent starts.
export function loadAgents(root) {
  const agents = {};
  for (const name of ALL_AGENTS) {
    const file = path.join(root, 'agents', `${name}.agent.md`);
    if (!fs.existsSync(file)) throw new Error(`agent file not found: agents/${name}.agent.md`);
    const agent = parseAgentFile(fs.readFileSync(file, 'utf8'), `agents/${name}.agent.md`);
    for (const skill of agent.skills) {
      if (!fs.existsSync(path.join(root, skill))) {
        throw new Error(`agents/${name}.agent.md: skill file not found: ${skill}`);
      }
    }
    agents[name] = agent;
  }
  return agents;
}

// ---------- bug folders ----------

export function normalizeBugId(id) {
  return /^\d+$/.test(id) ? id.padStart(3, '0') : id;
}

export function listBugIds(root) {
  const dir = path.join(root, 'context', 'bugs');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

// Return the bug ids to run. Throw before any agent starts if an id has no folder.
export function selectBugs(root, requested) {
  const available = listBugIds(root);
  if (requested.length === 0) {
    if (available.length === 0) throw new Error('no bug folders found in context/bugs/');
    return available;
  }
  return requested.map((raw) => {
    const id = normalizeBugId(raw);
    if (!available.includes(id)) {
      throw new Error(`unknown bug id "${raw}": folder context/bugs/${id} does not exist`);
    }
    return id;
  });
}

// ---------- agent command ----------

export function fill(text, bugDir) {
  return text.replaceAll('{bug}', bugDir);
}

function baseToolName(rule) {
  return rule.replace(/\(.*\)$/, '');
}

export function buildPrompt(agent, bugDir) {
  return [
    `Bug folder: ${bugDir}`,
    'Application root: the current directory.',
    `Do the work that your instructions describe for ${agent.name}.`,
  ].join('\n');
}

// Build the argument list for the Claude CLI. The prompt goes in through stdin.
export function buildClaudeArgs(agent, bugDir, root) {
  const skillText = agent.skills
    .map((skill) => `\n\n# Skill file: ${skill}\n\n${fs.readFileSync(path.join(root, skill), 'utf8')}`)
    .join('');
  const tools = agent.tools.map((rule) => fill(rule, bugDir));
  const baseTools = [...new Set(tools.map(baseToolName))];
  // Edit rules cover all file-editing tools, so the Write tool must exist too.
  if (baseTools.includes('Edit') && !baseTools.includes('Write')) baseTools.push('Write');
  return [
    '-p',
    '--model', agent.model,
    '--effort', agent.effort,
    '--append-system-prompt', `${fill(agent.body, bugDir)}${skillText}`,
    '--permission-mode', 'dontAsk',
    '--no-session-persistence',
    '--tools', baseTools.join(','),
    '--allowedTools', tools.join(','),
  ];
}

// Default agent runner: start the Claude CLI. Tests give another runner.
export function claudeRunner({ command = 'claude', prefixArgs = [], root }) {
  return function run(agent, bugDir) {
    return new Promise((resolve) => {
      const args = [...prefixArgs, ...buildClaudeArgs(agent, bugDir, root)];
      const child = spawn(command, args, {
        cwd: root,
        env: { ...process.env, PIPELINE_AGENT_NAME: agent.name, PIPELINE_BUG_DIR: bugDir },
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      let output = '';
      child.stdout.on('data', (chunk) => (output += chunk));
      child.stderr.on('data', (chunk) => (output += chunk));
      child.on('error', (error) => resolve({ code: 127, output: String(error) }));
      child.on('close', (code) => resolve({ code, output }));
      child.stdin.end(buildPrompt(agent, bugDir));
    });
  };
}

// ---------- result lines ----------

export function readResult(file) {
  if (!fs.existsSync(file)) return { found: false };
  const text = fs.readFileSync(file, 'utf8');
  const match = text.match(/^\s*(?:\*\*)?Result:?(?:\*\*)?:?\s*(PASS|FAIL)\b/m);
  return { found: true, result: match ? match[1] : null };
}

// Each gate returns null when the step passed, or a reason string when it failed.
export const GATES = {
  'bug-researcher': (dir) =>
    fs.existsSync(path.join(dir, 'research', 'codebase-research.md')) ? null : 'research/codebase-research.md was not written',
  'research-verifier': (dir) => {
    const r = readResult(path.join(dir, 'research', 'verified-research.md'));
    if (!r.found) return 'research/verified-research.md was not written';
    return r.result === 'PASS' ? null : `verification result is ${r.result ?? 'missing'}`;
  },
  'bug-planner': (dir) =>
    fs.existsSync(path.join(dir, 'implementation-plan.md')) ? null : 'implementation-plan.md was not written',
  'bug-fixer': (dir) => {
    const r = readResult(path.join(dir, 'fix-summary.md'));
    if (!r.found) return 'fix-summary.md was not written';
    return r.result === 'PASS' ? null : `fix status is ${r.result ?? 'missing'}`;
  },
  'security-verifier': (dir) =>
    fs.existsSync(path.join(dir, 'security-report.md')) ? null : 'security-report.md was not written',
  'unit-test-generator': (dir) =>
    fs.existsSync(path.join(dir, 'test-report.md')) ? null : 'test-report.md was not written',
};

// ---------- git status guard ----------

// Map of changed-or-untracked file path -> content hash, relative to the app root.
export function snapshot(root) {
  const out = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.'],
    { cwd: root, encoding: 'utf8' },
  );
  const map = new Map();
  for (const rel of out.split('\0').filter(Boolean)) {
    const file = path.join(root, rel);
    map.set(rel, fs.existsSync(file) ? createHash('sha1').update(fs.readFileSync(file)).digest('hex') : 'deleted');
  }
  return map;
}

export function changedPaths(before, after) {
  const paths = new Set([...before.keys(), ...after.keys()]);
  return [...paths].filter((p) => before.get(p) !== after.get(p)).sort();
}

export function isAllowed(rel, allowed) {
  return allowed.some((rule) => (rule.endsWith('/') ? rel.startsWith(rule) : rel === rule));
}

// Return the changed paths that no allowed rule covers.
export function violations(before, after, allowed) {
  return changedPaths(before, after).filter((p) => !isAllowed(p, allowed) && !p.startsWith('logs/'));
}

// ---------- pipeline ----------

// Run the agents of one bug. Return { ok, failedStep, reason }.
export async function runBug(bugId, { agents, run, root, log }) {
  const bugDir = `context/bugs/${bugId}`;
  const absBugDir = path.join(root, bugDir);

  async function step(group) {
    const before = snapshot(root);
    for (const agent of group) {
      log(`[bug ${bugId}] ${agent.name} model=${agent.model} effort=${agent.effort} START`);
    }
    const results = await Promise.all(
      group.map(async (agent) => {
        const { code, output } = await run(agent, bugDir);
        return { agent, code, output };
      }),
    );
    const after = snapshot(root);
    const allowed = group.flatMap((agent) => agent.writes.map((w) => fill(w, bugDir)));
    const bad = violations(before, after, allowed);
    let failure = null;
    for (const { agent, code, output } of results) {
      let reason = null;
      if (code !== 0) reason = `agent exited with code ${code}`;
      else reason = GATES[agent.name](absBugDir);
      if (!reason && bad.length > 0) reason = `write outside allowed paths: ${bad.join(', ')}`;
      log(`[bug ${bugId}] ${agent.name} model=${agent.model} effort=${agent.effort} ${reason ? `FAIL (${reason})` : 'PASS'}`);
      log.detail?.(`${bugId}/${agent.name}`, output);
      if (reason && !failure) failure = { failedStep: agent.name, reason };
    }
    return failure;
  }

  for (const name of SEQUENCE) {
    const failure = await step([agents[name]]);
    if (failure) return { ok: false, ...failure };
  }
  const failure = await step(PARALLEL.map((name) => agents[name]));
  if (failure) return { ok: false, ...failure };
  return { ok: true };
}

// Run the selected bugs one after another. Stop after the first failed bug.
export async function runPipeline({ root, requested = [], run, log = () => {} }) {
  const agents = loadAgents(root);
  const bugs = selectBugs(root, requested);
  const outcomes = [];
  for (const bugId of bugs) {
    const outcome = await runBug(bugId, { agents, run, root, log });
    outcomes.push({ bugId, ...outcome });
    if (!outcome.ok) {
      const skipped = bugs.slice(bugs.indexOf(bugId) + 1);
      if (skipped.length) log(`pipeline stopped after bug ${bugId}. Skipped: ${skipped.join(', ')}`);
      break;
    }
  }
  const ok = outcomes.length === bugs.length && outcomes.every((o) => o.ok);
  return { ok, bugs, outcomes };
}
