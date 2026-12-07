/**
 * Cross-browser client-side image compressor using HTML Canvas.
 * Handles Safari/iOS (where canvas.toBlob(..., 'image/webp') silently falls back to uncompressed PNG!)
 * by inspecting the actual returned MIME type and falling back to JPEG when WebP encoding is unsupported.
 * Keeps product & banner images crisp and lightweight (~80-250 KB) before upload.
 */

export interface CompressionOptions {
	maxDimension?: number;
	quality?: number;
	maxFileSizeBytes?: number;
}

function canvasToBlob(
	canvas: HTMLCanvasElement,
	mimeType: string,
	quality: number
): Promise<Blob | null> {
	return new Promise((resolve) => {
		canvas.toBlob((blob) => resolve(blob), mimeType, quality);
	});
}

function drawResizedCanvas(img: HTMLImageElement, maxDimension: number): HTMLCanvasElement {
	let width = img.naturalWidth || img.width;
	let height = img.naturalHeight || img.height;

	if (width > maxDimension || height > maxDimension) {
		if (width > height) {
			height = Math.round((height * maxDimension) / width);
			width = maxDimension;
		} else {
			width = Math.round((width * maxDimension) / height);
			height = maxDimension;
		}
	}

	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, width);
	canvas.height = Math.max(1, height);

	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
	}

	return canvas;
}

async function encodeCompressedBlob(
	canvas: HTMLCanvasElement,
	quality: number
): Promise<{ blob: Blob; mimeType: 'image/webp' | 'image/jpeg'; ext: 'webp' | 'jpg' } | null> {
	// Try WebP first; Safari silently returns image/png when WebP canvas encoding is unsupported
	const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
	if (webpBlob && webpBlob.type === 'image/webp') {
		return { blob: webpBlob, mimeType: 'image/webp', ext: 'webp' };
	}

	// Reliable universal fallback: JPEG (supported in 100% of browsers including iOS Safari)
	const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
	if (jpegBlob && jpegBlob.type === 'image/jpeg') {
		return { blob: jpegBlob, mimeType: 'image/jpeg', ext: 'jpg' };
	}

	return null;
}

export async function compressImage(file: File, options: CompressionOptions = {}): Promise<File> {
	const {
		maxDimension = 1200,
		quality = 0.78,
		maxFileSizeBytes = 300 * 1024
	} = options;

	// Only process raster images; leave SVGs or gifs alone
	if (
		!file.type.startsWith('image/') ||
		file.type === 'image/svg+xml' ||
		file.type === 'image/gif'
	) {
		return file;
	}

	const objectUrl = URL.createObjectURL(file);

	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const image = new Image();
			image.onload = () => resolve(image);
			image.onerror = () => reject(new Error('Datoteka nije ispravna slika ili je oštećena.'));
			image.src = objectUrl;
		});

		const naturalWidth = img.naturalWidth || img.width;
		const naturalHeight = img.naturalHeight || img.height;

		if (naturalWidth === 0 || naturalHeight === 0) {
			throw new Error('Slika ima neispravne dimenzije.');
		}

		let canvas = drawResizedCanvas(img, maxDimension);
		let encoded = await encodeCompressedBlob(canvas, quality);

		// Second pass if still heavier than target size
		if (encoded && encoded.blob.size > maxFileSizeBytes) {
			const smallerDimension = Math.min(maxDimension, 960);
			if (smallerDimension < maxDimension && (naturalWidth > smallerDimension || naturalHeight > smallerDimension)) {
				canvas = drawResizedCanvas(img, smallerDimension);
			}
			const tighter = await encodeCompressedBlob(canvas, Math.max(0.62, quality - 0.14));
			if (tighter && tighter.blob.size < encoded.blob.size) {
				encoded = tighter;
			}
		}

		if (!encoded) {
			return file;
		}

		// Keep original ONLY if it's already small in bytes and smaller than compressed result
		if (file.size <= maxFileSizeBytes && encoded.blob.size >= file.size) {
			return file;
		}

		const baseName = file.name.replace(/\.[^/.]+$/, '').trim() || 'proizvod';
		const newFileName = `${baseName}.${encoded.ext}`;

		return new File([encoded.blob], newFileName, {
			type: encoded.mimeType,
			lastModified: Date.now()
		});
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}
