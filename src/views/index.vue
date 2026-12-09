<template>
  <div class="app-container hotel-home">
    <!-- 住客首页 -->
    <template v-if="isGuest">
      <div class="hero guest-hero">
        <h2>欢迎入住，{{ nickName }}</h2>
        <p>在这里可以查询房型房价、在线预订、支付订单，并查看自己的入住记录。</p>
        <div class="hero-actions">
          <el-button type="primary" icon="Search" @click="go('/hotelService/booking')">查询房型 / 预订</el-button>
          <el-button icon="List" @click="go('/hotelService/myOrder')">我的订单</el-button>
          <el-button icon="ChatDotRound" @click="go('/hotelService/reviews')">酒店评论区</el-button>
          <el-button icon="User" @click="go('/hotelService/profile')">个人中心</el-button>
        </div>
      </div>
      <el-row :gutter="12" class="stat-row">
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">待支付订单</div><div class="stat-value">{{ guestStat.unpaid }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">待入住订单</div><div class="stat-value">{{ guestStat.pending }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">在住</div><div class="stat-value">{{ guestStat.inHouse }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">历史入住</div><div class="stat-value">{{ guestStat.history }}</div></div></el-card></el-col>
      </el-row>
      <el-card shadow="never" header="最近订单">
        <el-table :data="recentOrders" size="small">
          <el-table-column label="订单号" prop="orderNo" width="180" show-overflow-tooltip />
          <el-table-column label="房型" prop="typeName" />
          <el-table-column label="入住/离店" width="200">
            <template #default="scope">{{ scope.row.checkInDate }} ~ {{ scope.row.checkOutDate }}</template>
          </el-table-column>
          <el-table-column label="金额" prop="payAmount" width="100" />
          <el-table-column label="状态" width="100">
            <template #default="scope">
              <dict-tag :options="hotel_order_status" :value="scope.row.orderStatus" />
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- 前台工作台 -->
    <template v-else-if="isReception">
      <div class="hero front-hero">
        <h2>前台工作台</h2>
        <p>{{ today }} · 当前在住 {{ boardStat.inHouse }} 间，空闲 {{ boardStat.free }} 间，待清扫 {{ boardStat.dirty }} 间。</p>
        <div class="hero-actions">
          <el-button type="primary" icon="Plus" @click="go('/hotel/checkin')">入住登记</el-button>
          <el-button icon="Grid" @click="go('/hotel/roomStatus')">房态图</el-button>
          <el-button icon="List" @click="go('/hotel/order')">订单管理</el-button>
          <el-button icon="User" @click="go('/hotel/guest')">住客档案</el-button>
        </div>
      </div>
      <el-row :gutter="12" class="stat-row">
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">空闲房间</div><div class="stat-value">{{ boardStat.free }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">在住</div><div class="stat-value">{{ boardStat.inHouse }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">待清扫</div><div class="stat-value">{{ boardStat.dirty }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">待入住订单</div><div class="stat-value">{{ boardStat.pendingCheckin }}</div></div></el-card></el-col>
      </el-row>
      <el-card shadow="never" header="今日待入住订单">
        <el-table :data="pendingOrders" size="small">
          <el-table-column label="订单号" prop="orderNo" width="180" show-overflow-tooltip />
          <el-table-column label="住客账号" prop="userName" />
          <el-table-column label="房型" prop="typeName" />
          <el-table-column label="入住/离店" width="200">
            <template #default="scope">{{ scope.row.checkInDate }} ~ {{ scope.row.checkOutDate }}</template>
          </el-table-column>
          <el-table-column label="金额" prop="payAmount" width="100" />
          <el-table-column label="操作" width="120">
            <template #default>
              <el-button link type="primary" @click="go('/hotel/checkin')">去登记</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- 管理员首页 -->
    <template v-else>
      <div class="hero admin-hero">
        <h2>酒店经营管理</h2>
        <p>{{ today }} · 今日营收 {{ summary.todayRevenue }} 元，入住率 {{ summary.occupancyRate }}%。</p>
        <div class="hero-actions">
          <el-button type="primary" icon="Form" @click="go('/hotel/roomType')">房型管理</el-button>
          <el-button icon="Money" @click="go('/hotel/pricePolicy')">房价策略</el-button>
          <el-button icon="List" @click="go('/hotel/order')">订单管理</el-button>
          <el-button icon="DataLine" @click="go('/hotel/report')">报表统计</el-button>
        </div>
      </div>
      <el-row :gutter="12" class="stat-row">
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">今日营收(元)</div><div class="stat-value">{{ summary.todayRevenue }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">当前在住</div><div class="stat-value">{{ summary.inHouse }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">待入住订单</div><div class="stat-value">{{ summary.pendingCheckin }}</div></div></el-card></el-col>
        <el-col :xs="12" :sm="6"><el-card shadow="hover"><div class="stat"><div class="stat-label">入住率(%)</div><div class="stat-value">{{ summary.occupancyRate }}</div></div></el-card></el-col>
      </el-row>
      <el-row :gutter="12">
        <el-col :xs="24" :md="12">
          <el-card shadow="never" header="快捷操作">
            <div class="quick-grid">
              <div class="quick-item" @click="go('/hotel/room')">房间管理</div>
              <div class="quick-item" @click="go('/hotel/price')">房价日历</div>
              <div class="quick-item" @click="go('/hotel/roomStatus')">房态图</div>
              <div class="quick-item" @click="go('/hotel/checkin')">入住管理</div>
              <div class="quick-item" @click="go('/hotel/guest')">住客管理</div>
              <div class="quick-item" @click="go('/hotel/report')">报表统计</div>
            </div>
          </el-card>
        </el-col>
        <el-col :xs="24" :md="12">
          <el-card shadow="never" header="今日待入住">
            <el-table :data="pendingOrders.slice(0, 5)" size="small">
              <el-table-column label="订单号" prop="orderNo" show-overflow-tooltip />
              <el-table-column label="房型" prop="typeName" />
              <el-table-column label="入住日期" prop="checkInDate" width="120" />
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<script setup name="Index">
import useUserStore from "@/store/modules/user"
import { useRouter } from "vue-router"
import { reportSummary, roomStatusBoard, listOrder, myOrders, myCheckins } from "@/api/hotel"

const router = useRouter()
const userStore = useUserStore()
const { hotel_order_status } = useDict("hotel_order_status")

const roles = computed(() => userStore.roles || [])
const isAdmin = computed(() => roles.value.includes("admin") || roles.value.includes("hotel_admin"))
const isGuest = computed(() => !isAdmin.value && roles.value.includes("guest"))
const isReception = computed(() => !isAdmin.value && roles.value.includes("reception"))
const nickName = computed(() => userStore.nickName || userStore.name || "住客")
const today = new Date().toLocaleDateString("zh-CN")

const summary = ref({ todayRevenue: 0, inHouse: 0, pendingCheckin: 0, occupancyRate: 0 })
const boardStat = ref({ free: 0, inHouse: 0, dirty: 0, pendingCheckin: 0 })
const guestStat = ref({ unpaid: 0, pending: 0, inHouse: 0, history: 0 })
const recentOrders = ref([])
const pendingOrders = ref([])

function go(path) {
  router.push(path)
}

function loadAdmin() {
  reportSummary().then(res => { summary.value = res.data || summary.value }).catch(() => {})
  listOrder({ pageNum: 1, pageSize: 5, orderStatus: "1" }).then(res => { pendingOrders.value = res.rows || [] }).catch(() => {})
}

function loadReception() {
  roomStatusBoard().then(res => {
    const board = res.data || []
    boardStat.value.free = board.filter(r => r.status === "0").length
    boardStat.value.inHouse = board.filter(r => r.status === "2").length
    boardStat.value.dirty = board.filter(r => r.status === "4").length
  }).catch(() => {})
  listOrder({ pageNum: 1, pageSize: 10, orderStatus: "1" }).then(res => {
    pendingOrders.value = res.rows || []
    boardStat.value.pendingCheckin = res.total || 0
  }).catch(() => {})
}

function loadGuest() {
  myOrders({ pageNum: 1, pageSize: 5 }).then(res => {
    const rows = res.rows || []
    recentOrders.value = rows
    guestStat.value.unpaid = rows.filter(o => o.orderStatus === "0").length
    guestStat.value.pending = rows.filter(o => o.orderStatus === "1").length
  }).catch(() => {})
  myCheckins().then(res => {
    const rows = res.data || []
    guestStat.value.inHouse = rows.filter(c => c.status === "0").length
    guestStat.value.history = rows.filter(c => c.status === "1").length
  }).catch(() => {})
}

if (isAdmin.value) {
  loadAdmin()
} else if (isReception.value) {
  loadReception()
} else {
  loadGuest()
}
</script>

<style scoped>
.hotel-home { background: transparent; }
.hero { border-radius: 12px; padding: 26px 28px; color: #fff; margin-bottom: 18px; }
.guest-hero { background: linear-gradient(120deg, #f3c46c, #e0a23a); }
.front-hero { background: linear-gradient(120deg, #4fa8ff, #2f7be0); }
.admin-hero { background: linear-gradient(120deg, #5bb86c, #2f8340); }
.hero h2 { margin: 0 0 8px; font-size: 24px; }
.hero p { margin: 0 0 16px; opacity: 0.9; }
.stat-row { margin-bottom: 16px; }
.stat { text-align: center; padding: 6px 0; }
.stat-label { color: #909399; font-size: 13px; }
.stat-value { font-size: 26px; font-weight: 600; color: #303133; margin-top: 6px; }
.quick-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.quick-item { background: #f5f7fa; border-radius: 6px; padding: 18px 0; text-align: center; cursor: pointer; color: #303133; transition: all 0.2s; }
.quick-item:hover { background: #ecf5ff; color: #409eff; }
</style>
