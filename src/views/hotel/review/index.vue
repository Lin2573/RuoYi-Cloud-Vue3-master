<template>
  <div class="app-container">
    <el-row :gutter="12" class="mb8">
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat">
            <div class="stat-label">综合评分</div>
            <div class="stat-value">{{ summary.avgScore }}</div>
            <el-rate :model-value="Number(summary.avgScore) || 0" disabled allow-half class="stat-rate" />
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat">
            <div class="stat-label">评价总数</div>
            <div class="stat-value">{{ summary.total }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- AI 口碑速览：与住客端共用同一份缓存，出现新评价时自动更新，也可手动强制重算 -->
    <el-card v-if="digest.summary" shadow="never" class="ai-digest-card">
      <div class="ai-head">
        <span class="ai-badge">AI</span>
        <span class="ai-title">口碑速览</span>
        <el-tag size="small" effect="plain">{{ digest.total }} 条评价 · 均分 {{ digest.avgScore }}</el-tag>
        <span class="ai-time">{{ digest.updatedAt }} 更新</span>
        <span v-if="digest.source === 'fallback'" class="ai-source">模型未启用，当前为规则摘要</span>
        <div class="ai-actions">
          <el-button link type="primary" size="small" icon="Refresh" :loading="digestLoading" @click="loadDigest(true)">重新生成</el-button>
        </div>
      </div>
      <div class="ai-text">{{ digest.summary }}</div>
      <div class="ai-note">自动生成，仅依据近期住客评价；有新评价入库时会自动刷新，手动重新生成会消耗一次模型调用。</div>
    </el-card>

    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="房型" prop="typeId">
        <el-select v-model="queryParams.typeId" placeholder="全部房型" clearable style="width: 180px">
          <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
        </el-select>
      </el-form-item>
      <el-form-item label="评分" prop="score">
        <el-select v-model="queryParams.score" placeholder="全部评分" clearable style="width: 140px">
          <el-option v-for="s in [5, 4, 3, 2, 1]" :key="s" :label="s + ' 星'" :value="s" />
        </el-select>
      </el-form-item>
      <el-form-item label="评论内容" prop="content">
        <el-input v-model="queryParams.content" placeholder="关键字" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="住客评价均以匿名方式展示；为保证评价真实，平台不提供删除评分/评论的入口，仅可进行回复。"
      style="margin-bottom: 12px"
    />

    <el-table v-loading="loading" :data="reviewList">
      <el-table-column label="房型" align="center" prop="typeName" width="130" />
      <el-table-column label="房间号" align="center" prop="roomNo" width="80" />
      <el-table-column label="入住时间" align="center" prop="checkInTime" width="150" />
      <el-table-column label="退房时间" align="center" prop="checkOutTime" width="150" />
      <el-table-column label="评分" align="center" width="170">
        <template #default="scope">
          <el-rate :model-value="Number(scope.row.score) || 0" disabled />
        </template>
      </el-table-column>
      <el-table-column label="评论内容" align="left" prop="content" show-overflow-tooltip>
        <template #default="scope">
          <span v-if="scope.row.content">{{ scope.row.content }}</span>
          <span v-else class="empty-text">（仅评分，未填写文字）</span>
        </template>
      </el-table-column>
      <el-table-column label="酒店回复" align="left" width="220" show-overflow-tooltip>
        <template #default="scope">
          <span v-if="scope.row.replyContent">{{ scope.row.replyContent }}</span>
          <span v-else class="empty-text">未回复</span>
        </template>
      </el-table-column>
      <el-table-column label="评价时间" align="center" prop="createTime" width="150" />
      <el-table-column label="操作" align="center" width="100">
        <template #default="scope">
          <el-button link type="primary" icon="ChatDotRound" @click="openReply(scope.row)" v-hasPermi="['hotel:review:reply']">
            {{ scope.row.replyContent ? '修改回复' : '回复' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <!-- 回复评价 -->
    <el-dialog title="回复住客评价" v-model="replyOpen" width="540px" append-to-body>
      <div class="reply-quote">
        <div class="reply-quote-head">住客评价</div>
        <el-rate :model-value="Number(replyForm.score) || 0" disabled />
        <div class="reply-quote-body">{{ replyForm.guestContent || '（仅评分，未填写文字）' }}</div>
      </div>

      <div class="reply-templates">
        <el-button
          v-for="tpl in replyTemplates"
          :key="tpl.label"
          size="small"
          plain
          type="primary"
          @click="applyTemplate(tpl.text)"
        >{{ tpl.label }}</el-button>
      </div>

      <el-input
        v-model="replyForm.replyContent"
        type="textarea"
        :rows="4"
        maxlength="500"
        show-word-limit
        placeholder="请输入回复内容，或点击上方快捷模板"
      />
      <template #footer>
        <el-button type="primary" @click="submitReply">提交回复</el-button>
        <el-button @click="replyOpen = false">取 消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelReview">
import { listReview, reviewSummary, listRoomType, replyReview, reviewDigest, refreshReviewDigest } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const reviewList = ref([])
const typeOptions = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const summary = ref({ avgScore: 0, total: 0 })
const digest = ref({ summary: "", total: 0, avgScore: "0.0", updatedAt: "", source: "" })
const digestLoading = ref(false)

const replyOpen = ref(false)
const replyForm = ref({})

const replyTemplates = [
  { label: "感谢好评", text: "感谢您的评价，我们会继续努力，期待您的再次入住！" },
  { label: "致歉整改", text: "非常抱歉给您带来不好的体验，我们会立即整改，确保下次不再出现类似问题。" }
]

const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  typeId: undefined,
  score: undefined,
  content: undefined
})

function getList() {
  loading.value = true
  listReview(queryParams).then(response => {
    reviewList.value = response.rows
    total.value = response.total
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}

function loadSummary() {
  reviewSummary().then(response => {
    summary.value = response.data || { avgScore: 0, total: 0 }
  })
}

function loadTypes() {
  listRoomType({ pageNum: 1, pageSize: 100 }).then(response => {
    typeOptions.value = response.rows
  })
}

// force=true 时跳过缓存，真实调用一次模型
function loadDigest(force) {
  if (typeof reviewDigest !== "function") {
    return
  }
  digestLoading.value = true
  const req = force && typeof refreshReviewDigest === "function" ? refreshReviewDigest() : reviewDigest()
  req.then(response => {
    const data = response.data || {}
    if (data.summary) {
      digest.value = data
    }
  }).catch(() => {}).finally(() => {
    digestLoading.value = false
  })
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

function openReply(row) {
  replyForm.value = {
    reviewId: row.reviewId,
    score: row.score,
    guestContent: row.content,
    replyContent: row.replyContent || ""
  }
  replyOpen.value = true
}

function applyTemplate(text) {
  replyForm.value.replyContent = text
}

function submitReply() {
  if (!replyForm.value.replyContent || !replyForm.value.replyContent.trim()) {
    proxy.$modal.msgWarning("请输入回复内容")
    return
  }
  replyReview({
    reviewId: replyForm.value.reviewId,
    replyContent: replyForm.value.replyContent
  }).then(() => {
    proxy.$modal.msgSuccess("回复成功")
    replyOpen.value = false
    getList()
  })
}

loadSummary()
loadTypes()
loadDigest()
getList()
</script>

<style scoped>
.stat {
  text-align: center;
  padding: 4px 0;
}

.ai-digest-card {
  margin-bottom: 16px;
  border-radius: 10px;
  background: linear-gradient(120deg, #f7f9fc 0%, #eef3fb 100%);
  border: 1px solid #e3ebf7;
}
.ai-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.ai-badge {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #4f8dfd 0%, #7a5cf0 100%);
}
.ai-title {
  font-size: 15px;
  font-weight: 600;
  color: #2b3a55;
}
.ai-time {
  font-size: 12px;
  color: #9aa7bd;
}
.ai-source {
  font-size: 12px;
  color: #e6a23c;
}
.ai-actions {
  margin-left: auto;
}
.ai-text {
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.75;
  color: #3c4a63;
}
.ai-note {
  margin-top: 6px;
  font-size: 12px;
  color: #a9b4c6;
}
.stat-label {
  color: #909399;
  font-size: 13px;
}
.stat-value {
  font-size: 26px;
  font-weight: 600;
  color: #303133;
  margin-top: 6px;
}
.stat-rate {
  margin-top: 4px;
}
.empty-text {
  color: #c0c4cc;
}
.reply-quote {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--hotel-accent, #f5f7fa);
  margin-bottom: 12px;
}
.reply-quote-head {
  color: #909399;
  font-size: 12px;
  margin-bottom: 4px;
}
.reply-quote-body {
  color: #303133;
  font-size: 13px;
  margin-top: 4px;
  line-height: 1.6;
}
.reply-templates {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
</style>
