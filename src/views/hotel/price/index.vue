<template>
  <div class="app-container">
    <el-form :inline="true">
      <el-form-item label="房型">
        <el-select v-model="queryParams.typeId" placeholder="请选择房型" style="width: 200px" @change="handleQuery">
          <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
        </el-select>
      </el-form-item>
      <el-form-item label="日期">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :shortcuts="shortcuts"
          style="width: 280px"
          @change="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">查询</el-button>
        <el-button type="warning" plain icon="MagicStick" @click="handleGenerate" v-hasPermi="['hotel:price:generate']">按策略重算</el-button>
        <el-button type="success" plain icon="Edit" @click="handleSetPrice" v-hasPermi="['hotel:price:edit']">手工改价</el-button>
      </el-form-item>
    </el-form>

    <el-alert
      v-if="typeInfo"
      :title="typeInfo.typeName + '：基准价 ' + typeInfo.basePrice + ' 元/晚，共 ' + priceList.length + ' 天'"
      type="info"
      :closable="false"
      style="margin-bottom: 12px"
    />

    <el-table v-loading="loading" :data="priceList">
      <el-table-column label="日期" align="center" prop="priceDate" />
      <el-table-column label="价格(元/晚)" align="center" prop="price" />
      <el-table-column label="来源" align="center" prop="source">
        <template #default="scope">
          <el-tag v-if="scope.row.source === '0'" type="info">基准价</el-tag>
          <el-tag v-else-if="scope.row.source === '1'" type="warning">策略价</el-tag>
          <el-tag v-else type="success">手工价</el-tag>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="手工设置房价" v-model="open" width="420px" append-to-body>
      <el-form ref="priceRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="房型">
          <el-input :value="typeInfo ? typeInfo.typeName : ''" disabled />
        </el-form-item>
        <el-form-item label="日期" prop="priceDate">
          <el-date-picker v-model="form.priceDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" controls-position="right" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitPrice">确 定</el-button>
          <el-button @click="open = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelPrice">
import { listRoomType, getPriceCalendar, generatePrice, setPrice } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const loading = ref(false)
const open = ref(false)
const typeOptions = ref([])
const typeInfo = ref(null)
const priceList = ref([])
const dateRange = ref([])
const form = ref({})
const rules = {
  priceDate: [{ required: true, message: "请选择日期", trigger: "change" }],
  price: [{ required: true, message: "请输入价格", trigger: "blur" }]
}

const shortcuts = [
  { text: "未来7天", value: () => { const s = new Date(); const e = new Date(); e.setDate(e.getDate() + 6); return [s, e] } },
  { text: "未来30天", value: () => { const s = new Date(); const e = new Date(); e.setDate(e.getDate() + 29); return [s, e] } }
]

const queryParams = reactive({ typeId: undefined })

function format(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function initRange() {
  const start = new Date()
  const end = new Date()
  end.setDate(end.getDate() + 13)
  dateRange.value = [format(start), format(end)]
}

function loadTypes() {
  listRoomType({ pageNum: 1, pageSize: 100 }).then(response => {
    typeOptions.value = response.rows
    if (!queryParams.typeId && typeOptions.value.length) {
      queryParams.typeId = typeOptions.value[0].typeId
      handleQuery()
    }
  })
}

function handleQuery() {
  if (!queryParams.typeId || !dateRange.value || dateRange.value.length !== 2) {
    return
  }
  loading.value = true
  getPriceCalendar({
    typeId: queryParams.typeId,
    startDate: dateRange.value[0],
    endDate: dateRange.value[1]
  }).then(response => {
    typeInfo.value = response.data
    priceList.value = response.data.prices || []
    loading.value = false
  })
}

function handleGenerate() {
  if (!queryParams.typeId || !dateRange.value) {
    proxy.$modal.msgWarning("请先选择房型和日期")
    return
  }
  proxy.$modal.confirm("将按基准价和已启用策略重算该区间价格（手工价不覆盖），是否继续？").then(() => {
    return generatePrice({ typeId: queryParams.typeId, startDate: dateRange.value[0], endDate: dateRange.value[1] })
  }).then(response => {
    proxy.$modal.msgSuccess("已生成 " + response.data + " 天价格")
    handleQuery()
  }).catch(() => {})
}

function handleSetPrice() {
  if (!queryParams.typeId) {
    proxy.$modal.msgWarning("请先选择房型")
    return
  }
  form.value = { typeId: queryParams.typeId, priceDate: dateRange.value ? dateRange.value[0] : undefined, price: typeInfo.value ? typeInfo.value.basePrice : 0 }
  open.value = true
}

function submitPrice() {
  proxy.$refs["priceRef"].validate(valid => {
    if (valid) {
      setPrice({ ...form.value, typeId: queryParams.typeId }).then(() => {
        proxy.$modal.msgSuccess("设置成功")
        open.value = false
        handleQuery()
      })
    }
  })
}

initRange()
loadTypes()
</script>
