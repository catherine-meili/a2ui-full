export type AgentChatMode = 'create' | 'refine';

/** 用户在同页微调而非新建整页 */
const REFINE_ON_CURRENT_PAGE_PATTERN =
  /(再加|增加|添(加|个)|插入|修改|改成|改为|微调|删除|去掉|把.{0,30}改|在当前|这个(页面|界面|卡|Tabs)|@)/u;

/**
 * 评测 / Agent 首轮完整 UI 规格：「场景名：组件与绑定说明」。
 * 与 eval prompt 一致；若已有 UI 再发此类 prompt，应整页新建而非 merge 微调。
 */
function looksLikeStandaloneUiSpecPrompt(text: string): boolean {
  const t = text.trim();
  if (!/^[^\n：:]{2,50}[：:]/u.test(t)) return false;
  if (REFINE_ON_CURRENT_PAGE_PATTERN.test(t)) return false;
  return /(TextField|Tabs|CheckBox|MultipleChoice|Column|Row|Button|Card|Modal|Slider|Divider|List|Icon|Image|Video|AudioPlayer|SectionPanel|StatusBadge|DateTimeInput|绑定|action|dataModel|\/\w[\w/]*)/i.test(
    t,
  );
}

/** 用户明确描述一个全新的整页 UI（与当前界面无关） */
export function shouldCreateNewA2uiPage(userText: string): boolean {
  const text = userText.trim();
  if (!text) return false;

  const newPagePatterns = [
    /^做(一)?个[\s\S]{0,120}页面/u,
    /^设计(一)?个[\s\S]{0,120}页面/u,
    /^生成(一)?个[\s\S]{0,120}页面/u,
    /^创建(一)?个[\s\S]{0,120}页面/u,
    /^做(一)?个[\s\S]{0,120}(卡片|卡|界面|表单|列表|看板|面板)/u,
    /^设计(一)?个[\s\S]{0,120}(卡片|卡|界面|表单)/u,
    /^生成(一)?个[\s\S]{0,120}(卡片|卡|界面|表单|列表)/u,
    /^创建(一)?个[\s\S]{0,120}(卡片|卡|界面|表单)/u,
    /^(重新做|重做|换一个|从头开始|新页面)/u,
    /^换一个[\s\S]{0,80}(卡片|卡|页面|界面|表单)/u,
    /^请?(重新)?生成.{0,40}(界面|页面|卡片|卡|表单)/u,
    /^做一?个[「『][^」』]+[」』]/u,
  ];

  if (newPagePatterns.some((pattern) => pattern.test(text))) {
    return true;
  }

  return looksLikeStandaloneUiSpecPrompt(text);
}

export function resolveAgentChatMode(
  userText: string,
  hasExistingAgentUi: boolean,
): AgentChatMode {
  if (!hasExistingAgentUi) return 'create';
  if (shouldCreateNewA2uiPage(userText)) return 'create';
  return 'refine';
}

/** 新建整页时不携带旧 UI 对话，避免 LLM 混淆上下文 */
export function shouldOmitPriorChatForCreate(
  mode: AgentChatMode,
  hadExistingUi: boolean,
): boolean {
  return mode === 'create' && hadExistingUi;
}

/**
 * 微调且已有 currentA2uiDocument 时不携带旧对话。
 * 完整 UI 状态已在文档里，重复发送首轮长 prompt 会导致 LLM 整页重生成。
 */
export function shouldOmitPriorChatForRefine(
  mode: AgentChatMode,
  hasCurrentDocument: boolean,
): boolean {
  return mode === 'refine' && hasCurrentDocument;
}

/** Playground 内部状态文案，不应作为 LLM 对话历史 */
export function isAgentBoilerplateMessage(content: string): boolean {
  const text = content.trim();
  if (!text) return true;
  if (text === '已微调 UI 并渲染' || text === '已生成 UI 并渲染') return true;
  if (text.startsWith('Agent 错误：') || text.startsWith('Agent 未返回')) return true;
  if (text.startsWith('正在') && text.includes('POST /api/agent')) return true;
  if (text.startsWith('正在请求 POST /api/agent')) return true;
  if (text.startsWith('正在请求 POST /api/v1/agent/run')) return true;
  return false;
}
