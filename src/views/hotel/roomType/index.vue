<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="房型名称" prop="typeName">
        <el-input v-model="queryParams.typeName" placeholder="请输入房型名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="房型状态" clearable style="width: 160px">
          <el-option label="上架" value="0" />
          <el-option label="下架" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['hotel:roomType:add']">新增</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="roomTypeList">
      <el-table-column label="房型名称" align="center" prop="typeName" />
      <el-table-column label="编码" align="center" prop="typeCode" />
      <el-table-column label="床型" align="center" prop="bedType">
        <template #default="scope">
          <dict-tag :options="hotel_bed_type" :value="scope.row.bedType" />
        </template>
      </el-table-column>
      <el-table-column label="面积(㎡)" align="center" prop="area" />
      <el-table-column label="可住人数" align="center" prop="maxOccupancy" />
      <el-table-column label="基准价" align="center" prop="basePrice" />
      <el-table-column label="房间数" align="center" prop="roomCount" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <el-tag :type="scope.row.status === '0' ? 'success' : 'info'">{{ scope.row.status === '0' ? '上架' : '下架' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['hotel:roomType:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['hotel:roomType:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="640px" append-to-body>
      <el-form ref="roomTypeRef" :model="form" :rules="rules" label-width="90px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="房型名称" prop="typeName">
              <el-input v-model="form.typeName" placeholder="如：标准大床房" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="房型编码" prop="typeCode">
              <el-input v-model="form.typeCode" placeholder="如：STD-K" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="床型" prop="bedType">
              <el-select v-model="form.bedType" placeholder="请选择床型" style="width: 100%">
                <el-option v-for="dict in hotel_bed_type" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面积(㎡)" prop="area">
              <el-input-number v-model="form.area" :min="0" :precision="2" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="可住人数" prop="maxOccupancy">
              <el-input-number v-model="form.maxOccupancy" :min="1" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="基准价" prop="basePrice">
              <el-input-number v-model="form.basePrice" :min="0" :precision="2" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio value="0">上架</el-radio>
                <el-radio value="1">下架</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="设施" prop="facilities">
          <el-input v-model="form.facilities" placeholder="多个用英文逗号分隔，如：免费WiFi,空调,电视" />
        </el-form-item>
        <el-form-item label="房型描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入房型描述" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HotelRoomType">
import { listRoomType, getRoomType, addRoomType, updateRoomType, delRoomType } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const { hotel_bed_type } = useDict("hotel_bed_type")

const roomTypeList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const title = ref("")

const data = reactive({
  form: {},
  queryParams: { pageNum: 1, pageSize: 10, typeName: undefined, status: undefined },
  rules: {
    typeName: [{ required: true, message: "房型名称不能为空", trigger: "blur" }],
    basePrice: [{ required: true, message: "基准价不能为空", trigger: "blur" }]
  }
})
const { queryParams, form, rules } = toRefs(data)

function getList() {
  loading.value = true
  listRoomType(queryParams.value).then(response => {
    roomTypeList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

function cancel() {
  open.value = false
  reset()
}

function reset() {
  form.value = {
    typeId: undefined, typeName: undefined, typeCode: undefined, bedType: "1",
    area: 25, maxOccupancy: 2, basePrice: 200, sort: 0, status: "0",
    facilities: undefined, description: undefined, remark: undefined
  }
  proxy.resetForm("roomTypeRef")
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm("queryRef")
  handleQuery()
}

function handleAdd() {
  reset()
  open.value = true
  title.value = "新增房型"
}

function handleUpdate(row) {
  reset()
  getRoomType(row.typeId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改房型"
  })
}

function submitForm() {
  proxy.$refs["roomTypeRef"].validate(valid => {
    if (valid) {
      const action = form.value.typeId ? updateRoomType : addRoomType
      action(form.value).then(() => {
        proxy.$modal.msgSuccess(form.value.typeId ? "修改成功" : "新增成功")
        open.value = false
        getList()
      })
    }
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('是否确认删除房型"' + row.typeName + '"？').then(() => {
    return delRoomType(row.typeId)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess("删除成功")
  }).catch(() => {})
}

getList()
</script>
