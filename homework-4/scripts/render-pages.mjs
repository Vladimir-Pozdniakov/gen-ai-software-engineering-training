// Render real run output as four HTML pages for screenshots. Usage: node scripts/render-pages.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs', 'pages');
fs.mkdirSync(out, { recursive: true });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const sh = (cmd) => {
  try {
    return execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    return `${error.stdout || ''}${error.stderr || ''}`;
  }
};
const bugs = fs.readdirSync(path.join(root, 'context', 'bugs')).sort();

function page(file, title, sections) {
  const body = sections
    .map(({ heading, text, kind }) => `<h2>${esc(heading)}</h2><pre class="${kind || ''}">${esc(text)}</pre>`)
    .join('\n');
  fs.writeFileSync(
    path.join(out, file),
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:14px/1.45 ui-monospace,Menlo,monospace;background:#0f1419;color:#e6e6e6;margin:0;padding:24px;max-width:1100px}
h1{font-size:20px;color:#7fd1ae}h2{font-size:15px;color:#e5c07b;margin:22px 0 6px}
pre{background:#1a2029;border:1px solid #2c3644;border-radius:6px;padding:12px;white-space:pre-wrap;word-break:break-word;margin:0}
</style></head><body><h1>${esc(title)}</h1>${body}</body></html>`,
  );
}

// 1. Pipeline run: status lines of the real run log.
const runLog = read('docs/pipeline-run.txt');
const status = runLog.split('\n').filter((l) => /^\[bug |^Bug |^Pipeline|^Run log/.test(l)).join('\n');
page('1-pipeline-run.html', 'Pipeline run: npm run pipeline', [{ heading: 'Status lines from the real run', text: status }]);

// 2. Fixes: diff from the before tag to the fixed source.
page('2-fixes.html', 'Fixes applied by the Bug Fixer', [
  { heading: 'git diff homework-4-before -- src', text: sh('git diff homework-4-before -- src') },
  ...bugs.map((b) => ({ heading: `context/bugs/${b}/fix-summary.md (Overall Status)`, text: read(`context/bugs/${b}/fix-summary.md`).split('## Overall Status')[1]?.split('## Manual')[0] ?? '' })),
]);

// 3. Security reports.
page('3-security-report.html', 'Security Verifier reports', bugs.map((b) => ({ heading: `context/bugs/${b}/security-report.md`, text: read(`context/bugs/${b}/security-report.md`) })));

// 4. Unit tests: real npm test summary and test reports.
const tests = sh('npm test 2>&1');
const summary = tests.split('\n').filter((l) => /^(ok|not ok) |^# (tests|pass|fail)/.test(l)).join('\n');
page('4-unit-tests.html', 'Unit tests: npm test', [
  { heading: 'npm test (summary lines)', text: summary },
  ...bugs.map((b) => ({ heading: `context/bugs/${b}/test-report.md`, text: read(`context/bugs/${b}/test-report.md`) })),
]);
console.log(`wrote ${fs.readdirSync(out).length} pages to docs/pages`);
