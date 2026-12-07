import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			images: {
				sizes: [320, 640, 828, 1080, 1200, 1600],
				domains: ['f9slzwdn1duszthm.public.blob.vercel-storage.com'],
				remotePatterns: [
					{
						protocol: 'https',
						hostname: '^[^/]+\\.public\\.blob\\.vercel-storage\\.com$'
					}
				],
				formats: ['image/avif', 'image/webp'],
				minimumCacheTTL: 2592000
			}
		})
	}
};

export default config;
