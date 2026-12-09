// 酒店业务接口（v2：新增续住/退房、评价与评论区）
import request from '@/utils/request'
import { getToken } from '@/utils/auth'

// ==================== 房型 ====================
export function listRoomType(query) {
  return request({ url: '/system/hotel/roomType/list', method: 'get', params: query })
}
export function getRoomType(typeId) {
  return request({ url: '/system/hotel/roomType/' + typeId, method: 'get' })
}
export function addRoomType(data) {
  return request({ url: '/system/hotel/roomType', method: 'post', data: data })
}
export function updateRoomType(data) {
  return request({ url: '/system/hotel/roomType', method: 'put', data: data })
}
export function delRoomType(typeIds) {
  return request({ url: '/system/hotel/roomType/' + typeIds, method: 'delete' })
}
// 住客端可预订房型
export function listBookingRoomType() {
  return request({ url: '/system/hotel/roomType/booking', method: 'get' })
}

// ==================== 房间 ====================
export function listRoom(query) {
  return request({ url: '/system/hotel/room/list', method: 'get', params: query })
}
export function getRoom(roomId) {
  return request({ url: '/system/hotel/room/' + roomId, method: 'get' })
}
export function addRoom(data) {
  return request({ url: '/system/hotel/room', method: 'post', data: data })
}
export function updateRoom(data) {
  return request({ url: '/system/hotel/room', method: 'put', data: data })
}
export function delRoom(roomIds) {
  return request({ url: '/system/hotel/room/' + roomIds, method: 'delete' })
}
export function updateRoomStatus(roomId, status) {
  return request({ url: '/system/hotel/room/status/' + roomId + '/' + status, method: 'put' })
}
// 房态图（前台）
export function roomStatusBoard() {
  return request({ url: '/system/hotel/room/statusBoard', method: 'get' })
}
// 某房型空闲房间
export function availableRooms(typeId) {
  return request({ url: '/system/hotel/room/available/' + typeId, method: 'get' })
}
// 按入住/离店日期查询各房型可售间数与价格（住客与前台共用）
export function roomTypeAvailability(query) {
  return request({ url: '/system/hotel/roomType/availability', method: 'get', params: query })
}

// ==================== 房价 ====================
export function getPriceCalendar(query) {
  return request({ url: '/system/hotel/price/calendar', method: 'get', params: query })
}
export function generatePrice(query) {
  return request({ url: '/system/hotel/price/generate', method: 'post', params: query })
}
export function setPrice(data) {
  return request({ url: '/system/hotel/price/set', method: 'put', data: data })
}

// ==================== 房价策略 ====================
export function listPricePolicy(query) {
  return request({ url: '/system/hotel/pricePolicy/list', method: 'get', params: query })
}
export function getPricePolicy(policyId) {
  return request({ url: '/system/hotel/pricePolicy/' + policyId, method: 'get' })
}
export function addPricePolicy(data) {
  return request({ url: '/system/hotel/pricePolicy', method: 'post', data: data })
}
export function updatePricePolicy(data) {
  return request({ url: '/system/hotel/pricePolicy', method: 'put', data: data })
}
export function delPricePolicy(policyIds) {
  return request({ url: '/system/hotel/pricePolicy/' + policyIds, method: 'delete' })
}

// ==================== 订单 ====================
export function listOrder(query) {
  return request({ url: '/system/hotel/order/list', method: 'get', params: query })
}
export function getOrder(orderId) {
  return request({ url: '/system/hotel/order/' + orderId, method: 'get' })
}
export function myOrders(query) {
  return request({ url: '/system/hotel/order/my', method: 'get', params: query })
}
export function myOrderDetail(orderNo) {
  return request({ url: '/system/hotel/order/my/' + orderNo, method: 'get' })
}
export function createOrder(data) {
  return request({ url: '/system/hotel/order/create', method: 'post', data: data })
}
export function cancelMyOrder(orderId) {
  return request({ url: '/system/hotel/order/my/cancel/' + orderId, method: 'put' })
}
export function cancelOrder(orderId, reason) {
  return request({ url: '/system/hotel/order/cancel', method: 'put', params: { orderId: orderId, reason: reason } })
}
export function refundOrder(orderId) {
  return request({ url: '/system/hotel/order/refund/' + orderId, method: 'put' })
}
export function timeoutCancelOrder() {
  return request({ url: '/system/hotel/order/timeoutCancel', method: 'post' })
}

// ==================== 住客 ====================
export function getProfile() {
  return request({ url: '/system/hotel/guest/profile', method: 'get' })
}
export function updateProfile(data) {
  return request({ url: '/system/hotel/guest/profile', method: 'put', data: data })
}
export function listGuest(query) {
  return request({ url: '/system/hotel/guest/list', method: 'get', params: query })
}
export function getGuest(guestId) {
  return request({ url: '/system/hotel/guest/' + guestId, method: 'get' })
}
export function updateGuest(data) {
  return request({ url: '/system/hotel/guest', method: 'put', data: data })
}

// ==================== 入住 / 换房 / 续住 / 退房 ====================
export function listCheckin(query) {
  return request({ url: '/system/hotel/checkin/list', method: 'get', params: query })
}
export function getCheckin(checkinId) {
  return request({ url: '/system/hotel/checkin/' + checkinId, method: 'get' })
}
export function myCheckins() {
  return request({ url: '/system/hotel/checkin/my', method: 'get' })
}
export function checkinChanges(checkinId) {
  return request({ url: '/system/hotel/checkin/changes/' + checkinId, method: 'get' })
}
export function checkIn(data) {
  return request({ url: '/system/hotel/checkin', method: 'post', data: data })
}
export function changeRoom(data) {
  return request({ url: '/system/hotel/checkin/changeRoom', method: 'put', data: data })
}
export function extendStay(data) {
  return request({ url: '/system/hotel/checkin/extend', method: 'put', data: data })
}
export function checkout(data) {
  return request({ url: '/system/hotel/checkin/checkout', method: 'put', data: data })
}
// 入住预检：只读校验订单能否办理入住，并返回可分配房间
export function checkinPrecheck(orderId) {
  return request({ url: '/system/hotel/checkin/precheck/' + orderId, method: 'get' })
}

// ==================== 支付 ====================
export function createPay(orderNo) {
  return request({ url: '/system/hotel/pay/create', method: 'post', params: { orderNo: orderNo } })
}
export function mockPaySuccess(payNo) {
  return request({ url: '/system/hotel/pay/mock/' + payNo + '/success', method: 'post' })
}
export function mockPayFail(payNo) {
  return request({ url: '/system/hotel/pay/mock/' + payNo + '/fail', method: 'post' })
}
export function payStatus(orderNo) {
  return request({ url: '/system/hotel/pay/status/' + orderNo, method: 'get' })
}

// ==================== 报表 ====================
export function reportDashboard(params) {
  return request({ url: '/system/hotel/report/dashboard', method: 'get', params })
}
export function reportRevenue(query) {
  return request({ url: '/system/hotel/report/revenue', method: 'get', params: query })
}
export function reportOccupancy(query) {
  return request({ url: '/system/hotel/report/occupancy', method: 'get', params: query })
}
export function reportSummary() {
  return request({ url: '/system/hotel/report/summary', method: 'get' })
}

// ==================== 住客评价（五星 + 评论） ====================
export function submitReview(data) {
  return request({ url: '/system/hotel/review', method: 'post', data: data })
}
export function myReview(checkinId) {
  return request({ url: '/system/hotel/review/my/' + checkinId, method: 'get' })
}
export function reviewSummary() {
  return request({ url: '/system/hotel/review/summary', method: 'get' })
}
export function listReview(query) {
  return request({ url: '/system/hotel/review/list', method: 'get', params: query })
}
export function publicReviews(query) {
  return request({ url: '/system/hotel/review/public', method: 'get', params: query })
}
export function myReviews() {
  return request({ url: '/system/hotel/review/my', method: 'get' })
}
export function replyReview(data) {
  return request({ url: '/system/hotel/review/reply', method: 'put', data: data })
}

// ==================== 续住 / 退房申请 ====================
export function requestExtend(data) {
  return request({ url: '/system/hotel/stayRequest/extend', method: 'post', data: data })
}
export function requestCheckout(data) {
  return request({ url: '/system/hotel/stayRequest/checkout', method: 'post', data: data })
}
export function payExtend(requestId) {
  return request({ url: '/system/hotel/stayRequest/' + requestId + '/pay', method: 'post' })
}
export function confirmExtendPay(payNo) {
  return request({ url: '/system/hotel/stayRequest/mock/' + payNo + '/success', method: 'post' })
}
export function myStayRequests() {
  return request({ url: '/system/hotel/stayRequest/my', method: 'get' })
}
// 前台/管理员：续住与退房申请列表
export function listStayRequest(query) {
  return request({ url: '/system/hotel/stayRequest/list', method: 'get', params: query })
}

// ==================== 政策问答（智能助手知识库） ====================
// 住客端：上架问答列表
export function listFaq(query) {
  return request({ url: '/system/hotel/faq/list', method: 'get', params: query })
}
// 住客端 / 助手：关键词检索
export function searchFaq(keyword) {
  return request({ url: '/system/hotel/faq/search', method: 'get', params: { keyword: keyword } })
}
// 管理端：全部问答（含下架）
export function manageFaqList(query) {
  return request({ url: '/system/hotel/faq/manage/list', method: 'get', params: query })
}
export function getFaq(faqId) {
  return request({ url: '/system/hotel/faq/' + faqId, method: 'get' })
}
export function addFaq(data) {
  return request({ url: '/system/hotel/faq', method: 'post', data: data })
}
export function updateFaq(data) {
  return request({ url: '/system/hotel/faq', method: 'put', data: data })
}
export function delFaq(faqIds) {
  return request({ url: '/system/hotel/faq/' + faqIds, method: 'delete' })
}

// ==================== 智能助手（住客 / 前台 / 管理员共用） ====================
// 后端按登录角色决定提示词与可用工具，前端不需要传角色
export function assistantChat(data) {
  return request({ url: '/system/hotel/assistant/chat', method: 'post', data, timeout: 90000 })
}
export async function streamAssistant(data, onToken, signal) {
  const response = await fetch(import.meta.env.VITE_APP_BASE_API + '/system/hotel/assistant/stream', {
    method: 'POST',
    headers: { 'Content-Type':'application/json', Authorization:'Bearer ' + getToken() },
    body: JSON.stringify(data),
    signal
  })
  if (response.status === 404 || response.status === 405) return (await assistantChat(data)).data
  if (!response.ok || !response.body) throw new Error('助手服务暂不可用')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const {done,value} = await reader.read()
      if (done) break
      buffer += decoder.decode(value, {stream:true})
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const event = JSON.parse(line.slice(5))
        if (event.token) onToken(event.token)
        if (event.reply) return event.reply
      }
    }
    throw new Error('助手响应中断')
  } finally {
    reader.cancel().catch(() => {})
  }
}
// 进入页面时的推荐提问（3 条）
export function assistantSuggestions() {
  return request({ url: '/system/hotel/assistant/suggestions', method: 'get' })
}
// 今日 token 用量（可选，用于观察成本）
export function assistantUsage() {
  return request({ url: '/system/hotel/assistant/usage', method: 'get' })
}
// 清空当前会话
export function assistantReset(sessionId) {
  return request({ url: '/system/hotel/assistant/reset', method: 'post', params: { sessionId: sessionId } })
}

// ==================== 评论区 AI 口碑摘要 ====================
// 住客与管理员共用，后端按“最新评价 ID + 评价总数”做缓存，有新评价才重新生成
export function reviewDigest() {
  return request({ url: '/system/hotel/review/digest', method: 'get' })
}
// 管理员：强制重新生成（会真实调用一次大模型）
export function refreshReviewDigest() {
  return request({ url: '/system/hotel/review/digest/refresh', method: 'get' })
}
