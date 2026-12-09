import { onActivated, onDeactivated, onMounted, onBeforeUnmount, ref } from 'vue'

export function useHotelRefresh(refresh, interval = 30000) {
  const automatic = ref(true)
  const updated = ref('')
  const loading = ref(false)
  const failed = ref(false)
  let timer
  let version = 0

  async function reload() {
    const id = ++version
    loading.value = true
    try {
      const apply = await refresh()
      if (id !== version) return
      apply()
      updated.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      failed.value = false
    } catch {
      if (id === version) failed.value = true
    } finally {
      if (id === version) loading.value = false
    }
  }

  function start() {
    if (timer) return
    reload()
    timer = setInterval(() => {
      if (automatic.value && !document.hidden && !loading.value) reload()
    }, interval)
  }
  function stop() {
    clearInterval(timer)
    timer = undefined
    version++
  }
  onMounted(start)
  onActivated(start)
  onDeactivated(stop)
  onBeforeUnmount(stop)
  return { automatic, updated, loading, failed, reload }
}
