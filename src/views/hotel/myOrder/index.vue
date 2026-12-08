<template>
  <div class="app-container">
    <el-table v-loading="loading" :data="orderList">
      <el-table-column label="订单号" align="center" prop="orderNo" width="170" show-overflow-tooltip />
      <el-table-column label="房型" align="center" prop="typeName" />
      <el-table-column label="入住/离店" align="center" width="210">
        <template #default="scope">{{ scope.row.checkInDate }} ~ {{ scope.row.checkOutDate }}</template>
      </el-table-column>
      <el-table-column label="晚数" align="center" prop="nights" width="70" />
      <el-table-column label="金额" align="center" prop="payAmount" width="100" />
      <el-table-column label="支付状态" align="center" prop="payStatus" width="100">
        <template #default="scope">
          <dict-tag :options="hotel_pay_status" :value="scope.row.payStatus" />
        </template>
      </el-table-column>
      <el-table-column label="订单状态" align="center" prop="orderStatus" width="100">
        <template #default="scope">
          <dict-tag :options="hotel_order_status" :value="scope.row.orderStatus" />
        </template>
      </el-table-column>
      <el-table-column label="下单时间" align="center" prop="createTime" width="160">
        <template #default="scope">{{ parseTime(scope.row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="230" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button v-if="scope.row.payStatus === '0' && scope.row.orderStatus === '0'" link type="primary" @click="handlePay(scope.row)">去支付</el-button>
          <el-button v-if="['0', '1'].includes(scope.row.orderStatus)" link type="warning" @click="handleCancel(scope.row)">取消</el-button>
          <el-button v-if="scope.row.orderStatus === '3'" link type="success" @click="goReview">去评价</el-button>
          <el-button link type="info" @click="handleDetail(scope.row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog title="支付订单" v-model="payOpen" width="480px" append-to-body>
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

    <el-dialog title="订单详情" v-model="detailOpen" width="600px" append-to-body>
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

getList()
</script>
