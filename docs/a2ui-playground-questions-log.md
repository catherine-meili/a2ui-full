# a2ui-full-playground 对话问题记录

本文档整理自 Cursor Agent 会话记录（约 2025 年 5 月前后），汇总在 **a2ui-full-playground** 项目期间提出的主要问题，按主题与时间线归类，便于回顾、交接与检索。

## 会话来源

| 主题侧重                                             | 会话 ID（可点击打开历史对话）                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| 购物车 mock、流式渲染、dataModel 顺序                | [33019bce-07d5-405e-a730-b833a10a736a](33019bce-07d5-405e-a730-b833a10a736a) |
| 全链路、18 原子组件、dataModel 绑定                  | [dda0b595-c76c-4927-ac9a-378b17d88b88](dda0b595-c76c-4927-ac9a-378b17d88b88) |
| Store / Parser / Render、treeBuilder、buffer、stream | [e5eab54c-d24e-4b81-8e47-6cc692dcc10b](e5eab54c-d24e-4b81-8e47-6cc692dcc10b) |
| Store 实现、parser、开发环境问题                     | [34f4b6b9-ecd5-45b8-831b-f36febcd0a83](34f4b6b9-ecd5-45b8-831b-f36febcd0a83) |

---

## 一、项目启动与架构理解

1. 这个项目是做什么的？整体目标是什么？
2. A2UI 协议 v0.8 的核心概念有哪些（surface、component、dataModel 等）？
3. 从 Agent JSON 到屏幕渲染，完整数据流是怎样的？
4. 为什么建议实现顺序是 **store → parser → render**？
5. `packages/a2ui-core` 和 `packages/a2ui-react` 各自负责什么？
6. Playground（`web/a2ui-playground`）在整条链路里扮演什么角色？
7. `v0_8/json` 下的 schema 和 catalog 文件分别约束什么？
8. standard catalog 和 minimal catalog 有什么区别，该用哪个做 demo？

---

## 二、Store 层

9. Store 需要存哪些状态（surfaceMap、hydrateNodeMap、dataModelMap 等）？
10. 收到 `surfaceUpdate` 时 Store 应该怎么更新？
11. 收到 `dataModelUpdate` 时 Store 应该怎么更新？
12. `hydrateNodeMap` 和组件树的关系是什么？
13. Store 的 API 设计（subscribe、getState、dispatch）应该怎样？
14. 如何为 Store 写单元测试？用什么测试框架？
15. Store 测试跑不通 / 报错，怎么排查？
16. Mocha + Chai 在这个 monorepo 里怎么配置和运行？

---

## 三、Parser 与消息格式

17. `a2uiParser.parseMessage` 要解析哪些 message 类型？
18. `server_to_client.json` 里定义了哪些顶层字段？
19. 一条合法的 A2UI 消息长什么样？能给个最小例子吗？
20. Parser 解析失败时应该抛错还是返回 partial result？
21. Parser 和 Store 之间谁调用谁？
22. 如何为 parser 写测试？mock 消息从哪来？

---

## 四、TreeBuilder 与 dataModel

23. `buildComponentTree` 的输入输出是什么？
24. 静态 `children` 和 `children.template` 有什么区别？
25. **动态列表**（`children.template` + path）目前支持到什么程度？
26. dataModel 的 path 绑定（如 `/cart/items/0/name`）在 treeBuilder 里怎么解析？
27. 为什么 stream 模式下 path 字段会暂时为空？
28. `dataModelUpdate` 和 `surfaceUpdate` 的先后顺序为什么重要？

---

## 五、React 渲染层

29. `renderMap` 如何把 catalog 组件名映射到 React 组件？
30. 18 个 standard catalog 原子组件分别要渲染成什么 UI？
31. `renderComponentTree` 的 props 从哪里来（store、theme）？
32. Playground 里 **Render Preview** 和 **Simulate Stream** 为什么不能互相破坏？
33. `StreamFade` 是干什么的？为什么列表项会卡在 `opacity: 0`？
34. `markAllHydrateNodesMounted` 应该在什么时候调用？
35. 如何给每个原子组件单独做 demo 页面？

---

## 六、Buffer 与流式（Stream）

36. `JsonStreamBuffer` / `documentToMessages` 做什么？
37. 如何把一整份 JSON mock 拆成多条流式消息？
38. Stream 模拟时消息应该按什么顺序推送？
39. 购物车 stream 只有标题和总价、列表不显示——根因是什么？
40. 修复后：是否要先推 `dataModelUpdate` 再推 `surfaceUpdate`？
41. Buffer 相关测试要覆盖哪些场景？
42. Playground 里 Simulate Stream 的 UI 状态（loading / done）怎么管理？

---

## 七、Mock 与 Playground

43. 能否做一个 **shopping cart** 的完整 mock（TS + JSON）？
44. `shopping-cart.json` 被删了怎么恢复？
45. 如何在 Layout 里增加 **Shopping Cart** 入口？
46. mock 里的 `dataModel` 和组件 `path` 要怎么对齐？
47. 现有 mock（如 layout demos）的结构能否复用到新 mock？

---

## 八、Catalog、类型与协议文档

48. `minimal_catalog.json` 和 `standard_catalog_definition.json` 各包含哪些组件？
49. `renderer_standard_catalog_v0_8.json` 和 React `types.ts` 如何保持一致？
50. `a2ui_protocol.md` 里关于 streaming 的说明在哪里？
51. custom catalog 扩展需要改哪些文件（见 `custom_catalog_changes.md`）？
52. JSON schema 校验失败时如何定位是哪条消息不合规？

---

## 九、测试、规范与工程化

53. 修改 `a2ui-core` 后必须跑哪些测试？（见 `.cursor/rules/a2ui-core-tests.mdc`）
54. `shopping-cart-stream.test.ts` 应该断言什么？
55. monorepo 里 `pnpm` / `npm` 脚本怎么跑单个 package 的 test？
56. TypeScript 路径别名和 package 引用怎么配？
57. 开发时 Vite / HMR 报错怎么查？

---

## 附录：已解决的关键技术结论

便于对照上文「购物车 / Stream」类问题，记录当时结论（实现以代码为准）：

| 现象                    | 原因                                            | 处理方向                                                                 |
| ----------------------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| Stream 下 path 字段为空 | 晚到的 `dataModelUpdate`                        | `documentToMessages` 先 data 后 surface                                  |
| 仅标题+总价，列表透明   | `StreamFade` 定时器被频繁取消 + 未 mark mounted | 修复 `StreamFade` cleanup；stream `done` 时 `markAllHydrateNodesMounted` |
| 动态列表不展开          | `children.template` 在 treeBuilder 未完整实现   | 见 catalog 说明，待后续实现                                              |

**关键文件（查阅实现）：**

- `packages/a2ui-core/src/buffer/index.ts` — 流式消息拆分顺序
- `packages/a2ui-core/mock/shopping-cart.*` — 购物车 mock
- `packages/a2ui-react/src/components/StreamFade.tsx` — 流式淡入
- `web/a2ui-playground/src/App.tsx` — Playground 与 stream 结束状态
- `packages/a2ui-core/test/shopping-cart-stream.test.ts` — stream 回归测试

---

## 维护说明

- 新问题可继续按 **章节** 追加编号，或在对应章节下用子列表补充。
- 若需带 **日期**，可对每条问题标注会话 ID 或 transcript 文件 mtime。
- 若只要 **A2UI 技术问题**、不要 Cursor 计费类，可删除「第十节」。

_文档生成自 Agent 会话整理，措辞可能与原始提问略有出入，以 transcript 为准。_
