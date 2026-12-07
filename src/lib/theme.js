// Converts a hex color (#7c3aed) to HSL channels string ("271 76% 53%")
// used by the CSS custom properties in index.css / tailwind.config.js.
export function hexToHslChannels(hex) {
  if (!hex || !hex.startsWith("#")) return null;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

// Applies custom theme colors from SiteSettings to CSS variables at runtime.
export function applyThemeColors(settings) {
  if (!settings) return;
  const root = document.documentElement;
  if (settings.primary_color) {
    const ch = hexToHslChannels(settings.primary_color);
    if (ch) {
      root.style.setProperty("--primary", ch);
      root.style.setProperty("--ring", ch);
      root.style.setProperty("--sidebar-primary", ch);
      root.style.setProperty("--sidebar-ring", ch);
    }
  }
  if (settings.button_color) {
    const ch = hexToHslChannels(settings.button_color);
    if (ch) root.style.setProperty("--accent", ch);
  }
  if (settings.secondary_color) {
    const ch = hexToHslChannels(settings.secondary_color);
    if (ch) root.style.setProperty("--secondary", ch);
  }
  if (settings.background_color) {
    const ch = hexToHslChannels(settings.background_color);
    if (ch) root.style.setProperty("--background", ch);
  }
}