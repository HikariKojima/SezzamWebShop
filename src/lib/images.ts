import { dev } from '$app/environment';

export type OptimizedImageWidth = 320 | 640 | 828 | 1080 | 1200 | 1600;

const VERCEL_BLOB_HOST_PATTERN = /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//i;

export function isTransientBlobUrl(url: string | null | undefined): boolean {
	if (!url) return false;
	return url.trim().toLowerCase().startsWith('blob:');
}

export function sanitizeImageUrl(url: string | null | undefined): string | null {
	if (typeof url !== 'string') return null;
	const trimmed = url.trim();
	if (!trimmed || isTransientBlobUrl(trimmed)) return null;
	return trimmed;
}

export function sanitizeProductImages(
	imageUrl: string | null | undefined,
	imagesInput: string | string[] | null | undefined
): { imageUrl: string | null; images: string[] } {
	const rawList: string[] = [];

	if (Array.isArray(imagesInput)) {
		for (const item of imagesInput) {
			const clean = sanitizeImageUrl(item);
			if (clean) rawList.push(clean);
		}
	} else if (typeof imagesInput === 'string' && imagesInput.trim()) {
		try {
			const parsed = JSON.parse(imagesInput) as unknown;
			if (Array.isArray(parsed)) {
				for (const item of parsed) {
					const clean = sanitizeImageUrl(typeof item === 'string' ? item : null);
					if (clean) rawList.push(clean);
				}
			}
		} catch {
			// Ignore malformed JSON
		}
	}

	const cleanPrimary = sanitizeImageUrl(imageUrl);
	if (cleanPrimary && !rawList.includes(cleanPrimary)) {
		rawList.unshift(cleanPrimary);
	}

	const deduped = Array.from(new Set(rawList));
	return {
		imageUrl: deduped[0] ?? null,
		images: deduped
	};
}

export function isOptimizableImageUrl(url: string): boolean {
	if (url.startsWith('/images/')) return true;
	return VERCEL_BLOB_HOST_PATTERN.test(url);
}

export function optimizeImageUrl(
	url: string | null | undefined,
	width: OptimizedImageWidth,
	quality = 75
): string {
	const clean = sanitizeImageUrl(url);
	if (!clean) return '';

	if (dev || !isOptimizableImageUrl(clean)) {
		return clean;
	}

	return `/_vercel/image?url=${encodeURIComponent(clean)}&w=${width}&q=${quality}`;
}

export function handleOptimizedImageError(
	event: Event,
	fallbackUrl: string | null | undefined
): void {
	const img = event.currentTarget as HTMLImageElement | null;
	const cleanFallback = sanitizeImageUrl(fallbackUrl);
	if (!img || !cleanFallback || img.dataset.fallbackApplied === '1') return;

	if (img.src !== cleanFallback) {
		img.dataset.fallbackApplied = '1';
		img.srcset = '';
		img.src = cleanFallback;
	}
}
