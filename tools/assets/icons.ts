import { mkdir, readdir, rm } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import sharp from 'sharp';

// --- Paths ---

const ROOT = resolve(import.meta.dirname, '../..');
const SOURCE_DIR = resolve(ROOT, 'tools/assets/source/icons');
const OUTPUT_DIR = resolve(ROOT, 'static/assets/icons');
const TAB_ICON = resolve(SOURCE_DIR, 'cat.png');
const TAB_OUTPUT = resolve(ROOT, 'static/icons/tab.png');

// --- Output ---

const ICON_SIZE = 144;
const QUALITY = 90;
const TAB_SIZE = 96;

// --- Main ---

async function main(): Promise<void> {
	const sources = (await readdir(SOURCE_DIR)).filter((name) => name.endsWith('.png')).sort();
	if (sources.length === 0) throw new Error('No icon sources found');
	await rm(OUTPUT_DIR, { recursive: true, force: true });
	await mkdir(OUTPUT_DIR, { recursive: true });
	for (const source of sources) {
		const id = basename(source, '.png');
		if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error(`Icon ${source} is not kebab-case`);
		const { size } = await sharp(resolve(SOURCE_DIR, source))
			.resize(ICON_SIZE, ICON_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
			.webp({ quality: QUALITY, alphaQuality: 100, effort: 6 })
			.toFile(resolve(OUTPUT_DIR, `${id}.webp`));
		console.log(`${id.padEnd(12)} ${String(size).padStart(7)} bytes`);
	}
	console.log(`Wrote ${sources.length} icons`);

	// --- Browser tab ---
	await sharp(TAB_ICON)
		.trim()
		.resize(TAB_SIZE, TAB_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
		.png({ compressionLevel: 9, palette: true, quality: 95 })
		.toFile(TAB_OUTPUT);
	console.log('Wrote the browser tab icon');
}

await main();
