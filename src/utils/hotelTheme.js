import useSettingsStore from '@/store/modules/settings'
import { handleThemeStyle } from '@/utils/theme'

/**
 * 酒店系统角色配色：
 * - guest     住客：柔和黄白
 * - reception 前台：蓝白
 * - admin     管理员：绿白
 */
export const HOTEL_THEMES = {
  yellow: {
    key: 'yellow',
    label: '住客',
    primary: '#D9A441',
    bg: '#FFFCF5',
    navBg: '#FFFDF8',
    accent: '#FFF6E3',
    sidebarBg: '#FFFDF7',
    logoBg: '#FFF8E7'
  },
  blue: {
    key: 'blue',
    label: '前台',
    primary: '#409EFF',
    bg: '#F6FAFF',
    navBg: '#FFFFFF',
    accent: '#EAF3FF',
    sidebarBg: '#FFFFFF',
    logoBg: '#F3F9FF'
  },
  green: {
    key: 'green',
    label: '管理员',
    primary: '#3E9B4F',
    bg: '#F5FBF6',
    navBg: '#FFFFFF',
    accent: '#EAF7EC',
    sidebarBg: '#FFFFFF',
    logoBg: '#F2FAF3'
  }
}

/** 根据角色 key 解析主题 */
export function resolveThemeKey(roles = []) {
  if (roles.includes('admin') || roles.includes('hotel_admin')) {
    return 'green'
  }
  if (roles.includes('reception')) {
    return 'blue'
  }
  if (roles.includes('guest')) {
    return 'yellow'
  }
  return 'yellow'
}

/** 应用主题：写入 CSS 变量 + 同步 Element Plus 主色 */
export function applyHotelTheme(themeKey) {
  const theme = HOTEL_THEMES[themeKey] || HOTEL_THEMES.yellow
  const root = document.documentElement
  root.setAttribute('data-hotel-theme', theme.key)
  root.style.setProperty('--hotel-bg', theme.bg)
  root.style.setProperty('--hotel-nav-bg', theme.navBg)
  root.style.setProperty('--hotel-accent', theme.accent)
  root.style.setProperty('--hotel-sidebar-bg', theme.sidebarBg)
  root.style.setProperty('--hotel-logo-bg', theme.logoBg)

  const settingsStore = useSettingsStore()
  // 侧边栏统一使用浅色，配合「白底 + 主题色」的整体风格
  settingsStore.sideTheme = 'theme-light'
  settingsStore.theme = theme.primary
  handleThemeStyle(theme.primary)
  return theme
}

/** 根据当前登录用户角色应用主题 */
export function applyThemeByRoles(roles = []) {
  return applyHotelTheme(resolveThemeKey(roles))
}
