import request from '@/utils/request'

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
