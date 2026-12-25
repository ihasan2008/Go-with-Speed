import { PAINT_COLORS, WHEEL_STYLES } from './CarConfig.js';

export class CarCustomization {
  static getPaintHex(colorIdOrHex, fallback = '#dc2626') {
    if (!colorIdOrHex) return fallback;
    if (colorIdOrHex.startsWith('#')) return colorIdOrHex;
    const match = PAINT_COLORS.find((c) => c.id === colorIdOrHex);
    return match ? match.hex : fallback;
  }

  static getWheelStyle(wheelId) {
    return WHEEL_STYLES.find((w) => w.id === wheelId) || WHEEL_STYLES[0];
  }
}
