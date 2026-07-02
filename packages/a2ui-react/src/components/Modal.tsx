import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import {
  applyLocalDataModelUpdate,
  resolveSurfaceId,
} from '../action/dispatch';
import { findChildById } from './layoutUtils';
import {
  buildBooleanPathDataModelUpdate,
  normalizeOpenPathBinding,
} from './modalUtils';
import type { BooleanBinding } from './types';
import { resolveBoolean } from './utils';

export interface ModalProps {
  id?: string;
  entryPointChild: string;
  contentChild: string;
  /** When set, visibility follows data model at this path; entry click does not open the modal. */
  openPath?: BooleanBinding | string;
  children?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  id,
  entryPointChild,
  contentChild,
  openPath,
  children,
}) => {
  const dataModel = useA2uiDataModel();
  const openPathBinding = normalizeOpenPathBinding(openPath);
  const isBound = Boolean(openPathBinding?.path);
  const boundOpen = isBound
    ? resolveBoolean(openPathBinding, dataModel)
    : false;
  const [localOpen, setLocalOpen] = useState(false);
  const open = isBound ? boundOpen : localOpen;

  const entryPoint = findChildById(children, entryPointChild);
  const content = findChildById(children, contentChild);
  const surfaceId = resolveSurfaceId(undefined, id);

  const closeModal = () => {
    if (isBound && openPathBinding?.path && surfaceId) {
      applyLocalDataModelUpdate(
        buildBooleanPathDataModelUpdate(
          surfaceId,
          openPathBinding.path,
          false,
        ),
      );
      return;
    }
    setLocalOpen(false);
  };

  const openFromEntry = () => {
    if (!isBound) setLocalOpen(true);
  };

  return (
    <div id={id}>
      {entryPoint ? (
        isBound ? (
          <div style={{ display: 'inline-block' }}>{entryPoint}</div>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onClick={openFromEntry}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openFromEntry();
              }
            }}
            style={{ display: 'inline-block', cursor: 'pointer' }}
          >
            {entryPoint}
          </div>
        )
      ) : null}

      {open ? (
        <div
          role="presentation"
          onClick={closeModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 24,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 24,
              minWidth: 320,
              maxWidth: '90vw',
              maxHeight: '90vh',
              overflow: 'auto',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
            }}
          >
            {content}
            <div style={{ marginTop: 16, textAlign: 'right' }}>
              <button
                type="button"
                onClick={closeModal}
                style={{
                  padding: '8px 16px',
                  borderRadius: 6,
                  border: '1px solid #d9d9d9',
                  background: '#fff',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
