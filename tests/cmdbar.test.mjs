import { test } from 'node:test';
import assert from 'node:assert/strict';
import './stub.mjs';
await import('../build/app.test.js');
const { cmdBar } = globalThis.__yawmi.CMDBAR_M;

test('clearing the chat drops conversation state and preserves learned data', () => {
  const removed = [];
  const storage = new Map([
    ['yawmi.cmd', 'log'], ['yawmi.ctx', 'context'], ['yawmi.last', 'last'],
    ['yawmi.hours', '{"8":"pm"}'], ['yawmi.cmdlearn', '{"example":{"raw":"example"}}'],
  ]);
  const original = localStorage.removeItem;
  localStorage.removeItem = key => { removed.push(key); storage.delete(key); };
  try {
    const state = {
      CMDLOG: ['log'], CMDCTX: ['ctx'], CMDPEND: { kind: 'batch' }, CMDLAST: {},
      CMDUNDO: { previous() {} }, CMDHITS: { h1: {} }, CMDHITN: 1, CMDBATCH: {},
      CMDGEN: 8, CMDASK: 'old question', cmdDrawLog() {}, toast() {},
    };
    const bar = cmdBar(state);
    bar.cmdClear();
    assert.deepEqual(removed, ['yawmi.cmd', 'yawmi.ctx', 'yawmi.last']);
    assert.equal(storage.get('yawmi.hours'), '{"8":"pm"}');
    assert.equal(storage.get('yawmi.cmdlearn'), '{"example":{"raw":"example"}}');
    assert.deepEqual(state.CMDLOG, []);
    assert.deepEqual(state.CMDCTX, []);
    assert.deepEqual(state.CMDUNDO, {});
    assert.equal(state.CMDASK, null);
    assert.equal(state.CMDPEND, null);
    assert.equal(state.CMDBATCH, null);
    assert.equal(state.CMDGEN, 9);
    assert.equal(bar.cmdChipAdd('new reply action'), 'h1');
    assert.deepEqual(state.CMDHITS, { h1: 'new reply action' });
  } finally {
    localStorage.removeItem = original;
  }
});
