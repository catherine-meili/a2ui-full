import type { Ref } from 'react';
import { Button, Switch, Tag, Typography } from 'antd';
import type { ComponentTree } from 'a2ui-core';

const { Text: AntText } = Typography;

/** 预览区标题行：A2UI 预览 + 评测 case + 点选 @id 开关 */
export interface PlaygroundPreviewHeaderProps {
  llmOnlyMode: boolean;
  pickMode: boolean;
  pickedComponentId: string | null;
  componentTree: ComponentTree | null;
  chatLoading: boolean;
  pickIdControlRef: Ref<HTMLDivElement>;
  onOpenEvalCases: () => void;
  onPickModeChange: (checked: boolean) => void;
  onClearPickedId: () => void;
}

export function PlaygroundPreviewHeader({
  llmOnlyMode,
  pickMode,
  pickedComponentId,
  componentTree,
  chatLoading,
  pickIdControlRef,
  onOpenEvalCases,
  onPickModeChange,
  onClearPickedId,
}: PlaygroundPreviewHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 8,
      }}
    >
      <AntText strong style={{ fontSize: 14 }}>
        {llmOnlyMode ? 'LLM 对话测试' : 'A2UI 预览'}
      </AntText>
      {!llmOnlyMode ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button
            type="link"
            size="small"
            onClick={onOpenEvalCases}
            style={{ padding: 0, height: 'auto', fontSize: 12, color: '#1677ff' }}
          >
            评测参考case
          </Button>
          <div ref={pickIdControlRef} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {pickedComponentId ? (
              <Tag color="blue" closable style={{ margin: 0 }} onClose={onClearPickedId}>
                @{pickedComponentId}
              </Tag>
            ) : null}
            <AntText type="secondary" style={{ fontSize: 12 }}>
              点选 @id
            </AntText>
            <Switch
              size="small"
              checked={pickMode}
              onChange={(checked) => {
                onPickModeChange(checked);
                if (!checked) onClearPickedId();
              }}
              disabled={!componentTree || chatLoading}
              title="开启后点击预览区组件，将 @组件id 填入下方输入框"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
