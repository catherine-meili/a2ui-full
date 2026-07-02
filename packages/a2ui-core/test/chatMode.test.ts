import { expect } from 'chai';
import {
  resolveAgentChatMode,
  shouldCreateNewA2uiPage,
  shouldOmitPriorChatForCreate,
  shouldOmitPriorChatForRefine,
  isAgentBoilerplateMessage,
} from '../src/agent/chatMode';

describe('agent chatMode', () => {
  it('shouldCreateNewA2uiPage detects delivery feedback page prompt', () => {
    expect(
      shouldCreateNewA2uiPage(
        '做一个「快递签收后服务评价」页面：顶部 Card 展示订单摘要',
      ),
    ).to.equal(true);
    expect(
      shouldCreateNewA2uiPage('点击删除账户能把 modal 弹窗显示出来吗'),
    ).to.equal(false);
  });

  it('resolveAgentChatMode switches to create for unrelated new page', () => {
    expect(
      resolveAgentChatMode(
        '做一个「快递签收后服务评价」页面：顶部 Card 展示订单摘要',
        true,
      ),
    ).to.equal('create');
    expect(
      resolveAgentChatMode('点击删除账户能把 modal 弹窗显示出来吗', true),
    ).to.equal('refine');
  });

  it('isAgentBoilerplateMessage filters playground status lines', () => {
    expect(isAgentBoilerplateMessage('已生成 UI 并渲染')).to.equal(true);
    expect(isAgentBoilerplateMessage('图片需要上下保留间距10px')).to.equal(false);
  });

  it('shouldOmitPriorChatForCreate only when replacing existing UI', () => {
    expect(shouldOmitPriorChatForCreate('create', true)).to.equal(true);
    expect(shouldOmitPriorChatForCreate('refine', true)).to.equal(false);
  });

  it('shouldOmitPriorChatForRefine when document is available', () => {
    expect(shouldOmitPriorChatForRefine('refine', true)).to.equal(true);
    expect(shouldOmitPriorChatForRefine('refine', false)).to.equal(false);
  });

  it('shouldCreateNewA2uiPage treats eval-style full specs as new pages', () => {
    const settingsTabsPrompt =
      '设置页 Tabs：「个人资料」tab 内昵称 TextField 绑定 /settings/nickname；「通知」tab 内邮件通知 CheckBox 绑定 /settings/emailNotify。';
    const contactFormPrompt =
      '联系我们表单：姓名、邮箱、留言 TextField + 联系方式 MultipleChoice（Email/Phone/SMS），绑定 /contact/*；提交按钮 action submitContact。';

    expect(shouldCreateNewA2uiPage(settingsTabsPrompt)).to.equal(true);
    expect(shouldCreateNewA2uiPage(contactFormPrompt)).to.equal(true);
    expect(resolveAgentChatMode(contactFormPrompt, true)).to.equal('create');
    expect(
      resolveAgentChatMode('设置页 Tabs：再加一个联系我们 tab', true),
    ).to.equal('refine');
    expect(shouldCreateNewA2uiPage('把昵称改成必填')).to.equal(false);
  });
});
