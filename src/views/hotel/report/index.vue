<template>
  <div class="app-container">
    <el-row :gutter="12" class="mb8">
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover"><div class="stat"><div class="stat-label">今日营收(元)</div><div class="stat-value">{{ summary.todayRevenue }}</div></div></el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover"><div class="stat"><div class="stat-label">当前在住</div><div class="stat-value">{{ summary.inHouse }}</div></div></el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover"><div class="stat"><div class="stat-label">待入住订单</div><div class="stat-value">{{ summary.pendingCheckin }}</div></div></el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover"><div class="stat"><div class="stat-label">入住率(%)</div><div class="stat-value">{{ summary.occupancyRate }}</div></div></el-card>
      </el-col>
    </el-row>

    <el-form :inline="true">
      <el-form-item label="统计区间">
        <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="-" start-placeholder="开始" end-placeholder="结束" style="width: 260px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="loadReport">查询</el-button>
      </el-form-item>
    </el-form>

    <el-tabs v-model="activeTab" @tab-change="loadReport">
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
  </div>
</template>

<script setup name="HotelReport">
import { reportSummary, reportRevenue, reportOccupancy } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const summary = ref({ todayRevenue: 0, inHouse: 0, pendingCheckin: 0, occupancyRate: 0 })
const revenueList = ref([])
const occupancyList = ref([])
const loading = ref(false)
const activeTab = ref("revenue")
const dateRange = ref([])

function format(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function initRange() {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - 6)
  dateRange.value = [format(start), format(end)]
}

function loadSummary() {
  reportSummary().then(response => {
    summary.value = response.data || summary.value
  })
}

function loadReport() {
  if (!dateRange.value || dateRange.value.length !== 2) {
    return
  }
  loading.value = true
  const params = { begin: dateRange.value[0], end: dateRange.value[1] }
  const request = activeTab.value === "revenue" ? reportRevenue : reportOccupancy
  request(params).then(response => {
    if (activeTab.value === "revenue") {
      revenueList.value = response.data || []
    } else {
      occupancyList.value = response.data || []
    }
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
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

initRange()
loadSummary()
loadReport()
</script>

<style scoped>
.stat { text-align: center; padding: 4px 0; }
.stat-label { color: #909399; font-size: 13px; }
.stat-value { font-size: 26px; font-weight: 600; color: #303133; margin-top: 6px; }
</style>
