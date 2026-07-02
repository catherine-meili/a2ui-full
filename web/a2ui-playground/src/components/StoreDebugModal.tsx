import { Button, Collapse, Modal, Typography } from 'antd';
import { storePreStyle } from '../playground/constants';
import type { StoreViewSnapshot } from '../storeSnapshot';

const { Text: AntText } = Typography;

/** 调试弹窗：展示 a2ui-core Store 快照（dataModel / hydrateNode / surface 等） */
export interface StoreDebugModalProps {
  open: boolean;
  storeSnapshot: StoreViewSnapshot | null;
  onClose: () => void;
  onRefresh: () => void;
}

export function StoreDebugModal({
  open,
  storeSnapshot,
  onClose,
  onRefresh,
}: StoreDebugModalProps) {
  return (
    <Modal
      title="A2UI Store"
      open={open}
      onCancel={onClose}
      footer={[
        <Button key="refresh" onClick={onRefresh}>
          刷新
        </Button>,
        <Button key="close" type="primary" onClick={onClose}>
          关闭
        </Button>,
      ]}
      width={860}
    >
      {!storeSnapshot ? (
        <AntText type="secondary">Store 尚未初始化</AntText>
      ) : (
        <Collapse
          defaultActiveKey={['dataModelMap', 'hydrateNodeMap', 'surfaceMap']}
          items={[
            {
              key: 'dataModelMap',
              label: `dataModelMap (${Object.keys(storeSnapshot.dataModelMap).length})`,
              children: (
                <pre style={storePreStyle}>
                  {JSON.stringify(storeSnapshot.dataModelMap, null, 2)}
                </pre>
              ),
            },
            {
              key: 'hydrateNodeMap',
              label: `hydrateNodeMap (${Object.keys(storeSnapshot.hydrateNodeMap).length})`,
              children: (
                <pre style={storePreStyle}>
                  {JSON.stringify(storeSnapshot.hydrateNodeMap, null, 2)}
                </pre>
              ),
            },
            {
              key: 'surfaceMap',
              label: `surfaceMap (${Object.keys(storeSnapshot.surfaceMap).length})`,
              children: (
                <pre style={storePreStyle}>{JSON.stringify(storeSnapshot.surfaceMap, null, 2)}</pre>
              ),
            },
            {
              key: 'errors',
              label: `errors (${storeSnapshot.errors.length})`,
              children: (
                <pre style={storePreStyle}>{JSON.stringify(storeSnapshot.errors, null, 2)}</pre>
              ),
            },
            {
              key: 'renderMapKeys',
              label: `renderMap keys (${storeSnapshot.renderMapKeys.length})`,
              children: (
                <pre style={storePreStyle}>
                  {JSON.stringify(storeSnapshot.renderMapKeys, null, 2)}
                </pre>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
