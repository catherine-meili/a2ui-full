import { createA2uiStore, type RenderMap } from './store';
import { a2uiParser } from './parser';
import type { ComponentTree } from './treeBuilder';

export * from './store';
export * from './parser';
export * from './treeBuilder';
export * from './buffer';
export * from './dataModel';
export * from './document/mergeDocuments';
export * from './mock';
export * from './agent/chatMode';

export type RenderTreeFunction = (tree: ComponentTree | null) => void;

export interface A2uiInitOptions {
  renderMap?: RenderMap;
  /** parse 完成后 SDK 内部调用，用于挂载/更新组件树 */
  renderTree?: RenderTreeFunction;
}

export function init(options: A2uiInitOptions = {}) {
  const store = createA2uiStore();

  if (options.renderMap) {
    store.getState().setRenderMap(options.renderMap);
  }

  a2uiParser.setStore(store);
  a2uiParser.setRenderTree(options.renderTree ?? null);

  return store;
}
