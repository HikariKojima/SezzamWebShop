<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { Calculator, Layers, Eye } from '@lucide/svelte';

	import { handleOptimizedImageError, optimizeImageUrl, sanitizeProductImages } from '$lib/images';
	import type { Product } from '$lib/types/product';

	let {
		product,
		quantity,
		eager = false,
		onAdd,
		onIncrease,
		onDecrease,
		onOpenCalculator,
		onOpenQuickView
	}: {
		product: Product;
		quantity: number;
		eager?: boolean;
		onAdd: () => void;
		onIncrease: () => void;
		onDecrease: () => void;
		onOpenCalculator?: (product: Product) => void;
		onOpenQuickView?: (product: Product) => void;
	} = $props();

	let cleanMedia = $derived(sanitizeProductImages(product.imageUrl, product.images));
	let primaryImage = $derived(cleanMedia.imageUrl);
	let splitLeftImage = $derived(cleanMedia.images[0] || '/images/showcase/texture-3d-wood.jpg');
	let splitRightImage = $derived(cleanMedia.images[1] || '/images/showcase/texture-grooved.jpg');

	function formatPrice(price: number) {
		return price.toFixed(2).replace('.', ',');
	}

	let hasDiscount = $derived(
		Boolean(product.originalPrice && product.originalPrice !== product.price)
	);
	let displayOldPrice = $derived(
		hasDiscount ? Math.max(product.originalPrice ?? 0, product.price) : null
	);
	let displayNewPrice = $derived(
		hasDiscount ? Math.min(product.originalPrice ?? product.price, product.price) : product.price
	);
	let discountPercent = $derived(
		hasDiscount && displayOldPrice && displayOldPrice > displayNewPrice
			? Math.round(((displayOldPrice - displayNewPrice) / displayOldPrice) * 100)
			: null
	);
	let hasCalculator = $derived(
		product.unitType === 'm2' ||
			product.category === 'wpc' ||
			product.category === 'spc' ||
			product.category === 'lvt' ||
			product.category === 'tekstilne-ploce' ||
			product.name.toLowerCase().includes('decking') ||
			product.name.toLowerCase().includes('pod') ||
			product.name.toLowerCase().includes('ploce')
	);
</script>

<article
	class="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#c3c8c1] bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_54px_rgba(27,28,26,0.08)] hover:border-[#1b3022]/40"
	in:fly={{ y: 10, duration: 180 }}
	out:fade={{ duration: 120 }}
>
	<div class="flex flex-1 flex-col">
		<!-- Static Full-width Cover Image Area with Overlapped Badges -->
		<div
			class="relative aspect-4/3 w-full overflow-hidden bg-[#f5f3f0] cursor-pointer select-none"
			role="button"
			tabindex="0"
			onclick={() => onOpenQuickView?.(product)}
			onkeydown={(e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					onOpenQuickView?.(product);
				}
			}}
		>
			<!-- Top Left: Action Discount Badge -->
			{#if discountPercent}
				<div class="absolute left-3 top-3 z-20">
					<span
						class="inline-flex items-center gap-1 rounded-full bg-[#ba1a1a] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-md"
					>
						<span>Akcija -{discountPercent}%</span>
					</span>
				</div>
			{/if}

			<!-- Top Right: Product Tag / 2-u-1 Badge -->
			<div class="absolute right-3 top-3 z-20 flex flex-col items-end gap-1.5">
				{#if product.tag}
					<span
						class="inline-flex items-center rounded-full bg-[#1b3022]/90 backdrop-blur-md px-2.5 py-1 text-[11px] font-bold text-white shadow-xs"
					>
						{product.tag}
					</span>
				{/if}

				{#if product.hasDualSide}
					<span
						class="inline-flex items-center gap-1 rounded-full bg-emerald-800/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs border border-white/20"
					>
						<Layers class="size-2.5" />
						<span>2-u-1 Lice</span>
					</span>
				{/if}
			</div>

			<!-- Static Primary Cover -->
			{#if product.hasDualSide}
				<!-- Split 2-in-1 Dual Face Display (50% left / 50% right) -->
				<div class="relative h-full w-full flex overflow-hidden">
					<!-- Left Side: Lice A (3D Wood) -->
					<div class="relative w-1/2 h-full overflow-hidden border-r border-white/60">
						<img
							src={optimizeImageUrl(splitLeftImage, 640, 82)}
							alt={`${product.name} - Lice A`}
							class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
							width="320"
							height="480"
							loading={eager ? 'eager' : 'lazy'}
							decoding="async"
							onerror={(e) => handleOptimizedImageError(e, splitLeftImage)}
						/>
						<div
							class="absolute inset-x-0 bottom-2 bg-linear-to-t from-black/80 via-black/30 to-transparent p-1.5 text-center"
						>
							<span
								class="inline-flex items-center rounded-full bg-emerald-800/90 px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs"
							>
								🌲 3D Godovi
							</span>
						</div>
					</div>

					<!-- Right Side: Lice B (Grooved Lines) -->
					<div class="relative w-1/2 h-full overflow-hidden">
						<img
							src={optimizeImageUrl(splitRightImage, 640, 82)}
							alt={`${product.name} - Lice B`}
							class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
							width="320"
							height="480"
							loading={eager ? 'eager' : 'lazy'}
							decoding="async"
							onerror={(e) => handleOptimizedImageError(e, splitRightImage)}
						/>
						<div
							class="absolute inset-x-0 bottom-2 bg-linear-to-t from-black/80 via-black/30 to-transparent p-1.5 text-center"
						>
							<span
								class="inline-flex items-center rounded-full bg-[#1b3022]/90 px-1.5 py-0.5 text-[9px] font-black text-white shadow-xs"
							>
								➖ Ripne
							</span>
						</div>
					</div>

					<!-- Center Split Pill -->
					<div
						class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
					>
						<span
							class="rounded-full bg-[#1b3022]/90 px-2 py-0.5 text-[9px] font-black uppercase text-white shadow-md backdrop-blur-xs border border-white/30"
						>
							2-u-1
						</span>
					</div>
				</div>
			{:else if primaryImage}
				<img
					src={optimizeImageUrl(primaryImage, 828, 82)}
					srcset={`${optimizeImageUrl(primaryImage, 640, 82)} 640w, ${optimizeImageUrl(primaryImage, 828, 82)} 828w`}
					sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
					alt={product.name}
					class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
					width="640"
					height="480"
					loading={eager ? 'eager' : 'lazy'}
					decoding="async"
					onerror={(e) => handleOptimizedImageError(e, primaryImage)}
				/>
			{:else}
				<div class="flex h-full w-full items-center justify-center p-3">
					<div class={`material-art w-full ${product.art}`} aria-hidden="true"></div>
				</div>
			{/if}

			<!-- Quick-view hover icon overlay -->
			<div
				class="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
			>
				<span
					class="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm shadow-md"
				>
					<Eye class="size-3.5" />
					<span>Uvećaj / Detalji</span>
				</span>
			</div>
		</div>

		<!-- Card Content -->
		<div class="flex flex-1 flex-col justify-between p-4 sm:p-5 pb-2">
			<div>
				<h2
					class="text-lg font-semibold leading-snug text-[#1b1c1a] group-hover:text-[#061b0e] line-clamp-2 min-h-13"
				>
					{product.name}
				</h2>
				<p class="mt-2 min-h-11 text-xs leading-5 text-[#434843] line-clamp-2">
					{product.description}
				</p>
			</div>
		</div>
	</div>

	<div class="border-t border-[#e3e2e0] p-4 sm:p-5 pt-4">
		{#if hasCalculator && onOpenCalculator}
			<div class="mb-3">
				<button
					type="button"
					onclick={() => onOpenCalculator?.(product)}
					class="inline-flex items-center gap-1.5 rounded-md border border-[#c3c8c1] bg-[#fbf9f6] px-2.5 py-1 text-[11px] font-semibold text-[#1b3022] transition hover:border-[#1b3022] hover:bg-white cursor-pointer"
				>
					<Calculator class="size-3.5" />
					<span>Kalkulator utroška</span>
				</button>
			</div>
		{/if}

		<div class="flex items-end justify-between gap-4">
			<div>
				{#if hasDiscount && displayOldPrice}
					<p class="text-xs font-semibold text-[#737973] line-through">
						{formatPrice(displayOldPrice)} KM
					</p>
					<p class="text-2xl font-black text-[#ba1a1a] leading-tight">
						{formatPrice(displayNewPrice)} <span class="text-lg font-bold">KM</span>
					</p>
				{:else}
					<p class="text-xl font-bold text-[#061b0e]">{formatPrice(product.price)} KM</p>
				{/if}
				<p class="text-xs text-[#5b5f60]">/ {product.unit}</p>
			</div>

			{#if quantity > 0}
				<div
					class="grid h-11 grid-cols-[2.25rem_2rem_2.25rem] items-center rounded-full border border-[#1b3022] bg-[#fbf9f6] text-[#061b0e] shadow-sm"
					aria-label={`Količina za ${product.name}`}
				>
					<button
						class="grid size-9 place-items-center rounded-full text-lg font-medium transition hover:bg-[#efeeeb] cursor-pointer"
						aria-label={`Smanji količinu za ${product.name}`}
						onclick={onDecrease}
					>
						-
					</button>
					<span class="text-center text-sm font-bold">{quantity}</span>
					<button
						class="grid size-9 place-items-center rounded-full text-lg font-medium transition hover:bg-[#d0e9d4] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer"
						aria-label={`Povećaj količinu za ${product.name}`}
						onclick={onIncrease}
						disabled={product.availability !== 'by-order' && quantity >= product.stockQuantity}
					>
						+
					</button>
				</div>
			{:else}
				<button
					class="grid size-11 place-items-center rounded-full border border-[#c3c8c1] bg-[#fbf9f6] text-xl font-semibold leading-none text-[#061b0e] transition hover:border-[#1b3022] hover:bg-[#1b3022] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#c3c8c1] disabled:hover:bg-[#fbf9f6] active:scale-95 cursor-pointer"
					aria-label={`Dodaj ${product.name} u korpu`}
					onclick={onAdd}
					disabled={product.availability !== 'by-order' && product.stockQuantity <= 0}
				>
					+
				</button>
			{/if}
		</div>
	</div>
</article>

<style>
	.material-art {
		position: relative;
		height: 100%;
		min-height: 180px;
		border-radius: 6px;
		background: #e3e2e0;
		overflow: hidden;
	}

	.material-art::before,
	.material-art::after {
		content: '';
		position: absolute;
		inset: auto;
	}

	.material-art.cement::before {
		left: 18%;
		right: 18%;
		bottom: 28%;
		height: 34%;
		border-radius: 5px;
		background:
			radial-gradient(circle at 24% 30%, rgba(255, 255, 255, 0.22) 0 1px, transparent 2px),
			radial-gradient(circle at 68% 62%, rgba(0, 0, 0, 0.18) 0 1px, transparent 2px), #545852;
		box-shadow: 0 22px 34px rgba(27, 28, 26, 0.16);
	}

	.material-art.steel::before {
		inset: 34% 18%;
		border-radius: 8px;
		background:
			linear-gradient(135deg, rgba(255, 255, 255, 0.65), transparent 44%),
			repeating-linear-gradient(90deg, #8c9290 0 24px, #c7ccca 24px 34px);
		box-shadow: 0 18px 32px rgba(27, 28, 26, 0.14);
	}

	.material-art.tile::before {
		inset: 28% 15%;
		border-radius: 4px;
		background:
			linear-gradient(135deg, rgba(255, 255, 255, 0.28), transparent),
			repeating-linear-gradient(0deg, transparent 0 30px, rgba(27, 28, 26, 0.16) 31px),
			repeating-linear-gradient(90deg, transparent 0 54px, rgba(27, 28, 26, 0.14) 55px), #bfc1bc;
		box-shadow: 0 18px 34px rgba(27, 28, 26, 0.12);
	}

	.material-art.insulation::before {
		inset: 24% 18%;
		border-radius: 5px;
		background:
			repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.35) 0 7px, transparent 7px 14px),
			#e5e0c7;
		box-shadow: 0 18px 34px rgba(27, 28, 26, 0.12);
	}
</style>
