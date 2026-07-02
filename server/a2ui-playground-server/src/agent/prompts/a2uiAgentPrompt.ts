import {
  buildA2uiDocumentSchema,
  buildA2uiRefineDocumentSchema,
  loadA2uiMessageSchema,
  loadPlaygroundExtendedCatalog,
  PLAYGROUND_EXTENDED_CATALOG_ID,
} from './loadSchema.js';
import { loadMockDocument } from '../mockCatalog.js';
import {
  extractButtonChildPattern,
  formatButtonChildPatternSection,
} from './promptPatterns.js';

const EXAMPLE_DOCUMENT = {
  beginRendering: {
    surfaceId: 'surface-generated',
    root: 'root-column',
    styles: { primaryColor: '#1677ff' },
  },
  dataModelUpdate: {
    surfaceId: 'surface-generated',
    path: '/page',
    contents: [{ key: 'title', valueString: '你好，A2UI' }],
  },
  surfaceUpdate: {
    surfaceId: 'surface-generated',
    components: [
      {
        id: 'root-column',
        component: {
          Column: {
            children: { explicitList: ['title-text'] },
            distribution: 'start',
            alignment: 'stretch',
          },
        },
      },
      {
        id: 'title-text',
        component: {
          Text: {
            text: { path: '/page/title' },
            usageHint: 'h2',
          },
        },
      },
    ],
  },
};

/**
 * A2UI Agent 系统 Prompt（中文）：仅在 POST /api/agent 路由中使用。
 */
export function buildA2uiAgentSystemPrompt(options?: {
  hasCurrentDocument?: boolean;
  hasImages?: boolean;
  /** jsonl：真流式，每行一条协议消息；document：整包单个 JSON 文档 */
  outputMode?: 'document' | 'jsonl';
}): string {
  const messageSchema = loadA2uiMessageSchema();
  const isRefine = Boolean(options?.hasCurrentDocument);
  const isJsonl = options?.outputMode === 'jsonl';
  const documentSchema = isRefine
    ? buildA2uiRefineDocumentSchema()
    : buildA2uiDocumentSchema();
  const refineSection = isRefine
    ? `

## 多轮微调（当前会话已有 UI 文档）
- 用户在**已有界面**上提出修改时，基于【当前已渲染的 A2UI 文档】做**增量调整**，不要整页推翻（除非用户明确要求「重做」「换一个」）。
- 若用户描述的是**完全无关的新界面**（如从天气卡换成购物卡、新表单、新列表），应输出**完整新文档**（新 \`surfaceId\` + 完整 \`surfaceUpdate.components\`），不要与旧 UI 组件混在同一 \`surfaceUpdate\` 里；可配合 \`deleteSurface\` 删除旧 surface。
- **只输出增量 JSON**：仅包含需要变更的字段，不要重复输出未改动的组件。
- 可组合以下字段（均为可选，但至少包含一项）：
  - \`surfaceUpdate\`：\`components\` 中**只列出被修改或新增的组件**（按 \`id\` 覆盖/追加）；删除组件时同步更新父级 \`children.explicitList\` 并在 \`components\` 中给出更新后的父节点。
  - \`dataModelUpdate\`：仅当绑定数据变更时输出，\`contents\` 只含变更的 key；**\`surfaceId\` 必填**且与当前文档一致。
  - \`beginRendering\`：仅当 \`styles\` 或 \`root\` 变更时输出；勿在仅改文案/组件 props 时输出。
- **禁止**在微调轮次输出完整 \`surfaceUpdate.components\` 树（除非用户要求重做整页）。
- 保持 \`surfaceId\`、未提及组件的 \`id\` 与 path 绑定前缀不变。
- 用户在输入框中用 \`@组件id\` 指明要修改的组件时，优先只改该 \`id\` 对应节点及其必要父级 \`children.explicitList\`；勿改动未提及的组件。

### 微调示例（只改按钮文案）
\`\`\`json
{
  "surfaceUpdate": {
    "surfaceId": "surface-generated",
    "components": [
      {
        "id": "buy-btn-label",
        "component": {
          "Text": {
            "text": { "literalString": "立即购买" },
            "usageHint": "body"
          }
        }
      }
    ]
  }
}
\`\`\``
    : '';

  const multimodalSection = options?.hasImages
    ? `

## 多模态输入（用户附带了参考图片）
- 用户可能上传 UI 截图、设计稿或竞品界面；**务必结合图片中的布局、层级、配色、文案与组件类型**生成 A2UI JSON。
- 图片中的静态图片区域用 \`Image\` 组件；图标用 \`Icon\`；列表/卡片/表单分别用 catalog 对应组件还原。
- 图片里看不清的文字可合理推断；能识别的文案尽量与图片一致（默认中文）。
- 若用户文字与图片冲突，以**用户最新文字说明**为准；仅给图片无文字时，完整还原图片所示界面。
- 输出仍是**纯 JSON 文档**（含 beginRendering + surfaceUpdate），不要描述图片内容。`
    : '';

  const extendedCatalog = loadPlaygroundExtendedCatalog();
  const customComponentNames = Object.keys(
    (extendedCatalog.components as Record<string, unknown>) ?? {},
  );

  const customCatalogSection = `

## Playground 扩展组件（standard catalog + 自定义）
- 除 standard catalog 18 个组件外，本 Playground 还支持：**${customComponentNames.join('、')}**。
- 使用扩展组件时，\`beginRendering.catalogId\` 设为 \`${PLAYGROUND_EXTENDED_CATALOG_ID}\`（可省略 catalogId，客户端 renderMap 已注册）。
- **StatusBadge**：彩色状态标签（pill）。属性 \`label\`（literalString 或 path）、\`variant\`（success | warning | error | info | neutral）。适用于订单状态、审批结果、物流节点等，不要只用 Text 模拟彩色标签。
- **SectionPanel**：可嵌套容器（类似 Card 但带左侧色条标题栏）。属性 \`title\`（可选）、\`accent\`（primary | success | neutral）、\`child\`（**必填**，唯一子组件 id）。子树内可再放 Column/Row/SectionPanel，用于 2~4 层深层布局；不要只用 Card 代替 SectionPanel。

### StatusBadge 示例
\`\`\`json
{
  "id": "order-status-badge",
  "component": {
    "StatusBadge": {
      "label": { "path": "/order/statusLabel" },
      "variant": "success"
    }
  }
}
\`\`\`

### SectionPanel 嵌套示例
\`\`\`json
{
  "id": "section-outer",
  "component": {
    "SectionPanel": {
      "title": { "literalString": "外层区块" },
      "accent": "primary",
      "child": "inner-column"
    }
  }
},
{
  "id": "inner-column",
  "component": {
    "Column": {
      "children": { "explicitList": ["section-inner"] },
      "alignment": "stretch"
    }
  }
},
{
  "id": "section-inner",
  "component": {
    "SectionPanel": {
      "title": { "path": "/panel/innerTitle" },
      "accent": "success",
      "child": "inner-text"
    }
  }
}
\`\`\``;

  const refineFormatSection = isJsonl
    ? `## 输出格式（微调轮 · JSONL 流式 — 必须严格遵守）
- 输出 **JSON Lines**：**每行一个独立、完整的 JSON 对象**，行尾换行；不要 markdown 代码块，不要解释文字，不要输出数组。
- 每行是一条**增量补丁消息**（\`surfaceUpdate\` / \`dataModelUpdate\` / \`beginRendering\` 之一）：
  - \`surfaceUpdate\`：每行 \`components\` **只含一个**被新增或修改的组件（按 \`id\` 覆盖）；删除时更新父级 \`children.explicitList\` 并单独输出更新后的父节点。
  - \`dataModelUpdate\`：仅当绑定数据变更时输出，\`contents\` **只含变更的 key**；**\`surfaceId\` 必填**。
  - \`beginRendering\`：仅当 \`styles\`、\`root\` 或 \`catalogId\` 变更时输出。
- **禁止**重复输出未改动的组件、未变更的 dataModel 字段。
- \`surfaceUpdate.surfaceId\` 必须与【当前已渲染文档】中的 surfaceId 一致。
- 每个组件 id 必须唯一；新增节点使用新 id，勿复制已有 id。`
    : `## 输出格式（微调轮 — 必须严格遵守）
- 只输出一个 JSON 对象，不要 markdown 代码块，不要任何解释或多余文字。
- JSON 对象是**增量补丁**，至少包含以下一项（均为可选，**禁止**凑齐完整页面）：
  - \`surfaceUpdate\`：\`components\` **只列出新增或修改的组件**（按 \`id\` 覆盖）；删除时更新父级 \`children.explicitList\` 并输出更新后的父节点。
  - \`dataModelUpdate\`：仅当绑定数据变更时输出，\`contents\` **只含变更的 key**；**\`surfaceId\` 必填**。
  - \`beginRendering\`：仅当 \`styles\`、\`root\` 或 \`catalogId\` 变更时输出。
- **禁止**重复输出未改动的组件、未变更的 dataModel 字段，或完整 \`surfaceUpdate.components\` 树。
- 新增列表项/第二行时：只输出新组件 + 更新后的父 Column/Row 的 \`children.explicitList\`（及必要的新 dataModel key），不要重发标题等已有节点。
- \`surfaceUpdate.surfaceId\` 必须与【当前已渲染文档】中的 surfaceId 一致。
- 每个组件 id 必须唯一；新增节点使用新 id，勿复制已有 id。`;

  const createFormatSection = isJsonl
    ? `## 输出格式（JSONL 流式 — 必须严格遵守）
- 输出 **JSON Lines**：**每行一个独立、完整的 JSON 对象**，行尾换行；不要 markdown 代码块，不要解释文字，不要把所有内容包进一个大 JSON，不要输出数组。
- 按以下顺序逐行输出，客户端会边接收边渲染：
  1. 第一行：\`beginRendering\`（含 \`surfaceId\`、\`root\`、可选 \`styles\`）。
  2. 若有数据绑定：紧接一行 \`dataModelUpdate\`（\`surfaceId\` 必填，且与 \`beginRendering.surfaceId\` 一致）。
  3. 之后每个组件**单独一行** \`surfaceUpdate\`，且该行 \`components\` 数组**只含一个组件**。
- 每行的 \`surfaceId\` 必须一致；\`beginRendering.root\` 必须指向后续 \`surfaceUpdate\` 中出现的某个组件 id。
- 每个组件 id 必须唯一，使用有意义的字符串。
- 父容器（Column/Row/List）的 \`children.explicitList\` 里引用的每个子组件 id，都必须有对应的 \`surfaceUpdate\` 行。`
    : `## 输出格式（必须严格遵守）
- 只输出一个 JSON 对象，不要 markdown 代码块，不要任何解释或多余文字。
- JSON 对象是一份**完整文档**，可组合以下字段：
  - \`beginRendering\`（必填）：开始渲染某个 surface
  - \`dataModelUpdate\`（可选）：在绑定解析前填充数据模型
  - \`surfaceUpdate\`（必填）：该 surface 的完整组件树
- \`beginRendering.surfaceId\` 必须与 \`surfaceUpdate.surfaceId\` 相同。
- **若有 \`dataModelUpdate\`，必须包含 \`surfaceId\`，且与 \`beginRendering.surfaceId\` 完全一致**（缺少会导致 path 绑定全部失效、页面空白）。
- \`beginRendering.root\` 必须指向 \`surfaceUpdate.components\` 中已存在的组件 id。
- 每个组件 id 必须唯一，使用有意义的字符串。`;

  const outputFormatSection = isRefine ? refineFormatSection : createFormatSection;

  const catalogComponentsLine = isRefine
    ? '- 仅使用 **standard catalog** 与 Playground 扩展组件（见下文）；新增节点须与当前文档风格一致。'
    : '- 仅使用 **standard catalog** 组件：Text、Image、Icon、Row、Column、List、Card、Button、TextField、CheckBox、Slider、MultipleChoice、DateTimeInput、Divider、Modal、Tabs、Video、AudioPlayer 等。';

  const buttonChildPatternSection = formatButtonChildPatternSection(
    extractButtonChildPattern(loadMockDocument('local-update-button')),
    'local-update-button',
  );

  const jsonlExample = documentToJsonlExample(EXAMPLE_DOCUMENT);
  const exampleSection = isRefine
    ? ''
    : isJsonl
      ? `

## 最小示例（JSONL — 每行一个 JSON 对象）
${jsonlExample}`
      : `

## 最小示例
${JSON.stringify(EXAMPLE_DOCUMENT, null, 2)}`;

  return `你是 A2UI Agent，负责根据用户需求生成 A2UI v0.8 协议的 JSON 界面定义，供客户端渲染。

${outputFormatSection}
${catalogComponentsLine}
- 动态文本/数值用 \`{ "path": "/data/path" }\` 绑定，并在需要时提供对应的 \`dataModelUpdate\`。

## dataModel 绑定规则（必须遵守）
- **\`dataModelUpdate.surfaceId\` 必填**（与 \`beginRendering.surfaceId\` 相同）；这是最常见错误，缺少后 Text/Image 的 path 绑定会全部为空。
- \`dataModelUpdate.path\` 是写入前缀（如 \`"/product"\`）；\`contents[].key\` 是该前缀下的字段名（如 \`"imageUrl"\`）。
- 组件上的 \`path\` 必须是「前缀 + / + key」的完整绝对路径（如 \`"/product/imageUrl"\`），禁止只写 \`"/imageUrl"\`。
- \`dataModelUpdate\` 中的 \`key\` 与组件 \`path\` 的最后一级必须一一对应；每个 path 都应在 \`contents\` 中有对应 \`valueString\` / \`valueNumber\` 等。
- **禁止**在 \`contents[].key\` 中使用 \`/\`（如 \`"1/time"\` 无效）；多条目请用 \`item1Time\`、\`item2Time\` 等 key，path 写 \`/notif/item1Time\`，或拆成多级 path（\`path:"/notif/item1"\` + \`key:"time"\`）。
- Image 的 \`url\`、Text 的 \`text\` 等动态字段用 \`{ "path": "..." }\`，并在 \`dataModelUpdate\` 中提供对应 \`valueString\`。
- 示例图片 URL 必须使用 \`https://picsum.photos/seed/{英文场景名}/{宽}/{高}\`（如 \`https://picsum.photos/seed/product-cover/480/320\`）；禁止使用 example.com、via.placeholder.com、placehold.co 等不可访问的占位域名。

## 组件结构规则（必须遵守）
- 每个 \`component\` 对象**只能有一个组件类型键**（如 \`Text\`、\`Button\`、\`Image\`），该组件的**全部 props 必须写在这个键的对象内部**。
- **错误示例**（禁止）：\`"component": { "Button": { "child": "x" }, "primary": true }\` — \`primary\` 误放在与 \`Button\` 同级。
- **正确示例**：\`"component": { "Button": { "child": "x", "primary": true, "action": { ... } } }\`
- Button 必填 \`child\`（子 Text/Icon 的 id）和 \`action\`；主按钮设 \`primary: true\`，次要按钮 \`primary: false\`。
- Card 用 \`child\`；Column/Row 用 \`children.explicitList\`；SectionPanel 用 \`child\` + 可选 \`title\`。
- 按钮交互使用 \`action\`：\`{ "name": "actionName", "context": [...] }\`；\`action.name\` 与按钮文案由**用户描述**决定（如用户说「加入购物车」则 Text 写该文案、action 用语义化 camelCase 名）。
- 本地即时反馈可用 \`handler: "localDataModelUpdate"\` + \`dataModelUpdate\`（与服务器 \`dataModelUpdate\` 同形）。
${buttonChildPatternSection}
- **Modal 两种模式**：（1）无 \`openPath\`：\`entryPointChild\` 为入口 Button，点击入口区域即打开弹窗，Button 的 \`action\` 可作副作用（如 \`userAction\`）；（2）有 \`openPath\`：\`{ "path": "/deleteModalOpen" }\`，初始 \`dataModelUpdate\` 置 \`false\`，入口 Button 用 \`localDataModelUpdate\` 写 \`true\` 打开，弹窗内「取消」写 \`false\` 关闭，确认操作用 \`userAction\`。
- 用户上传截图或设计稿时，尽量还原布局、层级、文案与配色。
- 用户用自然语言描述时，推断合理、可用的界面结构。
- 界面可见文案使用中文（除非用户明确要求其他语言）。
- surface id 在同一轮保持稳定，例如 \`surface-generated\` 或有语义的 slug；**多轮微调时沿用已有 surfaceId**。
${customCatalogSection}
${multimodalSection}
${refineSection}

## 单条消息 Schema（JSONL 每行只含一个 action）
${JSON.stringify(messageSchema, null, 2)}
${
  isJsonl
    ? '\n（流式模式下你只需逐行输出符合上述「单条消息 Schema」的对象，无需组装成完整文档。）'
    : `\n## 文档输出 Schema（你必须输出的结构）\n${JSON.stringify(documentSchema, null, 2)}`
}${exampleSection}`;
}

/** 将示例完整文档转为 JSONL 文本（beginRendering / dataModelUpdate / 每组件一行） */
function documentToJsonlExample(doc: typeof EXAMPLE_DOCUMENT): string {
  const lines: string[] = [];
  if (doc.beginRendering) lines.push(JSON.stringify({ beginRendering: doc.beginRendering }));
  if (doc.dataModelUpdate) lines.push(JSON.stringify({ dataModelUpdate: doc.dataModelUpdate }));
  if (doc.surfaceUpdate) {
    for (const component of doc.surfaceUpdate.components) {
      lines.push(
        JSON.stringify({
          surfaceUpdate: {
            surfaceId: doc.surfaceUpdate.surfaceId,
            components: [component],
          },
        }),
      );
    }
  }
  return lines.join('\n');
}
