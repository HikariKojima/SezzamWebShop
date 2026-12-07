<script lang="ts">
	import { resolve } from '$app/paths';
	import { handleOptimizedImageError, optimizeImageUrl, sanitizeImageUrl } from '$lib/images';
	import type { SiteSettings } from '$lib/types/settings';

	let { settings }: { settings?: SiteSettings } = $props();

	let tagline = $derived(settings?.heroTagline || 'WPC Decking, SPC/LVT, Podne i Zidne Obloge');
	let title = $derived(
		settings?.heroTitle || 'Vrhunski decking, podne i zidne obloge za vaš prostor.'
	);
	let subtitle = $derived(
		settings?.heroSubtitle ||
			'Specijalizovani za WPC kompozitni decking za terase, balkone i bazene, moderne SPC i LVT podne obloge, te dekorativne zidne obloge. Dugotrajnost, UV i vlagootpornost bez potrebe za lakiranjem.'
	);
	let phone = $derived(settings?.contactPhone || '+38761069798');
	let heroImage = $derived(sanitizeImageUrl(settings?.heroImageUrl));
</script>

<section class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-12 lg:py-12">
	<div
		class="grid overflow-hidden rounded-3xl border border-[#c3c8c1] bg-white shadow-sm lg:min-h-105 lg:grid-cols-[1fr_1.05fr]"
	>
		<div class="flex flex-col justify-center px-6 py-10 sm:px-12 lg:py-14">
			<p class="mb-5 text-xs font-bold uppercase tracking-wider text-[#4d6453]">
				{tagline}
			</p>
			<h1 class="max-w-xl text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-[#061b0e]">
				{title}
			</h1>
			<p class="mt-6 max-w-lg text-sm sm:text-base lg:text-lg leading-relaxed text-[#434843]">
				{subtitle}
			</p>
			<div class="mt-8 flex flex-col gap-3 sm:flex-row">
				<a
					href={resolve('/#materijali')}
					class="inline-flex h-14 items-center justify-center rounded-full bg-[#1b3022] px-8 text-sm font-bold text-white shadow-[0_18px_40px_rgba(27,48,34,0.16)] transition hover:bg-[#061b0e]"
				>
					Pregledaj ponudu
				</a>
				<a
					href={`tel:${phone.replace(/\s+/g, '')}`}
					class="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-[#737973] px-8 text-sm font-bold text-[#1b1c1a] transition hover:border-[#1b3022] hover:bg-[#efeeeb]"
				>
					<span>Pozovite za savjet</span>
				</a>
			</div>
		</div>

		<div
			class="hero-visual min-h-75 border-t border-[#e3e2e0] bg-[#efeeeb] lg:border-l lg:border-t-0 relative overflow-hidden"
		>
			{#if heroImage}
				<img
					src={optimizeImageUrl(heroImage, 1200, 86)}
					srcset={`${optimizeImageUrl(heroImage, 640, 84)} 640w, ${optimizeImageUrl(heroImage, 828, 85)} 828w, ${optimizeImageUrl(heroImage, 1200, 86)} 1200w`}
					sizes="(max-width: 1024px) 100vw, 52vw"
					alt="Sezzam WPC Decking"
					class="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
					fetchpriority="high"
					decoding="async"
					loading="eager"
					onerror={(e) => handleOptimizedImageError(e, heroImage)}
				/>
			{:else}
				<div class="material-stack" aria-hidden="true">
					<div class="beam beam-top"></div>
					<div class="beam beam-mid"></div>
					<div class="beam beam-low"></div>
					<div class="block-grid">
						<span></span>
						<span></span>
						<span></span>
						<span></span>
						<span></span>
						<span></span>
					</div>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	.hero-visual {
		position: relative;
		display: grid;
		place-items: center;
		background:
			radial-gradient(circle at 70% 35%, rgba(255, 255, 255, 0.78), transparent 34%),
			linear-gradient(135deg, #f7f6f3 0%, #e3e2e0 100%);
	}

	.material-stack {
		position: relative;
		width: min(74%, 440px);
		aspect-ratio: 1.2;
	}

	.beam,
	.block-grid {
		position: absolute;
		box-shadow: 0 18px 40px rgba(27, 28, 26, 0.12);
	}

	.beam {
		right: 0;
		height: 15%;
		border-radius: 4px;
		background:
			linear-gradient(90deg, rgba(255, 255, 255, 0.24), transparent 32%),
			repeating-linear-gradient(0deg, rgba(99, 65, 33, 0.12) 0 2px, transparent 2px 8px), #bd9468;
	}

	.beam-top {
		top: 18%;
		width: 82%;
	}

	.beam-mid {
		top: 34%;
		width: 100%;
	}

	.beam-low {
		top: 51%;
		width: 72%;
	}

	.block-grid {
		bottom: 12%;
		left: 2%;
		display: grid;
		width: 58%;
		grid-template-columns: repeat(3, 1fr);
		border-radius: 4px;
		overflow: hidden;
	}

	.block-grid span {
		aspect-ratio: 1.45;
		border: 1px solid rgba(67, 72, 67, 0.26);
		background:
			radial-gradient(circle at 30% 30%, rgba(67, 72, 67, 0.18) 0 2px, transparent 3px),
			radial-gradient(circle at 70% 70%, rgba(67, 72, 67, 0.16) 0 1px, transparent 2px), #c8c6bf;
	}
</style>
