<template>
	<div ref="mapContainer" class="map-container">
		<div ref="svgHost" class="svg-host"></div>

		<div v-if="maxCount > 1" class="map-legend" aria-hidden="true">
			<span>{{ $t("homepage.mapLegendFew") }}</span>
			<span class="map-legend-scale" :style="{ background: legendGradient }"></span>
			<span>{{ $t("homepage.mapLegendMany") }}</span>
		</div>

		<v-fade-transition>
			<v-card v-if="showZoomHint" class="zoom-hint" density="compact" elevation="6" rounded="lg">
				<v-card-text class="pa-3">
					<div class="d-flex align-center ga-2">
						<v-icon size="15">mdi-magnify-plus-outline</v-icon>
						<div>
							<div class="text-caption">
								{{ this.$t(isTouch ? "actions.pinchToZoomHint" : "actions.scrollToZoomHint") }} • {{ this.$t("actions.dragToPanHint") }}
							</div>
						</div>
					</div>
				</v-card-text>
			</v-card>
		</v-fade-transition>
	</div>
</template>



<script>
import { select } from "d3-selection";
import { geoMercator, geoPath } from "d3-geo";
import { zoom as d3zoom } from "d3-zoom";
import * as topojson from "topojson-client";
import worldData from "../../data/countries-110m.json";

// Countries are shaded from LIGHT (one exchange) to DARK (the most exchanges).
const LIGHT = [199, 214, 234];
const DARK = [17, 45, 78]; // --first-color

function mix(t) {
	const c = LIGHT.map((l, i) => Math.round(l + (DARK[i] - l) * t));
	return `rgb(${c.join(",")})`;
}

export default {
	name: "WorldMap",
	props: {
		// Example: [{ name: "Norway", count: 12 }, { name: "USA", count: 40 }]
		countries: {
			type: Array,
			required: true,
		},
	},
	data() {
		return {
			resizeTimeout: null,
			showZoomHint: true,
			isTouch: window.matchMedia?.("(pointer: coarse)").matches ?? false,
		};
	},
	computed: {
		maxCount() {
			return Math.max(1, ...(this.countries || []).map((c) => c.count || 1));
		},
		legendGradient() {
			return `linear-gradient(to right, ${mix(0)}, ${mix(0.5)}, ${mix(1)})`;
		},
	},
	mounted() {
		this.createMap();
		window.addEventListener("resize", this.debouncedCreateMap);

		this.zoomHintTimer = setTimeout(() => {
			this.showZoomHint = false;
		}, 5000);
	},
	beforeUnmount() {
		window.removeEventListener("resize", this.debouncedCreateMap);
		if (this.resizeTimeout) clearTimeout(this.resizeTimeout);
		if (this.zoomHintTimer) clearTimeout(this.zoomHintTimer);
		this.removeTooltip();
	},
	watch: {
		countries: {
			handler() {
				this.createMap();
			},
			deep: true,
			immediate: true,
		},
	},
	methods: {
		createMap() {
			const container = this.$refs.svgHost;
			if (!container) return;

			const parent = this.$refs.mapContainer; // only for width/height

			const width = parent.clientWidth || 600;
			const height = parent.clientHeight || width * 0.5625;


			const tooltip = this.ensureTooltip();

			// Clear previous SVG
			select(container).selectAll("*").remove();

			// Build SVG
			const svg = select(container)
				.append("svg")
				.attr("width", "100%")
				.attr("height", "100%")
				.attr("viewBox", `0 0 ${width} ${height}`)
				.attr("preserveAspectRatio", "xMidYMid meet");

			// Clip so nothing draws outside bounds
			svg
				.append("defs")
				.append("clipPath")
				.attr("id", "map-clip")
				.append("rect")
				.attr("x", 0)
				.attr("y", 0)
				.attr("width", width)
				.attr("height", height);

			const g = svg.append("g").attr("clip-path", "url(#map-clip)");

			// Projection + path
			const projection = geoMercator()
				.scale(width / 6.5)
				.translate([width / 2, height / 1.5]);

			const path = geoPath().projection(projection);

			// Highlight list
			const highlightedCountryNames = (this.countries || []).map((c) => c.name);
			const adjustedCountryNames = highlightedCountryNames.map((name) =>
				name === "USA" ? "United States of America" : name
			);

			const adjustedSet = new Set(adjustedCountryNames);

			const topoNameToKey = new Map();
			const topoNameToCount = new Map();

			(this.countries || []).forEach((c) => {
				const topoName = c.name === "USA" ? "United States of America" : c.name;
				topoNameToKey.set(topoName, c.name); // e.g. "United States of America" -> "USA"
				topoNameToCount.set(topoName, c.count || 1);
			});

			// Log scale, so a few very popular countries don't wash out the rest.
			const logMax = Math.log1p(this.maxCount);
			const fillFor = (topoName) => {
				const count = topoNameToCount.get(topoName);
				if (!count) return "lightgray";
				return logMax > Math.log1p(1) ? mix(Math.log1p(count) / logMax) : mix(1);
			};
			const tooltipText = (topoName) => {
				const key = topoNameToKey.get(topoName) || topoName;
				const count = topoNameToCount.get(topoName);
				const name = this.$t(`countries.${key}`);
				return count ? `${name} · ${this.$t("homepage.mapTooltipCount", { count })}` : name;
			};

			// TopoJSON -> GeoJSON
			const mapCountries = topojson.feature(
				worldData,
				worldData.objects.countries
			).features;

			// Draw countries
			g.selectAll("path")
				.data(mapCountries)
				.enter()
				.append("path")
				.attr("d", path)
				.attr("class", (d) =>
					adjustedCountryNames.includes(d.properties.name)
						? "highlighted"
						: "country"
				)
				.style("fill", (d) => fillFor(d.properties.name))
				.style("stroke", "#fff")
				.style("stroke-width", "0.5px")
				.style("cursor", (d) => (adjustedSet.has(d.properties.name) ? "pointer" : "default"))
				.style("pointer-events", (d) => (adjustedSet.has(d.properties.name) ? "all" : "none"))
				.on("click", (event, d) => {
					const key = topoNameToKey.get(d.properties.name) || d.properties.name;
					this.routeToCountry(this.$t(`countries.${key}`));
				})
				.on("mouseover", (event, d) => {
					if (!adjustedSet.has(d.properties.name)) return;

					select(event.currentTarget).style("opacity", 0.85);

					tooltip.style("opacity", 1).text(tooltipText(d.properties.name));

					tooltip
						.style("left", `${event.pageX + 12}px`)
						.style("top", `${event.pageY + 12}px`);
				})
				.on("mousemove", (event, d) => {
					if (!adjustedSet.has(d.properties.name)) return;

					tooltip
						.style("left", `${event.pageX + 12}px`)
						.style("top", `${event.pageY + 12}px`);
				})
				.on("mouseout", (event, d) => {
					if (!adjustedSet.has(d.properties.name)) return;

					select(event.currentTarget).style("opacity", 1);
					tooltip.style("opacity", 0);
				});

			// Zoom/pan constrained to viewport
			const zoomBehavior = d3zoom()
				.scaleExtent([1, 6])
				.translateExtent([
					[0, 0],
					[width, height],
				])
				.extent([
					[0, 0],
					[width, height],
				])
				.on("zoom", (event) => {
					g.attr("transform", event.transform);
					this.hideZoomHint();
				});

			svg.call(zoomBehavior);
		},
		ensureTooltip() {
			const id = "worldmap-tooltip";
			let tooltip = select("body").select(`#${id}`);

			if (tooltip.empty()) {
				tooltip = select("body")
					.append("div")
					.attr("id", id)
					.style("position", "absolute")
					.style("pointer-events", "none")
					.style("background", "rgba(0,0,0,0.75)")
					.style("color", "#fff")
					.style("padding", "6px 10px")
					.style("border-radius", "6px")
					.style("font-size", "12px")
					.style("line-height", "1.2")
					.style("opacity", 0)
					.style("z-index", 9999);
			}

			return tooltip;
		},
		removeTooltip() {
			select("body").select("#worldmap-tooltip").remove();
		},
		hideZoomHint() {
			if (!this.showZoomHint) return;
			this.showZoomHint = false;
		},
		routeToCountry(name) {
			this.$router.push({ name: "Exchanges", query: { search: name } });
		},
		debouncedCreateMap() {
			if (this.resizeTimeout) clearTimeout(this.resizeTimeout);
			this.resizeTimeout = setTimeout(() => {
				this.createMap();
			}, 100);
		},
	},
};
</script>

<style scoped>
.map-container {
	width: 100%;
	height: 100%;
	aspect-ratio: 16 / 9;
	position: relative;
	border: solid 2px var(--second-color);
	border-radius: 20px;
}

.map-container svg {
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	height: 100%;
}

.country {
	fill: lightgray;
}

.highlighted {
	fill: var(--first-color);
}

.zoom-hint {
	position: absolute;
	right: 14px;
	bottom: 14px;
	pointer-events: none;
	/* don't block map interaction */
	background: rgba(0, 0, 0, 0.55);
	color: white;
	backdrop-filter: blur(4px);
}

.svg-host {
	position: absolute;
	inset: 0;
}

.svg-host svg {
	width: 100%;
	height: 100%;
}

.map-legend {
	position: absolute;
	left: 14px;
	bottom: 12px;
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 4px 8px;
	border-radius: 8px;
	background: rgba(255, 255, 255, 0.85);
	font-size: 11px;
	color: var(--first-color);
	pointer-events: none;
}

.map-legend-scale {
	display: inline-block;
	width: 64px;
	height: 8px;
	border-radius: 4px;
}
</style>
