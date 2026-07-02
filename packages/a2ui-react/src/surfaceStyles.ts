import type React from 'react';

/** Convert beginRendering.styles to inline CSS for preview containers */
export function surfaceStylesToCss(
  styles: Record<string, unknown> | undefined,
): React.CSSProperties {
  if (!styles) return {};

  const css: React.CSSProperties = {};
  if (typeof styles.font === 'string') {
    css.fontFamily = styles.font;
  }
  if (typeof styles.primaryColor === 'string') {
    (css as Record<string, string>)['--a2ui-primary-color'] = styles.primaryColor;
  }
  return css;
}
