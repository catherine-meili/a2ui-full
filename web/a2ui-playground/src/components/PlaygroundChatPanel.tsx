import type { Ref } from 'react';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { Button, Input, Spin, Switch, Typography } from 'antd';
import type { StreamSourceMode } from '../agentChatConstants';
import { CHAT_MESSAGES_MIN_HEIGHT, CHAT_PANEL_WIDTH } from '../playground/constants';
import type { ChatMessage } from '../playground/types';

const { Text: AntText } = Typography;

/**
 * 右侧 Agent 对话面板：吸顶标题、消息列表、图片上传与输入区。
 * 业务逻辑（发送 / SSE）仍由 App 编排，本组件只负责展示与事件回调。
 */
export interface PlaygroundChatPanelProps {
  chatScrollRef: Ref<HTMLDivElement>;
  chatInputRef: Ref<React.ComponentRef<typeof Input.TextArea>>;
  onboardingChatComposerRef: Ref<HTMLDivElement>;
  onboardingImageButtonRef: Ref<HTMLSpanElement>;
  onboardingLlmOnlySwitchRef: Ref<HTMLDivElement>;
  chatMessages: ChatMessage[];
  chatInput: string;
  chatLoading: boolean;
  chatStatusLine: string | null;
  pendingImages: string[];
  llmOnlyMode: boolean;
  streamSource: StreamSourceMode;
  pickMode: boolean;
  feedRunning: boolean;
  serverJsonLoading: boolean;
  onChatScroll: () => void;
  onReopenOnboarding: () => void;
  onLlmOnlyModeChange: (checked: boolean) => void;
  onChatInputChange: (value: string) => void;
  onChatPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onChatSend: () => void;
  onImageFiles: (files: FileList | File[] | null) => void;
  onRemovePendingImage: (index: number) => void;
}

export function PlaygroundChatPanel({
  chatScrollRef,
  chatInputRef,
  onboardingChatComposerRef,
  onboardingImageButtonRef,
  onboardingLlmOnlySwitchRef,
  chatMessages,
  chatInput,
  chatLoading,
  chatStatusLine,
  pendingImages,
  llmOnlyMode,
  streamSource,
  pickMode,
  feedRunning,
  serverJsonLoading,
  onChatScroll,
  onReopenOnboarding,
  onLlmOnlyModeChange,
  onChatInputChange,
  onChatPaste,
  onChatSend,
  onImageFiles,
  onRemovePendingImage,
}: PlaygroundChatPanelProps) {
  return (
    <div
      style={{
        width: CHAT_PANEL_WIDTH,
        flex: `0 0 ${CHAT_PANEL_WIDTH}px`,
        alignSelf: 'stretch',
        borderLeft: '1px solid #f0f0f0',
        background: '#fafafa',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden',
      }}
    >
      {/* 吸顶：Agent 对话标题 + 仅模型对话开关 */}
      <div
        style={{
          flexShrink: 0,
          padding: '12px 12px 0',
          background: '#fafafa',
          zIndex: 1,
        }}
      >
        <div
          style={{
            background: '#fff',
            borderRadius: 8,
            border: '1px solid #eee',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 12px',
            }}
          >
            <AntText strong style={{ fontSize: 14, flexShrink: 0 }}>
              Agent 对话
            </AntText>
            <Button
              type="text"
              size="small"
              icon={<QuestionCircleOutlined />}
              onClick={onReopenOnboarding}
              style={{ padding: '0 4px', height: 22, fontSize: 12, color: '#8c8c8c' }}
              title="重新查看使用引导"
            >
              使用引导
            </Button>
            <div style={{ flex: 1 }} />
            <div
              ref={onboardingLlmOnlySwitchRef}
              style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
            >
              <AntText type="secondary" style={{ fontSize: 12 }}>
                仅模型对话
              </AntText>
              <Switch
                size="small"
                checked={llmOnlyMode}
                disabled={chatLoading}
                onChange={onLlmOnlyModeChange}
                title="开启后仅与 LLM 文字对话，不生成 A2UI、不更新左侧预览"
              />
            </div>
          </div>
          {!llmOnlyMode ? (
            <div
              style={{
                padding: '8px 12px 10px',
                borderTop: '1px solid #f5f5f5',
              }}
            >
              <AntText type="secondary" style={{ fontSize: 12, lineHeight: 1.5 }}>
                左侧为 A2UI 预览；服务端将按段 JSONL 协议切片推送（事件 a2ui.jsonl.chunk）。
              </AntText>
            </div>
          ) : null}
        </div>
      </div>

      {/* 消息列表 */}
      <div
        ref={chatScrollRef}
        onScroll={onChatScroll}
        style={{
          flex: '1 1 0',
          minHeight: CHAT_MESSAGES_MIN_HEIGHT,
          overflowY: 'auto',
          padding: 12,
        }}
      >
        <div
          style={{
            padding: 8,
            background: '#fff',
            borderRadius: 8,
            border: '1px solid #eee',
            minHeight: '100%',
            boxSizing: 'border-box',
          }}
        >
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              style={{
                marginBottom: 12,
                textAlign: msg.role === 'user' ? 'right' : 'left',
              }}
            >
              <AntText
                style={{
                  display: 'inline-block',
                  maxWidth: '90%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: msg.role === 'user' ? '#e6f4ff' : 'rgb(246, 248, 250)',
                  color: msg.role === 'user' ? '#262626' : undefined,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {msg.content}
              </AntText>
              {msg.images?.length ? (
                <div
                  style={{
                    marginTop: 6,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 6,
                    justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  {msg.images.map((src, index) => (
                    <img
                      key={`${msg.id}-img-${index}`}
                      src={src}
                      alt=""
                      style={{
                        width: 72,
                        height: 72,
                        objectFit: 'cover',
                        borderRadius: 6,
                        border: '1px solid #eee',
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ))}
          {chatLoading ? (
            <div style={{ textAlign: 'center', padding: 8 }}>
              <Spin size="small" /> <AntText type="secondary"> 正在生成…</AntText>
            </div>
          ) : null}
        </div>
      </div>

      {/* 输入区：图片 + 文本 + 发送 */}
      <div
        style={{
          flexShrink: 0,
          borderTop: '1px solid #f0f0f0',
          background: '#fafafa',
          boxSizing: 'border-box',
          padding: '8px 12px 10px',
        }}
      >
        {chatStatusLine ? (
          <AntText type="secondary" style={{ display: 'block', marginBottom: 6, fontSize: 12 }}>
            {chatStatusLine}
          </AntText>
        ) : null}
        {pendingImages.length > 0 ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 6,
              marginBottom: 8,
            }}
          >
            {pendingImages.map((src, index) => (
              <div key={`pending-${index}`} style={{ position: 'relative' }}>
                <img
                  src={src}
                  alt=""
                  style={{
                    width: 56,
                    height: 56,
                    objectFit: 'cover',
                    borderRadius: 6,
                    border: '1px solid #ddd',
                  }}
                />
                <Button
                  size="small"
                  type="text"
                  danger
                  style={{
                    position: 'absolute',
                    top: -8,
                    right: -8,
                    minWidth: 20,
                    width: 20,
                    height: 20,
                    padding: 0,
                    lineHeight: '20px',
                    fontSize: 12,
                  }}
                  onClick={() => onRemovePendingImage(index)}
                >
                  ×
                </Button>
              </div>
            ))}
          </div>
        ) : null}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 8,
          }}
          onDragOver={(e) => {
            if (llmOnlyMode || streamSource !== 'llm') return;
            e.preventDefault();
          }}
          onDrop={(e) => {
            if (llmOnlyMode || streamSource !== 'llm') return;
            e.preventDefault();
            onImageFiles(e.dataTransfer.files);
          }}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            id="a2ui-chat-image-input"
            onChange={(e) => {
              onImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <span ref={onboardingImageButtonRef} style={{ display: 'inline-flex', flexShrink: 0 }}>
            <Button
              size="small"
              disabled={chatLoading || llmOnlyMode || streamSource !== 'llm'}
              onClick={() => document.getElementById('a2ui-chat-image-input')?.click()}
              style={{ height: 32 }}
              title="上传参考图片（多模态）"
            >
              图片
            </Button>
          </span>
          <div
            ref={onboardingChatComposerRef}
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 8,
              flex: 1,
              minWidth: 0,
            }}
          >
            <Input.TextArea
              ref={chatInputRef}
              value={chatInput}
              onChange={(e) => onChatInputChange(e.target.value)}
              onPaste={onChatPaste}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  void onChatSend();
                }
              }}
              placeholder={
                llmOnlyMode
                  ? 'LLM 对话测试：Enter 发送'
                  : streamSource === 'llm'
                    ? pickMode
                      ? '点击左侧组件填入 @id，再描述修改，Enter 发送'
                      : '描述 UI 或上传图片，Enter 发送'
                    : '输入消息，Enter 发送，Shift+Enter 换行'
              }
              autoSize={{ minRows: 1, maxRows: 4 }}
              disabled={chatLoading}
              style={{ flex: 8, minWidth: 0 }}
            />
            <Button
              type="primary"
              size="small"
              onClick={() => void onChatSend()}
              loading={chatLoading}
              disabled={feedRunning || serverJsonLoading}
              style={{ flex: 2, minWidth: 0, height: 32 }}
            >
              发送
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
