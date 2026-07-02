import { Button, Select, Typography } from 'antd';
import { ATOMIC_COMPONENT_MOCKS, CATALOG_DOCUMENT_MOCKS } from 'a2ui-core';
import { STREAM_SOURCE_OPTIONS, type StreamSourceMode } from '../agentChatConstants';
import { toolbarButtonStyle, toolbarControlStyle } from '../playground/constants';

const { Text: AntText } = Typography;

/** 左上协议模拟工具栏：Mock 选择、流式来源、调试按钮 */
export interface PlaygroundToolbarProps {
  selectedMockId: string | null;
  streamSource: StreamSourceMode;
  feedRunning: boolean;
  serverJsonLoading: boolean;
  chatLoading: boolean;
  llmOnlyMode: boolean;
  onMockChange: (mockId: string) => void;
  onStreamSourceChange: (mode: StreamSourceMode) => void;
  onSimulateStream: () => void;
  onServerJsonRun: () => void;
  onOpenStore: () => void;
  onOpenJson: () => void;
}

export function PlaygroundToolbar({
  selectedMockId,
  streamSource,
  feedRunning,
  serverJsonLoading,
  chatLoading,
  llmOnlyMode,
  onMockChange,
  onStreamSourceChange,
  onSimulateStream,
  onServerJsonRun,
  onOpenStore,
  onOpenJson,
}: PlaygroundToolbarProps) {
  return (
    <div
      style={{
        flexShrink: 0,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
      }}
    >
      <AntText type="secondary" style={{ fontSize: 13, marginRight: 2, flexShrink: 0 }}>
        协议模拟
      </AntText>
      <Select
        value={selectedMockId ?? undefined}
        placeholder="模拟场景"
        onChange={onMockChange}
        style={{ ...toolbarControlStyle, minWidth: 140, maxWidth: 160 }}
        disabled={feedRunning || serverJsonLoading || chatLoading || llmOnlyMode}
        options={[
          {
            label: '复合场景',
            options: CATALOG_DOCUMENT_MOCKS.map((mock) => ({
              value: mock.id,
              label: mock.label,
            })),
          },
          {
            label: '原子组件',
            options: ATOMIC_COMPONENT_MOCKS.map((mock) => ({
              value: mock.id,
              label: mock.label,
            })),
          },
        ]}
      />
      <Select
        value={streamSource}
        onChange={onStreamSourceChange}
        style={{ ...toolbarControlStyle, minWidth: 168, maxWidth: 200 }}
        disabled={chatLoading || llmOnlyMode}
        options={STREAM_SOURCE_OPTIONS}
        title="对话通道：LLM Agent 生成 UI；Server/Local 为协议回放模拟"
      />
      <Button
        style={toolbarButtonStyle}
        onClick={onSimulateStream}
        loading={feedRunning}
        disabled={serverJsonLoading || !selectedMockId}
        title="用本地 JSON 模拟 Agent SSE 字节流与逐条解析"
      >
        模拟流
      </Button>
      <Button
        style={toolbarButtonStyle}
        onClick={onServerJsonRun}
        loading={serverJsonLoading}
        disabled={feedRunning || chatLoading || llmOnlyMode || !selectedMockId}
        title="从服务端拉取当前模拟场景的 JSON（非流式，调试用）"
      >
        拉取
      </Button>
      <Button type="primary" style={toolbarButtonStyle} onClick={onOpenStore}>
        查看Store
      </Button>
      <Button style={toolbarButtonStyle} onClick={onOpenJson} disabled={llmOnlyMode}>
        JSON
      </Button>
    </div>
  );
}
