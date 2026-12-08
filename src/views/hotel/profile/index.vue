<template>
  <div class="app-container">
    <el-row :gutter="16">
      <el-col :xs="24" :md="9">
        <el-card shadow="never" header="个人资料">
          <el-form ref="profileRef" :model="form" :rules="rules" label-width="90px">
            <el-form-item label="姓名" prop="realName">
              <el-input v-model="form.realName" placeholder="请输入真实姓名" />
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="form.phone" placeholder="请输入手机号" />
            </el-form-item>
            <el-form-item label="性别" prop="gender">
              <el-radio-group v-model="form.gender">
                <el-radio value="0">男</el-radio>
                <el-radio value="1">女</el-radio>
                <el-radio value="2">未知</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="生日" prop="birthday">
              <el-date-picker v-model="form.birthday" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
            </el-form-item>
            <el-form-item label="地址" prop="address">
              <el-input v-model="form.address" placeholder="请输入地址" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="submitForm">保存资料</el-button>
              <el-button @click="loadProfile">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="15">
        <el-card shadow="never" header="我的入住记录">
          <el-alert
            v-if="pendingReviewCount > 0"
            type="warning"
            :closable="false"
            show-icon
            :title="'你有 ' + pendingReviewCount + ' 条已退房记录还没有评价，点击对应记录的「评价」即可打分'"
            style="margin-bottom: 10px"
          />
          <el-table :data="checkinList" size="small">
            <el-table-column label="房间号" align="center" prop="roomNo" width="80" />
            <el-table-column label="房型" align="center" prop="typeName" />
            <el-table-column label="入住时间" align="center" prop="checkInTime" width="150" />
            <el-table-column label="预计退房" align="center" prop="checkOutTime" width="150" />
            <el-table-column label="房费" align="center" prop="totalAmount" width="90" />
            <el-table-column label="状态" align="center" prop="status" width="80">
              <template #default="scope">
                <el-tag :type="scope.row.status === '0' ? 'primary' : 'info'">{{ scope.row.status === '0' ? '在住' : '已退房' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="评价" align="center" width="90">
              <template #default="scope">
                <el-tag v-if="scope.row.status === '1' && reviewedMap[scope.row.checkinId]" type="success">已评价</el-tag>
                <el-tag v-else-if="scope.row.status === '1'" type="warning">待评价</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="200">
              <template #default="scope">
                <template v-if="scope.row.status === '0'">
                  <el-button link type="primary" @click="openExtend(scope.row)">申请续住</el-button>
                  <el-button link type="warning" @click="handleCheckout(scope.row)">申请退房</el-button>
                </template>
                <template v-else>
                  <el-button link type="success" @click="openReview(scope.row)">
                    {{ reviewedMap[scope.row.checkinId] ? '查看评价' : '评价' }}
                  </el-button>
                </template>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="checkinList.length === 0" description="还没有入住记录" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 申请续住 -->
    <el-dialog title="申请续住" v-model="extendOpen" width="460px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="当前退房时间">
          <el-input :value="extendForm.oldCheckOut" disabled />
        </el-form-item>
        <el-form-item label="新的退房日期">
          <el-date-picker
            v-model="extendForm.newCheckOutDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            :disabled-date="disabledExtendDate"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="续住原因">
          <el-input v-model="extendForm.reason" placeholder="选填" />
        </el-form-item>
      </el-form>
      <el-alert type="info" :closable="false" show-icon title="提交后需支付续住房费，支付成功即完成续住。" />
      <template #footer>
        <el-button type="primary" @click="submitExtend">提交申请</el-button>
        <el-button @click="extendOpen = false">取 消</el-button>
      </template>
    </el-dialog>

    <!-- 支付续住房费 -->
    <el-dialog title="支付续住房费" v-model="payOpen" width="440px" append-to-body>
      <el-descriptions :column="1" border size="small">
        <el-descriptions-item label="续住晚数">{{ payInfo.nights }} 晚</el-descriptions-item>
        <el-descriptions-item label="应付金额">{{ payInfo.amount }} 元</el-descriptions-item>
        <el-descriptions-item label="支付单号">{{ payInfo.payNo }}</el-descriptions-item>
      </el-descriptions>
      <el-alert type="warning" :closable="false" style="margin-top: 14px" title="当前为系统内模拟支付，点击下方按钮完成支付" />
      <template #footer>
        <el-button type="success" @click="confirmPay">模拟支付成功</el-button>
        <el-button @click="payOpen = false">稍后支付</el-button>
      </template>
    </el-dialog>

    <!-- 评价 -->
    <el-dialog :title="reviewForm.reviewId ? '我的评价' : '评价本次入住'" v-model="reviewOpen" width="500px" append-to-body>
      <div class="review-head">
        <span class="review-label">整体评分</span>
        <el-rate v-model="reviewForm.score" :disabled="!!reviewForm.reviewId" show-score score-template="{value} 星" />
      </div>
      <el-input
        v-model="reviewForm.content"
        type="textarea"
        :rows="4"
        maxlength="500"
        show-word-limit
        :disabled="!!reviewForm.reviewId"
        placeholder="说说这次入住体验（选填，最多 500 字）"
        style="margin-top: 10px"
      />
      <div class="review-tip">评价将以匿名方式展示，感谢你的反馈</div>

      <div v-if="reviewForm.replyContent" class="admin-reply">
        <div class="admin-reply-head">
          酒店回复
          <span v-if="reviewForm.replyTime" class="admin-reply-time">{{ reviewForm.replyTime }}</span>
        </div>
        <div class="admin-reply-body">{{ reviewForm.replyContent }}</div>
      </div>

      <template #footer>
        <el-button v-if="!reviewForm.reviewId" type="primary" @click="submitReviewForm">提交评价</el-button>
        <el-button @click="reviewOpen = false">{{ reviewForm.reviewId ? '关 闭' : '稍后再说' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelProfile">
import { getProfile, updateProfile, myCheckins, requestExtend, requestCheckout, confirmExtendPay, myReview, submitReview, myReviews } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const form = ref({})
const checkinList = ref([])
const myReviewList = ref([])

const extendOpen = ref(false)
const extendForm = ref({})
const payOpen = ref(false)
const payInfo = ref({})
const reviewOpen = ref(false)
const reviewForm = ref({})

const rules = {
  realName: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  phone: [{ required: true, message: "请输入手机号", trigger: "blur" }]
}

const reviewedMap = computed(() => {
  const map = {}
  myReviewList.value.forEach(item => {
    map[item.checkinId] = item
  })
  return map
})

const pendingReviewCount = computed(() => {
  return checkinList.value.filter(row => row.status === "1" && !reviewedMap.value[row.checkinId]).length
})

function loadProfile() {
  getProfile().then(response => {
    form.value = response.data || {}
  })
}

function loadCheckins() {
  myCheckins().then(response => {
    checkinList.value = response.data || []
  })
}

function loadReviews() {
  myReviews().then(response => {
    myReviewList.value = response.data || []
  })
}

function submitForm() {
  proxy.$refs.profileRef.validate(valid => {
    if (!valid) {
      return
    }
    updateProfile(form.value).then(() => {
      proxy.$modal.msgSuccess("保存成功")
      loadProfile()
    })
  })
}

/* ---------------- 续住 ---------------- */
function openExtend(row) {
  extendForm.value = {
    checkinId: row.checkinId,
    oldCheckOut: row.checkOutTime,
    newCheckOutDate: undefined,
    reason: ""
  }
  extendOpen.value = true
}

function disabledExtendDate(date) {
  if (!extendForm.value.oldCheckOut) {
    return false
  }
  const old = new Date(String(extendForm.value.oldCheckOut).replace(/-/g, "/"))
  return date.getTime() <= old.getTime()
}

function submitExtend() {
  if (!extendForm.value.newCheckOutDate) {
    proxy.$modal.msgWarning("请选择新的退房日期")
    return
  }
  requestExtend({
    checkinId: extendForm.value.checkinId,
    newCheckOutDate: extendForm.value.newCheckOutDate,
    reason: extendForm.value.reason
  }).then(response => {
    extendOpen.value = false
    payInfo.value = response.data || {}
    payOpen.value = true
  })
}

function confirmPay() {
  confirmExtendPay(payInfo.value.payNo).then(() => {
    proxy.$modal.msgSuccess("续住成功")
    payOpen.value = false
    loadCheckins()
  })
}

/* ---------------- 退房 + 评价 ---------------- */
function handleCheckout(row) {
  proxy.$modal.confirm("确认提交退房申请并立即办理退房？").then(() => {
    return requestCheckout({ checkinId: row.checkinId, reason: "住客自助退房" })
  }).then(response => {
    proxy.$modal.msgSuccess("退房完成，给这次入住打个分吧")
    loadCheckins()
    loadReviews()
    openReview(response.data)
  }).catch(() => {})
}

function openReview(row) {
  myReview(row.checkinId).then(response => {
    const review = response.data
    if (review) {
      reviewForm.value = { ...review, score: Number(review.score) }
    } else {
      reviewForm.value = { checkinId: row.checkinId, score: 5, content: "" }
    }
    reviewOpen.value = true
  })
}

function submitReviewForm() {
  if (!reviewForm.value.score) {
    proxy.$modal.msgWarning("请选择 1-5 星评分")
    return
  }
  submitReview({
    checkinId: reviewForm.value.checkinId,
    score: reviewForm.value.score,
    content: reviewForm.value.content
  }).then(() => {
    proxy.$modal.msgSuccess("评价成功，感谢你的反馈")
    reviewOpen.value = false
    loadReviews()
    loadCheckins()
  })
}

loadProfile()
loadCheckins()
loadReviews()
</script>

<style scoped>
.review-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.review-label {
  color: #606266;
  font-size: 14px;
}
.review-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
}
.admin-reply {
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--hotel-accent, #f5f7fa);
}
.admin-reply-head {
  color: #606266;
  font-size: 13px;
  font-weight: 600;
}
.admin-reply-time {
  margin-left: 8px;
  color: #909399;
  font-weight: 400;
  font-size: 12px;
}
.admin-reply-body {
  margin-top: 6px;
  color: #303133;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
}
</style>
