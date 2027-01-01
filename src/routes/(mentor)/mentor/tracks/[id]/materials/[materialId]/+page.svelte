<script lang="ts">
	import MaterialEditor from '$lib/components/MaterialEditor.svelte';
	let { data } = $props();
</script>

<svelte:head>
	<title>Materi - Mentor</title>
</svelte:head>

<MaterialEditor
	basePath="/mentor/tracks"
	trackId={data.trackData.track.id}
	trackTitle={data.trackData.track.title}
	subPhase={data.subPhase}
	material={data.material}
	isNew={data.isNew}
/>
