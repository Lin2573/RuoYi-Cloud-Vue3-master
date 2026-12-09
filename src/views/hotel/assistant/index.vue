<template>
  <div class="app-container assistant-page">
    <el-card shadow="never" class="chat-card">
      <!-- 头部：角色不同，标题与提示不同 -->
      <div class="chat-head">
        <div class="head-left">
          <div class="head-title">{{ roleMeta.title }}</div>
          <div class="head-sub">{{ roleMeta.subtitle }}</div>
        </div>
        <div class="head-right">
          <el-tag size="small" effect="plain" round>{{ roleMeta.tag }}</el-tag>
          <el-button link type="primary" :disabled="loading" @click="handleReset">新对话</el-button>
        </div>
      </div>

      <!-- 对话区 -->
      <div ref="scrollRef" v-loading="booting" class="chat-body">
        <div v-if="showWelcome" class="welcome">
          <div class="welcome-icon">AI</div>
          <div class="welcome-title">{{ roleMeta.greeting }}</div>
          <div class="welcome-tip">{{ roleMeta.tip }}</div>
        </div>

        <div v-for="(m, index) in messages" :key="index" class="msg" :class="m.role">
          <div class="bubble" :class="{ 'is-error': m.error }">
            <span v-if="m.pending" class="typing"><i></i><i></i><i></i></span>
            <template v-else>{{ m.content }}</template>
          </div>
          <div v-if="!m.pending && m.source === 'rule'" class="msg-src">规则直答 · 未消耗 token</div>
          <div v-else-if="!m.pending && m.source === 'cache'" class="msg-src">缓存命中 · 未消耗 token</div>
        </div>
      </div>

      <!-- 推荐关键词句：点击即提问 -->
      <div v-if="suggestions.length" class="chips">
        <span class="chips-label">试试问</span>
        <el-tag
          v-for="(item, index) in suggestions"
          :key="index"
          class="chip"
          effect="plain"
          round
          @click="send(item)"
        >
          {{ item }}
        </el-tag>
      </div>

      <!-- 输入区 -->
      <div class="composer">
        <el-input
          v-model="input"
          type="textarea"
          :rows="2"
          resize="none"
          maxlength="200"
          show-word-limit
          :placeholder="roleMeta.placeholder"
          @keydown.enter.exact.prevent="send()"
        />
        <el-button type="primary" :loading="loading" :disabled="!input.trim()" @click="send()">发送</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup name="HotelAssistant">
import { assistantChat, assistantSuggestions, assistantReset } from "@/api/hotel"
import useUserStore from "@/store/modules/user"

const userStore = useUserStore()

const messages = ref([])
const suggestions = ref([])
const input = ref("")
const loading = ref(false)
const booting = ref(false)
const sessionId = ref("")
const scrollRef = ref(null)

// 角色由后端根据登录身份判定，这里只用于切换文案
const roleKey = computed(() => {
  const roles = userStore.roles || []
  if (roles.includes("admin") || roles.includes("hotel_admin")) return "admin"
  if (roles.includes("reception")) return "reception"
  return "guest"
})

const roleMeta = computed(() => {
  if (roleKey.value === "admin") {
    return {
      title: "经营分析助手",
      subtitle: "入住率、营收、房价策略建议",
      tag: "酒店管理员",
      greeting: "你好，我是经营分析助手",
      tip: "可以问我最近入住率、营收情况，或让我给出调价建议。",
      placeholder: "例如：帮我分析下周的调价策略"
    }
  }
  if (roleKey.value === "reception") {
    return {
      title: "前台助手",
      subtitle: "房态总览、待入住订单",
      tag: "前台",
      greeting: "你好，我是前台助手",
      tip: "可以问我当前空房、待入住订单、待清扫房间等情况。",
      placeholder: "例如：现在还剩几间空房？"
    }
  }
  return {
    title: "酒店智能助手",
    subtitle: "房态房价、房型推荐、我的订单、酒店政策",
    tag: "住客",
    greeting: "你好，我是酒店智能助手",
    tip: "可以问我某天还有哪些房型、多少钱，或者我的订单进度。",
    placeholder: "例如：11月20日住一晚还有哪些房型？"
  }
})

const showWelcome = computed(() => !booting.value && messages.value.length === 0)

onMounted(loadSuggestions)

async function loadSuggestions() {
  booting.value = true
  try {
    const res = await assistantSuggestions()
    suggestions.value = (res.data || []).slice(0, 3)
  } catch (e) {
    suggestions.value = []
  } finally {
    booting.value = false
  }
}

async function send(text) {
  const content = (typeof text === "string" ? text : input.value).trim()
  if (!content || loading.value) return

  input.value = ""
  messages.value.push({ role: "user", content: content })

  const reply = reactive({ role: "assistant", content: "", pending: true, source: "", error: false })
  messages.value.push(reply)
  loading.value = true
  scrollToBottom()

  try {
    const res = await assistantChat({ sessionId: sessionId.value, message: content })
    const data = res.data || {}
    if (data.sessionId) sessionId.value = data.sessionId
    reply.pending = false
    reply.source = data.source || ""
    reply.content = data.answer || "我暂时没有查到相关信息，建议联系前台确认。"
  } catch (e) {
    reply.pending = false
    reply.error = true
    reply.content = "请求失败，请稍后重试；若一直失败，可能是助手尚未配置 API Key，可联系管理员。"
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

async function handleReset() {
  if (loading.value) return
  const old = sessionId.value
  sessionId.value = ""
  messages.value = []
  if (old) {
    try {
      await assistantReset(old)
    } catch (e) {
      // 清空失败不影响本地会话重置
    }
  }
}

function scrollToBottom() {
  nextTick(() => {
    const el = scrollRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}
</script>

<style lang="scss" scoped>
.assistant-page {
  .chat-card {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 140px);
    min-height: 460px;

    :deep(.el-card__body) {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 0;
    }
  }

  .chat-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    border-bottom: 1px solid var(--el-border-color-lighter);

    .head-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .head-sub {
      margin-top: 4px;
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .head-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }
  }

  .chat-body {
    flex: 1;
    overflow-y: auto;
    padding: 18px;
    background: var(--el-fill-color-lighter);
  }

  .welcome {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 200px;
    text-align: center;

    .welcome-icon {
      width: 52px;
      height: 52px;
      line-height: 52px;
      border-radius: 50%;
      background: var(--el-color-primary);
      color: #fff;
      font-weight: 700;
      letter-spacing: 1px;
    }

    .welcome-title {
      margin-top: 14px;
      font-size: 15px;
      font-weight: 600;
    }

    .welcome-tip {
      margin-top: 6px;
      max-width: 420px;
      font-size: 13px;
      line-height: 1.7;
      color: var(--el-text-color-secondary);
    }
  }

  .msg {
    display: flex;
    flex-direction: column;
    margin-bottom: 14px;

    &.user {
      align-items: flex-end;

      .bubble {
        background: var(--el-color-primary);
        color: #fff;
        border-radius: 12px 12px 2px 12px;
      }
    }

    &.assistant {
      align-items: flex-start;

      .bubble {
        background: #fff;
        color: var(--el-text-color-primary);
        border-radius: 12px 12px 12px 2px;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
      }
    }

    .bubble {
      max-width: 78%;
      padding: 10px 14px;
      font-size: 14px;
      line-height: 1.7;
      white-space: pre-wrap;
      word-break: break-word;

      &.is-error {
        background: var(--el-color-danger-light-9);
        color: var(--el-color-danger);
      }
    }

    .msg-src {
      margin-top: 4px;
      font-size: 11px;
      color: var(--el-text-color-placeholder);
    }
  }

  .typing {
    display: inline-flex;
    gap: 4px;

    i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--el-text-color-placeholder);
      animation: blink 1.2s infinite ease-in-out;

      &:nth-child(2) {
        animation-delay: 0.2s;
      }

      &:nth-child(3) {
        animation-delay: 0.4s;
      }
    }
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    padding: 10px 18px 0;
    border-top: 1px solid var(--el-border-color-lighter);

    .chips-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
    }

    .chip {
      cursor: pointer;

      &:hover {
        color: var(--el-color-primary);
        border-color: var(--el-color-primary);
      }
    }
  }

  .composer {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    padding: 12px 18px 16px;

    .el-button {
      height: 40px;
      width: 84px;
    }
  }
}

@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.3;
  }
  40% {
    opacity: 1;
  }
}
</style>