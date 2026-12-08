import router from './router'
import { ElMessage } from 'element-plus'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { getToken } from '@/utils/auth'
import { isHttp, isPathMatch } from '@/utils/validate'
import { isRelogin } from '@/utils/request'
import useUserStore from '@/store/modules/user'
import useLockStore from '@/store/modules/lock'
import useSettingsStore from '@/store/modules/settings'
import usePermissionStore from '@/store/modules/permission'
import { applyThemeByRoles, applyHotelTheme } from '@/utils/hotelTheme'

NProgress.configure({ showSpinner: false })

const whiteList = ['/login', '/register']

const isWhiteList = (path) => {
  return whiteList.some(pattern => isPathMatch(pattern, path))
}

/** 按账号角色决定登录后的工作台 */
function homePathByRoles(roles = []) {
  if (roles.includes('admin') || roles.includes('hotel_admin')) {
    return '/hotel/report'
  }
  if (roles.includes('reception')) {
    return '/hotel/roomStatus'
  }
  if (roles.includes('guest')) {
    return '/hotelService/booking'
  }
  return '/'
}

router.beforeEach(async (to, from) => {
  NProgress.start()
  if (getToken()) {
    to.meta.title && useSettingsStore().setTitle(to.meta.title)
    const isLock = useLockStore().isLock
    if (to.path === '/login') {
      NProgress.done()
      return { path: '/' }
    }
    if (isWhiteList(to.path)) {
      return true
    }
    if (isLock && to.path !== '/lock') {
      NProgress.done()
      return { path: '/lock' }
    }
    if (!isLock && to.path === '/lock') {
      NProgress.done()
      return { path: '/' }
    }
    if (useUserStore().roles.length === 0) {
      isRelogin.show = true
      try {
        // 拉取user_info信息
        await useUserStore().getInfo()
        isRelogin.show = false
        // 按角色切换配色（住客黄白 / 前台蓝白 / 管理员绿白）
        applyThemeByRoles(useUserStore().roles)
        // 根据roles权限生成可访问的路由
        const accessRoutes = await usePermissionStore().generateRoutes()
        accessRoutes.forEach(route => {
          if (!isHttp(route.path)) {
            router.addRoute(route)
          }
        })
        // 重新导航到目标路由，确保动态路由已注册
        // 首次进入（登录后或刷新根路径）时，按账号角色进入对应工作台
        if (to.path === '/') {
          const home = homePathByRoles(useUserStore().roles)
          if (home !== '/') {
            return { path: home, replace: true }
          }
        }
        return { ...to, replace: true }
      } catch (err) {
        await useUserStore().logOut()
        ElMessage.error(err)
        return { path: '/' }
      }
    }
    // 已有角色信息时也保证主题与当前角色一致（刷新、切换账号后）
    applyThemeByRoles(useUserStore().roles)
    return true
  } else {
    // 没有token
    if (isWhiteList(to.path)) {
      // 在免登录白名单，直接进入
      if (to.path === '/login' || to.path === '/register') {
        applyHotelTheme('yellow')
      }
      return true
    }
    NProgress.done()
    return `/login?redirect=${to.fullPath}` // 否则全部重定向到登录页
  }
})

router.afterEach(() => {
  NProgress.done()
})
