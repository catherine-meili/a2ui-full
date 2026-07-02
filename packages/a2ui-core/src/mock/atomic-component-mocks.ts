import type { A2UIMessage } from '../parser';

const SURFACE_ID = "surface-atomic";

const SAMPLE_IMAGE = "https://picsum.photos/seed/a2ui-demo/320/180";
const SAMPLE_VIDEO =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
const SAMPLE_AUDIO =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3";

export interface AtomicMockDocument extends A2UIMessage {
  beginRendering: {
    surfaceId: string;
    root: string;
  };
  surfaceUpdate: NonNullable<A2UIMessage["surfaceUpdate"]>;
  dataModelUpdate?: NonNullable<A2UIMessage["dataModelUpdate"]>;
}

export interface AtomicMockOption {
  id: string;
  label: string;
  description: string;
  document: AtomicMockDocument;
}

function createAtomicMock(
  componentName: string,
  description: string,
  root: string,
  components: AtomicMockDocument["surfaceUpdate"]["components"],
  dataModelUpdate?: AtomicMockDocument["dataModelUpdate"],
): AtomicMockOption {
  const document: AtomicMockDocument = {
    beginRendering: { surfaceId: SURFACE_ID, root },
    surfaceUpdate: { surfaceId: SURFACE_ID, components },
  };
  if (dataModelUpdate) {
    document.dataModelUpdate = dataModelUpdate;
  }
  return {
    id: `atomic-${componentName.toLowerCase()}`,
    label: componentName,
    description,
    document,
  };
}

/** 18 个标准 catalog 原子组件 mock，支持 document 整包与 JSON 流式（含淡入） */
export const ATOMIC_COMPONENT_MOCKS: AtomicMockOption[] = [
  createAtomicMock(
    "Text",
    "文本 h1 / h2 / body / caption",
    "text-col",
    [
      {
        id: "text-col",
        component: {
          Column: {
            children: { explicitList: ["text-h1", "text-h2", "text-body", "text-caption"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "text-h1",
        component: { Text: { text: { literalString: "Heading 1" }, usageHint: "h1" } },
      },
      {
        id: "text-h2",
        component: { Text: { text: { literalString: "Heading 2" }, usageHint: "h2" } },
      },
      {
        id: "text-body",
        component: {
          Text: { text: { literalString: "Body text — standard paragraph." }, usageHint: "body" },
        },
      },
      {
        id: "text-caption",
        component: { Text: { text: { literalString: "Caption text" }, usageHint: "caption" } },
      },
    ],
  ),
  createAtomicMock(
    "Image",
    "icon / avatar / feature 图片",
    "image-row",
    [
      {
        id: "image-row",
        component: {
          Row: {
            children: { explicitList: ["img-icon", "img-avatar", "img-feature"] },
            distribution: "start",
            alignment: "center",
          },
        },
      },
      {
        id: "img-icon",
        component: {
          Image: { url: { literalString: SAMPLE_IMAGE }, usageHint: "icon", fit: "cover" },
        },
      },
      {
        id: "img-avatar",
        component: {
          Image: { url: { literalString: SAMPLE_IMAGE }, usageHint: "avatar", fit: "cover" },
        },
      },
      {
        id: "img-feature",
        component: {
          Image: {
            url: { literalString: SAMPLE_IMAGE },
            usageHint: "mediumFeature",
            fit: "cover",
          },
        },
      },
    ],
  ),
  createAtomicMock(
    "Icon",
    "Material 风格图标",
    "icon-row",
    [
      {
        id: "icon-row",
        component: {
          Row: {
            children: {
              explicitList: ["icon-home", "icon-search", "icon-settings", "icon-favorite"],
            },
            distribution: "start",
            alignment: "center",
          },
        },
      },
      { id: "icon-home", component: { Icon: { name: { literalString: "home" } } } },
      { id: "icon-search", component: { Icon: { name: { literalString: "search" } } } },
      { id: "icon-settings", component: { Icon: { name: { literalString: "settings" } } } },
      { id: "icon-favorite", component: { Icon: { name: { literalString: "favorite" } } } },
    ],
  ),
  createAtomicMock("Video", "视频播放器", "video-demo", [
    {
      id: "video-demo",
      component: { Video: { url: { literalString: SAMPLE_VIDEO } } },
    },
  ]),
  createAtomicMock("AudioPlayer", "音频播放器", "audio-demo", [
    {
      id: "audio-demo",
      component: {
        AudioPlayer: {
          url: { literalString: SAMPLE_AUDIO },
          description: { literalString: "Sample audio clip" },
        },
      },
    },
  ]),
  createAtomicMock(
    "Row",
    "水平 Flex 布局",
    "row-demo",
    [
      {
        id: "row-demo",
        component: {
          Row: {
            children: { explicitList: ["row-a", "row-b", "row-c"] },
            distribution: "spaceBetween",
            alignment: "center",
          },
        },
      },
      { id: "row-a", component: { Text: { text: { literalString: "Left" }, usageHint: "body" } } },
      { id: "row-b", component: { Text: { text: { literalString: "Center" }, usageHint: "body" } } },
      { id: "row-c", component: { Text: { text: { literalString: "Right" }, usageHint: "body" } } },
    ],
  ),
  createAtomicMock(
    "Column",
    "垂直 Flex 布局",
    "column-demo",
    [
      {
        id: "column-demo",
        component: {
          Column: {
            children: { explicitList: ["col-1", "col-2", "col-3"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      { id: "col-1", component: { Text: { text: { literalString: "First item" }, usageHint: "body" } } },
      { id: "col-2", component: { Text: { text: { literalString: "Second item" }, usageHint: "body" } } },
      { id: "col-3", component: { Text: { text: { literalString: "Third item" }, usageHint: "body" } } },
    ],
  ),
  createAtomicMock(
    "List",
    "vertical 列表 + dataModelUpdate path 绑定",
    "list-demo",
    [
      {
        id: "list-demo",
        component: {
          List: {
            children: { explicitList: ["list-1", "list-2", "list-3"] },
            direction: "vertical",
            alignment: "stretch",
          },
        },
      },
      {
        id: "list-1",
        component: {
          Text: { text: { path: "/items/0/label" }, usageHint: "body" },
        },
      },
      {
        id: "list-2",
        component: {
          Text: { text: { path: "/items/1/label" }, usageHint: "body" },
        },
      },
      {
        id: "list-3",
        component: {
          Text: { text: { path: "/items/2/label" }, usageHint: "body" },
        },
      },
    ],
    {
      surfaceId: SURFACE_ID,
      contents: [
        {
          key: "items",
          valueMap: [
            { key: "0", valueMap: [{ key: "label", valueString: "Apple" }] },
            { key: "1", valueMap: [{ key: "label", valueString: "Banana" }] },
            { key: "2", valueMap: [{ key: "label", valueString: "Cherry" }] },
          ],
        },
      ],
    },
  ),
  createAtomicMock(
    "Card",
    "卡片容器 + 子内容",
    "card-demo",
    [
      {
        id: "card-demo",
        component: { Card: { child: "card-inner" } },
      },
      {
        id: "card-inner",
        component: {
          Column: {
            children: { explicitList: ["card-title", "card-desc"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "card-title",
        component: { Text: { text: { literalString: "Product Card" }, usageHint: "h3" } },
      },
      {
        id: "card-desc",
        component: {
          Text: {
            text: { literalString: "Card wraps a single child component." },
            usageHint: "body",
          },
        },
      },
    ],
  ),
  createAtomicMock(
    "Tabs",
    "标签页切换",
    "tabs-demo",
    [
      {
        id: "tabs-demo",
        component: {
          Tabs: {
            tabItems: [
              { title: { literalString: "Overview" }, child: "tab-overview" },
              { title: { literalString: "Details" }, child: "tab-details" },
            ],
          },
        },
      },
      {
        id: "tab-overview",
        component: { Text: { text: { literalString: "Overview panel content." }, usageHint: "body" } },
      },
      {
        id: "tab-details",
        component: { Text: { text: { literalString: "Details panel content." }, usageHint: "body" } },
      },
    ],
  ),
  createAtomicMock(
    "Divider",
    "水平 / 垂直分隔线",
    "divider-col",
    [
      {
        id: "divider-col",
        component: {
          Column: {
            children: { explicitList: ["div-above", "div-h", "div-row"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      { id: "div-above", component: { Text: { text: { literalString: "Above divider" }, usageHint: "body" } } },
      { id: "div-h", component: { Divider: { axis: "horizontal" } } },
      {
        id: "div-row",
        component: {
          Row: {
            children: { explicitList: ["div-left", "div-v", "div-right"] },
            alignment: "center",
          },
        },
      },
      { id: "div-left", component: { Text: { text: { literalString: "Left" }, usageHint: "body" } } },
      { id: "div-v", component: { Divider: { axis: "vertical" } } },
      { id: "div-right", component: { Text: { text: { literalString: "Right" }, usageHint: "body" } } },
    ],
  ),
  createAtomicMock(
    "Modal",
    "模态对话框",
    "modal-demo",
    [
      {
        id: "modal-demo",
        component: { Modal: { entryPointChild: "modal-trigger", contentChild: "modal-body" } },
      },
      {
        id: "modal-trigger",
        component: {
          Button: { child: "modal-trigger-label", action: { name: "openModal" } },
        },
      },
      {
        id: "modal-trigger-label",
        component: { Text: { text: { literalString: "Open Modal" }, usageHint: "body" } },
      },
      {
        id: "modal-body",
        component: {
          Column: {
            children: { explicitList: ["modal-title", "modal-text"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "modal-title",
        component: { Text: { text: { literalString: "Modal Title" }, usageHint: "h3" } },
      },
      {
        id: "modal-text",
        component: {
          Text: {
            text: { literalString: "Modal content rendered via stream." },
            usageHint: "body",
          },
        },
      },
    ],
  ),
  createAtomicMock(
    "Button",
    "Default / Primary 按钮",
    "button-row",
    [
      {
        id: "button-row",
        component: {
          Row: {
            children: { explicitList: ["btn-default", "btn-primary"] },
            distribution: "start",
            alignment: "center",
          },
        },
      },
      {
        id: "btn-default",
        component: {
          Button: {
            child: "btn-default-label",
            action: { name: "demoAction", context: [{ key: "type", value: { literalString: "default" } }] },
          },
        },
      },
      {
        id: "btn-default-label",
        component: { Text: { text: { literalString: "Default" }, usageHint: "body" } },
      },
      {
        id: "btn-primary",
        component: {
          Button: {
            child: "btn-primary-label",
            primary: true,
            action: { name: "demoAction", context: [{ key: "type", value: { literalString: "primary" } }] },
          },
        },
      },
      {
        id: "btn-primary-label",
        component: { Text: { text: { literalString: "Primary" }, usageHint: "body" } },
      },
    ],
  ),
  createAtomicMock(
    "CheckBox",
    "复选框",
    "checkbox-col",
    [
      {
        id: "checkbox-col",
        component: {
          Column: {
            children: { explicitList: ["cb-1", "cb-2"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "cb-1",
        component: {
          CheckBox: {
            label: { literalString: "Enable notifications" },
            value: { literalBoolean: true },
          },
        },
      },
      {
        id: "cb-2",
        component: {
          CheckBox: {
            label: { literalString: "Subscribe to newsletter" },
            value: { literalBoolean: false },
          },
        },
      },
    ],
  ),
  createAtomicMock(
    "TextField",
    "短文本 / 长文本输入",
    "textfield-col",
    [
      {
        id: "textfield-col",
        component: {
          Column: {
            children: { explicitList: ["tf-short", "tf-long"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "tf-short",
        component: {
          TextField: {
            label: { literalString: "Short text" },
            text: { literalString: "Hello A2UI" },
            textFieldType: "shortText",
          },
        },
      },
      {
        id: "tf-long",
        component: {
          TextField: {
            label: { literalString: "Long text" },
            text: { literalString: "Multi-line content..." },
            textFieldType: "longText",
          },
        },
      },
    ],
  ),
  createAtomicMock(
    "DateTimeInput",
    "日期 / 时间选择",
    "datetime-row",
    [
      {
        id: "datetime-row",
        component: {
          Row: {
            children: { explicitList: ["dt-date", "dt-time"] },
            distribution: "start",
            alignment: "center",
          },
        },
      },
      {
        id: "dt-date",
        component: {
          DateTimeInput: { value: { literalString: "2026-05-27" }, enableDate: true },
        },
      },
      {
        id: "dt-time",
        component: {
          DateTimeInput: { value: { literalString: "14:30" }, enableTime: true },
        },
      },
    ],
  ),
  createAtomicMock(
    "MultipleChoice",
    "checkbox / chips 多选",
    "mc-col",
    [
      {
        id: "mc-col",
        component: {
          Column: {
            children: { explicitList: ["mc-checkbox", "mc-div", "mc-chips"] },
            distribution: "start",
            alignment: "stretch",
          },
        },
      },
      {
        id: "mc-checkbox",
        component: {
          MultipleChoice: {
            variant: "checkbox",
            selections: { literalArray: ["a"] },
            options: [
              { label: { literalString: "Option A" }, value: "a" },
              { label: { literalString: "Option B" }, value: "b" },
              { label: { literalString: "Option C" }, value: "c" },
            ],
          },
        },
      },
      { id: "mc-div", component: { Divider: { axis: "horizontal" } } },
      {
        id: "mc-chips",
        component: {
          MultipleChoice: {
            variant: "chips",
            filterable: true,
            selections: { literalArray: ["red"] },
            options: [
              { label: { literalString: "Red" }, value: "red" },
              { label: { literalString: "Green" }, value: "green" },
              { label: { literalString: "Blue" }, value: "blue" },
            ],
          },
        },
      },
    ],
  ),
  createAtomicMock("Slider", "滑块", "slider-demo", [
    {
      id: "slider-demo",
      component: {
        Slider: { value: { literalNumber: 42 }, minValue: 0, maxValue: 100 },
      },
    },
  ]),
  createAtomicMock(
    "StatusBadge",
    "自定义状态标签 success/warning/error/info/neutral",
    "statusbadge-col",
    [
      {
        id: "statusbadge-col",
        component: {
          Column: {
            children: {
              explicitList: [
                "sb-success",
                "sb-warning",
                "sb-error",
              ],
            },
            distribution: "start",
            alignment: "start",
          },
        },
      },
      {
        id: "sb-success",
        component: {
          StatusBadge: {
            label: { literalString: "已完成" },
            variant: "success",
          },
        },
      },
      {
        id: "sb-warning",
        component: {
          StatusBadge: {
            label: { literalString: "待审核" },
            variant: "warning",
          },
        },
      },
      {
        id: "sb-error",
        component: {
          StatusBadge: {
            label: { literalString: "已拒绝" },
            variant: "error",
          },
        },
      },
    ],
  ),
];
