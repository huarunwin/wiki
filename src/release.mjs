import { appendFile, readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import metadata from '../project.json' with { type: 'json' };

export const { project, adapter } = metadata;
export const valid = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
assert.ok(['apps','feed','jichang','wiki'].includes(project) && valid(adapter));
const repo = 'huarunwin/' + project;
const site = 'https://huarunwin.github.io/' + project + '/';

export function published(receipt, snapshot, renderer) {
  return valid(snapshot) && valid(renderer) && receipt?.schema === 1 && receipt.source === repo &&
    receipt.snapshotSha === snapshot && receipt.rendererSha === renderer && receipt.adapterSha === adapter &&
    valid(receipt.rootSha) && /^[a-f0-9]{64}$/.test(receipt.content) &&
    Number.isSafeInteger(receipt.pages) && receipt.pages > 1 && receipt.missingImageReferences === 0;
}

async function live() {
  const response = await fetch(site + 'mirror-version.json?check=' + Date.now(), {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  return response.json();
}
async function snapshotHead() {
  const response = await fetch('https://api.github.com/repos/' + repo + '/git/ref/heads/codex/' + project + '-snapshot',
    { headers: { authorization: 'Bearer ' + process.env.GH_TOKEN, accept: 'application/vnd.github+json',
        'user-agent': 'huarunwin-reader' }, redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (response.status === 404) return null;
  assert.ok(response.ok, 'Snapshot lookup failed ' + response.status);
  const result = await response.json();
  assert.equal(result.ref, 'refs/heads/codex/' + project + '-snapshot');
  assert.ok(valid(result.object.sha));
  return result.object.sha;
}

export async function checkBundle(directory, snapshot, renderer) {
  const record = JSON.parse(await readFile(path.join(directory, 'mirror-version.json'), 'utf8'));
  assert.ok(published(record, snapshot, renderer), 'Unverified section marker');
  const index = await readFile(path.join(directory, 'index.html'), 'utf8');
  assert.ok(index.includes('</html>') && index.includes('huarunwin.github.io/' + project + '/_pages/reader.js') &&
    !index.includes('href="javascript:'), 'Invalid section index');
  for (const file of ['_pages/reader.js', '_pages/detail.js']) assert.ok((await readFile(path.join(directory,file))).length > 0);
  return record;
}
async function cli(mode) {
  const renderer = process.env.GITHUB_SHA, snapshot = process.env.SNAPSHOT;
  assert.ok(process.env.GITHUB_REPOSITORY === repo && process.env.GITHUB_REF === 'refs/heads/main' && valid(renderer));
  if (mode === 'plan') {
    const head = await snapshotHead();
    let current = null;
    if (head) current = await live().catch(() => null);
    const changed = Boolean(head && !published(current, head, renderer));
    console.log(head ? 'Checked approved data revision ' + head : 'Waiting for the first confirmed data branch');
    if (!head && process.env.GITHUB_EVENT_NAME !== 'push') throw Error('Missing data branch');
    return appendFile(process.env.GITHUB_OUTPUT, 'changed=' + changed + '\nsnapshot=' + (head ?? '') + '\nadapter=' + adapter + '\n');
  }
  assert.ok(valid(snapshot));
  if (mode === 'verify') {
    assert.equal(await snapshotHead(), snapshot, 'Superseded public snapshot');
    console.log(await checkBundle('dist', snapshot, renderer));
    return;
  }
  assert.equal(mode, 'live');
  for (let n = 0; n < 16; n++) {
    const receipt = await live().catch(() => null);
    if (published(receipt, snapshot, renderer)) {
      const index = await fetch(site + '?check=' + Date.now(), { redirect: 'error', signal: AbortSignal.timeout(12000) });
      if (index.ok && (await index.text()).includes('huarunwin.github.io/' + project + '/_pages/reader.js')) {
        console.log('Verified', receipt.source, receipt.pages, 'pages', snapshot, renderer);
        return;
      }
    }
    if (n < 15) await delay(6000);
  }
  throw Error('Project release could not be confirmed');
}
if (import.meta.filename === path.resolve(process.argv[1] || '')) await cli(process.argv[2]);
