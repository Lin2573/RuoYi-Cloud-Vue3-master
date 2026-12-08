<template>
  <div class="app-container">
    <el-row :gutter="10" class="mb8" style="align-items: center">
      <el-col :span="12">
        <div class="legend">
          <span v-for="s in statusLegend" :key="s.value" class="legend-item">
            <i :class="['dot', 's' + s.value]"></i>{{ s.label }}（{{ countByStatus(s.value) }}）
          </span>
          <span class="legend-item total">共 {{ board.length }} 间</span>
        </div>
      </el-col>
      <el-col :span="12" style="text-align: right">
        <el-button icon="Refresh" @click="loadBoard">刷新房态</el-button>
      </el-col>
    </el-row>

    <div v-loading="loading">
      <div v-for="floor in floors" :key="floor" class="floor-block">
        <div class="floor-title">{{ floor }} 层</div>
        <el-row :gutter="12">
          <el-col v-for="room in roomsOfFloor(floor)" :key="room.roomId" :xs="12" :sm="8" :md="6" :lg="4">
            <div :class="['room-card', 's' + room.status]">
              <div class="room-head">
                <span class="room-no">{{ room.roomNo }}</span>
                <span class="room-status">{{ statusLabel(room.status) }}</span>
              </div>
              <div class="room-type">{{ room.typeName }}</div>
              <div class="room-guest">
                <template v-if="room.guestName">
                  <div>住客：{{ room.guestName }}</div>
                  <div>预计退房：{{ parseTime(room.checkOutTime) }}</div>
                </template>
                <template v-else>—</template>
              </div>
              <div class="room-actions">
                <el-button v-if="room.status === '0'" link type="warning" size="small" @click="setStatus(room, '3')" v-hasPermi="['hotel:room:edit']">维修</el-button>
                <el-button v-if="room.status === '3'" link type="success" size="small" @click="setStatus(room, '0')" v-hasPermi="['hotel:room:edit']">结束维修</el-button>
                <el-button v-if="room.status === '4'" link type="primary" size="small" @click="setStatus(room, '0')" v-hasPermi="['hotel:room:edit']">清扫完成</el-button>
              </div>
            </div>
          </el-col>
        </el-row>
      </div>
      <el-empty v-if="!loading && board.length === 0" description="暂无房间数据" />
    </div>
  </div>
</template>

<script setup name="HotelRoomStatus">
import { roomStatusBoard, updateRoomStatus } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const { hotel_room_status } = useDict("hotel_room_status")

const board = ref([])
const loading = ref(false)

const statusLegend = [
  { value: "0", label: "空闲" },
  { value: "1", label: "已预订" },
  { value: "2", label: "在住" },
  { value: "3", label: "维修" },
  { value: "4", label: "待清扫" }
]

const floors = computed(() => {
  const set = [...new Set(board.value.map(r => r.floor || 1))]
  return set.sort((a, b) => a - b)
})

function roomsOfFloor(floor) {
  return board.value.filter(r => (r.floor || 1) === floor)
}

function statusLabel(status) {
  const dict = hotel_room_status.value.find(d => d.value === status)
  return dict ? dict.label : status
}

function countByStatus(status) {
  return board.value.filter(r => r.status === status).length
}

function loadBoard() {
  loading.value = true
  roomStatusBoard().then(response => {
    board.value = response.data || []
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

function setStatus(room, status) {
  updateRoomStatus(room.roomId, status).then(() => {
    proxy.$modal.msgSuccess("房态已更新")
    loadBoard()
  })
}

loadBoard()
</script>

<style scoped>
.legend { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; }
.legend-item { font-size: 13px; color: #606266; }
.legend-item .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px; }
.legend-item.total { color: #909399; }
.dot.s0 { background: #67c23a; }
.dot.s1 { background: #909399; }
.dot.s2 { background: #409eff; }
.dot.s3 { background: #f56c6c; }
.dot.s4 { background: #e6a23c; }
.floor-block { margin-bottom: 20px; }
.floor-title { font-weight: 600; margin: 10px 0; color: #303133; }
.room-card { border-radius: 6px; padding: 10px; margin-bottom: 12px; color: #fff; min-height: 118px; }
.room-card.s0 { background: #67c23a; }
.room-card.s1 { background: #909399; }
.room-card.s2 { background: #409eff; }
.room-card.s3 { background: #f56c6c; }
.room-card.s4 { background: #e6a23c; }
.room-head { display: flex; justify-content: space-between; align-items: center; font-weight: 600; font-size: 16px; }
.room-status { font-size: 12px; background: rgba(255, 255, 255, 0.25); padding: 2px 6px; border-radius: 10px; }
.room-type { font-size: 12px; opacity: 0.9; margin-top: 2px; }
.room-guest { font-size: 12px; margin-top: 6px; line-height: 1.5; min-height: 34px; }
.room-actions { margin-top: 4px; }
.room-actions .el-button { color: #fff; }
</style>
