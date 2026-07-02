# Client interaction extension — local data model updates (playground)

A2UI v0.8 defines a **unidirectional** server→client UI stream (`surfaceUpdate`, `dataModelUpdate`, …) and **client→server** events (`userAction`, `error`) over A2A. The baseline spec does **not** define how a client may update its data model without a server round-trip.

This document describes a **playground / a2ui-react renderer extension** used in `a2ui-full-playground` so demos can simulate full interactive flows (including local state) before a real agent backend is wired.

## Problem

- Form controls and buttons can fire actions, but the only standard outbound message is `userAction`, which expects the **server** to reply with new `dataModelUpdate` lines on the SSE stream.
- For local development, mocks, and offline playgrounds, we need to update bound fields (e.g. cart total) **immediately** without an agent.

## Solution overview

| `action.handler` | On click | Wire message |
|------------------|----------|--------------|
| `userAction` (default) | Resolve `action.context` → build `userAction` | Send via A2A to server |
| `localDataModelUpdate` | Apply `action.dataModelUpdate` via parser | **None** — client calls the same path as inbound `dataModelUpdate` |

`localDataModelUpdate` uses the **same payload shape** as server `dataModelUpdate` (see `server_to_client.json` and `client_to_server.json#/$defs/dataModelUpdatePayload`).

## Component action shape (extension)

Documented in [`../json/extensions/action_handler_extension.json`](../json/extensions/action_handler_extension.json).

Example — update cart total locally:

```json
{
  "name": "applyDiscount",
  "handler": "localDataModelUpdate",
  "dataModelUpdate": {
    "surfaceId": "surface-shopping-cart",
    "path": "/",
    "contents": [
      { "key": "total", "valueString": "Total: $250.00 (10% off)" }
    ]
  }
}
```

Example — standard server round-trip (unchanged v0.8 behavior):

```json
{
  "name": "checkout",
  "handler": "userAction",
  "context": [
    { "key": "surfaceId", "value": { "literalString": "surface-shopping-cart" } }
  ]
}
```

If `handler` is omitted, treat as `userAction`.

## Client event schema

[`../json/client_to_server.json`](../json/client_to_server.json) adds:

- **`localDataModelUpdate`** — same fields as `dataModelUpdate`; documented for typing and tooling. **Must not** be sent on A2A; only applied inside the renderer.

Wire-compatible outbound messages remain **`userAction`** and **`error`** only.

## a2ui-react implementation

1. **Button** calls `dispatchA2uiAction()` on click (see `packages/a2ui-react/src/action/`).
2. For `localDataModelUpdate`, the handler runs:

   ```ts
   a2uiParser.parseMessage({ dataModelUpdate: action.dataModelUpdate });
   ```

   This reuses store `applyDataModelUpdate`, binding refresh, and component tree rebuild — identical to a server-pushed update.

3. For `userAction`, the handler dispatches `CustomEvent('a2ui:userAction', { detail })` so the host app (playground) can POST to an API or log the payload.

4. **`CustomEvent('a2ui:action')`** is still fired for backward compatibility with a unified `{ handler, name, … }` detail.

## Sequence: local update

```mermaid
sequenceDiagram
    participant User
    participant Button
    participant ActionHandler
    participant Parser
    participant Store

    User->>Button: click
    Button->>ActionHandler: dispatchA2uiAction(action, componentId)
    ActionHandler->>Parser: parseMessage({ dataModelUpdate })
    Parser->>Store: applyDataModelUpdate
    Parser->>Parser: refreshSurfaceHydrateNodes
    Note over Store: UI re-renders with new bound values
```

## Sequence: server round-trip (standard v0.8)

```mermaid
sequenceDiagram
    participant User
    participant Button
    participant Host
    participant Server
    participant SSE

    User->>Button: click
    Button->>Host: a2ui:userAction
    Host->>Server: A2A userAction
    Server->>SSE: dataModelUpdate / surfaceUpdate
    SSE->>Host: JSONL stream
    Host->>Host: parseMessage → re-render
```

## Playground

`web/a2ui-playground` listens for `a2ui:userAction` (logs / future API) and relies on the built-in local handler for `localDataModelUpdate` (no extra App code required when using default `createDefaultActionListener`).

## Compatibility

- Agents and servers that only know v0.8 **ignore** `handler` / `dataModelUpdate` on actions if they validate against the standard catalog only.
- Renderers that do not implement this extension should treat unknown `handler` as `userAction` or reject at catalog validation time.
