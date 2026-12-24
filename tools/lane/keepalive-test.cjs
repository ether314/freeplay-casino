// Proves the Stop hook (tools/lane-keepalive.sh): it keeps a working session going, and releases one that only talks.
//   node tools/lane/keepalive-test.cjs      exits 0 when every case passes, 1 otherwise. Runs in a temporary git repo.
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const HOOK = path.resolve(__dirname, '..', 'lane-keepalive.sh');
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'keepalive-'));
spawnSync('git', ['init', '-q', repo]);
fs.mkdirSync(path.join(repo, '.claude'));
const transcript = path.join(repo, 'transcript.jsonl');
fs.writeFileSync(transcript, '{"type":"user"}\n');

const say = (text) => fs.appendFileSync(transcript, `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }] } })}\n`);
const useTool = () => fs.appendFileSync(transcript, `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't', name: 'Bash', input: {} }] } })}\n`);

function stop(active, { remote = 'true', transcriptPath = transcript } = {}) {
  const r = spawnSync('bash', [HOOK], { input: JSON.stringify({ transcript_path: transcriptPath, stop_hook_active: active }), encoding: 'utf8', env: { ...process.env, CLAUDE_CODE_REMOTE: remote, CLAUDE_PROJECT_DIR: repo } });
  if (r.status !== 0) return `exit ${r.status}: ${r.stderr}`;
  if (!r.stdout.trim()) return 'end';
  try { return JSON.parse(r.stdout).decision; } catch (e) { return `bad JSON: ${e.message}`; }
}

let failed = 0;
const check = (name, got, want) => {
  if (got !== want) failed++;
  console.log(`${got === want ? 'ok  ' : 'FAIL'} ${name}: ${got}${got === want ? '' : ` (wanted ${want})`}`);
};

say('waiting');
check('first stop of a turn', stop(false), 'block');
say('waiting');
check('one reply with no tool', stop(true), 'block');
say('waiting');
check('two replies with no tool', stop(true), 'end');

check('the next turn starts the count again', stop(false), 'block');
for (let i = 1; i <= 6; i++) { useTool(); say('done'); check(`working lane, block ${i}`, stop(true), 'block'); }
say('waiting');
check('one idle reply after work', stop(true), 'block');
useTool();
check('work resets the count', stop(true), 'block');
say('waiting');
check('count starts again after work', stop(true), 'block');
say('waiting');
check('then releases', stop(true), 'end');

say('a tool named in text: "type":"tool_use"');
stop(false);
say('"type":"tool_use"'); stop(true); say('"type":"tool_use"');
check('text that quotes a tool call is not work', stop(true), 'end');

check('no transcript keeps the old behaviour', stop(true, { transcriptPath: path.join(repo, 'none') }), 'block');
check('not a cloud session', stop(false, { remote: 'false' }), 'end');
fs.writeFileSync(path.join(repo, '.git', 'lane-manager'), '');
check('manager checkout', stop(false), 'end');
fs.rmSync(path.join(repo, '.git', 'lane-manager'));
fs.writeFileSync(path.join(repo, '.claude', 'STOP'), '');
check('off switch', stop(false), 'end');

fs.rmSync(repo, { recursive: true, force: true });
console.log(failed ? `${failed} case(s) failed` : 'all cases passed');
process.exit(failed ? 1 : 0);
