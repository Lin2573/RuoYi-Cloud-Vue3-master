<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="策略名称" prop="policyName">
        <el-input v-model="queryParams.policyName" placeholder="请输入策略名称" clearable style="width: 180px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="房型" prop="typeId">
        <el-select v-model="queryParams.typeId" placeholder="全部房型" clearable style="width: 180px">
          <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
          <el-option label="启用" value="0" />
          <el-option label="停用" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['hotel:pricePolicy:add']">新增</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="policyList">
      <el-table-column label="策略名称" align="center" prop="policyName" />
      <el-table-column label="适用房型" align="center" prop="typeName">
        <template #default="scope">{{ scope.row.typeName || '全部房型' }}</template>
      </el-table-column>
      <el-table-column label="生效日期" align="center" width="220">
        <template #default="scope">{{ scope.row.startDate }} ~ {{ scope.row.endDate }}</template>
      </el-table-column>
      <el-table-column label="生效星期" align="center">
        <template #default="scope">{{ formatWeek(scope.row.weekDays) }}</template>
      </el-table-column>
      <el-table-column label="调整方式" align="center">
        <template #default="scope">
          <span v-if="scope.row.adjustType === '1'">按比例 {{ scope.row.adjustValue }}</span>
          <span v-else>按金额 {{ scope.row.adjustValue }}</span>
        </template>
      </el-table-column>
      <el-table-column label="优先级" align="center" prop="priority" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">{{ scope.row.status === '0' ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['hotel:pricePolicy:edit']">修改</el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['hotel:pricePolicy:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="620px" append-to-body>
      <el-form ref="policyRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="策略名称" prop="policyName">
          <el-input v-model="form.policyName" placeholder="如：周末上浮20%" />
        </el-form-item>
        <el-form-item label="适用房型" prop="typeId">
          <el-select v-model="form.typeId" placeholder="不选表示全部房型" clearable style="width: 100%">
            <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
          </el-select>
        </el-form-item>
        <el-form-item label="生效日期" prop="dateRange">
          <el-date-picker v-model="form.dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="-" start-placeholder="开始" end-placeholder="结束" style="width: 100%" />
        </el-form-item>
        <el-form-item label="生效星期" prop="weekDays">
          <el-checkbox-group v-model="form.weekList">
            <el-checkbox v-for="d in weekOptions" :key="d.value" :value="d.value">{{ d.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="调整方式" prop="adjustType">
          <el-radio-group v-model="form.adjustType">
            <el-radio value="1">按比例</el-radio>
            <el-radio value="2">按金额</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="form.adjustType === '1' ? '调整比例' : '调整金额'" prop="adjustValue">
          <el-input-number v-model="form.adjustValue" :precision="2" :step="0.1" controls-position="right" style="width: 220px" />
          <span class="tip">{{ form.adjustType === '1' ? '0.2 表示上浮20%，-0.1 表示下浮10%' : '50 表示加50元，-30 表示减30元' }}</span>
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-input-number v-model="form.priority" :min="0" controls-position="right" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="0">启用</el-radio>
            <el-radio value="1">停用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="open = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelPricePolicy">
import { listPricePolicy, getPricePolicy, addPricePolicy, updatePricePolicy, delPricePolicy, listRoomType } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const policyList = ref([])
const typeOptions = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const title = ref("")

const weekOptions = [
  { value: "1", label: "周一" }, { value: "2", label: "周二" }, { value: "3", label: "周三" },
  { value: "4", label: "周四" }, { value: "5", label: "周五" }, { value: "6", label: "周六" },
  { value: "7", label: "周日" }
]

const data = reactive({
  form: {},
  queryParams: { pageNum: 1, pageSize: 10, policyName: undefined, typeId: undefined, status: undefined },
  rules: {
    policyName: [{ required: true, message: "策略名称不能为空", trigger: "blur" }],
    dateRange: [{ required: true, message: "请选择生效日期", trigger: "change" }],
    adjustValue: [{ required: true, message: "调整值不能为空", trigger: "blur" }]
  }
})
const { queryParams, form, rules } = toRefs(data)

function getList() {
  loading.value = true
  listPricePolicy(queryParams.value).then(response => {
    policyList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

function loadTypes() {
  listRoomType({ pageNum: 1, pageSize: 100 }).then(response => {
    typeOptions.value = response.rows
  })
}

function formatWeek(weekDays) {
  if (!weekDays) return "每天"
  return weekDays.split(",").map(v => (weekOptions.find(d => d.value === v) || {}).label || v).join("、")
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

function reset() {
  form.value = {
    policyId: undefined, policyName: undefined, typeId: undefined, dateRange: [],
    weekList: ["1", "2", "3", "4", "5", "6", "7"], adjustType: "1", adjustValue: 0,
    priority: 0, status: "0", remark: undefined
  }
  proxy.resetForm("policyRef")
}

function handleAdd() {
  reset()
  title.value = "新增房价策略"
  open.value = true
}

function handleUpdate(row) {
  reset()
  getPricePolicy(row.policyId).then(response => {
    const data = response.data
    data.dateRange = [data.startDate, data.endDate]
    data.weekList = (data.weekDays || "1,2,3,4,5,6,7").split(",")
    form.value = data
    title.value = "修改房价策略"
    open.value = true
  })
}

function submitForm() {
  proxy.$refs["policyRef"].validate(valid => {
    if (valid) {
      const data = { ...form.value }
      data.startDate = data.dateRange[0]
      data.endDate = data.dateRange[1]
      data.weekDays = (data.weekList || []).join(",")
      const action = data.policyId ? updatePricePolicy : addPricePolicy
      action(data).then(() => {
        proxy.$modal.msgSuccess(data.policyId ? "修改成功" : "新增成功")
        open.value = false
        getList()
      })
    }
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('是否确认删除策略"' + row.policyName + '"？').then(() => {
    return delPricePolicy(row.policyId)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess("删除成功")
  }).catch(() => {})
}

loadTypes()
getList()
</script>

<style scoped>
.tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
</style>
