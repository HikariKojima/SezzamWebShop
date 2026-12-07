import { error } from '@sveltejs/kit';
import { asc, eq } from 'drizzle-orm';

import { requireAdminSession } from '$lib/server/adminAuth';
import { sanitizeProductImages } from '$lib/images';
import { parseProductForm } from '$lib/server/adminProducts';
import { db } from '$lib/server/db';
import { categories, products } from '$lib/server/db/schema';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, params }) => {
	requireAdminSession(cookies);

	const [product] = await db.select().from(products).where(eq(products.id, params.id)).limit(1);

	if (!product) {
		error(404, 'Proizvod nije pronadjen.');
	}

	const allCategories = await db
		.select({
			id: categories.id,
			name: categories.name
		})
		.from(categories)
		.orderBy(asc(categories.sortOrder));

	const cleanMedia = sanitizeProductImages(product.imageUrl, product.images);

	return {
		product: {
			...product,
			imageUrl: cleanMedia.imageUrl,
			images: cleanMedia.images.length > 0 ? JSON.stringify(cleanMedia.images) : null,
			price: product.priceCents / 100,
			originalPrice: product.originalPriceCents ? product.originalPriceCents / 100 : null
		},
		categories: allCategories
	};
};

export const actions: Actions = {
	default: async ({ cookies, params, request }) => {
		requireAdminSession(cookies);

		const formData = await request.formData();
		const parsedProduct = await parseProductForm(formData);

		if ('status' in parsedProduct) return parsedProduct;

		await db
			.update(products)
			.set({
				...parsedProduct,
				updatedAt: new Date()
			})
			.where(eq(products.id, params.id));

		return { success: true, message: 'Proizvod je sacuvan.' };
	}
};
