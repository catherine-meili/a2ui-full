import { Button, Collapse, Modal, Tabs, Typography } from 'antd';
import { storePreStyle } from '../playground/constants';
import type { ProtocolSnapshot } from '../protocolSnapshot';

const { Text: AntText } = Typography;

/** 调试弹窗：展示当前轮次的 A2UI Document JSON / JSONL */
export interface ProtocolJsonModalProps {
  open: boolean;
  protocolSnapshot: ProtocolSnapshot | null;
  protocolJsonTab: 'document' | 'jsonl';
  onClose: () => void;
  onTabChange: (tab: 'document' | 'jsonl') => void;
  onCopy: () => void;
  onRefreshStore: () => void;
}

export function ProtocolJsonModal({
  open,
  protocolSnapshot,
  protocolJsonTab,
  onClose,
  onTabChange,
  onCopy,
  onRefreshStore,
}: ProtocolJsonModalProps) {
  return (
    <Modal
      title="A2UI 协议 JSON"
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="copy" disabled={!protocolSnapshot} onClick={onCopy}>
          {protocolJsonTab === 'document' ? '复制 Document JSON' : '复制 JSONL'}
        </Button>,
        <Button key="refresh-store" onClick={onRefreshStore}>
          刷新 Store 快照
        </Button>,
        <Button key="close" type="primary" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={860}
    >
      {!protocolSnapshot ? (
        <AntText type="secondary">
          暂无协议数据。请通过 Agent 对话生成 UI，或选择模拟场景后点击「模拟流」。
        </AntText>
      ) : (
        <>
          <AntText type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            来源：{protocolSnapshot.source} · {protocolSnapshot.messageCount} 条消息
          </AntText>
          <Tabs
            activeKey={protocolJsonTab}
            onChange={(key) => onTabChange(key as 'document' | 'jsonl')}
            items={[
              {
                key: 'document',
                label: 'Document JSON',
                children: <pre style={storePreStyle}>{protocolSnapshot.documentJson}</pre>,
              },
              {
                key: 'jsonl',
                label: 'JSONL（接口流）',
                children: <pre style={storePreStyle}>{protocolSnapshot.jsonl}</pre>,
              },
            ]}
          />
        </>
      )}
    </Modal>
  );
}
