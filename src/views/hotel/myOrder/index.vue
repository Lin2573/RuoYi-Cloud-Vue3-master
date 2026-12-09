<template>
  <div class="app-container">
    <header><h2>我的订单</h2><el-button icon="Refresh" @click="refresh">刷新</el-button></header>
    <section v-loading="loading">
      <article v-for="order in orderList" :key="order.orderId">
        <header>
          <div><small>{{ order.orderNo }}　·　{{ parseTime(order.createTime) }}</small><h3>{{ order.typeName }}　× {{ order.roomCount }} 间</h3></div>
          <dict-tag :options="hotel_order_status" :value="order.orderStatus" />
        </header>
        <header><span>{{ order.checkInDate }} 至 {{ order.checkOutDate }}　·　{{ order.nights }} 晚</span>
          <strong>¥ {{ order.payAmount }}</strong><dict-tag :options="hotel_pay_status" :value="order.payStatus" /></header>
        <div v-if="+order.orderStatus < 4" class="progress">
          <span v-for="(step,i) in ['提交订单','已支付 · 待入住','入住','退房']" :key="step" :class="{ done:i <= +order.orderStatus }">{{ step }}</span>
        </div>
        <p v-if="order.orderStatus === '0'">{{ countdown(order) }}</p>
        <p v-if="order.orderStatus === '1' && order.checkInDate === now.toLocaleDateString('sv-SE')">今天入住，请携带有效证件前往前台。</p>
        <p v-for="item in requests.filter(r => r.orderId === order.orderId)" :key="item.requestId">
          {{ item.requestType === '1' ? '续住 ' + item.nights + ' 晚' : '退房申请' }} ·
          {{ [item.requestType === '1' ? '待支付' : '待处理','已完成','已取消'][item.status] }}
          <el-button v-if="item.requestType === '1' && item.status === '0'" link type="primary" @click="resume(item)">继续支付</el-button>
        </p>
        <footer>
          <el-button link @click="handleDetail(order)">订单详情</el-button>
          <el-button v-if="['0','1'].includes(order.orderStatus)" link type="warning" @click="handleCancel(order)">取消订单</el-button>
          <el-button v-if="order.orderStatus === '0' && order.payStatus === '0'" type="primary" @click="handlePay(order)">去支付</el-button>
          <el-button v-if="order.orderStatus === '2'" type="primary" @click="goReview">申请续住 / 退房</el-button>
          <el-button v-if="order.orderStatus === '3'" plain type="primary" @click="goReview">去评价</el-button>
          <el-button v-if="+order.orderStatus >= 3" type="primary" @click="router.push({path:'/hotelService/booking',query:{typeId:order.typeId,people:order.guestNum}})">再次预订</el-button>
        </footer>
      </article>
      <el-empty v-if="!loading && !orderList.length" description="暂无订单" />
    </section>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog title="支付订单" v-model="payOpen" width="min(480px, 96vw)" append-to-body>
      <div v-loading="paying">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="订单号">{{ payInfo.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="支付单号">{{ payInfo.payNo }}</el-descriptions-item>
          <el-descriptions-item label="应付金额">{{ payInfo.amount }} 元</el-descriptions-item>
          <el-descriptions-item label="支付方式">{{ payInfo.mode === 'alipay' ? '支付宝（沙箱）' : '本地模拟支付' }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="payInfo.mode === 'alipay'" style="margin-top: 14px; text-align: center">
          <el-alert type="info" :closable="false" title="已生成支付宝收银台链接，若未自动打开请点击下方按钮" />
          <el-button type="primary" style="margin-top: 12px" @click="openAlipay">打开支付宝收银台</el-button>
        </div>
        <div v-else style="margin-top: 14px; text-align: center">
          <el-alert type="warning" :closable="false" title="当前为本地模拟支付，点击下方按钮模拟支付结果" />
          <el-button type="success" style="margin-top: 12px" @click="confirmPay(true)">模拟支付成功</el-button>
          <el-button type="danger" style="margin-top: 12px" @click="confirmPay(false)">模拟支付失败</el-button>
        </div>
      </div>
      <template #footer>
        <el-button @click="payOpen = false">关 闭</el-button>
      </template>
    </el-dialog>

    <el-dialog title="订单详情" v-model="detailOpen" width="min(600px, 96vw)" append-to-body>
      <el-descriptions :column="2" border v-if="current">
        <el-descriptions-item label="订单号">{{ current.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="房型">{{ current.typeName }}</el-descriptions-item>
        <el-descriptions-item label="入住日期">{{ current.checkInDate }}</el-descriptions-item>
        <el-descriptions-item label="离店日期">{{ current.checkOutDate }}</el-descriptions-item>
        <el-descriptions-item label="晚数/房间数">{{ current.nights }} 晚 / {{ current.roomCount }} 间</el-descriptions-item>
        <el-descriptions-item label="房间号">{{ current.roomNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单金额">{{ current.totalAmount }}</el-descriptions-item>
        <el-descriptions-item label="实付金额">{{ current.payAmount }}</el-descriptions-item>
        <el-descriptions-item label="支付方式">{{ current.payType || '-' }}</el-descriptions-item>
        <el-descriptions-item label="支付时间">{{ parseTime(current.payTime) || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <dict-tag :options="hotel_order_status" :value="current.orderStatus" />
        </el-descriptions-item>
        <el-descriptions-item label="联系人">{{ current.contactName }} {{ current.contactPhone }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailOpen = false">关 闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelMyOrder">
import { myOrders, myOrderDetail, createPay, mockPaySuccess, mockPayFail, cancelMyOrder } from "@/api/hotel"
import { useRouter } from "vue-router"

import { useNow } from '@vueuse/core'
import { myStayRequests, payExtend, confirmExtendPay } from '@/api/hotel'
const now = useNow({ interval:1000 })
const requests = ref([])
function countdown(order) {
  const created = new Date(String(order.createTime).replace(' ', 'T')).getTime()
  const seconds = Math.ceil((created + 1800000 - now.value.getTime()) / 1000)
  if (!(seconds > 0)) return '支付时限已到，请刷新订单状态'
  return '剩余支付时间 ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0')
}
async function resume(item) {
  await proxy.$modal.confirm('确认支付续住房费 ¥' + item.amount + '？')
  const {data} = await payExtend(item.requestId)
  if (data.mode === 'mock') {
    await confirmExtendPay(data.payNo)
    proxy.$modal.msgSuccess('续住成功')
    refresh()
  } else if (data.payUrl) {
    window.open(data.payUrl,'_blank','noopener')
  } else {
    proxy.$modal.msgWarning('请到个人中心确认续住状态')
  }
}
function refresh() {
  getList()
  myStayRequests().then(res => { requests.value = res.data || [] })
}

const { proxy } = getCurrentInstance()
const router = useRouter()
const { hotel_order_status, hotel_pay_status } = useDict("hotel_order_status", "hotel_pay_status")

const orderList = ref([])
const loading = ref(true)
const total = ref(0)
const payOpen = ref(false)
const paying = ref(false)
const detailOpen = ref(false)
const current = ref(null)
const payInfo = ref({})

const queryParams = reactive({ pageNum: 1, pageSize: 10 })

function getList() {
  loading.value = true
  myOrders(queryParams).then(response => {
    orderList.value = response.rows
    total.value = response.total
  }).finally(() => {
    loading.value = false
  })
}

function handlePay(row) {
  payInfo.value = {}
  payOpen.value = true
  paying.value = true
  createPay(row.orderNo).then(response => {
    payInfo.value = response.data || {}
    paying.value = false
    if (payInfo.value.mode === "alipay" && payInfo.value.payUrl) {
      window.open(payInfo.value.payUrl, "_blank")
    }
  }).catch(() => {
    paying.value = false
    payOpen.value = false
  })
}

function openAlipay() {
  if (payInfo.value.payUrl) {
    window.open(payInfo.value.payUrl, "_blank")
  }
}

function confirmPay(success) {
  const action = success ? mockPaySuccess : mockPayFail
  action(payInfo.value.payNo).then(() => {
    proxy.$modal.msgSuccess(success ? "支付成功" : "支付失败")
    payOpen.value = false
    getList()
  })
}

function handleCancel(row) {
  proxy.$modal.confirm('是否确认取消订单"' + row.orderNo + '"？').then(() => {
    return cancelMyOrder(row.orderId)
  }).then(() => {
    proxy.$modal.msgSuccess("订单已取消")
    getList()
  }).catch(() => {})
}

function handleDetail(row) {
  myOrderDetail(row.orderNo).then(response => {
    current.value = response.data
    detailOpen.value = true
  })
}

/** 已退房订单去个人中心评价 */
function goReview() {
  router.push("/hotelService/profile")
}

onMounted(refresh)
onActivated(() => { if (!loading.value) refresh() })
</script>
<style scoped>
.app-container { max-width:1040px; margin:auto; color:#193e35 }
header,footer,.progress { display:flex; gap:12px; align-items:center; flex-wrap:wrap }
header > :first-child { margin-right:auto }
article { padding:clamp(14px,3vw,28px); background:white; border:1px solid #e1e7e1; margin-bottom:16px; border-radius:16px }
h3 { margin:10px 0 18px }
small { color:#71847e; overflow-wrap:anywhere }
strong { font-size:20px; color:#945f1e }
.progress { margin-top:22px; font-size:13px; color:#8b9894; flex-wrap:nowrap }
.progress span { flex:1; border-top:3px solid #e6ece8; padding-top:10px }
.progress .done { border-color:#19755e; color:#135f4d }
footer { justify-content:flex-end; margin-top:20px }
footer .el-button { margin:0 }
p { color:#985c18; font-size:14px }
</style>
