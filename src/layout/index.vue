<template>
  <div :class="classObj" class="app-wrapper" :style="{ '--current-color': theme, '--current-color-light': theme + '1a', '--current-color-dark-bg': theme + '33' }">
    <div v-if="device === 'mobile' && sidebar.opened" class="drawer-bg" @click="handleClickOutside"/>
    <sidebar v-if="!sidebar.hide" class="sidebar-container" />
    <div :class="{ hasTagsView: needTagsView, sidebarHide: sidebar.hide }" class="main-container">
      <div :class="{ 'fixed-header': fixedHeader }">
        <navbar @setLayout="setLayout" />
        <tags-view v-if="needTagsView" />
      </div>
      <nav v-if="guest" class="guest-nav">
        <router-link v-for="link in links" :key="link[0]" :to="link[0]">{{ link[1] }}</router-link>
      </nav>
      <app-main :class="{ 'guest-main': guest }" />
      <template v-if="guest && !$route.path.includes('/assistant')">
        <el-button class="concierge" v-hasPermi="['hotel:assistant:chat']" icon="ChatDotRound" round @click="chat = true">AI 管家</el-button>
        <el-drawer v-model="chat" size="min(470px,100%)" title="AI 管家" append-to-body class="guest-chat">
          <Assistant />
        </el-drawer>
      </template>
      <settings ref="settingRef" />
    </div>
  </div>
</template>

<script setup>
import { useWindowSize } from '@vueuse/core'
import Sidebar from './components/Sidebar/index.vue'
import { AppMain, Navbar, Settings, TagsView } from './components'
import useAppStore from '@/store/modules/app'
import useSettingsStore from '@/store/modules/settings'

import useUserStore from '@/store/modules/user'
import { defineAsyncComponent } from 'vue'
const Assistant = defineAsyncComponent(() => import('@/views/hotel/assistant/index.vue'))
const user = useUserStore()
const guest = computed(() => user.roles.includes('guest') && !user.roles.some(role => ['admin','hotel_admin','reception'].includes(role)))
const links = [['/index','首页'],['/hotelService/booking','客房预订'],['/hotelService/reviews','住客评价'],['/hotelService/myOrder','我的订单'],['/hotelService/profile','个人中心']]
const chat = ref(false)
const route = useRoute()
watch(() => route.fullPath, () => { chat.value = false })

const settingsStore = useSettingsStore()
const theme = computed(() => settingsStore.theme)
const sidebar = computed(() => useAppStore().sidebar)
const device = computed(() => useAppStore().device)
const needTagsView = computed(() => settingsStore.tagsView)
const fixedHeader = computed(() => settingsStore.fixedHeader)

const classObj = computed(() => ({
  hideSidebar: !sidebar.value.opened,
  openSidebar: sidebar.value.opened,
  withoutAnimation: sidebar.value.withoutAnimation,
  mobile: device.value === 'mobile'
}))

const { width, height } = useWindowSize()
const WIDTH = 992 // refer to Bootstrap's responsive design

watch(() => device.value, () => {
  if (device.value === 'mobile' && sidebar.value.opened) {
    useAppStore().closeSideBar({ withoutAnimation: false })
  }
})

watchEffect(() => {
  if (width.value - 1 < WIDTH) {
    useAppStore().toggleDevice('mobile')
    useAppStore().closeSideBar({ withoutAnimation: true })
  } else {
    useAppStore().toggleDevice('desktop')
  }
})

function handleClickOutside() {
  useAppStore().closeSideBar({ withoutAnimation: false })
}

const settingRef = ref(null)
function setLayout() {
  settingRef.value.openSetting()
}
</script>

<style lang="scss" scoped>
@use "@/assets/styles/mixin.scss" as mix;
@use "@/assets/styles/variables.module.scss" as vars;

.app-wrapper {
  @include mix.clearfix;
  position: relative;
  height: 100%;
  width: 100%;

  &.mobile.openSidebar {
    position: fixed;
    top: 0;
  }
}

.main-container:has(.fixed-header) {
  height: 100vh;
  overflow: hidden;
}

.drawer-bg {
  background: #000;
  opacity: 0.3;
  width: 100%;
  top: 0;
  height: 100%;
  position: absolute;
  z-index: 999;
}

.fixed-header {
  position: fixed;
  top: 0;
  right: 0;
  z-index: 9;
  width: calc(100% - #{vars.$base-sidebar-width});
  transition: width 0.28s;
}

.hideSidebar .fixed-header {
  width: calc(100% - 54px);
}

.sidebarHide .fixed-header {
  width: 100%;
}

.mobile .fixed-header {
  width: 100%;
}
</style>
<style>
.guest-main,.guest-chat,.guest-nav { --el-color-primary:#155b4c; --el-color-primary-light-3:#317a68; --el-color-primary-light-9:#e9f3ef; --el-color-primary-light-5:#8fb4a9; --el-color-primary-light-7:#b4d2c9; --el-color-primary-light-8:#cfe4dd }
.guest-main { background:#f8f7f2; padding-bottom:82px !important }
.guest-nav { display:flex; gap:clamp(18px,4vw,60px); padding:18px 5%; overflow:auto; white-space:nowrap; background:#123e35; color:#fff; font-size:14px }
.guest-nav .router-link-active {color:#f0ce94}
.fixed-header + .guest-nav { margin-top:50px }
.hasTagsView .fixed-header + .guest-nav { margin-top:84px }
.fixed-header + .guest-nav + .guest-main { overflow-y:auto; height:calc(100dvh - 106px); min-height:0 }
.hasTagsView .fixed-header + .guest-nav + .guest-main { height:calc(100dvh - 140px); min-height:0 }
.concierge.el-button { position:fixed; bottom:28px; right:24px; color:#ffe4af; background:#154a40; padding:22px; z-index:100; border:none; box-shadow:0 6px 20px #132d2840 }
.guest-chat .el-drawer__body { padding:0 }
.guest-chat .el-drawer__header { margin-bottom:12px }
.guest-chat .assistant-page { padding:0; height:100% }
.guest-chat .assistant-page .chat-card { height:100%; min-height:0 }
</style>
