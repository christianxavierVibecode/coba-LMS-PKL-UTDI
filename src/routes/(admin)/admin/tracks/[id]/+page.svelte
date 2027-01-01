<script lang="ts">
	import TrackDetailManager from '$lib/components/TrackDetailManager.svelte';
	let { data } = $props();
</script>

<svelte:head>
	<title>{data.trackData.track.title} - Admin</title>
</svelte:head>

<TrackDetailManager trackData={data.trackData} majors={data.majors} basePath="/admin/tracks" />
