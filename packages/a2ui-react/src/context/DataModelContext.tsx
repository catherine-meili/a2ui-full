import React, { createContext, useContext } from 'react';
import type { DataModel } from 'a2ui-core';

const A2uiDataModelContext = createContext<DataModel | undefined>(undefined);

export interface A2uiDataModelProviderProps {
  dataModel?: DataModel;
  children: React.ReactNode;
}

/** Optional runtime data model for components that still receive path bindings */
export function A2uiDataModelProvider({
  dataModel,
  children,
}: A2uiDataModelProviderProps) {
  return (
    <A2uiDataModelContext.Provider value={dataModel}>
      {children}
    </A2uiDataModelContext.Provider>
  );
}

export function useA2uiDataModel(): DataModel | undefined {
  return useContext(A2uiDataModelContext);
}
