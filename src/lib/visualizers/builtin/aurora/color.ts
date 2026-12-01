/** Parse the CSS colors the palette produces into `rgba()` with an alpha. */
export function toRgba(color: string, alpha: number): string {
  const value = color.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const digits =
      hex[1].length === 3
        ? hex[1]
            .split("")
            .map((digit) => digit + digit)
            .join("")
        : hex[1];
    const r = parseInt(digits.slice(0, 2), 16);
    const g = parseInt(digits.slice(2, 4), 16);
    const b = parseInt(digits.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  const numbers = value.match(/-?[\d.]+%?/g);
  if (!numbers || numbers.length < 3) {
    return value;
  }

  if (value.startsWith("hsl")) {
    const hue = parseFloat(numbers[0]);
    const saturation = parseFloat(numbers[1]) / 100;
    const lightness = parseFloat(numbers[2]) / 100;
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const sector = (((hue % 360) + 360) % 360) / 60;
    const second = chroma * (1 - Math.abs((sector % 2) - 1));
    const match = lightness - chroma / 2;
    const [r, g, b] =
      sector < 1
        ? [chroma, second, 0]
        : sector < 2
          ? [second, chroma, 0]
          : sector < 3
            ? [0, chroma, second]
            : sector < 4
              ? [0, second, chroma]
              : sector < 5
                ? [second, 0, chroma]
                : [chroma, 0, second];
    return `rgba(${Math.round((r + match) * 255)}, ${Math.round(
      (g + match) * 255
    )}, ${Math.round((b + match) * 255)}, ${alpha})`;
  }

  return `rgba(${Math.round(parseFloat(numbers[0]))}, ${Math.round(
    parseFloat(numbers[1])
  )}, ${Math.round(parseFloat(numbers[2]))}, ${alpha})`;
}
