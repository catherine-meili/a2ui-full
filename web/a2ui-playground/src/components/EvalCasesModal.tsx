import type { CSSProperties } from 'react';
import { Button, Modal, Tag, Typography } from 'antd';
import { evalPrompts, formatEvalCaseTitle, type EvalPromptCase } from '../eval/evalPrompts';
import { storePreStyle } from '../playground/constants';

const { Text: AntText } = Typography;

const evalPreStyle: CSSProperties = {
  ...storePreStyle,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  tabSize: 4,
  maxHeight: 160,
};

export interface EvalCasesModalProps {
  open: boolean;
  onClose: () => void;
  onApply: (evalCase: EvalPromptCase) => void;
}

/** 评测参考 Case：展示 docs/a2ui-eval-prompts.json，支持一键填入对话输入框 */
export function EvalCasesModal({ open, onClose, onApply }: EvalCasesModalProps) {
  return (
    <Modal
      title="评测参考 Case"
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="close" type="primary" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={760}
      styles={{ body: { maxHeight: '70vh', overflowY: 'auto', paddingTop: 8 } }}
    >
      {evalPrompts.description ? (
        <AntText type="secondary" style={{ display: 'block', marginBottom: 16, fontSize: 12 }}>
          {evalPrompts.description}
        </AntText>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {evalPrompts.cases.map((evalCase, index) => (
          <div
            key={evalCase.id}
            style={{
              border: '1px solid #f0f0f0',
              borderRadius: 8,
              padding: '12px 14px',
              background: '#fff',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                <AntText strong style={{ fontSize: 14, flexShrink: 0 }}>
                  {formatEvalCaseTitle(index, evalCase.name)}
                </AntText>
                {evalCase.tags?.length ? (
                  <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4 }}>
                    {evalCase.tags.map((tag) => (
                      <Tag key={`${evalCase.id}-${tag}`} style={{ margin: 0, fontSize: 11 }}>
                        {tag}
                      </Tag>
                    ))}
                  </span>
                ) : null}
              </div>
              <Button
                type="link"
                size="small"
                style={{ flexShrink: 0, paddingInline: 0, color: '#1677ff' }}
                onClick={() => onApply(evalCase)}
              >
                一键应用
              </Button>
            </div>
            <pre style={evalPreStyle}>{evalCase.userPrompt}</pre>
          </div>
        ))}
      </div>
    </Modal>
  );
}
