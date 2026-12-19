import { ElMessageBox } from 'element-plus';
import { defineStore } from 'pinia';
import type { RouteLocationNormalized, RouteLocationResolved } from 'vue-router';
import { useEventListener } from '@vueuse/core';
import { i18n } from '/@/i18n';
import { useTagsViewRoutes } from '/@/stores/tagsViewRoutes';
import { useThemeConfig } from '/@/stores/themeConfig';
import mittBus from '/@/utils/mitt';
import { Session } from '/@/utils/storage';

type Location = RouteLocationNormalized | RouteLocationResolved;
export type WorkspaceTab = RouteItem & { fullPath: string; meta: NonNullable<RouteItem['meta']> };

// 菜单路径用来判断是否共用页签，完整地址用来区分同一菜单下的不同参数。
export const useWorkspaceTabs = defineStore('workspaceTabs', () => {
	const router = useRouter();
	const menus = useTagsViewRoutes();
	const theme = useThemeConfig();
	const list: WorkspaceTab[] = reactive([]);
	const pages = reactive(new Map<string, { key: number; iframe?: string }>());
	const drafts = reactive(new Set<string>());
	const uncachedVersion = ref(0);
	let version = 0;
	let closing = '';

	function release(path: string) {
		pages.delete(path);
		drafts.delete(path);
	}

	function findTab(location: Location) {
		const path = location.matched.at(-1)?.path;
		const shared = theme.themeConfig.isShareTagsView || location.matched.at(-1)?.meta.isAffix;
		return list.findIndex((tab) => (shared ? tab.path === path : tab.fullPath === location.fullPath));
	}

	function register(location: Location) {
		const path = location.matched.at(-1)?.path;
		const menu: RouteItem | undefined = menus.tagsViewRoutes.find((item: RouteItem) => item.path === path);
		if (!menu || (menu.meta?.isLink && !menu.meta.isIframe)) return;
		const { fullPath, query, params } = location;
		const tab = { ...menu, meta: menu.meta ?? {}, fullPath, query, params };
		const index = findTab(location);
		if (index < 0) list.push(tab);
		else {
			const previous = list[index];
			if (previous.fullPath !== fullPath) release(previous.fullPath);
			list[index] = tab;
		}
	}

	function restore() {
		list.length = 0;
		const saved = theme.themeConfig.isCacheTagsView && Session.get('tagsViewList');
		if (Array.isArray(saved)) {
			for (const item of saved) {
				if (!item?.path || typeof item.path !== 'string') continue;
				try {
					// 旧版只保存了路由及参数。已删除的菜单和参数不全的动态路由不再恢复。
					const target = item.meta?.isDynamic ? { name: item.name, params: item.params, query: item.query } : { path: item.path, query: item.query };
					const location = router.resolve(item.fullPath ?? target);
					if (location.matched.at(-1)?.path === item.path) register(location);
				} catch {
					continue;
				}
			}
		}
		const fixed = menus.tagsViewRoutes.filter(
			(item: RouteItem) => item.meta?.isAffix && !item.meta.isHide && !list.some((tab) => tab.path === item.path)
		);
		list.unshift(...fixed.map((item: RouteItem) => ({ ...item, meta: item.meta ?? {}, fullPath: item.path })));
	}

	function activate(location: RouteLocationNormalized) {
		register(location);
		// 仅依赖当前菜单的配置，避免继承外层布局的缓存开关。
		const meta = location.matched.at(-1)?.meta;
		if (meta?.isKeepAlive === true && !pages.has(location.fullPath)) {
			pages.set(location.fullPath, { key: ++version, iframe: meta.isIframe ? meta.isLink : undefined });
		}
	}

	async function confirmDiscard(paths?: string[]) {
		if (!drafts.size || (paths && !paths.some((path) => drafts.has(path)))) return true;
		const { t } = i18n.global;
		return ElMessageBox.confirm(t('tagsView.discardDrafts'), t('tagsView.unsaved'), {
			confirmButtonText: t('tagsView.discard'),
			cancelButtonText: t('tagsView.keepEditing'),
			closeOnHashChange: false,
			type: 'warning',
		})
			.then(() => true)
			.catch(() => false);
	}

	function beforeUpdate(to: RouteLocationNormalized, from: RouteLocationNormalized) {
		const replaced = list[findTab(to)];
		const paths = [];
		if (replaced && replaced.fullPath !== to.fullPath) paths.push(replaced.fullPath);
		if (!pages.has(from.fullPath) && from.fullPath !== closing) paths.push(from.fullPath);
		return confirmDiscard(paths);
	}

	async function refresh(path: string) {
		if (path !== router.currentRoute.value.fullPath && (await router.push(path))) return;
		if (!(await confirmDiscard([path]))) return;
		drafts.delete(path);
		const page = pages.get(path);
		if (page) page.key = ++version;
		else uncachedVersion.value++;
	}

	async function closeTabs(paths: string[], next?: string) {
		if (!(await confirmDiscard(paths))) return false;
		const current = router.currentRoute.value.fullPath;
		if (next && current !== next) {
			closing = paths.includes(current) ? current : '';
			try {
				if (await router.push(next)) return false;
			} finally {
				closing = '';
			}
		}
		// 其他路由守卫仍可能阻止跳转。只有成功离开后才丢弃缓存和草稿。
		if (paths.includes(router.currentRoute.value.fullPath)) return false;
		paths.forEach(release);
		list.splice(0, list.length, ...list.filter((tab) => !paths.includes(tab.fullPath)));
		return true;
	}

	function close(path: string) {
		const index = list.findIndex((tab) => tab.fullPath === path && !tab.meta.isAffix);
		if (index < 0) return;
		const next = list[index + 1] ?? list[index - 1];
		return closeTabs([path], path === router.currentRoute.value.fullPath ? next?.fullPath : undefined);
	}

	function closeAll(keep?: string) {
		const fixed = list.filter((tab) => tab.meta.isAffix).map((tab) => tab.fullPath);
		// 非内嵌外链可能已缓存，但不会出现在页签列表中。
		const paths = new Set([...list.map((tab) => tab.fullPath), ...pages.keys(), ...drafts]);
		for (const path of fixed) paths.delete(path);
		if (keep) paths.delete(keep);
		return closeTabs([...paths], keep ?? fixed[0]);
	}

	async function handleAction(item: RouteItem) {
		if (item.contextMenuClickId === 3) return closeAll();
		const tab = list.find((entry) => entry.fullPath === (item.fullPath || item.path));
		if (!tab) return;
		const { fullPath } = tab;
		switch (item.contextMenuClickId) {
			case 0:
				return refresh(fullPath);
			case 1:
				return close(fullPath);
			case 2:
				return closeAll(fullPath);
			case 4:
				if (fullPath !== router.currentRoute.value.fullPath && (await router.push(fullPath))) return;
				menus.setCurrenFullscreen(true);
				break;
			case 5:
				if (!menus.favoriteRoutes.some((entry: RouteItem) => entry.path === tab.path)) await menus.setFavoriteRoutes(tab);
				break;
		}
	}

	return { list, pages, drafts, uncachedVersion, restore, activate, beforeUpdate, confirmDiscard, refresh, close, closeAll, handleAction };
});

// 在根布局保持监听。切回首页或隐藏页签栏时，页面自己的关闭按钮仍能工作。
export function useLayoutTabs() {
	const tabs = useWorkspaceTabs();
	const theme = useThemeConfig();
	const route = useRoute();
	tabs.restore();
	watch(
		() => route.fullPath,
		() => tabs.activate(route),
		{ immediate: true }
	);
	watch(
		[() => tabs.list.map((tab: WorkspaceTab) => tab.fullPath), () => theme.themeConfig.isCacheTagsView],
		() => {
			if (theme.themeConfig.isCacheTagsView) Session.set('tagsViewList', tabs.list);
			else Session.remove('tagsViewList');
		},
		{ immediate: true }
	);
	onBeforeRouteUpdate(tabs.beforeUpdate);
	onBeforeRouteLeave(() => tabs.confirmDiscard());
	useEventListener(window, 'beforeunload', (event) => {
		if (!tabs.drafts.size) return;
		event.preventDefault();
		event.returnValue = '';
	});
	mittBus.on('onCurrentContextmenuClick', tabs.handleAction);
	onBeforeUnmount(() => {
		mittBus.off('onCurrentContextmenuClick', tabs.handleAction);
		tabs.pages.clear();
		tabs.drafts.clear();
	});
}

export function useTabDraft(dirty: () => boolean) {
	const tabs = useWorkspaceTabs();
	const path = useRoute().fullPath;
	watch(
		dirty,
		(changed: boolean) => {
			if (changed) tabs.drafts.add(path);
			else tabs.drafts.delete(path);
		},
		{ immediate: true, flush: 'sync' }
	);
	onBeforeUnmount(() => tabs.drafts.delete(path));
}
