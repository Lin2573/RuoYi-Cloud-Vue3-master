<template>
  <div class="login">
    <div class="glow glow-1"></div>
    <div class="glow glow-2"></div>

    <div class="login-wrapper">
      <section class="login-brand">
        <span class="brand-badge">HOTEL</span>
        <h1>云栖酒店管理系统</h1>
        <p>住客在线预订、前台接待办理、经营管理分析，一套系统覆盖酒店全流程。</p>
        <ul class="brand-points">
          <li>住客：查房型、看房价日历、下单支付</li>
          <li>前台：房态图、入住登记、换房续住、退房结账</li>
          <li>管理员：房型房价策略、订单与营收报表</li>
        </ul>
      </section>

      <section class="login-card">
        <h3 class="title">账号登录</h3>
        <p class="login-hint">系统会根据账号自动识别身份，进入对应的工作界面</p>

        <el-form ref="loginRef" :model="loginForm" :rules="loginRules" class="login-form">
          <el-form-item prop="username">
            <el-input v-model="loginForm.username" type="text" size="large" auto-complete="off" placeholder="账号">
              <template #prefix><svg-icon icon-class="user" class="el-input__icon input-icon" /></template>
            </el-input>
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              size="large"
              auto-complete="off"
              placeholder="密码"
              @keyup.enter="handleLogin"
            >
              <template #prefix><svg-icon icon-class="password" class="el-input__icon input-icon" /></template>
            </el-input>
          </el-form-item>
          <el-form-item prop="code" v-if="captchaEnabled">
            <el-input v-model="loginForm.code" size="large" auto-complete="off" placeholder="验证码" style="width: 63%" @keyup.enter="handleLogin">
              <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
            </el-input>
            <div class="login-code">
              <img :src="codeUrl" @click="getCode" class="login-code-img" />
            </div>
          </el-form-item>
          <div class="login-options">
            <el-checkbox v-model="loginForm.rememberMe">记住密码</el-checkbox>
            <span class="register-entry">
              还没有账号？
              <el-button link type="primary" @click="openRegister">注册住客账号</el-button>
            </span>
          </div>
          <el-form-item style="width: 100%; margin-bottom: 8px">
            <el-button :loading="loading" size="large" type="primary" style="width: 100%" @click.prevent="handleLogin">
              <span v-if="!loading">登 录</span>
              <span v-else>登 录 中...</span>
            </el-button>
          </el-form-item>
        </el-form>
      </section>
    </div>

    <div class="el-login-footer">
      <span>{{ footerContent }}</span>
    </div>

    <!-- 注册住客账号 -->
    <el-dialog title="注册住客账号" v-model="registerOpen" width="460px" append-to-body class="register-dialog">
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        title="注册后自动成为「住客」账号，仅可预订房间、查看订单与个人中心，不能进入前台和管理端。"
        style="margin-bottom: 16px"
      />
      <el-form ref="registerRef" :model="registerForm" :rules="registerRules" label-width="80px">
        <el-form-item label="账号" prop="username">
          <el-input v-model="registerForm.username" size="large" placeholder="2-20 位，登录账号" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input v-model="registerForm.password" type="password" size="large" show-password placeholder="5-20 位" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="registerForm.confirmPassword" type="password" size="large" show-password placeholder="请再次输入密码" />
        </el-form-item>
        <el-form-item label="验证码" prop="code" v-if="registerCaptchaEnabled">
          <el-input v-model="registerForm.code" size="large" placeholder="请输入验证码" style="width: 60%" @keyup.enter="handleRegister">
            <template #prefix><svg-icon icon-class="validCode" class="el-input__icon input-icon" /></template>
          </el-input>
          <div class="login-code">
            <img :src="registerCodeUrl" @click="getRegisterCode" class="login-code-img" />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" :loading="registerLoading" @click="handleRegister">注 册</el-button>
          <el-button @click="registerOpen = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { getCodeImg, register } from "@/api/login"
import Cookies from "js-cookie"
import { encrypt, decrypt } from "@/utils/jsencrypt"
import useUserStore from '@/store/modules/user'
import defaultSettings from '@/settings'
import { applyHotelTheme } from '@/utils/hotelTheme'

// 登录页统一使用「柔和黄白」配色
applyHotelTheme('yellow')

const footerContent = defaultSettings.footerContent
const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const { proxy } = getCurrentInstance()

const loginForm = ref({
  username: "admin",
  password: "admin123",
  rememberMe: false,
  code: "",
  uuid: ""
})

const codeUrl = ref("")
const loading = ref(false)
const captchaEnabled = ref(true)
const redirect = ref(undefined)

const loginRules = {
  username: [{ required: true, trigger: "blur", message: "请输入您的账号" }],
  password: [{ required: true, trigger: "blur", message: "请输入您的密码" }],
  code: [{
    validator: (rule, value, callback) => {
      if (captchaEnabled.value && !value) {
        callback(new Error("请输入验证码"))
      } else {
        callback()
      }
    },
    trigger: "blur"
  }]
}

/* ------------------ 注册住客账号 ------------------ */
const registerOpen = ref(false)
const registerLoading = ref(false)
const registerRef = ref(null)
const registerCaptchaEnabled = ref(true)
const registerCodeUrl = ref("")
const registerForm = ref({ username: "", password: "", confirmPassword: "", code: "", uuid: "" })

const equalToPassword = (rule, value, callback) => {
  if (registerForm.value.password !== value) {
    callback(new Error("两次输入的密码不一致"))
  } else {
    callback()
  }
}

const registerRules = {
  username: [
    { required: true, trigger: "blur", message: "请输入账号" },
    { min: 2, max: 20, message: "账号长度必须介于 2 和 20 之间", trigger: "blur" }
  ],
  password: [
    { required: true, trigger: "blur", message: "请输入密码" },
    { min: 5, max: 20, message: "密码长度必须介于 5 和 20 之间", trigger: "blur" }
  ],
  confirmPassword: [
    { required: true, trigger: "blur", message: "请再次输入密码" },
    { validator: equalToPassword, trigger: "blur" }
  ],
  code: [{
    validator: (rule, value, callback) => {
      if (registerCaptchaEnabled.value && !value) {
        callback(new Error("请输入验证码"))
      } else {
        callback()
      }
    },
    trigger: "blur"
  }]
}

function getRegisterCode() {
  getCodeImg().then(res => {
    registerCaptchaEnabled.value = res.captchaEnabled === undefined ? true : res.captchaEnabled
    if (registerCaptchaEnabled.value) {
      registerCodeUrl.value = "data:image/gif;base64," + res.img
      registerForm.value.uuid = res.uuid
    }
  })
}

function openRegister() {
  registerForm.value = { username: "", password: "", confirmPassword: "", code: "", uuid: "" }
  registerOpen.value = true
  getRegisterCode()
}

function handleRegister() {
  proxy.$refs.registerRef.validate(valid => {
    if (!valid) {
      return
    }
    registerLoading.value = true
    register({
      username: registerForm.value.username,
      password: registerForm.value.password,
      code: registerForm.value.code,
      uuid: registerForm.value.uuid
    }).then(() => {
      registerLoading.value = false
      registerOpen.value = false
      loginForm.value.username = registerForm.value.username
      loginForm.value.password = ""
      proxy.$modal.msgSuccess("注册成功，请使用新账号登录")
    }).catch(() => {
      registerLoading.value = false
      // 验证码在网关校验时已被消费，失败后重新获取
      getRegisterCode()
    })
  })
}

/* ------------------ 登录 ------------------ */
watch(route, (newRoute) => {
  redirect.value = newRoute.query && newRoute.query.redirect
}, { immediate: true })

function handleLogin() {
  proxy.$refs.loginRef.validate(valid => {
    if (valid) {
      loading.value = true
      if (loginForm.value.rememberMe) {
        Cookies.set("username", loginForm.value.username, { expires: 30 })
        Cookies.set("password", encrypt(loginForm.value.password), { expires: 30 })
        Cookies.set("rememberMe", loginForm.value.rememberMe, { expires: 30 })
      } else {
        Cookies.remove("username")
        Cookies.remove("password")
        Cookies.remove("rememberMe")
      }
      userStore.login(loginForm.value).then(() => {
        const query = route.query
        const otherQueryParams = Object.keys(query).reduce((acc, cur) => {
          if (cur !== "redirect") {
            acc[cur] = query[cur]
          }
          return acc
        }, {})
        // 身份由后端角色决定，路由守卫会按角色进入对应工作台
        router.push({ path: redirect.value || "/", query: otherQueryParams })
      }).catch(() => {
        loading.value = false
        if (captchaEnabled.value) {
          getCode()
        }
      })
    }
  })
}

function getCode() {
  getCodeImg().then(res => {
    captchaEnabled.value = res.captchaEnabled === undefined ? true : res.captchaEnabled
    if (captchaEnabled.value) {
      codeUrl.value = "data:image/gif;base64," + res.img
      loginForm.value.uuid = res.uuid
    }
  })
}

function getCookie() {
  const username = Cookies.get("username")
  const password = Cookies.get("password")
  const rememberMe = Cookies.get("rememberMe")
  loginForm.value = {
    username: username === undefined ? loginForm.value.username : username,
    password: password === undefined ? loginForm.value.password : decrypt(password),
    rememberMe: rememberMe === undefined ? false : Boolean(rememberMe)
  }
}

getCode()
getCookie()
</script>

<style lang="scss" scoped>
.login {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100%;
  padding: 30px 16px;
  overflow: hidden;
  background: radial-gradient(circle at 18% 18%, #fff3d8 0%, #fffbf1 46%, #fff7e8 100%);
}

.glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(10px);
  pointer-events: none;
}

.glow-1 {
  width: 420px;
  height: 420px;
  top: -140px;
  right: -80px;
  background: radial-gradient(circle, rgba(240, 196, 120, 0.35), rgba(255, 255, 255, 0));
}

.glow-2 {
  width: 360px;
  height: 360px;
  bottom: -160px;
  left: -60px;
  background: radial-gradient(circle, rgba(246, 214, 160, 0.4), rgba(255, 255, 255, 0));
}

.login-wrapper {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 56px;
  width: 100%;
  max-width: 980px;
  justify-content: center;
}

.login-brand {
  max-width: 380px;
  color: #8a7440;
}

.brand-badge {
  display: inline-block;
  padding: 4px 14px;
  border-radius: 999px;
  background: #f7cf85;
  color: #6b4f10;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 3px;
}

.login-brand h1 {
  margin: 18px 0 12px;
  font-size: 30px;
  color: #4d3c12;
  letter-spacing: 1px;
}

.login-brand p {
  margin: 0 0 18px;
  line-height: 1.8;
  font-size: 14px;
}

.brand-points {
  margin: 0;
  padding-left: 18px;
  line-height: 2;
  font-size: 13px;
}

.login-card {
  width: 400px;
  padding: 30px 28px 18px;
  border-radius: 18px;
  background: #ffffff;
  border: 1px solid rgba(217, 164, 65, 0.16);
  box-shadow: 0 18px 48px rgba(180, 140, 60, 0.16);
}

.title {
  margin: 0 0 6px;
  text-align: center;
  color: #4d3c12;
  font-size: 20px;
  font-weight: 600;
}

.login-hint {
  margin: 0 0 22px;
  text-align: center;
  color: #a3906a;
  font-size: 12px;
  line-height: 1.6;
}

.login-form {
  .el-input {
    height: 42px;
    input {
      height: 42px;
    }
  }
  .input-icon {
    height: 39px;
    width: 14px;
    margin-left: 0;
  }
}

.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: -4px 0 18px;
  font-size: 13px;
  color: #8a7440;
}

.register-entry {
  color: #a3906a;
}

.login-code {
  width: 33%;
  height: 42px;
  float: right;
  img {
    cursor: pointer;
    vertical-align: middle;
  }
}

.login-code-img {
  height: 42px;
  padding-left: 12px;
}

.el-login-footer {
  position: absolute;
  bottom: 10px;
  width: 100%;
  text-align: center;
  color: #b09a68;
  font-family: Arial;
  font-size: 12px;
  letter-spacing: 1px;
}

@media (max-width: 900px) {
  .login-brand {
    display: none;
  }
  .login-card {
    width: 100%;
    max-width: 400px;
  }
}
</style>
