import type { A2UIMessage } from 'a2ui-core';

interface ComponentEntry {
  id: string;
  component: Record<string, unknown>;
}

/** 从文档中提取第一组 Button + child Text 配对，供 prompt 作协议示例（非业务硬编码） */
export function extractButtonChildPattern(doc: A2UIMessage): ComponentEntry[] | null {
  const components = doc.surfaceUpdate?.components ?? [];
  const byId = new Map(components.map((entry) => [entry.id, entry]));

  for (const entry of components) {
    const buttonProps = entry.component.Button;
    if (!buttonProps || typeof buttonProps !== 'object' || Array.isArray(buttonProps)) {
      continue;
    }

    const childId = (buttonProps as { child?: unknown }).child;
    if (typeof childId !== 'string' || !childId) continue;

    const childEntry = byId.get(childId);
    if (!childEntry?.component.Text) continue;

    return [
      { id: entry.id, component: entry.component as Record<string, unknown> },
      { id: childEntry.id, component: childEntry.component as Record<string, unknown> },
    ];
  }

  return null;
}

export function formatButtonChildPatternSection(
  pattern: ComponentEntry[] | null,
  sourceLabel: string,
): string {
  if (!pattern) return '';

  return `

### Button 子节点协议（摘自 Playground mock「${sourceLabel}」）
- Button **没有** \`text\` 字段；可见文案必须来自 \`child\` 指向的 **独立 Text 组件**，且该 Text 的 \`id\` 必须出现在同一 \`surfaceUpdate.components\` 数组中。
- 推荐命名：\`{语义}-btn\` 与 \`{语义}-label\`（或 \`-text\`），\`Button.child\` 与 Text 的 \`id\` 一致；**文案与 action 按用户需求生成**，不要照抄示例 id/字面量。
- 输出前自检：每个 Button 的 \`child\` id 在 \`components\` 里都有对应 Text（或 Icon）节点。

\`\`\`json
${JSON.stringify(pattern, null, 2)}
\`\`\``;
}
