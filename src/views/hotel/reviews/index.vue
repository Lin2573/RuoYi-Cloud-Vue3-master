<template>
  <div class="app-container review-wall">
    <!-- AI 口碑速览：由 AI 汇总近期住客评价，出现新评价时自动更新 -->
    <div v-if="digest.summary" class="ai-digest">
      <div class="ai-badge">AI</div>
      <div class="ai-main">
        <div class="ai-head">
          <span class="ai-title">口碑速览</span>
          <span class="ai-meta">{{ digest.total }} 条评价 · 均分 {{ digest.avgScore }}</span>
          <span class="ai-time">{{ digest.updatedAt }} 更新</span>
        </div>
        <div class="ai-text">{{ digest.summary }}</div>
        <div class="ai-note">由 AI 根据近期住客评价自动生成，仅供参考</div>
      </div>
    </div>

    <!-- 醒目的综合评分 -->
    <div class="score-banner">
      <div class="score-left">
        <div class="score-num">{{ summary.avgScore }}</div>
        <div class="score-stars">
          <el-rate :model-value="Number(summary.avgScore) || 0" disabled allow-half size="large" />
          <div class="score-count">共 {{ summary.total }} 条住客评价</div>
        </div>
      </div>
      <div class="score-right">
        <div class="score-title">住客真实评价</div>
        <div class="score-text">以下评价均来自已退房住客，匿名展示；酒店管理员会回复住客的反馈。</div>
        <div class="score-tip">想留下评价？退房后到「个人中心 → 我的入住记录」即可评分与留言。</div>
      </div>
    </div>

    <el-alert
      v-if="errorMsg"
      type="error"
      :closable="false"
      show-icon
      :title="errorMsg"
      style="margin-bottom: 12px"
    />

    <el-card shadow="never">
      <div class="toolbar">
        <span class="toolbar-title">全部评价</span>
        <el-select v-model="queryParams.score" placeholder="全部星级" clearable style="width: 150px" @change="handleQuery">
          <el-option v-for="s in [5, 4, 3, 2, 1]" :key="s" :label="s + ' 星'" :value="s" />
        </el-select>
      </div>

      <div v-loading="loading" class="review-list">
        <div v-for="item in reviewList" :key="item.reviewId" class="review-item">
          <div class="avatar">匿</div>
          <div class="body">
            <div class="head">
              <span class="name">匿名住客</span>
              <el-rate :model-value="Number(item.score) || 0" disabled size="small" />
              <span class="time">{{ parseTime(item.createTime) }}</span>
            </div>
            <div class="meta">
              {{ item.typeName || '酒店客房' }}
              <span v-if="item.roomNo"> · 房间 {{ item.roomNo }}</span>
            </div>
            <div class="content">{{ item.content || '该住客只留下了评分，没有文字评论。' }}</div>
            <div v-if="item.replyContent" class="reply">
              <span class="reply-tag">酒店回复</span>
              <span class="reply-text">{{ item.replyContent }}</span>
            </div>
          </div>
        </div>
        <el-empty v-if="!loading && reviewList.length === 0" description="还没有住客评价，期待你的第一条分享" />
      </div>

      <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />
    </el-card>
  </div>
</template>

<script setup name="HotelReviews">
import { publicReviews, reviewSummary, reviewDigest } from "@/api/hotel"

const loading = ref(true)
const reviewList = ref([])
const total = ref(0)
const summary = ref({ avgScore: 0, total: 0 })
const digest = ref({ summary: "", total: 0, avgScore: "0.0", updatedAt: "" })
const errorMsg = ref("")

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  score: undefined
})

function getList() {
  if (typeof publicReviews !== "function") {
    loading.value = false
    errorMsg.value = "评论接口未加载，请刷新页面（或重启前端开发服务）"
    return
  }
  loading.value = true
  publicReviews(queryParams).then(response => {
    reviewList.value = response.rows || []
    total.value = response.total || 0
    loading.value = false
  }).catch(error => {
    loading.value = false
    errorMsg.value = "评价加载失败：" + (error && error.message ? error.message : "请稍后重试")
  })
}

function loadSummary() {
  if (typeof reviewSummary !== "function") {
    return
  }
  reviewSummary().then(response => {
    summary.value = response.data || { avgScore: 0, total: 0 }
  }).catch(() => {})
}

// AI 口碑摘要：失败时整块隐藏，不影响评价列表
function loadDigest() {
  if (typeof reviewDigest !== "function") {
    return
  }
  reviewDigest().then(response => {
    const data = response.data || {}
    if (data.summary) {
      digest.value = data
    }
  }).catch(() => {})
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

loadSummary()
loadDigest()
getList()
</script>

<style scoped>
.review-wall {
  background: transparent;
}

.ai-digest {
  display: flex;
  gap: 16px;
  padding: 18px 22px;
  margin-bottom: 16px;
  border-radius: 14px;
  background: linear-gradient(120deg, #f5f7fa 0%, #eef3fb 100%);
  border: 1px solid #e3ebf7;
  box-shadow: 0 6px 18px rgba(64, 110, 180, 0.06);
}

.ai-badge {
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1px;
  background: linear-gradient(135deg, #4f8dfd 0%, #7a5cf0 100%);
  box-shadow: 0 6px 14px rgba(79, 141, 253, 0.28);
}

.ai-main {
  flex: 1;
  min-width: 0;
}

.ai-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 6px;
}

.ai-head .ai-title {
  font-size: 15px;
  font-weight: 600;
  color: #2b3a55;
}

.ai-head .ai-meta {
  font-size: 12px;
  color: #4f8dfd;
  background: #e8f0ff;
  border-radius: 10px;
  padding: 1px 8px;
}

.ai-head .ai-time {
  font-size: 12px;
  color: #9aa7bd;
}

.ai-text {
  font-size: 14px;
  line-height: 1.75;
  color: #3c4a63;
}

.ai-note {
  margin-top: 6px;
  font-size: 12px;
  color: #a9b4c6;
}

.score-banner {
  display: flex;
  align-items: center;
  gap: 32px;
  padding: 26px 32px;
  margin-bottom: 16px;
  border-radius: 14px;
  color: #fff;
  background: linear-gradient(120deg, #f7d38d 0%, #e8b551 55%, #d9a441 100%);
  box-shadow: 0 12px 30px rgba(217, 164, 65, 0.25);
}

.score-left {
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 260px;
}

.score-num {
  font-size: 54px;
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 2px 6px rgba(120, 80, 10, 0.25);
}

.score-stars :deep(.el-rate__icon) {
  color: #fff8e1;
  font-size: 20px;
}

.score-count {
  margin-top: 6px;
  font-size: 13px;
  opacity: 0.9;
}

.score-right {
  border-left: 1px solid rgba(255, 255, 255, 0.45);
  padding-left: 28px;
}

.score-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 8px;
}

.score-text {
  font-size: 13px;
  line-height: 1.7;
  opacity: 0.92;
}

.score-tip {
  margin-top: 8px;
  font-size: 12px;
  opacity: 0.85;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.toolbar-title {
  font-weight: 600;
  color: #303133;
}

.review-list {
  min-height: 120px;
}

.review-item {
  display: flex;
  gap: 14px;
  padding: 16px 4px;
  border-bottom: 1px solid #f0f2f5;
}

.review-item:last-child {
  border-bottom: none;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a6a1e;
  background: #fff6e2;
  font-weight: 600;
}

.body {
  flex: 1;
  min-width: 0;
}

.head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.time {
  color: #b1b3b8;
  font-size: 12px;
}

.meta {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
}

.content {
  margin-top: 6px;
  color: #303133;
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
}

.reply {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--hotel-accent, #fff6e3);
}

.reply-tag {
  color: #b8860b;
  font-size: 12px;
  font-weight: 600;
  margin-right: 8px;
}

.reply-text {
  color: #5c4a1f;
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 768px) {
  .score-banner {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  .score-right {
    border-left: none;
    padding-left: 0;
  }
}
</style>
