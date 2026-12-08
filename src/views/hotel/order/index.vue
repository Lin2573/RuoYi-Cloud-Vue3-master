<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="订单号" prop="orderNo">
        <el-input v-model="queryParams.orderNo" placeholder="请输入订单号" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="订单状态" prop="orderStatus">
        <el-select v-model="queryParams.orderStatus" placeholder="全部" clearable style="width: 150px">
          <el-option v-for="dict in hotel_order_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="支付状态" prop="payStatus">
        <el-select v-model="queryParams.payStatus" placeholder="全部" clearable style="width: 140px">
          <el-option v-for="dict in hotel_pay_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="入住日期">
        <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="-" start-placeholder="开始" end-placeholder="结束" style="width: 240px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Clock" @click="handleTimeout" v-hasPermi="['hotel:order:cancel']">关闭超时订单</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="orderList">
      <el-table-column label="订单号" align="center" prop="orderNo" width="170" show-overflow-tooltip />
      <el-table-column label="住客账号" align="center" prop="userName" />
      <el-table-column label="房型" align="center" prop="typeName" />
      <el-table-column label="入住/离店" align="center" width="210">
        <template #default="scope">{{ scope.row.checkInDate }} ~ {{ scope.row.checkOutDate }}</template>
      </el-table-column>
      <el-table-column label="晚数" align="center" prop="nights" width="70" />
      <el-table-column label="房间数" align="center" prop="roomCount" width="80" />
      <el-table-column label="金额" align="center" prop="payAmount" width="100" />
      <el-table-column label="支付" align="center" prop="payStatus" width="90">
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
          <el-button link type="primary" @click="handleDetail(scope.row)" v-hasPermi="['hotel:order:query']">详情</el-button>
          <el-button v-if="['0', '1'].includes(scope.row.orderStatus)" link type="warning" @click="handleCancel(scope.row)" v-hasPermi="['hotel:order:cancel']">取消</el-button>
          <el-button v-if="scope.row.payStatus === '1'" link type="danger" @click="handleRefund(scope.row)" v-hasPermi="['hotel:order:refund']">退款</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog title="订单详情" v-model="detailOpen" width="640px" append-to-body>
      <el-descriptions :column="2" border v-if="current">
        <el-descriptions-item label="订单号">{{ current.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="住客账号">{{ current.userName }}</el-descriptions-item>
        <el-descriptions-item label="房型">{{ current.typeName }}</el-descriptions-item>
        <el-descriptions-item label="房间号">{{ current.roomNo || '-' }}</el-descriptions-item>
        <el-descriptions-item label="入住日期">{{ current.checkInDate }}</el-descriptions-item>
        <el-descriptions-item label="离店日期">{{ current.checkOutDate }}</el-descriptions-item>
        <el-descriptions-item label="晚数/房间数">{{ current.nights }} 晚 / {{ current.roomCount }} 间</el-descriptions-item>
        <el-descriptions-item label="入住人数">{{ current.guestNum }}</el-descriptions-item>
        <el-descriptions-item label="联系人">{{ current.contactName }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ current.contactPhone }}</el-descriptions-item>
        <el-descriptions-item label="订单金额">{{ current.totalAmount }}</el-descriptions-item>
        <el-descriptions-item label="实付金额">{{ current.payAmount }}</el-descriptions-item>
        <el-descriptions-item label="支付方式">{{ current.payType || '-' }}</el-descriptions-item>
        <el-descriptions-item label="支付时间">{{ parseTime(current.payTime) || '-' }}</el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <dict-tag :options="hotel_order_status" :value="current.orderStatus" />
        </el-descriptions-item>
        <el-descriptions-item label="支付状态">
          <dict-tag :options="hotel_pay_status" :value="current.payStatus" />
        </el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ current.remark || '-' }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailOpen = false">关 闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelOrder">
import { listOrder, getOrder, cancelOrder, refundOrder, timeoutCancelOrder } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const { hotel_order_status, hotel_pay_status } = useDict("hotel_order_status", "hotel_pay_status")

const orderList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const dateRange = ref([])
const detailOpen = ref(false)
const current = ref(null)

const data = reactive({
  queryParams: { pageNum: 1, pageSize: 10, orderNo: undefined, orderStatus: undefined, payStatus: undefined }
})
const { queryParams } = toRefs(data)

function getList() {
  loading.value = true
  const params = proxy.addDateRange(queryParams.value, dateRange.value)
  listOrder(params).then(response => {
    orderList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm("queryRef")
  dateRange.value = []
  handleQuery()
}

function handleDetail(row) {
  getOrder(row.orderId).then(response => {
    current.value = response.data
    detailOpen.value = true
  })
}

function handleCancel(row) {
  proxy.$modal.prompt("请输入取消原因", "取消订单", { inputValue: "前台取消" }).then(({ value }) => {
    return cancelOrder(row.orderId, value)
  }).then(() => {
    proxy.$modal.msgSuccess("已取消")
    getList()
  }).catch(() => {})
}

function handleRefund(row) {
  proxy.$modal.confirm('是否确认对订单"' + row.orderNo + '"退款？').then(() => {
    return refundOrder(row.orderId)
  }).then(() => {
    proxy.$modal.msgSuccess("已退款")
    getList()
  }).catch(() => {})
}

function handleTimeout() {
  timeoutCancelOrder().then(response => {
    proxy.$modal.msgSuccess("已关闭 " + response.data + " 个超时订单")
    getList()
  })
}

getList()
</script>
