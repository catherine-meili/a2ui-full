import assert from 'node:assert/strict';
import test from 'node:test';
import { A2uiJsonlStreamParser } from './a2uiJsonlStreamParser.js';

test('emits a message as soon as a full JSONL line arrives', () => {
  const parser = new A2uiJsonlStreamParser();

  const first = parser.push(
    '{"beginRendering":{"surfaceId":"s1","root":"root"}}\n',
  );
  assert.equal(first.length, 1);
  assert.ok(first[0]!.beginRendering);
});

test('buffers a line split across multiple token deltas', () => {
  const parser = new A2uiJsonlStreamParser();

  assert.deepEqual(parser.push('{"beginRendering":{"surfa'), []);
  assert.deepEqual(parser.push('ceId":"s1","root":"root"}'), []);
  const done = parser.push('}\n');
  assert.equal(done.length, 1);
  assert.ok(done[0]!.beginRendering);
});

test('splits a multi-component surfaceUpdate line into per-component messages', () => {
  const parser = new A2uiJsonlStreamParser();

  const line = JSON.stringify({
    surfaceUpdate: {
      surfaceId: 's1',
      components: [
        { id: 'a', component: { Text: { text: { literalString: 'A' } } } },
        { id: 'b', component: { Text: { text: { literalString: 'B' } } } },
      ],
    },
  });

  const messages = parser.push(`${line}\n`);
  assert.equal(messages.length, 2);
  assert.equal(messages[0]!.surfaceUpdate!.components.length, 1);
  assert.equal(messages[1]!.surfaceUpdate!.components[0]!.id, 'b');
});

test('strips markdown code fences that LLMs sometimes emit', () => {
  const parser = new A2uiJsonlStreamParser();

  parser.push('```json\n');
  const messages = parser.push(
    '{"beginRendering":{"surfaceId":"s1","root":"root"}}\n',
  );
  parser.push('```');

  assert.equal(messages.length, 1);
  assert.ok(messages[0]!.beginRendering);
});

test('flush falls back to a single whole-document JSON (no newlines)', () => {
  const parser = new A2uiJsonlStreamParser();

  const doc = JSON.stringify({
    beginRendering: { surfaceId: 's1', root: 'root' },
    surfaceUpdate: {
      surfaceId: 's1',
      components: [
        { id: 'root', component: { Text: { text: { literalString: 'Hi' } } } },
      ],
    },
  });

  assert.deepEqual(parser.push(doc), []);
  const flushed = parser.flush();
  assert.ok(flushed.length >= 2);
  assert.ok(flushed.some((message) => message.beginRendering));
  assert.ok(flushed.some((message) => message.surfaceUpdate));
});
