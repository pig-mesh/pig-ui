<template>
	<div class="layout-padding layout-padding-unset layout-iframe">
		<div class="layout-padding-auto layout-padding-view" v-loading="loading" element-loading-background="white">
			<iframe :src="src" frameborder="0" height="100%" width="100%" style="position: absolute" @load="loading = false" />
		</div>
	</div>
</template>

<script setup lang="ts" name="layoutIframeView">
const props = defineProps<{ src?: string }>();
const route = useRoute();
// 在打开时确定地址，切换到其他菜单时不改变已缓存的 iframe。
const src = props.src ?? route.meta.isLink;
const loading = ref(true);
</script>
