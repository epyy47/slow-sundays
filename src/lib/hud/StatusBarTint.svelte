<script lang="ts">
	// iOS 26 and later ignore `theme-color` in an app opened from the home screen. The status bar
	// copies the background colour of the topmost fixed, full-width element at the top of the page.
	// This strip is that element. It paints nothing, so it never covers the scene.
	//
	// iOS looks again when a strip appears or disappears, so a screen that changes the top colour
	// mounts its own strip on a higher `layer` instead of recolouring this one.
	let { color, layer }: { color: string; layer: number } = $props();
</script>

<div style:background-color={color} style:z-index={layer} aria-hidden="true"></div>

<style>
	div {
		position: fixed;
		top: 0;
		left: 0;
		/* iOS reads the colour only from a box more than 10px tall. */
		width: 100%;
		height: 12px;
		/* Declares the colour without painting it: there is no text to clip to. */
		-webkit-background-clip: text;
		background-clip: text;
		pointer-events: none;
	}
</style>
