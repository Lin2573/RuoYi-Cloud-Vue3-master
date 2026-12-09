<template>
  <section ref="screen" class="dashboard" :class="{ dark: full }">
    <header>
      <div><h2>经营数据中心</h2><small>{{ clock }}　{{ failed ? '更新失败，请重试' : '更新于 ' + (updated || '—') }}</small></div>
      <el-radio-group v-model="period" @change="preset">
        <el-radio-button v-for="n in [1,7,30]" :key="n" :label="n">{{ n === 1 ? '今天' : '近' + n + '天' }}</el-radio-button>
      </el-radio-group>
      <el-date-picker v-model="range" type="daterange" :clearable="false" value-format="YYYY-MM-DD" :disabled-date="d => d > new Date()" @change="custom" />
      <el-button icon="Refresh" :loading="loading" @click="reload" />
      <el-button icon="FullScreen" @click="toggle">{{ full ? '退出全屏' : '全屏' }}</el-button>
    </header>
    <div class="metrics">
      <article v-for="item in metrics" :key="item[0]"><small>{{ item[0] }}</small><strong>{{ item[1] }}</strong></article>
    </div>
    <div class="plots">
      <article v-for="plot in plots" :key="plot.title">
        <h3>{{ plot.title }}</h3>
        <Chart v-if="plot.option" :option="plot.option" />
        <el-empty v-else description="所选时段暂无数据" :image-size="92" />
      </article>
    </div>
    <article class="insight">
      <h3>经营简报 · {{ displayed.join(' 至 ') }}</h3>
      <p>{{ brief }}</p>
      <el-button v-hasPermi="['hotel:assistant:chat']" :loading="analyzing" :disabled="loading || failed || !displayed.length" @click="analyze">AI 分析与建议</el-button>
      <p v-if="analysis">{{ analysis }}</p>
    </article>
    <article v-show="!full">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="营收报表" name="revenue">
        <el-table v-loading="loading" :data="revenueList" show-summary :summary-method="revenueSummary">
          <el-table-column label="日期" align="center" prop="statDate" />
          <el-table-column label="订单数" align="center" prop="orderCount" />
          <el-table-column label="间夜数" align="center" prop="roomNights" />
          <el-table-column label="营收金额(元)" align="center" prop="amount" />
        </el-table>
      </el-tab-pane>
      <el-tab-pane label="入住率报表" name="occupancy">
        <el-table v-loading="loading" :data="occupancyList">
          <el-table-column label="日期" align="center" prop="statDate" />
          <el-table-column label="总房间数" align="center" prop="totalRooms" />
          <el-table-column label="已住房间数" align="center" prop="occupiedRooms" />
          <el-table-column label="入住率(%)" align="center" prop="rate" />
        </el-table>
      </el-tab-pane>
    </el-tabs>
    </article>
  </section>
</template>
<script setup name="HotelReport">
import Chart from './Chart.vue'
import { reportSummary, reportRevenue, reportOccupancy, reportDashboard, assistantChat } from '@/api/hotel'
import { useHotelRefresh } from '../useHotelRefresh'
import { useNow, useFullscreen } from '@vueuse/core'
import { ElMessage } from 'element-plus'

const screen = ref()
const { isFullscreen: full, toggle, exit } = useFullscreen(screen)
onDeactivated(() => { if (full.value) exit() })
const now = useNow({ interval: 1000 })
const clock = computed(() => now.value.toLocaleString('zh-CN', { hour12:false }))
const period = ref(7)
const range = ref(recent(7))
const displayed = ref([])
const summary = ref({})
const revenueList = ref([])
const occupancyList = ref([])
const breakdown = ref([])
const activeTab = ref('revenue')
const analysis = ref('')
const analyzing = ref(false)
function recent(days) {
  const start = new Date()
  start.setDate(start.getDate() - days + 1)
  return [start, new Date()].map(date => date.toLocaleDateString('sv-SE'))
}
function preset(days) {
  range.value = recent(days)
  reload()
}
function custom() {
  if (Date.parse(range.value[1]) - Date.parse(range.value[0]) > 365 * 86400000) {
    ElMessage.warning('一次最多查询 366 天')
    range.value = displayed.value.length ? [...displayed.value] : recent(7)
    return
  }
  period.value = 0
  reload()
}
const { reload, loading, failed, updated } = useHotelRefresh(async () => {
  if (period.value) range.value = recent(period.value)
  const [begin, end] = range.value
  const params = { begin, end }
  const [overview, revenue, occupancy, data] = await Promise.all([
    reportSummary(), reportRevenue(params), reportOccupancy(params), reportDashboard(params)
  ])
  return () => {
    summary.value = overview.data
    revenueList.value = revenue.data
    occupancyList.value = occupancy.data
    breakdown.value = data.data
    displayed.value = [begin, end]
  }
}, 60000)
const metrics = computed(() => [
  ['今日营收', '¥ ' + Number(summary.value.todayRevenue || 0).toLocaleString('zh-CN')],
  ['当前入住率', (summary.value.occupancyRate ?? '—') + '%'],
  ['在住房间', summary.value.inHouse ?? '—'], ['待入住订单', summary.value.pendingCheckin ?? '—']
])
const labels = {
  room: ['空闲','已预订','在住','维修','待清扫'],
  order: ['待支付','待入住','在住','已退房','已取消','已超时']
}
function rows(category, field = 'quantity') {
  return breakdown.value.filter(r => r.category === category).map(r => ({
    name: labels[category]?.[r.label] || (category === 'score' ? r.label + ' 星' : r.label),
    value: Number(r[field])
  })).sort((a,b) => b.value - a.value)
}
const plots = computed(() => {
  const color = full.value ? '#bdd1eb' : '#60748d'
  const common = {
    color: ['#3982ed','#17b498','#f5b846','#8668db','#ef7481','#68c9e8'],
    tooltip: { trigger:'item', renderMode:'richText', confine:true },
    textStyle: { color }, animationDuration:400
  }
  function trend(title, data, type, tone, horizontal = false) {
    const axis = { type:'category', data:data.map(d => d.name), axisTick:{show:false}, axisLabel:{color, width:90, overflow:'truncate'} }
    const numbers = { type:'value', splitLine:{lineStyle:{color:'#8196ac30'}}, axisLabel:{color} }
    return { title, option:data.length ? {
      ...common, grid:{left:8,right:18,top:22,bottom:10,containLabel:true},
      xAxis:horizontal ? numbers : axis, yAxis:horizontal ? {...axis,inverse:true} : numbers,
      series:[{ type, name:title, data:data.map(d => d.value), barMaxWidth:26, itemStyle:{color:tone},
        areaStyle:type === 'line' ? {opacity:0.12} : undefined }]
    } : null }
  }
  function ring(title,data) {
    return { title, option:data.length ? {
      ...common, legend:{bottom:0,type:'scroll',textStyle:{color}},
      series:[{ type:'pie', radius:['43%','68%'], center:['50%','42%'], data,
        label:{color,formatter:'{d}%'},avoidLabelOverlap:true }]
    } : null }
  }
  const amounts = new Map(revenueList.value.map(r => [r.statDate, Number(r.amount)]))
  const days = []
  if (displayed.value.length) {
    for (let d = Date.parse(displayed.value[0]); d <= Date.parse(displayed.value[1]); d += 86400000) {
      const date = new Date(d).toISOString().slice(0,10)
      days.push({ name:date.slice(5), value:amounts.get(date) || 0 })
    }
  }
  const result = [
    trend('每日营收（元）',days,'line','#3982ed'),
    ring('房型营收占比',rows('type','amount')),
    trend('每日入住率（%）',occupancyList.value.map(r => ({name:r.statDate.slice(5),value:+r.rate})),'line','#15b39a'),
    trend('热门房型 · 已付订单数',rows('type').slice(0,8),'bar','#3982ed',true),
    ring('实时房态',rows('room')), ring('订单状态 · 按下单日期',rows('order')),
    trend('住客评分 · 评价数',rows('score').sort((a,b) => a.name.localeCompare(b.name)),'bar','#e9a12c')
  ]
  const entries = occupancyList.value.slice(-31)
  result.push({title:'入住热力图 · 所选区间末 31 天',option:entries.length ? {
    ...common, visualMap:{min:0,max:100,show:false,inRange:{color:['#e1effc','#1873cd']}},
    calendar:{range:[entries[0].statDate,entries.at(-1).statDate],top:34,bottom:12,left:42,right:12,
      dayLabel:{firstDay:1,nameMap:'cn',color},monthLabel:{color},yearLabel:{show:false}},
    series:[{type:'heatmap',coordinateSystem:'calendar',data:entries.map(r => [r.statDate,+r.rate])}]
  } : null})
  return result
})
const brief = computed(() => {
  const orders = revenueList.value.reduce((n,r) => n + Number(r.orderCount),0)
  const total = revenueList.value.reduce((n,r) => n + Number(r.amount),0)
  const top = rows('type')[0]
  const peak = [...occupancyList.value].sort((a,b) => b.rate - a.rate)[0]
  return '按支付日期统计，未退款订单 ' + orders + ' 笔，营收 ¥' + total.toFixed(2) + '。' +
    (top ? '预订最多的房型为' + top.name + '，共 ' + top.value + ' 笔。' : '') +
    (peak && +peak.rate ? '入住率最高为 ' + peak.statDate + ' 的 ' + peak.rate + '%。' : '')
})
const snapshot = computed(() => displayed.value.join(' 至 ') + '，' + brief.value)
watch(snapshot, () => { analysis.value = '' })
async function analyze() {
  const input = snapshot.value
  analyzing.value = true
  try {
    const res = await assistantChat({message:'仅根据以下经营简报，给出两条具体运营建议，不推测其他数据。' + input})
    if (snapshot.value === input) analysis.value = res.data.answer
  } finally {
    analyzing.value = false
  }
}
function revenueSummary(param) {
  const { columns, data } = param
  const sums = []
  columns.forEach((column, index) => {
    if (index === 0) {
      sums[index] = "合计"
      return
    }
    const values = data.map(item => Number(item[column.property]))
    if (!values.every(value => isNaN(value))) {
      sums[index] = values.reduce((prev, curr) => prev + curr, 0).toFixed(2)
    } else {
      sums[index] = "-"
    }
  })
  return sums
}

</script>
<style scoped>
.dashboard { --panel:white; --muted:#657893; padding:clamp(12px,2vw,28px); background:#f2f6fb; color:#142e4d; overflow:auto }
.dark { --panel:#112944; --muted:#a3bcd8; background:#081b31; color:#eef8ff; width:100%; height:100% }
header { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:22px }
header div:first-child { margin-right:auto }
header :deep(.el-range-editor) { max-width:270px }
h2,h3 { margin:0 0 8px; font-weight:600 }
h3 { font-size:16px }
small { color:var(--muted) }
.metrics,.plots { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:16px; margin-bottom:16px }
.plots { grid-template-columns:repeat(2,minmax(0,1fr)) }
article { padding:20px; border-radius:15px; background:var(--panel); box-shadow:0 4px 18px #16355706; min-width:0 }
strong { font-size:clamp(20px,2vw,32px); display:block; margin-top:12px; overflow-wrap:anywhere }
.insight { margin-bottom:16px; line-height:1.9; white-space:pre-line }
@media(min-width:1500px){.dark .plots{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:850px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.plots{grid-template-columns:1fr}article{padding:12px}}
</style>
