import assert from 'node:assert/strict';
import { test } from 'node:test';
import { published, project, adapter } from '../src/release.mjs';
const snapshot = 'a'.repeat(40), renderer = 'b'.repeat(40);
const receipt = { schema: 1, source: 'huarunwin/' + project, rootSha: 'c'.repeat(40), content: 'a'.repeat(64),
  adapterSha: adapter, snapshotSha: snapshot, rendererSha: renderer, pages: 20, missingImageReferences: 0 };
test('live receipts pin the data, shared code, renderer and exact project', () => {
  assert.ok(published(receipt, snapshot, renderer));
  for (const key of Object.keys(receipt)) assert.ok(!published({ ...receipt, [key]: undefined },snapshot,renderer));
  for (const change of [{snapshotSha:renderer},{adapterSha:'f'.repeat(40)},{rendererSha:snapshot},
    {source:'huarunwin/vps'},{pages:1},{missingImageReferences:1},{content:'av'},{rootSha:'HEAD'}])
    assert.ok(!published({ ...receipt, ...change },snapshot,renderer));
});
