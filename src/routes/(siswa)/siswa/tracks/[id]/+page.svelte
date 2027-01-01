<script lang="ts">
	import TrackReader from '$lib/components/TrackReader.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.trackData.track.title} - Siswa</title>
</svelte:head>

<a href="/siswa/tracks" class="back-link">&larr; Kembali ke Track Pembelajaran</a>
<TrackReader trackData={data.trackData} />

<style>
	.back-link {
		font-size: 12.5px;
		font-weight: 600;
		color: #475569;
		text-decoration: none;
		margin-bottom: 8px;
		display: inline-block;
	}
	.back-link:hover {
		color: #4338ca;
	}
</style>
