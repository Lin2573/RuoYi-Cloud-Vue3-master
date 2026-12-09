<template>
  <div class="app-container booking">
    <header>
      <h2>客房预订</h2>
      <el-button text @click="goReviews">{{ summary.total ? summary.avgScore + ' 分 · ' + summary.total + ' 条评价' : '住客评价' }} →</el-button>
    </header>
    <div class="filters">
      <el-date-picker v-model="dateRange" type="daterange" :clearable="false" value-format="YYYY-MM-DD" range-separator="至" :disabled-date="disabledDate" @change="loadRoomTypes()" />
      <span>{{ nights }} 晚</span>
      <el-input-number v-model="people" :min="1" :max="10" :precision="0" aria-label="入住人数" /> 人
      <el-select v-model="bed" placeholder="全部床型" clearable>
        <el-option v-for="i in ['1','2','3']" :key="i" :value="i" :label="bedLabel(i)" />
      </el-select>
      <el-input v-model="minPrice" type="number" min="0" placeholder="最低均价" />
      <el-input v-model="maxPrice" type="number" min="0" placeholder="最高均价" />
      <el-select v-model="sort">
        <el-option label="推荐排序" value="default" /><el-option label="价格从低到高" value="low" />
        <el-option label="价格从高到低" value="high" /><el-option label="评分优先" value="score" />
      </el-select>
      <el-button type="primary" :loading="loading" @click="loadRoomTypes()">查房</el-button>
    </div>
    <section v-loading="loading">
      <article v-for="type in visibleRooms" :key="type.typeId">
        <RoomPhoto :room="type" preview />
        <div class="details">
          <h3>{{ type.typeName }} <small v-if="type.avgScore">★ {{ type.avgScore }}</small></h3>
          <p>{{ bedLabel(type.bedType) }}　·　{{ type.area }} ㎡　·　每间可住 {{ type.maxOccupancy || 2 }} 人</p>
          <el-tag v-for="tag in (type.facilities || '').split(/[,，、]/).filter(Boolean)" :key="tag" type="info">{{ tag }}</el-tag>
          <p>{{ type.description }}</p>
        </div>
        <div class="offer">
          <span>{{ type.availableRooms ? '剩余 ' + type.availableRooms + ' 间' : '已订满' }}</span>
          <b v-if="type.totalPrice != null">¥ {{ type.avgNightlyPrice }} <small>/ 晚均价</small></b>
          <b v-else>房价待确认</b>
          <span v-if="type.totalPrice != null">{{ nights }} 晚 × {{ required(type) }} 间　¥{{ (type.totalPrice * required(type)).toFixed(2) }}</span>
          <el-button type="primary" :disabled="!bookable(type)" @click="openBooking(type)">查看明细并预订</el-button>
        </div>
      </article>
      <el-empty v-if="!loading && !visibleRooms.length" description="暂无匹配房型，请调整日期或筛选条件" />
    </section>
    <el-dialog title="订单确认" v-model="open" width="min(680px, 96vw)" append-to-body>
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
            <el-col :xs="24" :sm="12">
              <el-form-item label="房间数" prop="roomCount">
                <el-input-number v-model="form.roomCount" :min="1" :max="Math.min(5,current.availableRooms)" :precision="0" controls-position="right" />
              </el-form-item>
            </el-col>
            <el-col :xs="24" :sm="12">
              <el-form-item label="入住人数" prop="guestNum">
                <el-input-number v-model="form.guestNum" :min="1" :max="10" :precision="0" controls-position="right" />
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
import { roomTypeAvailability, createOrder, getProfile, reviewSummary } from "@/api/hotel"
import RoomPhoto from './RoomPhoto.vue'
import { useRouter, useRoute } from "vue-router"

const { proxy } = getCurrentInstance()
const router = useRouter()
const route = useRoute()
const people = ref(1)
const minPrice = ref('')
const maxPrice = ref('')
const bed = ref('')
const sort = ref('default')
const preferred = ref('')
function required(type) {
  return Math.ceil((people.value || 1) / (type.maxOccupancy || 2))
}
function bookable(type) {
  return type.totalPrice != null && required(type) <= Math.min(5, type.availableRooms)
}
const visibleRooms = computed(() => roomTypes.value.filter(r =>
  (!bed.value || String(r.bedType) === bed.value) &&
  (!minPrice.value || r.avgNightlyPrice != null && +r.avgNightlyPrice >= +minPrice.value) &&
  (!maxPrice.value || r.avgNightlyPrice != null && +r.avgNightlyPrice <= +maxPrice.value) &&
  required(r) <= 5
).sort((a,b) => {
  if (sort.value === 'score') return +b.avgScore - +a.avgScore
  if (sort.value !== 'default') {
    if (a.avgNightlyPrice == null || b.avgNightlyPrice == null) return Number(a.avgNightlyPrice == null) - Number(b.avgNightlyPrice == null)
    return (a.avgNightlyPrice - b.avgNightlyPrice) * (sort.value === 'low' ? 1 : -1)
  }
  return Number(String(b.typeId) === preferred.value) - Number(String(a.typeId) === preferred.value) || Number(bookable(b)) - Number(bookable(a))
}))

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


let requestId = 0
async function loadRoomTypes(autoOpen = false) {
  const id = ++requestId
  roomTypes.value = []
  open.value = false
  loading.value = false
  if (!(nights.value > 0)) return proxy.$modal.msgWarning('离店日期必须晚于入住日期')
  loading.value = true
  try {
    const [checkInDate, checkOutDate] = dateRange.value
    const response = await roomTypeAvailability({checkInDate,checkOutDate})
    if (id !== requestId) return
    roomTypes.value = response.data || []
    if (autoOpen) {
      const room = roomTypes.value.find(r => String(r.typeId) === preferred.value)
      if (room && bookable(room)) openBooking(room)
      else proxy.$modal.msgWarning('该房型暂不可订，请重新选择')
    }
  } finally {
    if (id === requestId) loading.value = false
  }
}

function loadSummary() {
  reviewSummary().then(response => {
    summary.value = response.data || { avgScore: 0, total: 0 }
  }).catch(() => {})
}

function goReviews() {
  router.push("/hotelService/reviews")
}


function openBooking(type) {
  if (!bookable(type) || !people.value) return proxy.$modal.msgWarning('请检查入住人数与库存')
  current.value = type
  form.value = { roomCount:required(type), guestNum:people.value, contactName:'', contactPhone:'', remark:'' }
  priceList.value = type.dailyPrices || []
  totalAmount.value = type.totalPrice
  const target = form.value
  getProfile().then(({data}) => {
    target.contactName ||= data?.realName || ''
    target.contactPhone ||= data?.phone || ''
  })
  open.value = true
}

function submitOrder() {
  proxy.$refs["bookingRef"].validate(valid => {
    if (!valid || submitting.value) return
    const { guestNum, roomCount } = form.value
    if (!guestNum || !roomCount || guestNum > roomCount * (current.value.maxOccupancy || 2)) {
      return proxy.$modal.msgWarning('请核对房间数和入住人数，入住人数不能超过房型容量')
    }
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
      proxy.$modal.msgSuccess('下单成功，订单号 ' + response.data.orderNo)
      router.push('/hotelService/myOrder')
    }).catch(() => {
      submitting.value = false
    })
  })
}

watch(() => route.fullPath, () => {
  if (route.path !== '/hotelService/booking') return
  const { start, end, people: count, typeId, confirm } = route.query
  initRange()
  if (start >= format(new Date()) && end > start && Number.isFinite(Date.parse(end))) dateRange.value = [start,end]
  people.value = Math.min(10, Math.max(1, parseInt(count) || 1))
  preferred.value = String(typeId || '')
  minPrice.value = maxPrice.value = bed.value = ''
  sort.value = 'default'
  loadRoomTypes(confirm === '1' && start === dateRange.value[0] && end === dateRange.value[1])
}, { immediate:true })
loadSummary()
</script>
<style scoped>
.booking { color:#153f35; max-width:1280px; margin:auto }
header,.filters,article { display:flex; align-items:center; gap:14px }
header { justify-content:space-between }
.filters,article { background:white; border-radius:16px; margin-bottom:18px; border:1px solid #e3e6df; overflow:hidden }
.filters { flex-wrap:wrap; padding:20px }
.filters .el-select,.filters .el-input-number { width:140px }
.filters .el-input { width:112px }
.filters :deep(.el-range-editor) { max-width:320px; min-width:min(240px,100%) }
.photo { width:32%; height:224px }
.details { flex:1; padding:14px }
h3 { font-size:21px; margin:0 0 10px }
small { color:#956827; font-size:13px }
p,.offer span { color:#61716d; font-size:14px; line-height:1.7 }
.el-tag { margin:0 5px 4px 0 }
.offer { display:grid; gap:12px; padding:20px 26px; text-align:right }
b,.total-amount { color:#996724; font-size:24px }
.total-line { text-align:right; padding:14px 0 }
@media(max-width:850px){article{display:block}.photo{width:100%}.details,.offer{padding:16px}.offer{text-align:left}.filters{padding:12px;gap:8px}}
</style>
