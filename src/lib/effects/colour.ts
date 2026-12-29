export type Rgb = readonly [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;
const cache = new Map<string, Rgb>();

function toLinear(channel: number): number {
	const value = channel / 255;
	return value < 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function linearRgb(hex: string): Rgb {
	const known = cache.get(hex);
	if (known !== undefined) return known;
	if (!HEX.test(hex)) throw new RangeError(`Not a six-digit hex colour: ${hex}`);
	const value = Number.parseInt(hex.slice(1), 16);
	const rgb: Rgb = [toLinear(value >> 16), toLinear((value >> 8) & 0xff), toLinear(value & 0xff)];
	cache.set(hex, rgb);
	return rgb;
}
