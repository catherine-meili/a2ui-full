export const A2UI_COMPONENT_ID_ATTR = 'data-a2ui-component-id';
export const A2UI_INTERACTIVE_ATTR = 'data-a2ui-interactive';

/** True when the event target is inside a native button or marked interactive A2UI control */
export function isInsideInteractiveElement(
  target: EventTarget | null,
  root?: HTMLElement | null,
): boolean {
  let el = target as HTMLElement | null;
  while (el && el !== root) {
    if (el.tagName === 'BUTTON') return true;
    if (el.getAttribute(A2UI_INTERACTIVE_ATTR) === 'true') return true;
    el = el.parentElement;
  }
  return false;
}

/** Walk DOM ancestors from event target to find the nearest A2UI component id */
export function findComponentIdFromEvent(
  event: Pick<MouseEvent, 'target'>,
  root?: HTMLElement | null,
): string | null {
  let el = event.target as HTMLElement | null;
  while (el && el !== root) {
    const id = el.getAttribute(A2UI_COMPONENT_ID_ATTR);
    if (id) return id;
    el = el.parentElement;
  }
  return null;
}
