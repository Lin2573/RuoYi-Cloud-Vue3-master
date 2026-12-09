<template>
  <section class="board">
    <header>
      <div><h2>房态中心</h2><small>{{ failed ? '更新失败 · ' : '' }}{{ updated ? '上次更新 ' + updated : '正在读取房态' }}</small></div>
      <el-switch v-model="automatic" active-text="30 秒自动刷新" />
      <el-button icon="Refresh" :loading="loading" @click="reload">刷新</el-button>
    </header>
    <div class="metrics">
      <button v-for="(label, i) in labels" :key="label" :class="{active: status === i}" :style="{ '--tone': colors[i] }" @click="status = status === i ? 5 : i">
        <i />{{ label }}<strong>{{ i === 5 ? board.length : board.filter(r => +r.status === i).length }}</strong>
      </button>
    </div>
    <div class="tools">
      <el-select v-model="floor" clearable placeholder="全部楼层"><el-option v-for="f in floors" :key="f" :label="f + ' 层'" :value="f" /></el-select>
      <el-select v-model="type" clearable placeholder="全部房型"><el-option v-for="t in types" :key="t" :label="t" :value="t" /></el-select>
      <el-input v-model.trim="search" clearable prefix-icon="Search" placeholder="搜索房号" />
      <el-checkbox v-model="dueOnly">今日应退及逾期</el-checkbox>
      <el-radio-group v-model="mode"><el-radio-button label="房态图" /><el-radio-button label="列表" /></el-radio-group>
    </div>
    <el-empty v-if="!rooms.length && !loading" description="暂无符合条件的房间" />
    <el-table v-else-if="mode === '列表'" :data="rooms" @row-click="show">
      <el-table-column prop="roomNo" label="房号" />
      <el-table-column prop="typeName" label="房型" />
      <el-table-column label="房态"><template #default="{row}">{{ labels[row.status] }}</template></el-table-column>
      <el-table-column label="离店提醒"><template #default="{row}">{{ departure(row) }}</template></el-table-column>
      <el-table-column width="80"><template #default="{row}"><el-button link type="primary" @click.stop="show(row)">详情</el-button></template></el-table-column>
    </el-table>
    <template v-else>
      <article v-for="[level, group] in groups" :key="level">
        <h3>{{ level }} 层 <small>{{ group.length }} 间 · 空闲 {{ group.filter(r => r.status === '0').length }}</small></h3>
        <div class="grid">
          <button v-for="r in group" :key="r.roomId" :style="{ '--tone': colors[r.status] }" @click="show(r)">
            <b>{{ r.roomNo }}</b><em>{{ labels[r.status] }}</em>
            <div>{{ r.typeName }}</div><small :class="{ alert: isDue(r) }">{{ departure(r) }}</small>
          </button>
        </div>
      </article>
    </template>
    <el-drawer v-model="open" title="房间详情" size="min(420px, 100%)" append-to-body>
      <template v-if="selected">
        <h2>{{ selected.roomNo }} · {{ selected.typeName }}</h2>
        <p>{{ selected.floor }} 层　{{ labels[selected.status] }}</p>
        <p v-if="selected.price != null">基准房价　¥{{ selected.price }} / 晚</p>
        <p v-if="selected.guestName">住客　{{ selected.guestName.slice(0,1) }}**</p>
        <p v-if="selected.checkOutTime">预计退房　{{ selected.checkOutTime.replace(/ 00:00:00$/, '') }}</p>
        <el-divider />
        <el-button v-if="selected.status === '0'" v-hasPermi="['hotel:checkin:add']" type="primary" @click="checkin">入住登记</el-button>
        <el-button v-if="selected.status === '2'" v-hasPermi="['hotel:checkin:list']" type="primary" @click="checkin">续住、换房或退房</el-button>
        <el-button v-if="actions[selected.status]" v-hasPermi="['hotel:room:edit']" :loading="saving" @click="change">{{ actions[selected.status] }}</el-button>
        <el-button v-hasPermi="['hotel:checkin:list']" @click="history">入住与变更记录</el-button>
      </template>
      <el-empty v-else description="房间已移除" />
    </el-drawer>
  </section>
</template>

<script setup name="HotelRoomStatus">
import { roomStatusBoard, updateRoomStatus } from '@/api/hotel'
import { useHotelRefresh } from '../useHotelRefresh'
import { ElMessageBox, ElMessage } from 'element-plus'

const router = useRouter()
const board = ref([])
const { reload, automatic, updated, loading, failed } = useHotelRefresh(async () => {
  const response = await roomStatusBoard()
  return () => { board.value = response.data || [] }
})
const labels = ['空闲', '已预订', '在住', '维修中', '待清扫', '全部房间']
const colors = ['#098367', '#ad790c', '#c64559', '#3063b4', '#bf5816', '#203756']
const actions = { 0: '登记维修', 3: '结束维修', 4: '清扫完成' }
const mode = ref('房态图')
const floor = ref()
const type = ref()
const search = ref('')
const dueOnly = ref(false)
const status = ref(5)
const open = ref(false)
const saving = ref(false)
const roomId = ref()
const selected = computed(() => board.value.find(r => r.roomId === roomId.value))
const floors = computed(() => [...new Set(board.value.map(r => r.floor ?? '未分配'))])
const types = computed(() => [...new Set(board.value.map(r => r.typeName).filter(Boolean))])
const rooms = computed(() => board.value.filter(r =>
  (status.value === 5 || +r.status === status.value) &&
  (floor.value == null || floor.value === '' || (r.floor ?? '未分配') === floor.value) &&
  (!type.value || type.value === r.typeName) && String(r.roomNo).includes(search.value) &&
  (!dueOnly.value || isDue(r))))
const groups = computed(() => {
  const result = new Map()
  for (const room of rooms.value) {
    const level = room.floor ?? '未分配'
    if (!result.has(level)) result.set(level, [])
    result.get(level).push(room)
  }
  return [...result]
})

function isDue(room) {
  return room.status === '2' && room.checkOutTime && room.checkOutTime.slice(0, 10) <= new Date().toLocaleDateString('sv-SE')
}
function departure(room) {
  if (!room.checkOutTime || room.status !== '2') return ''
  const time = room.checkOutTime
  if (time.endsWith('00:00:00')) {
    const date = time.slice(0,10)
    const today = new Date().toLocaleDateString('sv-SE')
    if (date === today) return '今日退房'
    return date < today ? '已逾期 · ' + date.slice(5) : date.slice(5) + ' 退房'
  }
  if (!isDue(room)) return time.slice(5, 16) + ' 退房'
  return new Date(time.replace(' ', 'T')) < new Date() ? '已逾期 · ' + time.slice(5, 16) : '今日退房 ' + time.slice(11, 16)
}
function show(room) {
  roomId.value = room.roomId
  open.value = true
}
function history() {
  open.value = false
  router.push({ path: '/hotel/checkin', query: { roomNo: selected.value.roomNo } })
}
function checkin() {
  open.value = false
  const room = selected.value
  const query = room.status === '0' ? { assign: room.roomId } : { roomNo: room.roomNo, status: '0' }
  router.push({ path: '/hotel/checkin', query })
}
async function change() {
  const room = selected.value
  if (!await ElMessageBox.confirm(room.roomNo + ' · 确认' + actions[room.status] + '？').then(() => true, () => false)) return
  saving.value = true
  try {
    await updateRoomStatus(room.roomId, room.status === '0' ? '3' : '0')
    ElMessage.success('房态已更新')
    open.value = false
  } finally {
    saving.value = false
    reload()
  }
}
</script>

<style scoped>
.board { background:#f3f6fb; min-height:80vh; padding:clamp(14px,2vw,32px); color:#172e4c }
header,.tools { display:flex; align-items:center; gap:14px; flex-wrap:wrap }
header div { margin-right:auto }
h2 { margin:0 0 6px; font-size:24px }
small { color:#65768b; font-size:13px; font-weight:400 }
.metrics,.grid { display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(132px,1fr)); margin:20px 0 }
button:not(.el-button) { background:white; padding:16px; cursor:pointer; border:1px solid #e2e8f0; border-radius:12px; text-align:left; color:#40536c }
button.active,button:not(.el-button):hover { border-color:var(--tone); box-shadow:0 4px 16px #123c6510 }
i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:8px; background:var(--tone) }
strong { display:block; font-size:28px; margin-top:10px; color:var(--tone) }
.tools { background:white; padding:16px; border-radius:12px; margin-bottom:18px }
.tools :is(.el-select,.el-input) { width:155px; max-width:100% }
.el-radio-group { margin-left:auto }
h3 small { margin-left:12px }
.grid { grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); margin:0 0 24px }
.grid button:not(.el-button) { border-top:3px solid var(--tone) }
.grid div { margin:12px 0 6px }
.grid small { display:block; min-height:16px }
.alert { color:#be3a44 }
b { font-size:22px; color:#172e4c }
em { float:right; font:normal 12px/24px sans-serif; color:var(--tone); background:color-mix(in srgb,var(--tone) 9%,white); border-radius:6px; padding:0 8px }
@media(max-width:600px){.grid,.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.grid button:not(.el-button){padding:10px}.tools :is(.el-select,.el-input){width:100%}}
</style>
