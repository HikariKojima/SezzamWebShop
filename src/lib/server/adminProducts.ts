import { fail } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { put } from '@vercel/blob';

import {
	availabilityOptions,
	productArtOptions,
	productUnitTypeOptions,
	type ProductArtValue,
	type ProductAvailabilityValue,
	type ProductCategoryValue,
	type ProductUnitTypeValue
} from '$lib/adminOptions';
import { sanitizeImageUrl } from '$lib/images';
import { db } from '$lib/server/db';
import { categories, products } from '$lib/server/db/schema';

type ProductFormValues = {
	name: string;
	description: string;
	priceCents: number;
	originalPriceCents: number | null;
	unit: string;
	unitType: ProductUnitTypeValue;
	categoryId: ProductCategoryValue;
	tag: string;
	stockLabel: string;
	stockQuantity: number;
	availability: ProductAvailabilityValue;
	art: ProductArtValue;
	imageUrl: string | null;
	images: string | null;
	hasDualSide: boolean;
	active: boolean;
	sortOrder: number;
};

type ImageManifestEntry =
	| { type: 'existing'; url: string }
	| { type: 'new'; fileIndex: number };

async function uploadSingleFile(file: File): Promise<string | null> {
	if (!file || typeof file !== 'object' || !('size' in file) || file.size === 0) {
		return null;
	}

	const ext = (file.name.split('.').pop() || 'webp').toLowerCase();
	const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(ext) ? ext : 'webp';
	const safeBaseName = file.name
		.replace(/\.[^/.]+$/, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '-')
		.replace(/-+/g, '-')
		.slice(0, 40);

	const fileName = `${safeBaseName || 'proizvod'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;

	const blobToken =
		process.env.PublicBlob_READ_WRITE_TOKEN ||
		process.env.PUBLICBLOB_READ_WRITE_TOKEN ||
		process.env.BLOB_READ_WRITE_TOKEN;

	const storeId =
		process.env.PublicBlob_STORE_ID || process.env.PUBLICBLOB_STORE_ID || process.env.BLOB_STORE_ID;

	try {
		const blob = await put(`products/${fileName}`, file, {
			access: 'public',
			...(blobToken ? { token: blobToken } : {}),
			...(storeId ? { storeId } : {})
		});
		if (blob && blob.url) {
			return blob.url;
		}
	} catch (blobError) {
		console.warn(
			'Vercel Blob upload nije uspio (vjerovatno fali BLOB_READ_WRITE_TOKEN na Vercelu). Koristim Base64 fallback:',
			blobError
		);
		try {
			const buffer = Buffer.from(await file.arrayBuffer());
			const mimeType = file.type || 'image/webp';
			return `data:${mimeType};base64,${buffer.toString('base64')}`;
		} catch (fallbackError) {
			console.error('Greška pri kreiranju fallback slike:', fallbackError);
		}
	}
	return null;
}

const availabilityValues = availabilityOptions.map((option) => option.value);
const unitTypeValues = productUnitTypeOptions.map((option) => option.value);
const artValues = productArtOptions.map((option) => option.value);

function parseRequiredText(formData: FormData, key: string, maxLength: number) {
	const value = String(formData.get(key) ?? '').trim();
	if (!value || value.length > maxLength) return null;
	return value;
}

function parsePriceCents(value: FormDataEntryValue | null) {
	if (typeof value !== 'string') return null;

	const normalized = value.trim().replace(',', '.');
	if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

	const amount = Number(normalized);
	if (!Number.isFinite(amount) || amount < 0) return null;

	return Math.round(amount * 100);
}

function parseNonNegativeInteger(value: FormDataEntryValue | null) {
	if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return null;
	return Number(value);
}

function parseOption<T extends string>(
	value: FormDataEntryValue | null,
	allowedValues: readonly T[]
) {
	if (typeof value !== 'string') return null;
	return allowedValues.includes(value as T) ? (value as T) : null;
}

function parseImageManifest(raw: FormDataEntryValue | null): ImageManifestEntry[] | null {
	if (typeof raw !== 'string' || !raw.trim()) return null;

	try {
		const parsed = JSON.parse(raw) as unknown;
		if (!Array.isArray(parsed)) return null;

		const entries: ImageManifestEntry[] = [];
		for (const item of parsed) {
			if (!item || typeof item !== 'object') continue;
			const record = item as Record<string, unknown>;

			if (record.type === 'existing' && typeof record.url === 'string') {
				const cleanUrl = sanitizeImageUrl(record.url);
				if (cleanUrl) {
					entries.push({ type: 'existing', url: cleanUrl });
				}
			} else if (
				record.type === 'new' &&
				typeof record.fileIndex === 'number' &&
				Number.isInteger(record.fileIndex) &&
				record.fileIndex >= 0
			) {
				entries.push({ type: 'new', fileIndex: record.fileIndex });
			}
		}
		return entries;
	} catch {
		return null;
	}
}

export async function parseProductForm(formData: FormData) {
	const name = parseRequiredText(formData, 'name', 180);
	const description = parseRequiredText(formData, 'description', 2000);
	let priceCents = parsePriceCents(formData.get('price'));
	const rawOriginalPrice = parsePriceCents(formData.get('originalPrice'));
	let originalPriceCents = rawOriginalPrice && rawOriginalPrice > 0 ? rawOriginalPrice : null;

	// Normalize if user entered prices in reverse (e.g. entered discount price in originalPrice field)
	if (priceCents && originalPriceCents && originalPriceCents < priceCents) {
		const temp = priceCents;
		priceCents = originalPriceCents;
		originalPriceCents = temp;
	}

	const unit = parseRequiredText(formData, 'unit', 80);
	const unitType = parseOption(formData.get('unitType'), unitTypeValues);

	// Validate categoryId dynamically against the database categories table (supports newly created categories like "tapete")
	const rawCategoryId = String(formData.get('categoryId') ?? '').trim();
	let categoryId: string | null = null;
	if (rawCategoryId) {
		const [existingCategory] = await db
			.select({ id: categories.id })
			.from(categories)
			.where(eq(categories.id, rawCategoryId))
			.limit(1);

		if (existingCategory) {
			categoryId = existingCategory.id;
		}
	}

	const tag = parseRequiredText(formData, 'tag', 80);
	const stockLabel = parseRequiredText(formData, 'stockLabel', 80);
	const stockQuantity = parseNonNegativeInteger(formData.get('stockQuantity'));
	const availability = parseOption(formData.get('availability'), availabilityValues);
	const art = parseOption(formData.get('art'), artValues);
	const sortOrder = parseNonNegativeInteger(formData.get('sortOrder'));
	const hasDualSide =
		formData.get('hasDualSide') === 'true' || formData.get('hasDualSide') === 'on';

	// Validate required fields BEFORE uploading files so invalid forms fail fast without orphaned blobs
	const invalidFields: string[] = [];
	if (!name) invalidFields.push('Naziv');
	if (!description) invalidFields.push('Opis');
	if (priceCents === null) invalidFields.push('Cijena');
	if (!unit) invalidFields.push('Jedinica mjere');
	if (!unitType) invalidFields.push('Tip jedinice');
	if (!categoryId) invalidFields.push('Kategorija');
	if (!tag) invalidFields.push('Značka (Tag)');
	if (!stockLabel) invalidFields.push('Interna napomena o stanju');
	if (stockQuantity === null) invalidFields.push('Količina na stanju');
	if (!availability) invalidFields.push('Status dostupnosti');
	if (!art) invalidFields.push('Ilustracija');
	if (sortOrder === null) invalidFields.push('Redoslijed prikaza');

	if (invalidFields.length > 0) {
		return fail(400, {
			error: `Provjerite sljedeća polja proizvoda: ${invalidFields.join(', ')}.`
		});
	}

	// Process newly uploaded files (can be multiple files under imageFiles or imageFile)
	const rawFiles = [...formData.getAll('imageFiles'), ...formData.getAll('imageFile')].filter(
		(fileCandidate): fileCandidate is File =>
			Boolean(
				fileCandidate &&
					typeof fileCandidate === 'object' &&
					'size' in fileCandidate &&
					(fileCandidate as File).size > 0
			)
	);

	const uploadedUrls: (string | null)[] = [];
	for (const file of rawFiles) {
		const uploadedUrl = await uploadSingleFile(file);
		uploadedUrls.push(sanitizeImageUrl(uploadedUrl));
	}

	// Build final ordered image list (never allowing transient browser blob: URLs)
	const manifest = parseImageManifest(formData.get('imageManifest'));
	let orderedImages: string[] = [];

	if (manifest !== null) {
		for (const entry of manifest) {
			if (entry.type === 'existing') {
				orderedImages.push(entry.url);
			} else {
				const uploaded = uploadedUrls[entry.fileIndex];
				if (uploaded) orderedImages.push(uploaded);
			}
		}
		// Include any uploaded files not referenced in manifest (safety fallback)
		for (const uploaded of uploadedUrls) {
			if (uploaded && !orderedImages.includes(uploaded)) {
				orderedImages.push(uploaded);
			}
		}
	} else {
		// Backward-compatible fallback for forms without imageManifest
		const existingImages: string[] = [];
		const rawExistingImages = formData.get('existingImages');
		if (typeof rawExistingImages === 'string' && rawExistingImages.trim()) {
			try {
				const parsed = JSON.parse(rawExistingImages);
				if (Array.isArray(parsed)) {
					for (const item of parsed) {
						const clean = sanitizeImageUrl(typeof item === 'string' ? item : null);
						if (clean) existingImages.push(clean);
					}
				}
			} catch {
				// Ignore malformed JSON
			}
		}

		const directImageUrl = sanitizeImageUrl(String(formData.get('imageUrl') ?? ''));
		if (directImageUrl && !existingImages.includes(directImageUrl)) {
			existingImages.push(directImageUrl);
		}

		orderedImages = [
			...existingImages,
			...uploadedUrls.filter((url): url is string => Boolean(url))
		];
	}

	const allImages = Array.from(new Set(orderedImages.filter((url) => Boolean(sanitizeImageUrl(url)))));
	const primaryImageUrl = allImages.length > 0 ? allImages[0] : null;
	const serializedImages = allImages.length > 0 ? JSON.stringify(allImages) : null;

	const values: ProductFormValues = {
		name: name!,
		description: description!,
		priceCents: priceCents!,
		originalPriceCents,
		unit: unit!,
		unitType: unitType!,
		categoryId: categoryId!,
		tag: tag!,
		stockLabel: stockLabel!,
		stockQuantity: stockQuantity!,
		availability: availability!,
		art: art!,
		imageUrl: primaryImageUrl,
		images: serializedImages,
		hasDualSide,
		sortOrder: sortOrder!,
		active: formData.has('active')
	};

	return values;
}

function slugify(value: string) {
	const slug = value
		.toLowerCase()
		.replace(/đ/g, 'dj')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 90);

	return slug || 'proizvod';
}

export async function generateProductId(name: string) {
	const baseSlug = slugify(name);
	let candidate = baseSlug;
	let suffix = 2;

	while (true) {
		const existingProduct = await db
			.select({ id: products.id })
			.from(products)
			.where(eq(products.id, candidate))
			.limit(1);

		if (existingProduct.length === 0) return candidate;

		candidate = `${baseSlug}-${suffix}`;
		suffix += 1;
	}
}
