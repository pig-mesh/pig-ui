<template>
	<div class="layout-parent">
		<router-view v-slot="{ Component }">
			<transition v-for="[path, page] in tabs.pages" :key="page.key" :name="themeConfig.animation" mode="out-in">
				<!-- 内嵌页移动 DOM 会重新加载，缓存时只切换可见性。 -->
				<Iframes v-if="page.iframe" v-show="route.fullPath === path" :src="page.iframe" class="w100" />
				<keep-alive v-else>
					<component v-if="route.fullPath === path" :is="Component" :key="path" class="w100" />
				</keep-alive>
			</transition>
			<transition :name="themeConfig.animation" mode="out-in">
				<component v-if="!tabs.pages.has(route.fullPath)" :is="Component" :key="route.fullPath + ':' + tabs.uncachedVersion" class="w100" />
			</transition>
		</router-view>
	</div>
</template>

<script setup lang="ts" name="layoutParentView">
import { useWorkspaceTabs } from '/@/stores/keepAliveNames';
import { useThemeConfig } from '/@/stores/themeConfig';
import Iframes from './iframes.vue';

const route = useRoute();
const tabs = useWorkspaceTabs();
const { themeConfig } = storeToRefs(useThemeConfig());
</script>
