/** Screens store numbers that suit the eye. These are the amounts of light behind them. */
export const toLight = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

export const fromLight = (light: number) =>
  light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;

/** How much red, green and blue add to brightness. */
export const BRIGHTNESS = [0.2126, 0.7152, 0.0722] as const;
