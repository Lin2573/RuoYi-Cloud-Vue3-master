<template>
  <div class="app-container">
    <el-card shadow="never" class="mb8">
      <div class="booking-bar">
        <span class="bar-title">选择入住日期</span>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="入住日期"
          end-placeholder="离店日期"
          :disabled-date="disabledDate"
          style="width: 300px"
          @change="handleDateChange"
        />
        <span class="bar-tip">共 {{ nights }} 晚</span>
        <span class="score-tip" v-if="summary.total > 0">
          <el-rate :model-value="Number(summary.avgScore) || 0" disabled allow-half size="small" />
          <span class="score-text">{{ summary.avgScore }} 分 · {{ summary.total }} 条住客评价</span>
          <el-button link type="primary" size="small" @click="goReviews">查看评论区</el-button>
        </span>
      </div>
    </el-card>

    <el-row :gutter="16" v-loading="loading">
      <el-col v-for="type in roomTypes" :key="type.typeId" :xs="24" :sm="12" :md="8" :lg="6">
        <el-card class="room-card" shadow="hover">
          <div class="room-title">{{ type.typeName }}</div>
          <div class="room-meta">
            <el-tag size="small" type="info">{{ bedLabel(type.bedType) }}</el-tag>
            <span class="meta-item">{{ type.area }} ㎡</span>
            <span class="meta-item">可住 {{ type.maxOccupancy }} 人</span>
          </div>
          <div class="room-facilities">{{ type.facilities }}</div>
          <div class="room-desc">{{ type.description }}</div>
          <div class="room-bottom">
            <div class="price">
              <span class="price-num">{{ type.basePrice }}</span>
              <span class="price-unit">元/晚起</span>
            </div>
            <el-button type="primary" size="small" @click="openBooking(type)">立即预订</el-button>
          </div>
        </el-card>
      </el-col>
      <el-col :span="24" v-if="!loading && roomTypes.length === 0">
        <el-empty description="暂无可预订房型" />
      </el-col>
    </el-row>

    <el-dialog title="订单确认" v-model="open" width="680px" append-to-body>
      <div v-if="current">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="房型">{{ current.typeName }}</el-descriptions-item>
          <el-descriptions-item label="入住日期">{{ dateRange[0] }}</el-descriptions-item>
          <el-descriptions-item label="离店日期">{{ dateRange[1] }}</el-descriptions-item>
          <el-descriptions-item label="晚数">{{ nights }} 晚</el-descriptions-item>
        </el-descriptions>

        <el-table :data="priceList" size="small" style="margin-top: 12px">
          <el-table-column label="日期" align="center" prop="priceDate" />
          <el-table-column label="每晚价格" align="center" prop="price" />
        </el-table>

        <div class="total-line">
          {{ form.roomCount }} 间 × 单间 {{ totalAmount }} 元，应付：
          <span class="total-amount">{{ payable }}</span> 元
        </div>

        <el-form ref="bookingRef" :model="form" :rules="rules" label-width="90px" style="margin-top: 10px">
          <el-row>
            <el-col :span="12">
              <el-form-item label="房间数" prop="roomCount">
                <el-input-number v-model="form.roomCount" :min="1" :max="5" controls-position="right" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="入住人数" prop="guestNum">
                <el-input-number v-model="form.guestNum" :min="1" :max="10" controls-position="right" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="联系人" prop="contactName">
            <el-input v-model="form.contactName" placeholder="请输入联系人姓名" />
          </el-form-item>
          <el-form-item label="联系电话" prop="contactPhone">
            <el-input v-model="form.contactPhone" placeholder="请输入手机号" />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="form.remark" type="textarea" placeholder="如有特殊需求请填写" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button type="primary" :loading="submitting" @click="submitOrder">确认下单</el-button>
        <el-button @click="open = false">取 消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelBooking">
import { listBookingRoomType, getPriceCalendar, createOrder, getProfile, reviewSummary } from "@/api/hotel"
import { useRouter } from "vue-router"

const { proxy } = getCurrentInstance()
const router = useRouter()

const roomTypes = ref([])
const loading = ref(false)
const open = ref(false)
const submitting = ref(false)
const current = ref(null)
const priceList = ref([])
const totalAmount = ref(0)
const dateRange = ref([])
const summary = ref({ avgScore: 0, total: 0 })

const data = reactive({
  form: { roomCount: 1, guestNum: 1, contactName: "", contactPhone: "", remark: "" },
  rules: {
    contactName: [{ required: true, message: "请输入联系人", trigger: "blur" }],
    contactPhone: [{ required: true, message: "请输入联系电话", trigger: "blur" }]
  }
})
const { form, rules } = toRefs(data)

const nights = computed(() => {
  if (!dateRange.value || dateRange.value.length !== 2) return 0
  const start = new Date(dateRange.value[0])
  const end = new Date(dateRange.value[1])
  return Math.round((end - start) / (24 * 3600 * 1000))
})

const payable = computed(() => (Number(totalAmount.value || 0) * Number(form.value.roomCount || 1)).toFixed(2))

function format(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function initRange() {
  const start = new Date()
  start.setDate(start.getDate() + 1)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  dateRange.value = [format(start), format(end)]
}

function disabledDate(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date.getTime() < today.getTime()
}

function bedLabel(bedType) {
  return { "1": "大床", "2": "双床", "3": "上下铺" }[bedType] || "—"
}

function loadRoomTypes() {
  loading.value = true
  listBookingRoomType().then(response => {
    roomTypes.value = response.data || []
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

function loadSummary() {
  reviewSummary().then(response => {
    summary.value = response.data || { avgScore: 0, total: 0 }
  }).catch(() => {})
}

function goReviews() {
  router.push("/hotelService/reviews")
}

function handleDateChange() {
  priceList.value = []
}

function openBooking(type) {
  if (nights.value <= 0) {
    proxy.$modal.msgWarning("请先选择入住和离店日期")
    return
  }
  current.value = type
  priceList.value = []
  totalAmount.value = 0
  getPriceCalendar({ typeId: type.typeId, startDate: dateRange.value[0], endDate: dateRange.value[1] }).then(response => {
    priceList.value = (response.data.prices || []).filter(p => p.priceDate >= dateRange.value[0] && p.priceDate < dateRange.value[1])
    totalAmount.value = priceList.value.reduce((sum, p) => sum + Number(p.price), 0).toFixed(2)
  })
  getProfile().then(response => {
    form.value.contactName = response.data.realName || ""
    form.value.contactPhone = response.data.phone || ""
  })
  open.value = true
}

function submitOrder() {
  proxy.$refs["bookingRef"].validate(valid => {
    if (!valid) return
    submitting.value = true
    const payload = {
      typeId: current.value.typeId,
      checkInDate: dateRange.value[0],
      checkOutDate: dateRange.value[1],
      roomCount: form.value.roomCount,
      guestNum: form.value.guestNum,
      contactName: form.value.contactName,
      contactPhone: form.value.contactPhone,
      remark: form.value.remark
    }
    createOrder(payload).then(response => {
      submitting.value = false
      open.value = false
      proxy.$modal.confirm("下单成功，订单号 " + response.data.orderNo + "，是否立即支付？").then(() => {
        router.push("/hotelService/myOrder")
      }).catch(() => {
        router.push("/hotelService/myOrder")
      })
    }).catch(() => {
      submitting.value = false
    })
  })
}

initRange()
loadRoomTypes()
loadSummary()
</script>

<style scoped>
.booking-bar { display: flex; align-items: center; gap: 12px; }
.bar-title { font-weight: 600; }
.bar-tip { color: #909399; font-size: 13px; }
.score-tip { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.score-text { color: #909399; font-size: 12px; }
.room-card { margin-bottom: 16px; }
.room-title { font-size: 16px; font-weight: 600; }
.room-meta { display: flex; align-items: center; gap: 8px; margin: 8px 0; }
.meta-item { color: #606266; font-size: 12px; }
.room-facilities { color: #909399; font-size: 12px; min-height: 18px; }
.room-desc { color: #909399; font-size: 12px; margin: 6px 0; min-height: 34px; }
.room-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
.price-num { color: #f56c6c; font-size: 20px; font-weight: 700; }
.price-unit { color: #909399; font-size: 12px; margin-left: 2px; }
.total-line { text-align: right; margin-top: 10px; font-size: 14px; }
.total-amount { color: #f56c6c; font-size: 22px; font-weight: 700; }
</style>
