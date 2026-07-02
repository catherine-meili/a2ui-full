import type { DataModelUpdate } from 'a2ui-core';
import type { ActionContextEntry, ActionDefinition } from '../components/types';

export type ActionHandlerType = 'userAction' | 'localDataModelUpdate';

/** Playground action; aligns with v0_8/json/extensions/action_handler_extension.json */
export type ExtendedActionDefinition = ActionDefinition;

export interface UserActionPayload {
  name: string;
  surfaceId: string;
  sourceComponentId: string;
  timestamp: string;
  context: Record<string, unknown>;
}

export interface DispatchA2uiActionParams {
  action: ExtendedActionDefinition;
  sourceComponentId?: string;
  surfaceId?: string;
}

export interface A2uiActionEventDetail {
  handler: ActionHandlerType;
  name: string;
  sourceComponentId?: string;
  surfaceId?: string;
  context?: ActionContextEntry[];
  userAction?: UserActionPayload;
  localDataModelUpdate?: DataModelUpdate;
}

export type A2uiActionListener = (detail: A2uiActionEventDetail) => void;
