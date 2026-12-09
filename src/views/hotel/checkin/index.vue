<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="住客姓名" prop="guestName">
        <el-input v-model="queryParams.guestName" placeholder="请输入住客姓名" clearable style="width: 160px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="房间号" prop="roomNo">
        <el-input v-model="queryParams.roomNo" placeholder="请输入房间号" clearable style="width: 140px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 140px">
          <el-option label="在住" value="0" />
          <el-option label="已退房" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleCheckIn" v-hasPermi="['hotel:checkin:add']">入住登记</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="checkinList">
      <el-table-column label="房间号" align="center" prop="roomNo" width="90" />
      <el-table-column label="住客" align="center" prop="guestName" />
      <el-table-column label="电话" align="center" prop="phone" width="130" />
      <el-table-column label="房型" align="center" prop="typeName" />
      <el-table-column label="入住时间" align="center" prop="checkInTime" width="160" />
      <el-table-column label="预计退房" align="center" prop="checkOutTime" width="160" />
      <el-table-column label="押金" align="center" prop="deposit" width="90" />
      <el-table-column label="房费" align="center" prop="totalAmount" width="100" />
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.status === '0' ? 'primary' : 'info'">{{ scope.row.status === '0' ? '在住' : '已退房' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button v-if="scope.row.status === '0'" link type="primary" @click="handleChangeRoom(scope.row)" v-hasPermi="['hotel:checkin:change']">换房</el-button>
          <el-button v-if="scope.row.status === '0'" link type="warning" @click="handleExtend(scope.row)" v-hasPermi="['hotel:checkin:extend']">续住</el-button>
          <el-button v-if="scope.row.status === '0'" link type="success" @click="handleCheckout(scope.row)" v-hasPermi="['hotel:checkin:checkout']">退房</el-button>
          <el-button link type="info" @click="handleHistory(scope.row)">变更记录</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <!-- 入住登记 -->
    <el-dialog title="入住登记" v-model="checkinOpen" width="640px" append-to-body>
      <el-form ref="checkinRef" :model="checkinForm" :rules="checkinRules" label-width="90px">
        <el-form-item label="待入住订单" prop="orderId">
          <el-select v-model="checkinForm.orderId" placeholder="请选择已支付的待入住订单" filterable style="width: 100%" @change="handleOrderChange">
            <el-option
              v-for="o in pendingOrders"
              :key="o.orderId"
              :label="o.orderNo + ' / ' + o.typeName + ' / ' + o.checkInDate + '~' + o.checkOutDate"
              :value="o.orderId"
            />
          </el-select>
        </el-form-item>
        <el-form-item v-if="currentOrder" label="订单信息">
          <span>{{ currentOrder.userName }} · {{ currentOrder.typeName }} · {{ currentOrder.nights }} 晚 · 实付 {{ currentOrder.payAmount }} 元</span>
        </el-form-item>
        <el-form-item label="分配房间" prop="roomId">
          <el-select v-model="checkinForm.roomId" placeholder="请选择空闲房间" style="width: 100%">
            <el-option v-for="r in roomOptions" :key="r.roomId" :label="r.roomNo + '（' + (r.typeName || '') + '）'" :value="r.roomId" />
          </el-select>
        </el-form-item>
        <el-form-item label="住客姓名" prop="realName">
          <el-input v-model="checkinForm.realName" placeholder="请输入住客姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="checkinForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="押金">
          <el-input-number v-model="checkinForm.deposit" :min="0" :precision="2" controls-position="right" />
        </el-form-item>
        <el-form-item label="人脸核验">
          <el-switch v-model="checkinForm.faceVerified" active-value="1" inactive-value="0" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="checkinForm.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitCheckin">办理入住</el-button>
          <el-button @click="checkinOpen = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 换房 -->
    <el-dialog title="换房" v-model="changeOpen" width="480px" append-to-body>
      <el-form ref="changeRef" :model="changeForm" label-width="90px">
        <el-form-item label="当前房间">
          <el-input :value="changeForm.oldRoomNo" disabled />
        </el-form-item>
        <el-form-item label="新房间">
          <el-select v-model="changeForm.newRoomId" placeholder="请选择空闲房间" style="width: 100%">
            <el-option v-for="r in roomOptions" :key="r.roomId" :label="r.roomNo + '（' + (r.typeName || '') + '）'" :value="r.roomId" />
          </el-select>
        </el-form-item>
        <el-form-item label="换房原因">
          <el-input v-model="changeForm.reason" placeholder="请输入换房原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitChange">确 定</el-button>
        <el-button @click="changeOpen = false">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 续住 -->
    <el-dialog title="续住" v-model="extendOpen" width="440px" append-to-body>
      <el-form ref="extendRef" :model="extendForm" label-width="100px">
        <el-form-item label="原离店日期">
          <el-input :value="extendForm.oldCheckOut" disabled />
        </el-form-item>
        <el-form-item label="新离店日期">
          <el-date-picker v-model="extendForm.newCheckOutDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="续住原因">
          <el-input v-model="extendForm.reason" placeholder="请输入续住原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitExtend">确 定</el-button>
        <el-button @click="extendOpen = false">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 退房 -->
    <el-dialog title="退房结账" v-model="checkoutOpen" width="480px" append-to-body>
      <el-form ref="checkoutRef" :model="checkoutForm" label-width="100px">
        <el-form-item label="房间/住客">
          <el-input :value="checkoutForm.roomNo + ' / ' + checkoutForm.guestName" disabled />
        </el-form-item>
        <el-form-item label="房费">
          <el-input :value="checkoutForm.totalAmount" disabled />
        </el-form-item>
        <el-form-item label="其他费用">
          <el-input-number v-model="checkoutForm.otherAmount" :precision="2" controls-position="right" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="checkoutForm.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitCheckout">确认退房</el-button>
        <el-button @click="checkoutOpen = false">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 变更记录 -->
    <el-dialog title="换房/续住记录" v-model="historyOpen" width="640px" append-to-body>
      <el-table :data="changeList">
        <el-table-column label="类型" align="center" width="90">
          <template #default="scope">
            <el-tag :type="scope.row.changeType === '1' ? 'primary' : 'success'">{{ scope.row.changeType === '1' ? '换房' : '续住' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="原值" align="center">
          <template #default="scope">{{ scope.row.changeType === '1' ? scope.row.oldRoomId : scope.row.oldCheckOut }}</template>
        </el-table-column>
        <el-table-column label="新值" align="center">
          <template #default="scope">{{ scope.row.changeType === '1' ? scope.row.newRoomId : scope.row.newCheckOut }}</template>
        </el-table-column>
        <el-table-column label="金额" align="center" prop="amount" width="100" />
        <el-table-column label="原因" align="center" prop="reason" />
        <el-table-column label="操作人" align="center" prop="operator" width="110" />
        <el-table-column label="时间" align="center" prop="createTime" width="160" />
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup name="HotelCheckin">
import { listCheckin, checkIn, changeRoom, extendStay, checkout, checkinChanges, listOrder, availableRooms } from "@/api/hotel"

const { proxy } = getCurrentInstance()

const checkinList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)

const checkinOpen = ref(false)
const changeOpen = ref(false)
const extendOpen = ref(false)
const checkoutOpen = ref(false)
const historyOpen = ref(false)

const pendingOrders = ref([])
const roomOptions = ref([])
const changeList = ref([])
const currentOrder = ref(null)

const data = reactive({
  queryParams: { pageNum: 1, pageSize: 10, guestName: undefined, roomNo: undefined, status: undefined },
  checkinForm: {},
  changeForm: {},
  extendForm: {},
  checkoutForm: {},
  checkinRules: {
    orderId: [{ required: true, message: "请选择订单", trigger: "change" }],
    roomId: [{ required: true, message: "请选择房间", trigger: "change" }],
    realName: [{ required: true, message: "请输入住客姓名", trigger: "blur" }],
    phone: [{ required: true, message: "请输入联系电话", trigger: "blur" }]
  }
})
const { queryParams, checkinForm, changeForm, extendForm, checkoutForm, checkinRules } = toRefs(data)

function getList() {
  loading.value = true
  listCheckin(queryParams.value).then(response => {
    checkinList.value = response.rows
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
  handleQuery()
}

function handleCheckIn() {
  checkinForm.value = { orderId: undefined, roomId: undefined, realName: undefined, phone: undefined, deposit: 0, faceVerified: "0", remark: undefined }
  currentOrder.value = null
  roomOptions.value = []
  listOrder({ pageNum: 1, pageSize: 100, orderStatus: "1" }).then(response => {
    pendingOrders.value = response.rows
  })
  checkinOpen.value = true
}

function handleOrderChange(orderId) {
  const order = pendingOrders.value.find(o => o.orderId === orderId)
  currentOrder.value = order
  checkinForm.value.realName = order ? order.contactName : undefined
  checkinForm.value.phone = order ? order.contactPhone : undefined
  checkinForm.value.roomId = undefined
  roomOptions.value = []
  if (order) {
    availableRooms(order.typeId).then(response => {
      if (checkinForm.value.orderId !== orderId) return
      roomOptions.value = response.data || []
      const preferred = roomOptions.value.find(room => String(room.roomId) === route.query.assign)
      if (preferred) checkinForm.value.roomId = preferred.roomId
    })
  }
}

function submitCheckin() {
  proxy.$refs["checkinRef"].validate(valid => {
    if (valid) {
      checkIn(checkinForm.value).then(() => {
        proxy.$modal.msgSuccess("入住登记成功")
        checkinOpen.value = false
        getList()
      })
    }
  })
}

function handleChangeRoom(row) {
  changeForm.value = { checkinId: row.checkinId, oldRoomNo: row.roomNo, newRoomId: undefined, reason: undefined }
  roomOptions.value = []
  availableRooms(row.typeId).then(response => {
    roomOptions.value = (response.data || []).filter(r => r.roomId !== row.roomId)
  })
  changeOpen.value = true
}

function submitChange() {
  if (!changeForm.value.newRoomId) {
    proxy.$modal.msgWarning("请选择新房间")
    return
  }
  changeRoom({
    checkinId: changeForm.value.checkinId,
    newRoomId: changeForm.value.newRoomId,
    reason: changeForm.value.reason
  }).then(() => {
    proxy.$modal.msgSuccess("换房成功")
    changeOpen.value = false
    getList()
  })
}

function handleExtend(row) {
  extendForm.value = { checkinId: row.checkinId, oldCheckOut: row.checkOutTime, newCheckOutDate: undefined, reason: undefined }
  extendOpen.value = true
}

function submitExtend() {
  if (!extendForm.value.newCheckOutDate) {
    proxy.$modal.msgWarning("请选择新的离店日期")
    return
  }
  extendStay({
    checkinId: extendForm.value.checkinId,
    newCheckOutDate: extendForm.value.newCheckOutDate,
    reason: extendForm.value.reason
  }).then(() => {
    proxy.$modal.msgSuccess("续住成功")
    extendOpen.value = false
    getList()
  })
}

function handleCheckout(row) {
  checkoutForm.value = {
    checkinId: row.checkinId,
    roomNo: row.roomNo,
    guestName: row.guestName,
    totalAmount: row.totalAmount,
    otherAmount: 0,
    remark: undefined
  }
  checkoutOpen.value = true
}

function submitCheckout() {
  checkout({
    checkinId: checkoutForm.value.checkinId,
    otherAmount: checkoutForm.value.otherAmount,
    remark: checkoutForm.value.remark
  }).then(() => {
    proxy.$modal.msgSuccess("退房成功，房间转为待清扫")
    checkoutOpen.value = false
    getList()
  })
}

function handleHistory(row) {
  checkinChanges(row.checkinId).then(response => {
    changeList.value = response.data || []
    historyOpen.value = true
  })
}

const route = useRoute()
watch(() => route.fullPath, () => {
  if (route.path !== '/hotel/checkin') return
  queryParams.value.roomNo = route.query.roomNo || undefined
  queryParams.value.status = route.query.status || undefined
  handleQuery()
  if (route.query.assign) handleCheckIn()
}, { immediate: true })
</script>
