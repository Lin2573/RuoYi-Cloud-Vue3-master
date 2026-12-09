<template>
  <div class="stay">
    <div class="cover">
      <el-carousel height="360px" :interval="6500" arrow="never" indicator-position="none">
        <el-carousel-item v-for="room in slides" :key="room.typeId"><RoomPhoto :room="room" /></el-carousel-item>
      </el-carousel>
      <div class="caption">
        <p>欢迎入住，{{ name }}</p>
        <h1>选一间喜欢的房，<br>好好休息。</h1>
        <router-link to="/hotelService/reviews">浏览住客评价　→</router-link>
      </div>
    </div>
    <div class="search">
      <label>入住与离店<el-date-picker v-model="dates" type="daterange" range-separator=" → " :clearable="false" value-format="YYYY-MM-DD" :disabled-date="d => d < new Date().setHours(0,0,0,0)" /></label>
      <label>入住人数<el-input-number v-model="people" :min="1" :max="10" :precision="0" /></label>
      <el-button type="primary" size="large" icon="Search" @click="book()">查询客房</el-button>
    </div>
    <nav><h2>精选客房</h2><el-button text @click="book()">全部房型 →</el-button></nav>
    <div class="selection">
      <article v-for="r in rooms.slice(0,3)" :key="r.typeId">
        <RoomPhoto :room="r" preview />
        <div class="info">
          <h3>{{ r.typeName }}</h3>
          <p>{{ r.area }} ㎡　·　每间可住 {{ r.maxOccupancy }} 人</p>
          <p>{{ r.facilities }}</p>
          <nav><b>¥ {{ r.basePrice }} <small>基准价 / 晚</small></b><el-button type="primary" plain @click="book(r.typeId)">查看房价</el-button></nav>
        </div>
      </article>
    </div>
    <el-empty v-if="!rooms.length" description="暂无房型" />
    <template v-if="reviews.length">
      <nav><h2>住客评价</h2><router-link to="/hotelService/reviews">全部评价 →</router-link></nav>
      <div class="selection reviews"><article v-for="item in reviews" :key="item.reviewId">
        <el-rate disabled :model-value="+item.score" /><p>{{ item.content || '住客仅留下了评分' }}</p><small>{{ item.typeName }} · {{ item.createTime?.slice(0,10) }}</small>
      </article></div>
    </template>
  </div>
</template>
<script setup>
import RoomPhoto from './RoomPhoto.vue'
import { listBookingRoomType, publicReviews } from '@/api/hotel'
import { ElMessage } from 'element-plus'
defineProps({ name:String })
const router = useRouter()
const people = ref(1)
const rooms = ref([])
const reviews = ref([])
const slides = computed(() => rooms.value.length ? rooms.value.slice(0,4) : [{typeId:0}])
const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 1)
const dates = ref([new Date(), tomorrow].map(d => d.toLocaleDateString('sv-SE')))
listBookingRoomType().then(res => { rooms.value = res.data || [] })
publicReviews({pageNum:1,pageSize:3}).then(res => { reviews.value = res.rows || [] })
function book(typeId) {
  const [start,end] = dates.value
  if (start >= end || !people.value) return ElMessage.warning('请选择有效的入住日期、离店日期和人数')
  router.push({ path:'/hotelService/booking', query:{start,end,people:people.value,typeId} })
}
</script>
<style scoped>
.stay { color:#183f37; margin-bottom:28px }
.cover { position:relative; border-radius:22px; overflow:hidden }
.caption { position:absolute; inset:0; z-index:3; background:linear-gradient(90deg,#0a261fd9,transparent 85%); padding:45px 7%; color:#fff; pointer-events:none }
.caption a { pointer-events:auto; color:#ffe1ac }
h1 { font:500 clamp(32px,4vw,48px)/1.35 'STSong','SimSun',serif; letter-spacing:3px; margin:16px 0 22px }
.search,nav,.selection { display:flex; align-items:center; justify-content:space-between; gap:16px }
.search { position:relative; z-index:4; margin:-38px auto 32px; padding:20px 28px; max-width:850px; width:92%; background:white; border-radius:14px; box-shadow:0 10px 36px #12352914; align-items:flex-end; flex-wrap:wrap }
label { display:grid; gap:8px; font-size:13px; max-width:100% }
.search :deep(.el-range-editor) { width:min(310px,100%) }
.selection { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); align-items:stretch }
article { background:white; border-radius:16px; overflow:hidden; border:1px solid #e5e6df }
.photo { height:205px }
.info,.reviews article { padding:20px }
h3 { margin:0 }
p { font-size:14px; line-height:1.7; overflow-wrap:anywhere }
b { color:#946528; font-size:19px }
small { font-size:12px; font-weight:400; color:#62746e }
@media(max-width:900px){.selection{grid-template-columns:1fr}.search{padding:16px}.search label{width:100%}.search .el-button{width:100%}}
</style>
