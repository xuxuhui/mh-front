import type { RouteMeta } from 'vue-router'
import { findPath } from '@/utils/tree'
import { useUserStoreWithOut } from '@/store/modules/user'

type OnlyOneChildType = AppRouteRecordRaw & { noShowingChildren?: boolean }

interface HasOneShowingChild {
  oneShowingChild?: boolean
  onlyOneChild?: OnlyOneChildType
}

const userStore = useUserStoreWithOut()

const matchUserLimit = (meta: RouteMeta & { onlyUsers?: string[] }) => {
  const onlyUsers = meta.onlyUsers || []
  if (!onlyUsers.length) return true
  const nickname = (userStore.user?.nickname || '').toLowerCase()
  const rawUser = userStore.user as any
  const username = (rawUser?.username || rawUser?.userName || '').toLowerCase()
  return onlyUsers.some((u) => {
    const val = (u || '').toString().toLowerCase()
    return val && (val === nickname || val === username)
  })
}

export const isMenuVisible = (route: AppRouteRecordRaw) => {
  const meta = (route.meta ?? {}) as RouteMeta & { onlyUsers?: string[] }
  if (meta.hidden) return false
  if (!matchUserLimit(meta)) return false
  return true
}

export const getAllParentPath = <T = Recordable>(treeData: T[], path: string) => {
  const menuList = findPath(treeData, (n) => n.path === path) as AppRouteRecordRaw[]
  return (menuList || []).map((item) => item.path)
}

export const hasOneShowingChild = (
  children: AppRouteRecordRaw[] = [],
  parent: AppRouteRecordRaw
): HasOneShowingChild => {
  const onlyOneChild = ref<OnlyOneChildType>()

  const showingChildren = children.filter((v) => {
    const meta = (v.meta ?? {}) as RouteMeta
    if (meta.hidden || !matchUserLimit(meta)) {
      return false
    } else {
      // Temp set(will be used if only has one showing child)
      onlyOneChild.value = v
      return true
    }
  })

  // When there is only one child router, the child router is displayed by default
  if (showingChildren.length === 1) {
    return {
      oneShowingChild: true,
      onlyOneChild: unref(onlyOneChild)
    }
  }

  // Show parent if there are no child router to display
  if (!showingChildren.length) {
    onlyOneChild.value = { ...parent, path: '', noShowingChildren: true }
    return {
      oneShowingChild: true,
      onlyOneChild: unref(onlyOneChild)
    }
  }

  return {
    oneShowingChild: false,
    onlyOneChild: unref(onlyOneChild)
  }
}
