import assert from 'node:assert/strict';
import test from 'node:test';
import { buildA2uiLlmMessages } from './openaiA2ui.js';
import { extractPriorChatMessages } from '../agui/parseInput.js';

test('extractPriorChatMessages returns messages before last user turn', () => {
  const prior = extractPriorChatMessages([
    { role: 'user', content: '做一个登录表单' },
    { role: 'assistant', content: '已生成 UI' },
    { role: 'user', content: '把按钮改成红色' },
  ]);
  assert.equal(prior.length, 2);
  assert.equal(prior[0]?.content, '做一个登录表单');
});

test('buildA2uiLlmMessages refine skips chat history when current document is present', () => {
  const currentDoc = {
    beginRendering: { surfaceId: 's1', root: 'root' },
    surfaceUpdate: { surfaceId: 's1', components: [] },
  };

  const messages = buildA2uiLlmMessages({
    input: '在第一条下面再加一条订单',
    messages: [
      { role: 'user', content: '做一个电商订单详情卡片…（长 prompt）' },
      { role: 'assistant', content: '已生成 UI 并渲染' },
      { role: 'user', content: '在第一条下面再加一条订单' },
    ],
    currentA2uiDocument: currentDoc,
  });

  assert.equal(messages[0]?.role, 'system');
  assert.match(String(messages[0]?.content), /多轮微调/);
  assert.equal(messages.length, 3);
  assert.match(String(messages[1]?.content), /增量微调/);
  assert.equal(messages[2]?.role, 'user');
  assert.equal(messages[2]?.content, '在第一条下面再加一条订单');
});

test('buildA2uiLlmMessages includes history when no current document', () => {
  const messages = buildA2uiLlmMessages({
    input: '标题改成 h1',
    messages: [
      { role: 'user', content: '做一个欢迎页' },
      { role: 'assistant', content: '已生成 UI' },
      { role: 'user', content: '标题改成 h1' },
    ],
  });

  assert.equal(messages.length, 4);
  assert.equal(messages[1]?.role, 'user');
  assert.equal(messages[2]?.role, 'assistant');
  assert.equal(messages[3]?.content, '标题改成 h1');
});

test('buildA2uiLlmMessages refine with document omits prior chat turns', () => {
  const currentDoc = {
    beginRendering: { surfaceId: 's1', root: 'root' },
    surfaceUpdate: { surfaceId: 's1', components: [] },
  };

  const messages = buildA2uiLlmMessages({
    input: '标题改成 h1',
    messages: [
      { role: 'user', content: '做一个欢迎页' },
      { role: 'assistant', content: '已生成 UI' },
      { role: 'user', content: '标题改成 h1' },
    ],
    currentA2uiDocument: currentDoc,
  });

  assert.equal(messages.length, 3);
  assert.match(String(messages[1]?.content), /增量微调/);
  assert.equal(messages[2]?.content, '标题改成 h1');
});

test('buildA2uiLlmMessages first turn has no current-document context message', () => {
  const messages = buildA2uiLlmMessages({
    input: '做一个欢迎页',
    messages: [{ role: 'user', content: '做一个欢迎页' }],
  });

  assert.doesNotMatch(String(messages[0]?.content), /## 多轮微调（当前会话已有 UI 文档）/);
  assert.equal(messages.length, 2);
  assert.equal(messages[1]?.role, 'user');
});

test('buildA2uiLlmMessages ignores current document when user asks for a new page', () => {
  const currentDoc = {
    beginRendering: { surfaceId: 's1', root: 'root' },
    surfaceUpdate: { surfaceId: 's1', components: [] },
  };

  const messages = buildA2uiLlmMessages({
    input: '做一个「快递签收后服务评价」页面',
    messages: [
      { role: 'user', content: '做一个账户设置页' },
      { role: 'assistant', content: '已生成 UI' },
      { role: 'user', content: '做一个「快递签收后服务评价」页面' },
    ],
    currentA2uiDocument: currentDoc,
  });

  assert.doesNotMatch(
    String(messages[0]?.content),
    /## 多轮微调（当前会话已有 UI 文档）/,
  );
  assert.ok(
    !messages.some((message) =>
      String(message.content).includes('【当前已渲染的 A2UI 文档】'),
    ),
  );
});

test('buildA2uiLlmMessages attaches image_url parts for multimodal user turns', () => {
  const dataUrl = 'data:image/png;base64,abc';
  const messages = buildA2uiLlmMessages({
    input: '按截图还原这个页面',
    images: [dataUrl],
    messages: [
      {
        role: 'user',
        content: '上一版设计稿',
        images: [dataUrl],
      },
      { role: 'assistant', content: '已生成 UI' },
      { role: 'user', content: '按截图还原这个页面', images: [dataUrl] },
    ],
  });

  assert.match(String(messages[0]?.content), /多模态输入/);

  const firstUser = messages[1];
  assert.equal(firstUser?.role, 'user');
  assert.ok(Array.isArray(firstUser?.content));
  assert.equal((firstUser?.content as Array<{ type: string }>)[0]?.type, 'text');
  assert.equal((firstUser?.content as Array<{ type: string }>)[1]?.type, 'image_url');

  const lastUser = messages.at(-1);
  assert.ok(Array.isArray(lastUser?.content));
  assert.equal((lastUser?.content as Array<{ type: string }>).at(-1)?.type, 'image_url');
});
