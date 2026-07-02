import catalog from '../../mock/catalog.json';
import type { A2UIMessage } from '../parser';
import {
  asA2UIDocument,
  createMockOption,
  messagesFromDocument,
  type MockOption,
} from './loadMock';

import agentCallbackDocument from '../../mock/agent-callback.json';
import bindingProfileDocument from '../../mock/binding-profile.json';
import columnThreeTextDocument from '../../mock/column-three-text.json';
import localUpdateButtonDocument from '../../mock/local-update-button.json';
import nestedLayoutDocument from '../../mock/nested-layout.json';
import productCardBindingDocument from '../../mock/product-card-binding.json';
import shoppingCartDocument from '../../mock/shopping-cart.json';
import simpleTextDocument from '../../mock/simple-text.json';
import statusBadgeDemoDocument from '../../mock/status-badge-demo.json';
import sectionPanelNestedDemoDocument from '../../mock/section-panel-nested-demo.json';
import modalActionBoundDocument from '../../mock/modal-action-bound.json';

/**
 * Register every catalog document file here (one import per JSON).
 * To add a mock: 1) add *.json  2) add entry to catalog.json  3) add one line below.
 */
const DOCUMENT_BY_FILE: Record<string, unknown> = {
  'agent-callback.json': agentCallbackDocument,
  'binding-profile.json': bindingProfileDocument,
  'column-three-text.json': columnThreeTextDocument,
  'local-update-button.json': localUpdateButtonDocument,
  'nested-layout.json': nestedLayoutDocument,
  'product-card-binding.json': productCardBindingDocument,
  'shopping-cart.json': shoppingCartDocument,
  'simple-text.json': simpleTextDocument,
  'status-badge-demo.json': statusBadgeDemoDocument,
  'section-panel-nested-demo.json': sectionPanelNestedDemoDocument,
  'modal-action-bound.json': modalActionBoundDocument,
};

function resolveDocument(filename: string): A2UIMessage {
  const raw = DOCUMENT_BY_FILE[filename];
  if (!raw) {
    throw new Error(
      `Mock document "${filename}" is listed in catalog.json but not registered in src/mock/registry.ts DOCUMENT_BY_FILE`,
    );
  }
  return asA2UIDocument(raw);
}

/** Playground layout mocks: metadata from catalog.json, payload from *.json */
export const CATALOG_DOCUMENT_MOCKS: MockOption[] = catalog.mocks.map((entry) =>
  createMockOption(entry, resolveDocument(entry.document)),
);

export { bindingProfileDocument, shoppingCartDocument, localUpdateButtonDocument };

export const bindingProfileMessages = messagesFromDocument(
  asA2UIDocument(bindingProfileDocument),
);

export const BINDING_PROFILE_SURFACE_ID =
  asA2UIDocument(bindingProfileDocument).beginRendering?.surfaceId ??
  'surface-binding-profile';
