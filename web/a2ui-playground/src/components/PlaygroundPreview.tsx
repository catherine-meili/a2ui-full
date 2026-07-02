import React from 'react';
import { Alert, Typography } from 'antd';
import type { ComponentTree } from 'a2ui-core';
import { A2UI_COMPONENT_ID_ATTR } from 'a2ui-react';

const { Text: AntText } = Typography;

export interface PlaygroundPreviewProps {
  previewContainerRef: React.Ref<HTMLDivElement>;
  previewElement: React.ReactElement | null;
  previewPlaceholder: string | null;
  previewWarning: string | null;
  showLlmConfigBanner: boolean;
  onDismissPreviewWarning: () => void;
  pickMode: boolean;
  llmOnlyMode: boolean;
  componentTree: ComponentTree | null;
  previewPrimaryColor: string;
  surfacePreviewStyle: React.CSSProperties;
  onPreviewPick: (event: React.MouseEvent<HTMLDivElement>) => void;
}

export function PlaygroundPreview({
  previewContainerRef,
  previewElement,
  previewPlaceholder,
  previewWarning,
  showLlmConfigBanner,
  onDismissPreviewWarning,
  pickMode,
  llmOnlyMode,
  componentTree,
  previewPrimaryColor,
  surfacePreviewStyle,
  onPreviewPick,
}: PlaygroundPreviewProps) {
  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {previewWarning ? (
        <Alert
          type="warning"
          showIcon
          closable
          message={previewWarning}
          onClose={onDismissPreviewWarning}
          style={{ marginBottom: 8 }}
        />
      ) : null}
      {showLlmConfigBanner ? (
        <Alert
          type="info"
          showIcon
          message="LLM 未配置"
          description="在仓库根目录 .env 设置 OPENAI_API_KEY 后可通过 Agent 生成 UI；调试时可使用「协议模拟」与「模拟流」。"
          style={{ marginBottom: 8 }}
        />
      ) : null}
      {pickMode && !llmOnlyMode && componentTree ? (
        <AntText
          type="secondary"
          style={{ display: 'block', fontSize: 12, marginBottom: 8 }}
        >
          开启后点击预览中的组件，将 @id 填入输入框
        </AntText>
      ) : null}
      {pickMode && !llmOnlyMode ? (
        <style>{`
          .a2ui-preview-pick-mode [${A2UI_COMPONENT_ID_ATTR}] {
            cursor: pointer;
          }
          .a2ui-preview-pick-mode [${A2UI_COMPONENT_ID_ATTR}]:hover {
            outline: 2px solid ${previewPrimaryColor};
            outline-offset: 2px;
          }
          .a2ui-preview-pick-mode [${A2UI_COMPONENT_ID_ATTR}][data-a2ui-picked="true"] {
            outline: 2px solid #52c41a;
            outline-offset: 2px;
          }
        `}</style>
      ) : null}
      <div
        ref={previewContainerRef}
        className={pickMode && !llmOnlyMode ? 'a2ui-preview-pick-mode' : undefined}
        onClickCapture={onPreviewPick}
        style={{
          flex: 1,
          minHeight: 0,
          padding: 12,
          border:
            pickMode && !llmOnlyMode
              ? `1px dashed ${previewPrimaryColor}`
              : '1px dashed #d9d9d9',
          borderRadius: 8,
          overflow: 'auto',
          background: '#fff',
          ...surfacePreviewStyle,
        }}
      >
        {previewElement ??
          (previewPlaceholder ? (
            <AntText type="secondary" style={{ fontSize: 13 }}>
              {previewPlaceholder}
            </AntText>
          ) : null)}
      </div>
    </div>
  );
}
