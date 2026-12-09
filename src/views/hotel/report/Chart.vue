<template>
  <div ref="element" class="plot" />
</template>
<script setup>
import * as echarts from 'echarts'
const props = defineProps({ option: Object })
const element = ref()
let chart
let observer
onMounted(() => {
  chart = echarts.init(element.value)
  chart.setOption(props.option)
  observer = new ResizeObserver(() => chart.resize())
  observer.observe(element.value)
})
watch(() => props.option, option => chart?.setOption(option, true))
onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>
<style scoped>
.plot { width:100%; height:255px }
</style>
