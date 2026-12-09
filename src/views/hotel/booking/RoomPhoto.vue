<template>
  <div class="photo">
    <el-image :src="images[0]" fit="cover" :alt="room.typeName || '客房示意图'" :preview-src-list="preview ? images : []" preview-teleported @error="broken = true" />
    <span v-if="!real">客房示意图</span>
    <span v-else-if="images.length > 1">{{ images.length }} 张照片</span>
  </div>
</template>
<script setup>
import king from './king.png'
import twin from './twin.png'
const props = defineProps({ room: { type:Object, required:true }, preview:Boolean })
const broken = ref(false)
watch(() => props.room.coverImage, () => { broken.value = false })
const real = computed(() => props.room.coverImage?.trim() && !broken.value)
const images = computed(() => {
  if (!real.value) return [String(props.room.bedType) === '2' ? twin : king]
  return props.room.coverImage.split(',').map(url => {
    url = url.trim()
    return /^https?:\/\//.test(url) || url.startsWith(import.meta.env.VITE_APP_BASE_API + '/') ? url : import.meta.env.VITE_APP_BASE_API + '/' + url.replace(/^\//,'')
  })
})
</script>
<style scoped>
.photo { position:relative; height:100%; background:#e7e5db; overflow:hidden }
.el-image { width:100%; height:100%; display:block }
span { position:absolute; right:12px; bottom:12px; font-size:11px; background:#142f2aa6; color:white; border-radius:5px; padding:5px 8px; pointer-events:none }
</style>
