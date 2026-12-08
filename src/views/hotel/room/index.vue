<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="房间号" prop="roomNo">
        <el-input v-model="queryParams.roomNo" placeholder="请输入房间号" clearable style="width: 160px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="房型" prop="typeId">
        <el-select v-model="queryParams.typeId" placeholder="全部房型" clearable style="width: 180px">
          <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
        </el-select>
      </el-form-item>
      <el-form-item label="房态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部房态" clearable style="width: 160px">
          <el-option v-for="dict in hotel_room_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['hotel:room:add']">新增</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="roomList">
      <el-table-column label="房间号" align="center" prop="roomNo" />
      <el-table-column label="楼层" align="center" prop="floor" />
      <el-table-column label="房型" align="center" prop="typeName" />
      <el-table-column label="房态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="hotel_room_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip />
      <el-table-column label="操作" width="300" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['hotel:room:edit']">修改</el-button>
          <el-button v-if="scope.row.status === '0'" link type="warning" @click="handleStatus(scope.row, '3')" v-hasPermi="['hotel:room:edit']">维修</el-button>
          <el-button v-if="scope.row.status === '4'" link type="success" @click="handleStatus(scope.row, '0')" v-hasPermi="['hotel:room:edit']">清扫完成</el-button>
          <el-button v-if="scope.row.status === '3'" link type="success" @click="handleStatus(scope.row, '0')" v-hasPermi="['hotel:room:edit']">结束维修</el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['hotel:room:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="520px" append-to-body>
      <el-form ref="roomRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="房间号" prop="roomNo">
          <el-input v-model="form.roomNo" placeholder="如：101" />
        </el-form-item>
        <el-form-item label="楼层" prop="floor">
          <el-input-number v-model="form.floor" :min="1" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="房型" prop="typeId">
          <el-select v-model="form.typeId" placeholder="请选择房型" style="width: 100%">
            <el-option v-for="t in typeOptions" :key="t.typeId" :label="t.typeName" :value="t.typeId" />
          </el-select>
        </el-form-item>
        <el-form-item label="房态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
            <el-option v-for="dict in hotel_room_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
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

<script setup name="HotelRoom">
import { listRoom, getRoom, addRoom, updateRoom, delRoom, updateRoomStatus, listRoomType } from "@/api/hotel"

const { proxy } = getCurrentInstance()
const { hotel_room_status } = useDict("hotel_room_status")

const roomList = ref([])
const typeOptions = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const title = ref("")

const data = reactive({
  form: {},
  queryParams: { pageNum: 1, pageSize: 10, roomNo: undefined, typeId: undefined, status: undefined },
  rules: {
    roomNo: [{ required: true, message: "房间号不能为空", trigger: "blur" }],
    typeId: [{ required: true, message: "房型不能为空", trigger: "change" }]
  }
})
const { queryParams, form, rules } = toRefs(data)

function getList() {
  loading.value = true
  listRoom(queryParams.value).then(response => {
    roomList.value = response.rows
    total.value = response.total
    loading.value = false
  })
}

function loadTypes() {
  listRoomType({ pageNum: 1, pageSize: 100 }).then(response => {
    typeOptions.value = response.rows
  })
}

function cancel() {
  open.value = false
  reset()
}

function reset() {
  form.value = { roomId: undefined, roomNo: undefined, floor: 1, typeId: undefined, status: "0", remark: undefined }
  proxy.resetForm("roomRef")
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
  title.value = "新增房间"
}

function handleUpdate(row) {
  reset()
  getRoom(row.roomId).then(response => {
    form.value = response.data
    open.value = true
    title.value = "修改房间"
  })
}

function submitForm() {
  proxy.$refs["roomRef"].validate(valid => {
    if (valid) {
      const action = form.value.roomId ? updateRoom : addRoom
      action(form.value).then(() => {
        proxy.$modal.msgSuccess(form.value.roomId ? "修改成功" : "新增成功")
        open.value = false
        getList()
      })
    }
  })
}

function handleStatus(row, status) {
  updateRoomStatus(row.roomId, status).then(() => {
    proxy.$modal.msgSuccess("房态已更新")
    getList()
  })
}

function handleDelete(row) {
  proxy.$modal.confirm('是否确认删除房间"' + row.roomNo + '"？').then(() => {
    return delRoom(row.roomId)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess("删除成功")
  }).catch(() => {})
}

loadTypes()
getList()
</script>
