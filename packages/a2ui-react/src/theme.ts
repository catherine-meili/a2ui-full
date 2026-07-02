/** Default A2UI primary when beginRendering.styles.primaryColor is absent */
export const A2UI_PRIMARY_FALLBACK = '#1677ff';

/** CSS variable set on preview container via surfaceStylesToCss */
export const A2UI_PRIMARY_VAR = `var(--a2ui-primary-color, ${A2UI_PRIMARY_FALLBACK})`;

/** Slightly darkened primary for headers / accents */
export const A2UI_PRIMARY_DARK_VAR = `color-mix(in srgb, ${A2UI_PRIMARY_VAR} 72%, #000)`;

/** Light tint for selected chip backgrounds */
export const A2UI_PRIMARY_TINT_VAR = `color-mix(in srgb, ${A2UI_PRIMARY_VAR} 12%, #fff)`;
