import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveAgentChatMode,
  shouldCreateNewA2uiPage,
  shouldOmitPriorChatForCreate,
  shouldOmitPriorChatForRefine,
  isAgentBoilerplateMessage,
} from './chatMode.js';

test('shouldCreateNewA2uiPage detects delivery feedback page prompt', () => {
  assert.equal(
    shouldCreateNewA2uiPage(
      '做一个「快递签收后服务评价」页面：顶部 Card 展示订单摘要',
    ),
    true,
  );
  assert.equal(
    shouldCreateNewA2uiPage('点击删除账户能把 modal 弹窗显示出来吗'),
    false,
  );
});

test('shouldCreateNewA2uiPage detects shopping card as new page after weather UI', () => {
  assert.equal(shouldCreateNewA2uiPage('生成一个购物卡'), true);
  assert.equal(shouldCreateNewA2uiPage('做一个商品详情卡片'), true);
});

test('resolveAgentChatMode switches to create for unrelated new page', () => {
  assert.equal(
    resolveAgentChatMode(
      '做一个「快递签收后服务评价」页面：顶部 Card 展示订单摘要',
      true,
    ),
    'create',
  );
  assert.equal(
    resolveAgentChatMode('生成一个购物卡', true),
    'create',
  );
  assert.equal(
    resolveAgentChatMode('点击删除账户能把 modal 弹窗显示出来吗', true),
    'refine',
  );
});

test('shouldOmitPriorChatForCreate only when replacing existing UI', () => {
  assert.equal(shouldOmitPriorChatForCreate('create', true), true);
  assert.equal(shouldOmitPriorChatForCreate('refine', true), false);
});

test('shouldOmitPriorChatForRefine when document is available', () => {
  assert.equal(shouldOmitPriorChatForRefine('refine', true), true);
  assert.equal(shouldOmitPriorChatForRefine('refine', false), false);
  assert.equal(shouldOmitPriorChatForRefine('create', true), false);
});

test('resolveAgentChatMode treats add-second-order as refine', () => {
  assert.equal(
    resolveAgentChatMode(
      '需要在这个卡片第一条订单详情下再添加第二条详情 然后状态是未发货',
      true,
    ),
    'refine',
  );
});

test('isAgentBoilerplateMessage filters playground status lines', () => {
  assert.equal(isAgentBoilerplateMessage('已生成 UI 并渲染'), true);
  assert.equal(
    isAgentBoilerplateMessage('正在基于当前 UI 微调（POST /api/agent · SSE）…'),
    true,
  );
  assert.equal(isAgentBoilerplateMessage('图片需要上下保留间距10px'), false);
});

test('shouldCreateNewA2uiPage treats eval-style full specs as new pages', () => {
  const settingsTabsPrompt =
    '设置页 Tabs：「个人资料」tab 内昵称 TextField 绑定 /settings/nickname；「通知」tab 内邮件通知 CheckBox 绑定 /settings/emailNotify。';
  const contactFormPrompt =
    '联系我们表单：姓名、邮箱、留言 TextField + 联系方式 MultipleChoice（Email/Phone/SMS），绑定 /contact/*；提交按钮 action submitContact。';

  assert.equal(shouldCreateNewA2uiPage(settingsTabsPrompt), true);
  assert.equal(shouldCreateNewA2uiPage(contactFormPrompt), true);
  assert.equal(resolveAgentChatMode(contactFormPrompt, true), 'create');
  assert.equal(
    resolveAgentChatMode('设置页 Tabs：再加一个联系我们 tab', true),
    'refine',
  );
  assert.equal(shouldCreateNewA2uiPage('把昵称改成必填'), false);
});
