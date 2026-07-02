import type React from 'react';
import type { DataModel } from 'a2ui-core';
import { getValueAtPath } from 'a2ui-core';
import type {
  BooleanBinding,
  NumberBinding,
  StringArrayBinding,
  StringBinding,
} from './types';

export function resolveString(
  binding?: StringBinding,
  dataModel?: DataModel,
): string {
  if (!binding) return '';
  if (binding.literalString !== undefined && binding.literalString !== '') {
    return binding.literalString;
  }
  if (binding.path && dataModel) {
    const value = getValueAtPath(dataModel, binding.path);
    return value == null ? '' : String(value);
  }
  return binding.path ?? '';
}

export function resolveBoolean(
  binding?: BooleanBinding,
  dataModel?: DataModel,
): boolean {
  if (!binding) return false;
  if (binding.literalBoolean !== undefined) return binding.literalBoolean;
  if (binding.path && dataModel) {
    const value = getValueAtPath(dataModel, binding.path);
    return Boolean(value);
  }
  return false;
}

export function resolveNumber(
  binding?: NumberBinding,
  dataModel?: DataModel,
): number {
  if (!binding) return 0;
  if (binding.literalNumber !== undefined) return binding.literalNumber;
  if (binding.path && dataModel) {
    const value = getValueAtPath(dataModel, binding.path);
    return typeof value === 'number' ? value : Number(value) || 0;
  }
  return 0;
}

export function resolveStringArray(
  binding?: StringArrayBinding,
  dataModel?: DataModel,
): string[] {
  if (!binding) return [];
  if (binding.literalArray !== undefined) return binding.literalArray;
  if (binding.path && dataModel) {
    const value = getValueAtPath(dataModel, binding.path);
    if (Array.isArray(value)) {
      return value.map((item) => String(item));
    }
  }
  return [];
}

export const distributionMap: Record<string, React.CSSProperties['justifyContent']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  spaceBetween: 'space-between',
  spaceAround: 'space-around',
  spaceEvenly: 'space-evenly',
};

export const alignmentMap: Record<string, React.CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
};
