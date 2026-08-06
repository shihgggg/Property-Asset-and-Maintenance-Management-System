const SUPPORTED_LANGS = ['zh-TW', 'zh-CN', 'en'];
const APP_NAME_KEY = 'app.name';
const TABLE_STATE_STORAGE_KEY = 'pm_table_preferences';
const TABLE_PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function detectLanguage() {
  const saved = localStorage.getItem('pm_lang');
  if (SUPPORTED_LANGS.includes(saved)) return saved;
  const browserLang = (navigator.language || '').toLowerCase();
  if (browserLang.includes('tw') || browserLang.includes('hk') || browserLang.includes('mo')) return 'zh-TW';
  if (browserLang.startsWith('zh')) return 'zh-CN';
  return 'en';
}

function loadNavCollapsed() {
  try {
    const saved = JSON.parse(localStorage.getItem('pm_nav_collapsed') || '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch (_error) {
    return {};
  }
}

function loadTablePreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(TABLE_STATE_STORAGE_KEY) || '{}');
    return saved && typeof saved === 'object' ? saved : {};
  } catch (_error) {
    return {};
  }
}

const state = {
  token: localStorage.getItem('teamwork_token') || '',
  refreshToken: localStorage.getItem('teamwork_refresh') || '',
  user: localStorage.getItem('teamwork_user') || '',
  permissions: JSON.parse(localStorage.getItem('teamwork_permissions') || '[]'),
  currentLang: detectLanguage(),
  active: 'dashboard',
  editing: null,
  drawer: null,
  preview: null,
  navCollapsed: loadNavCollapsed(),
  filters: {},
  tableState: loadTablePreferences(),
  listMeta: {},
  listSummary: {},
  listLoading: {},
  importResult: null,
  data: {},
  lookups: {},
  recordSchemas: {},
  dashboard: null,
  dashboardLoading: false,
  integrationSettings: null,
  integrationKeyOnce: '',
  deviceHistory: null,
  message: '',
  error: '',
};

const i18n = {
  'zh-CN': {
    'app.name': '物业资产与维运管理系统',
    'app.subtitle': '物业资产与维运管理',
    'login.subtitle': '使用账号进入资产、组织、绩效与维运工作台。',
    'login.account': '账号',
    'login.password': '密码',
    'login.remember': '记住我',
    'login.forgot': '忘记密码?',
    'login.submit': '登入',
    'nav.dashboard': '总览',
    'nav.access': '权限与账号',
    'nav.asset': '资产管理',
    'nav.performance': '绩效管理',
    'nav.organization': '组织管理',
    'nav.maintenance': '维运管理',
    'user.fallback': '使用者',
    'action.logout': '登出',
    'action.create': '新增',
    'action.createRole': '新增角色',
    'action.createAccount': '新增账号',
    'action.createFile': '新增文件',
    'action.createRecord': '新增记录',
    'action.createRepair': '新增报修',
    'action.followRepair': '跟进',
    'action.manageTags': '管理标签',
    'action.edit': '编辑',
    'action.delete': '删除',
    'action.download': '下载',
    'action.preview': '在线预览',
    'action.downloadTemplate': '下载模板',
    'action.importCsv': '汇入 Excel',
    'action.exportCsv': '汇出 Excel',
    'action.startImport': '开始汇入',
    'action.clearSearch': '清除',
    'action.save': '保存',
    'action.cancel': '取消',
    'action.close': '关闭',
    'action.copy': '复制',
    'action.applyTemplate': '套用模板',
    'action.expandAdvanced': '展开进阶权限',
    'action.hideAdvanced': '收合进阶权限',
    'common.id': 'ID',
    'common.actions': '操作',
    'common.description': '说明',
    'common.file': '档案',
    'common.tag': '标签',
    'common.noTag': '无标签',
    'common.emptyData': '目前没有资料',
    'common.emptyFile': '目前没有文件',
    'common.emptyRecord': '目前没有记录',
    'common.confirmDelete': '确定删除这笔资料？',
    'common.search': '检索',
    'common.searchPlaceholder': '输入关键字检索目前清单',
    'common.noResults': '没有符合检索条件的资料',
    'common.filteredCount': '显示 {filtered} / {total} 笔',
    'table.filterColumn': '筛选此栏',
    'table.filterPlaceholder': '输入此栏关键字',
    'table.applyFilter': '套用',
    'table.clearFilter': '清除',
    'table.sortAscending': '升序排列',
    'table.sortDescending': '降序排列',
    'table.clearSort': '清除排序',
    'pagination.summary': '第 {start}-{end} 笔，共 {total} 笔',
    'pagination.perPage': '每页显示',
    'pagination.first': '首页',
    'pagination.previous': '上一页',
    'pagination.next': '下一页',
    'pagination.last': '末页',
    'pagination.page': '第 {page} 页',
    'common.saved': '已保存',
    'common.deleted': '已删除',
    'common.tagCreated': '标签已新增',
    'common.needRole': '请至少选择一个角色',
    'common.needPermission': '请至少选择一个权限',
    'dashboard.title': '总览',
    'dashboard.desc': '掌握今日维运重点，快速处理报修、设备与管理资料。',
    'dashboard.greeting.morning': '早安，{name}',
    'dashboard.greeting.afternoon': '午安，{name}',
    'dashboard.greeting.evening': '晚安，{name}',
    'dashboard.summary.attention': '今天有 {count} 项需要优先关注。',
    'dashboard.summary.clear': '目前运作正常，没有待处理的异常提醒。',
    'dashboard.quick.repair': '新增报修',
    'dashboard.quick.work': '建立工作记录',
    'dashboard.quick.document': '上传资产制度',
    'dashboard.quick.devices': '前往设备清单',
    'dashboard.metric.pendingRepairs': '待处理报修',
    'dashboard.metric.pendingRepairsHint': '尚未完成或结案',
    'dashboard.metric.overdueItems': '逾期未结事项',
    'dashboard.metric.overdueItemsHint': '含报修、证照与租赁',
    'dashboard.metric.abnormalDevices': '异常设备',
    'dashboard.metric.abnormalDevicesHint': '设备状态需要确认',
    'dashboard.metric.newDocuments': '本月新增文件',
    'dashboard.metric.newDocumentsHint': '本月上传的管理文件',
    'dashboard.section.attention': '今日关注',
    'dashboard.section.attentionHint': '依紧急程度与期限排列',
    'dashboard.section.repairStatus': '报修进度',
    'dashboard.section.repairStatusHint': '目前工单的处理分布',
    'dashboard.section.recent': '最近动态',
    'dashboard.section.recentHint': '系统内最近更新的业务资料',
    'dashboard.attention.repair_overdue': '报修已逾期',
    'dashboard.attention.repair_urgent': '紧急报修',
    'dashboard.attention.license_expired': '证照已过期',
    'dashboard.attention.license_expiring': '证照即将到期',
    'dashboard.attention.equipment_rental_overdue': '设备逾期未归还',
    'dashboard.attention.space_rental_overdue': '空间使用已逾期',
    'dashboard.status.new': '新报修 / 已受理',
    'dashboard.status.assigned': '已派工 / 已预约',
    'dashboard.status.in_progress': '处理中',
    'dashboard.status.waiting_parts': '待料 / 待厂商',
    'dashboard.status.completed': '已完成',
    'dashboard.activity.document': '文件',
    'dashboard.activity.repair': '报修',
    'dashboard.activity.performance': '绩效',
    'dashboard.activity.work_record': '工作记录',
    'dashboard.activity.meta': '{user} · {time}',
    'dashboard.empty.attention': '目前没有待处理事项',
    'dashboard.empty.attentionHint': '需要关注的报修、证照与租赁会显示在这里。',
    'dashboard.empty.repairStatus': '目前没有报修资料',
    'dashboard.empty.recent': '目前没有近期动态',
    'dashboard.loading': '正在整理营运资料...',
    'dashboard.unavailable': '暂时无法载入总览资料',
    'dashboard.view': '查看',
    'module.list': '资料清单',
    'module.fileList': '文件清单',
    'module.recordList': '记录清单',
    'module.policies': '角色管理',
    'module.accounts': '账号管理',
    'module.auditLogs': '操作记录',
    'module.deviceIntegration': 'API 对接',
    'module.floors': '楼层管理',
    'module.spaceTypes': '空间类型管理',
    'module.spaces': '空间管理',
    'module.systemCategories': '系统分类管理',
    'module.deviceTypes': '设备类型管理',
    'module.devices': '纳管设备清单',
    'module.desc.deviceIntegration': '管理设备监控 API 金钥、来源限制与第三方系统对接规格。',
    'permission.group.integration': 'API 对接',
    'device.monitoringEnabled': '启用外部监控',
    'device.heartbeatTimeout': '心跳超时（分钟）',
    'device.healthStatus': '设备健康',
    'device.monitoringStatus': '监控状态',
    'device.lastReport': '最后回报',
    'device.statusSource': '状态来源',
    'device.alarmDetail': '告警说明',
    'device.pendingFirstReport': '待首次回报',
    'device.monitoring.on': '已启用',
    'device.monitoring.off': '未启用',
    'device.status.normal': '正常运转',
    'device.status.warning': '异常警示',
    'device.status.fault': '故障停机',
    'device.status.offline': '中断连线',
    'device.status.maintenance': '维修中',
    'device.source.api': '设备监控 API',
    'device.source.manual': '人工维护',
    'device.healthFilter': '设备情况',
    'device.filter.all': '全部设备',
    'device.filter.alert': '需关注',
    'device.filter.normal': '正常',
    'device.filter.stale': '失联',
    'device.filter.pending': '待首次回报',
    'device.filter.unmonitored': '未启用监控',
    'device.health.normal': '正常连线',
    'device.health.warning': '异常警示',
    'device.health.fault': '故障停机',
    'device.health.offline': '中断连线',
    'device.health.maintenance': '维修中',
    'device.health.stale': '失联',
    'device.health.pending': '待首次回报',
    'device.health.unmonitored': '未启用监控',
    'device.history': '状态历史',
    'device.historyLoading': '正在载入状态历史...',
    'device.historyEmpty': '尚无状态变化记录',
    'device.observedAt': '设备观测时间',
    'integration.downloadSpec': '下载 OpenAPI 规格',
    'integration.keyOnceTitle': '新的 API Key 已建立',
    'integration.keyOnceHint': '此金钥只显示这一次，请立即交付并妥善保存。',
    'integration.keySettings': '共享 API Key',
    'integration.status': '状态',
    'integration.configured': '已设定',
    'integration.notConfigured': '尚未设定',
    'integration.keyPrefix': '金钥识别码',
    'integration.createdAt': '建立时间',
    'integration.lastUsed': '最后使用',
    'integration.lastIp': '最后来源 IP',
    'integration.never': '尚无记录',
    'integration.rotateKey': '轮换金钥',
    'integration.createKey': '建立金钥',
    'integration.allowlist': 'IP 白名单',
    'integration.allowlistHint': '每行输入一个 IP 或 CIDR；留白表示不限制来源。',
    'integration.endpoints': '对接端点',
    'integration.authHint': '请求需带 Authorization: Bearer <API_KEY>，设备流水号不区分大小写。',
    'integration.endpoint.list': '取得已启用监控的设备',
    'integration.endpoint.single': '回报单台设备状态与心跳',
    'integration.endpoint.batch': '批次回报，单次最多 500 台',
    'integration.rotateConfirm': '轮换后旧金钥会立即失效，确定继续？',
    'integration.keyCreated': '新的 API Key 已建立',
    'integration.keyCopied': 'API Key 已复制',
    'dashboard.attention.device_stale': '设备连线异常',
    'dashboard.attention.device_alert': '设备状态异常',
    'dashboard.activity.device_status': '设备状态',
    'audit.action.rotate_api_key': '轮换 API 金钥',
    'audit.action.update_api_allowlist': '更新 IP 白名单',
    'audit.action.configure_monitoring': '调整设备监控',
    'audit.action.device_status_update': '设备状态变化',
    'dashboard.section.deviceHealth': '设备健康概况',
    'dashboard.section.deviceHealthHint': '整合人工维护状态、设备回报与心跳连线情况。',
    'module.assetRegulations': '资产管理制度',
    'module.maintenanceRegulations': '住户报修管理',
    'module.contractorRegulations': '协约厂商管理清单',
    'module.crmp': '危机处理及应变计划',
    'module.ltmp': '长期修改删除计划',
    'module.repairList': '报修工单清单',
    'module.desc.policies': '管理角色模板及各模块的操作权限。',
    'module.desc.accounts': '建立、停用账号，并为使用者指派角色。',
    'module.desc.auditLogs': '查看账号在系统中的新增、编辑、删除、文件存取与登入记录。',
    'audit.list': '操作记录清单',
    'audit.time': '操作时间',
    'audit.actor': '操作人员',
    'audit.action': '动作',
    'audit.module': '功能',
    'audit.target': '操作对象',
    'audit.ip': '来源 IP',
    'audit.action.login': '登入系统',
    'audit.action.logout': '登出系统',
    'audit.action.login_failed': '登入失败',
    'audit.action.create': '新增资料',
    'audit.action.update': '编辑资料',
    'audit.action.delete': '删除资料',
    'audit.action.add_permission': '新增权限',
    'audit.action.remove_permission': '移除权限',
    'audit.action.assign_role': '指派角色',
    'audit.action.remove_role': '移除角色',
    'audit.action.create_tag': '新增标签',
    'audit.action.update_tag': '编辑标签',
    'audit.action.delete_tag': '删除标签',
    'audit.action.preview': '在线预览',
    'audit.action.download': '下载文件',
    'audit.action.export': '汇出 Excel',
    'audit.action.import': '读取汇入 Excel',
    'audit.action.import_validate': '验证汇入 Excel',
    'audit.module.authentication': '登入与验证',
    'audit.module.excel': 'Excel 汇入汇出',
    'module.desc.floors': '管理社区楼层名称、简码及说明，供空间资料使用。',
    'module.desc.spaceTypes': '定义空间用途类型，供空间建档与分类使用。',
    'module.desc.spaces': '管理社区空间、所属楼层、用途类型与租赁信息。',
    'module.desc.systemCategories': '建立设备所属系统分类，方便维运归类与查找。',
    'module.desc.deviceTypes': '管理设备类型与简码，统一设备建档方式。',
    'module.desc.devices': '记录纳管设备的位置、编号、状态及基本信息。',
    'module.desc.assetRegulations': '集中保存资产管理制度文件、说明与分类标签。',
    'module.desc.maintenanceRegulations': '登记社区住户报修、派工跟进、期限控管与结案验收。',
    'module.desc.contractorRegulations': '保存协约厂商的合约、规范及相关文件。',
    'module.desc.crmp': '保存危机处理及紧急应变计划，供事件发生时快速查阅。',
    'module.desc.ltmp': '管理长期修缮与更新计划、附件及分类资料。',
    'module.desc.rental_equipment': '管理可供租赁设备的库存、位置、数量与费用信息。',
    'module.desc.equipment_rentals': '登记设备租赁、归还期限、使用状态与费用。',
    'module.desc.space_rentals': '登记空间租赁、使用期限、归还状态与费用。',
    'module.desc.performance_evaluations': '保存管理绩效评估资料、发布信息与附件。',
    'module.desc.quality_management': '管理质量制度文件、发布信息与分类标签。',
    'module.desc.management_zones': '管理各分区资料、发布信息与相关附件。',
    'module.desc.personnel_licenses': '管理人员证照、有效期限、适用范围与附件。',
    'module.desc.personnel_regulations': '管理人事制度资料、发布信息与相关附件。',
    'module.desc.duty_regulations': '管理勤务制度资料、发布信息与相关附件。',
    'module.desc.work_records': '记录工作时间、主题、内容、填报人员与相关附件。',
    'field.roleName': '角色名称',
    'field.roleTemplate': '角色模板',
    'field.rolePermissions': '模块权限',
    'field.advancedPermissions': '进阶权限',
    'field.accountName': '显示名称',
    'field.account': '登录账号',
    'field.password': '密码',
    'field.roles': '角色',
    'field.enable': '启用',
    'field.floorName': '楼层名称',
    'field.floorCode': '楼层简码',
    'field.floorDesc': '楼层说明',
    'field.spaceTypeName': '空间类型名称',
    'field.spaceTypeCode': '空间类型简码',
    'field.spaceName': '空间名称',
    'field.spaceType': '空间类型',
    'field.floor': '所在楼层',
    'field.shortCode': '简码',
    'field.spaceDesc': '空间说明',
    'field.rent': '开放租赁',
    'field.rentPrice': '租赁费用说明',
    'field.spaceCode': '空间代码',
    'field.categoryName': '系统分类名称',
    'field.categoryCode': '系统分类简码',
    'field.deviceTypeName': '设备类型名称',
    'field.deviceTypeCode': '设备类型简码',
    'field.deviceName': '设备名称',
    'field.deviceSpace': '所属空间',
    'field.systemCategory': '系统分类',
    'field.deviceType': '设备类型',
    'field.serialNumber': '设备流水号',
    'field.deviceStatus': '设备状态',
    'field.floorId': '楼层 ID',
    'field.spaceId': '空间 ID',
    'field.typeId': '类型 ID',
    'field.deviceShortCode': '设备简码',
    'field.deviceCode': '设备代码',
    'field.status': '状态',
    'field.title': '标题',
    'field.publishTime': '发布时间',
    'field.publisher': '发布人',
    'field.uploadTime': '发布时间',
    'field.user': '发布人',
    'field.filePath': '档案',
    'field.fileName': '档名',
    'field.relatedFile': '相关档案',
    'field.addTag': '新增标签',
    'field.permissionStrings': '权限字串',
    'field.createdAt': '建立时间',
    'field.updatedAt': '更新时间',
    'field.importFile': 'Excel 档案',
    'field.repairNo': '报修编号',
    'field.requestDate': '报修日期',
    'field.residentName': '姓名',
    'field.contactPhone': '联络电话',
    'field.address': '地址',
    'field.availableTime': '可配合时段',
    'field.faultLocation': '故障位置',
    'field.occurredAt': '发生时间',
    'field.urgency': '紧急程度',
    'field.repairCategory': '维修分类',
    'field.acceptedBy': '受理人',
    'field.acceptedDate': '受理日期',
    'field.assignee': '负责人',
    'field.contractor': '协力厂商',
    'field.scheduledAt': '预约处理时间',
    'field.dueAt': '预计完成期限',
    'field.completionTime': '完成时间',
    'field.completionNotes': '处理结果',
    'field.repairCost': '费用',
    'field.verificationResult': '验收结果',
    'field.repairAttachment': '照片/附件',
    'role.template.admin': '系统管理员',
    'role.template.manager': '物业主管',
    'role.template.operator': '资产维运人员',
    'role.template.publisher': '文件发布人员',
    'role.template.viewer': '只读访客',
    'role.template.custom': '自定义',
    'permission.view': '查看',
    'permission.create': '新增',
    'permission.update': '编辑',
    'permission.delete': '删除',
    'permission.download': '下载',
    'permission.tags': '标签管理',
    'permission.group.access': '权限与账号',
    'permission.group.assetBase': '资产基础资料',
    'permission.group.device': '设备管理',
    'permission.group.assetDocs': '资产制度文件',
    'permission.group.maintenanceDocs': '维运文件',
    'permission.group.records': '租赁/绩效/组织记录',
    'hint.advancedPermissions': '给工程或高级管理员使用；用逗号分隔原始 API permission string。',
    'hint.passwordEdit': '留空则不变',
    'hint.importCsv': '请使用 Excel 模板汇入。系统会依 ID 或唯一代码更新既有资料，没有匹配资料时新增。',
    'hint.importDocuments': '文件页面的 Excel 只更新既有文件的标题、说明与标签；新增附件请使用「新增文件」。',
    'hint.importRepair': 'Excel 支持依 ID 或报修编号更新；没有匹配资料时新增。附件或照片请用「新增报修」或「跟进」上传。',
    'import.resultTitle': '汇入结果',
    'import.finished': '汇入完成：新增 {created} 笔，更新 {updated} 笔，略过 {skipped} 笔，错误 {errors} 笔。',
    'import.errorLine': '第 {row} 列：{message}',
    'import.needFile': '请选择 Excel 档案',
    'import.emptyFile': 'Excel 没有可汇入资料',
    'import.emptyRow': '空白列',
    'import.documentNeedId': '文件清单汇入只支援用 ID 更新既有文件',
    'import.documentCreateBlocked': '文件新增请使用「新增文件」上传附件',
    'import.accountNeedPassword': '新增账号时密码必填',
    'import.accountNeedRole': '新增账号时至少要有一个角色',
    'import.policyNeedPermission': '新增角色时权限字串必填',
    'import.repairNeedContact': '新增报修时请填写姓名或联络电话',
    'repair.empty': '目前没有报修工单',
    'repair.metric.open': '处理中',
    'repair.metric.urgent': '紧急/迫切',
    'repair.metric.overdue': '逾期未结',
    'repair.metric.doneMonth': '本月完成',
    'repair.section.request': '报修资料',
    'repair.section.dispatch': '受理与派工',
    'repair.section.result': '处理与验收',
    'repair.overdue': '逾期',
    'repair.status.new': '新报修',
    'repair.status.accepted': '已受理',
    'repair.status.assigned': '已派工',
    'repair.status.scheduled': '已预约',
    'repair.status.in_progress': '处理中',
    'repair.status.waiting_parts': '待料/待厂商',
    'repair.status.completed': '已完成',
    'repair.status.verified': '已验收',
    'repair.status.closed': '已结案',
    'repair.status.canceled': '已取消',
    'repair.urgency.general': '一般（例行维修）',
    'repair.urgency.urgent': '紧急（24小时内处理）',
    'repair.urgency.immediate': '迫切（立即处理）',
    'repair.category.plumbing': '给排水',
    'repair.category.electrical': '电气',
    'repair.category.elevator': '电梯',
    'repair.category.fire': '消防',
    'repair.category.aircon': '空调/通风',
    'repair.category.security': '门禁/安防',
    'repair.category.public_area': '公共区域',
    'repair.category.unit': '住户室内',
    'repair.category.other': '其他',
    'repair.sort.label': '排序',
    'repair.sort.smart': '智能优先',
    'repair.sort.due': '到期最近',
    'repair.sort.urgency': '紧急程度',
    'repair.sort.newest': '最新建立',
    'repair.sort.status': '状态流程',
    'preview.loading': '预览载入中...',
    'preview.unsupportedTitle': '此格式无法在线预览',
    'preview.unsupportedDesc': '请下载文件后使用本机软件查看。',
    'preview.loadFailed': '文件载入失败',
    'preview.textTruncated': '文件内容较大，仅显示前段内容。',
    'lang.label': '语言',
    'lang.zh-TW': '繁體中文',
    'lang.zh-CN': '简体中文',
    'lang.en': 'English',
    yes: '是',
    no: '否',
  },
  'zh-TW': {
    'app.name': '物業資產與維運管理系統',
    'app.subtitle': '物業資產與維運管理',
    'login.subtitle': '使用帳號進入資產、組織、績效與維運工作台。',
    'login.account': '帳號',
    'login.password': '密碼',
    'login.remember': '記住我',
    'login.forgot': '忘記密碼?',
    'login.submit': '登入',
    'nav.dashboard': '總覽',
    'nav.access': '權限與帳號',
    'nav.asset': '資產管理',
    'nav.performance': '績效管理',
    'nav.organization': '組織管理',
    'nav.maintenance': '維運管理',
    'user.fallback': '使用者',
    'action.logout': '登出',
    'action.create': '新增',
    'action.createRole': '新增角色',
    'action.createAccount': '新增帳號',
    'action.createFile': '新增文件',
    'action.createRecord': '新增記錄',
    'action.createRepair': '新增報修',
    'action.followRepair': '跟進',
    'action.manageTags': '管理標籤',
    'action.edit': '編輯',
    'action.delete': '刪除',
    'action.download': '下載',
    'action.preview': '線上預覽',
    'action.downloadTemplate': '下載範本',
    'action.importCsv': '匯入 Excel',
    'action.exportCsv': '匯出 Excel',
    'action.startImport': '開始匯入',
    'action.clearSearch': '清除',
    'action.save': '儲存',
    'action.cancel': '取消',
    'action.close': '關閉',
    'action.copy': '複製',
    'action.applyTemplate': '套用範本',
    'action.expandAdvanced': '展開進階權限',
    'action.hideAdvanced': '收合進階權限',
    'common.id': 'ID',
    'common.actions': '操作',
    'common.description': '說明',
    'common.file': '檔案',
    'common.tag': '標籤',
    'common.noTag': '無標籤',
    'common.emptyData': '目前沒有資料',
    'common.emptyFile': '目前沒有文件',
    'common.emptyRecord': '目前沒有記錄',
    'common.confirmDelete': '確定刪除這筆資料？',
    'common.search': '檢索',
    'common.searchPlaceholder': '輸入關鍵字檢索目前清單',
    'common.noResults': '沒有符合檢索條件的資料',
    'common.filteredCount': '顯示 {filtered} / {total} 筆',
    'table.filterColumn': '篩選此欄',
    'table.filterPlaceholder': '輸入此欄關鍵字',
    'table.applyFilter': '套用',
    'table.clearFilter': '清除',
    'table.sortAscending': '升冪排列',
    'table.sortDescending': '降冪排列',
    'table.clearSort': '清除排序',
    'pagination.summary': '第 {start}-{end} 筆，共 {total} 筆',
    'pagination.perPage': '每頁顯示',
    'pagination.first': '首頁',
    'pagination.previous': '上一頁',
    'pagination.next': '下一頁',
    'pagination.last': '末頁',
    'pagination.page': '第 {page} 頁',
    'common.saved': '已儲存',
    'common.deleted': '已刪除',
    'common.tagCreated': '標籤已新增',
    'common.needRole': '請至少選擇一個角色',
    'common.needPermission': '請至少選擇一個權限',
    'dashboard.title': '總覽',
    'dashboard.desc': '掌握今日維運重點，快速處理報修、設備與管理資料。',
    'dashboard.greeting.morning': '早安，{name}',
    'dashboard.greeting.afternoon': '午安，{name}',
    'dashboard.greeting.evening': '晚安，{name}',
    'dashboard.summary.attention': '今天有 {count} 項需要優先關注。',
    'dashboard.summary.clear': '目前運作正常，沒有待處理的異常提醒。',
    'dashboard.quick.repair': '新增報修',
    'dashboard.quick.work': '建立工作記錄',
    'dashboard.quick.document': '上傳資產制度',
    'dashboard.quick.devices': '前往設備清單',
    'dashboard.metric.pendingRepairs': '待處理報修',
    'dashboard.metric.pendingRepairsHint': '尚未完成或結案',
    'dashboard.metric.overdueItems': '逾期未結事項',
    'dashboard.metric.overdueItemsHint': '含報修、證照與租賃',
    'dashboard.metric.abnormalDevices': '異常設備',
    'dashboard.metric.abnormalDevicesHint': '設備狀態需要確認',
    'dashboard.metric.newDocuments': '本月新增文件',
    'dashboard.metric.newDocumentsHint': '本月上傳的管理文件',
    'dashboard.section.attention': '今日關注',
    'dashboard.section.attentionHint': '依緊急程度與期限排列',
    'dashboard.section.repairStatus': '報修進度',
    'dashboard.section.repairStatusHint': '目前工單的處理分布',
    'dashboard.section.recent': '最近動態',
    'dashboard.section.recentHint': '系統內最近更新的業務資料',
    'dashboard.attention.repair_overdue': '報修已逾期',
    'dashboard.attention.repair_urgent': '緊急報修',
    'dashboard.attention.license_expired': '證照已過期',
    'dashboard.attention.license_expiring': '證照即將到期',
    'dashboard.attention.equipment_rental_overdue': '設備逾期未歸還',
    'dashboard.attention.space_rental_overdue': '空間使用已逾期',
    'dashboard.status.new': '新報修 / 已受理',
    'dashboard.status.assigned': '已派工 / 已預約',
    'dashboard.status.in_progress': '處理中',
    'dashboard.status.waiting_parts': '待料 / 待廠商',
    'dashboard.status.completed': '已完成',
    'dashboard.activity.document': '文件',
    'dashboard.activity.repair': '報修',
    'dashboard.activity.performance': '績效',
    'dashboard.activity.work_record': '工作記錄',
    'dashboard.activity.meta': '{user} · {time}',
    'dashboard.empty.attention': '目前沒有待處理事項',
    'dashboard.empty.attentionHint': '需要關注的報修、證照與租賃會顯示在這裡。',
    'dashboard.empty.repairStatus': '目前沒有報修資料',
    'dashboard.empty.recent': '目前沒有近期動態',
    'dashboard.loading': '正在整理營運資料...',
    'dashboard.unavailable': '暫時無法載入總覽資料',
    'dashboard.view': '查看',
    'module.list': '資料清單',
    'module.fileList': '文件清單',
    'module.recordList': '記錄清單',
    'module.policies': '角色管理',
    'module.accounts': '帳號管理',
    'module.auditLogs': '操作記錄',
    'module.deviceIntegration': 'API 對接',
    'module.floors': '樓層管理',
    'module.spaceTypes': '空間類型管理',
    'module.spaces': '空間管理',
    'module.systemCategories': '系統分類管理',
    'module.deviceTypes': '設備類型管理',
    'module.devices': '納管設備清單',
    'module.desc.deviceIntegration': '管理設備監控 API 金鑰、來源限制與第三方系統對接規格。',
    'permission.group.integration': 'API 對接',
    'device.monitoringEnabled': '啟用外部監控',
    'device.heartbeatTimeout': '心跳逾時（分鐘）',
    'device.healthStatus': '設備健康',
    'device.monitoringStatus': '監控狀態',
    'device.lastReport': '最後回報',
    'device.statusSource': '狀態來源',
    'device.alarmDetail': '告警說明',
    'device.pendingFirstReport': '待首次回報',
    'device.monitoring.on': '已啟用',
    'device.monitoring.off': '未啟用',
    'device.status.normal': '正常運轉',
    'device.status.warning': '異常警示',
    'device.status.fault': '故障停機',
    'device.status.offline': '中斷連線',
    'device.status.maintenance': '維修中',
    'device.source.api': '設備監控 API',
    'device.source.manual': '人工維護',
    'device.healthFilter': '設備情況',
    'device.filter.all': '全部設備',
    'device.filter.alert': '需關注',
    'device.filter.normal': '正常',
    'device.filter.stale': '失聯',
    'device.filter.pending': '待首次回報',
    'device.filter.unmonitored': '未啟用監控',
    'device.health.normal': '正常連線',
    'device.health.warning': '異常警示',
    'device.health.fault': '故障停機',
    'device.health.offline': '中斷連線',
    'device.health.maintenance': '維修中',
    'device.health.stale': '失聯',
    'device.health.pending': '待首次回報',
    'device.health.unmonitored': '未啟用監控',
    'device.history': '狀態歷史',
    'device.historyLoading': '正在載入狀態歷史...',
    'device.historyEmpty': '尚無狀態變化記錄',
    'device.observedAt': '設備觀測時間',
    'integration.downloadSpec': '下載 OpenAPI 規格',
    'integration.keyOnceTitle': '新的 API Key 已建立',
    'integration.keyOnceHint': '此金鑰只顯示這一次，請立即交付並妥善保存。',
    'integration.keySettings': '共享 API Key',
    'integration.status': '狀態',
    'integration.configured': '已設定',
    'integration.notConfigured': '尚未設定',
    'integration.keyPrefix': '金鑰識別碼',
    'integration.createdAt': '建立時間',
    'integration.lastUsed': '最後使用',
    'integration.lastIp': '最後來源 IP',
    'integration.never': '尚無記錄',
    'integration.rotateKey': '輪換金鑰',
    'integration.createKey': '建立金鑰',
    'integration.allowlist': 'IP 白名單',
    'integration.allowlistHint': '每行輸入一個 IP 或 CIDR；留白表示不限制來源。',
    'integration.endpoints': '對接端點',
    'integration.authHint': '請求需帶 Authorization: Bearer <API_KEY>，設備流水號不區分大小寫。',
    'integration.endpoint.list': '取得已啟用監控的設備',
    'integration.endpoint.single': '回報單台設備狀態與心跳',
    'integration.endpoint.batch': '批次回報，單次最多 500 台',
    'integration.rotateConfirm': '輪換後舊金鑰會立即失效，確定繼續？',
    'integration.keyCreated': '新的 API Key 已建立',
    'integration.keyCopied': 'API Key 已複製',
    'dashboard.attention.device_stale': '設備連線異常',
    'dashboard.attention.device_alert': '設備狀態異常',
    'dashboard.activity.device_status': '設備狀態',
    'audit.action.rotate_api_key': '輪換 API 金鑰',
    'audit.action.update_api_allowlist': '更新 IP 白名單',
    'audit.action.configure_monitoring': '調整設備監控',
    'audit.action.device_status_update': '設備狀態變化',
    'dashboard.section.deviceHealth': '設備健康概況',
    'dashboard.section.deviceHealthHint': '整合人工維護狀態、設備回報與心跳連線情況。',
    'module.assetRegulations': '資產管理制度',
    'module.maintenanceRegulations': '住戶報修管理',
    'module.contractorRegulations': '協約廠商管理清單',
    'module.crmp': '危機處理及應變計畫',
    'module.ltmp': '長期修改刪除計畫',
    'module.repairList': '報修工單清單',
    'module.desc.policies': '管理角色範本及各模組的操作權限。',
    'module.desc.accounts': '建立、停用帳號，並為使用者指派角色。',
    'module.desc.auditLogs': '查看帳號在系統中的新增、編輯、刪除、文件存取與登入記錄。',
    'audit.list': '操作記錄清單',
    'audit.time': '操作時間',
    'audit.actor': '操作人員',
    'audit.action': '動作',
    'audit.module': '功能',
    'audit.target': '操作對象',
    'audit.ip': '來源 IP',
    'audit.action.login': '登入系統',
    'audit.action.logout': '登出系統',
    'audit.action.login_failed': '登入失敗',
    'audit.action.create': '新增資料',
    'audit.action.update': '編輯資料',
    'audit.action.delete': '刪除資料',
    'audit.action.add_permission': '新增權限',
    'audit.action.remove_permission': '移除權限',
    'audit.action.assign_role': '指派角色',
    'audit.action.remove_role': '移除角色',
    'audit.action.create_tag': '新增標籤',
    'audit.action.update_tag': '編輯標籤',
    'audit.action.delete_tag': '刪除標籤',
    'audit.action.preview': '線上預覽',
    'audit.action.download': '下載文件',
    'audit.action.export': '匯出 Excel',
    'audit.action.import': '讀取匯入 Excel',
    'audit.action.import_validate': '驗證匯入 Excel',
    'audit.module.authentication': '登入與驗證',
    'audit.module.excel': 'Excel 匯入匯出',
    'module.desc.floors': '管理社區樓層名稱、簡碼及說明，供空間資料使用。',
    'module.desc.spaceTypes': '定義空間用途類型，供空間建檔與分類使用。',
    'module.desc.spaces': '管理社區空間、所屬樓層、用途類型與租賃資訊。',
    'module.desc.systemCategories': '建立設備所屬系統分類，方便維運歸類與查找。',
    'module.desc.deviceTypes': '管理設備類型與簡碼，統一設備建檔方式。',
    'module.desc.devices': '記錄納管設備的位置、編號、狀態及基本資訊。',
    'module.desc.assetRegulations': '集中保存資產管理制度文件、說明與分類標籤。',
    'module.desc.maintenanceRegulations': '登記社區住戶報修、派工跟進、期限控管與結案驗收。',
    'module.desc.contractorRegulations': '保存協約廠商的合約、規範及相關文件。',
    'module.desc.crmp': '保存危機處理及緊急應變計畫，供事件發生時快速查閱。',
    'module.desc.ltmp': '管理長期修繕與更新計畫、附件及分類資料。',
    'module.desc.rental_equipment': '管理可供租賃設備的庫存、位置、數量與費用資訊。',
    'module.desc.equipment_rentals': '登記設備租賃、歸還期限、使用狀態與費用。',
    'module.desc.space_rentals': '登記空間租賃、使用期限、歸還狀態與費用。',
    'module.desc.performance_evaluations': '保存管理績效評估資料、發布資訊與附件。',
    'module.desc.quality_management': '管理品質制度文件、發布資訊與分類標籤。',
    'module.desc.management_zones': '管理各分區資料、發布資訊與相關附件。',
    'module.desc.personnel_licenses': '管理人員證照、有效期限、適用範圍與附件。',
    'module.desc.personnel_regulations': '管理人事制度資料、發布資訊與相關附件。',
    'module.desc.duty_regulations': '管理勤務制度資料、發布資訊與相關附件。',
    'module.desc.work_records': '記錄工作時間、主題、內容、填報人員與相關附件。',
    'field.roleName': '角色名稱',
    'field.roleTemplate': '角色範本',
    'field.rolePermissions': '模組權限',
    'field.advancedPermissions': '進階權限',
    'field.accountName': '顯示名稱',
    'field.account': '登入帳號',
    'field.password': '密碼',
    'field.roles': '角色',
    'field.enable': '啟用',
    'field.floorName': '樓層名稱',
    'field.floorCode': '樓層簡碼',
    'field.floorDesc': '樓層說明',
    'field.spaceTypeName': '空間類型名稱',
    'field.spaceTypeCode': '空間類型簡碼',
    'field.spaceName': '空間名稱',
    'field.spaceType': '空間類型',
    'field.floor': '所在樓層',
    'field.shortCode': '簡碼',
    'field.spaceDesc': '空間說明',
    'field.rent': '開放租賃',
    'field.rentPrice': '租賃費用說明',
    'field.spaceCode': '空間代碼',
    'field.categoryName': '系統分類名稱',
    'field.categoryCode': '系統分類簡碼',
    'field.deviceTypeName': '設備類型名稱',
    'field.deviceTypeCode': '設備類型簡碼',
    'field.deviceName': '設備名稱',
    'field.deviceSpace': '所屬空間',
    'field.systemCategory': '系統分類',
    'field.deviceType': '設備類型',
    'field.serialNumber': '設備流水號',
    'field.deviceStatus': '設備狀態',
    'field.floorId': '樓層 ID',
    'field.spaceId': '空間 ID',
    'field.typeId': '類型 ID',
    'field.deviceShortCode': '設備簡碼',
    'field.deviceCode': '設備代碼',
    'field.status': '狀態',
    'field.title': '標題',
    'field.publishTime': '發布時間',
    'field.publisher': '發布人',
    'field.uploadTime': '發布時間',
    'field.user': '發布人',
    'field.filePath': '檔案',
    'field.fileName': '檔名',
    'field.relatedFile': '相關檔案',
    'field.addTag': '新增標籤',
    'field.permissionStrings': '權限字串',
    'field.createdAt': '建立時間',
    'field.updatedAt': '更新時間',
    'field.importFile': 'Excel 檔案',
    'field.repairNo': '報修編號',
    'field.requestDate': '報修日期',
    'field.residentName': '姓名',
    'field.contactPhone': '聯絡電話',
    'field.address': '地址',
    'field.availableTime': '可配合時段',
    'field.faultLocation': '故障位置',
    'field.occurredAt': '發生時間',
    'field.urgency': '緊急程度',
    'field.repairCategory': '維修分類',
    'field.acceptedBy': '受理人',
    'field.acceptedDate': '受理日期',
    'field.assignee': '負責人',
    'field.contractor': '協力廠商',
    'field.scheduledAt': '預約處理時間',
    'field.dueAt': '預計完成期限',
    'field.completionTime': '完成時間',
    'field.completionNotes': '處理結果',
    'field.repairCost': '費用',
    'field.verificationResult': '驗收結果',
    'field.repairAttachment': '照片/附件',
    'role.template.admin': '系統管理員',
    'role.template.manager': '物業主管',
    'role.template.operator': '資產維運人員',
    'role.template.publisher': '文件發布人員',
    'role.template.viewer': '唯讀訪客',
    'role.template.custom': '自訂',
    'permission.view': '查看',
    'permission.create': '新增',
    'permission.update': '編輯',
    'permission.delete': '刪除',
    'permission.download': '下載',
    'permission.tags': '標籤管理',
    'permission.group.access': '權限與帳號',
    'permission.group.assetBase': '資產基礎資料',
    'permission.group.device': '設備管理',
    'permission.group.assetDocs': '資產制度文件',
    'permission.group.maintenanceDocs': '維運文件',
    'permission.group.records': '租賃/績效/組織記錄',
    'hint.advancedPermissions': '給工程或高級管理員使用；用逗號分隔原始 API permission string。',
    'hint.passwordEdit': '留空則不變',
    'hint.importCsv': '請使用 Excel 範本匯入。系統會依 ID 或唯一代碼更新既有資料，沒有匹配資料時新增。',
    'hint.importDocuments': '文件頁面的 Excel 只更新既有文件的標題、說明與標籤；新增附件請使用「新增文件」。',
    'hint.importRepair': 'Excel 支援依 ID 或報修編號更新；沒有匹配資料時新增。附件或照片請用「新增報修」或「跟進」上傳。',
    'import.resultTitle': '匯入結果',
    'import.finished': '匯入完成：新增 {created} 筆，更新 {updated} 筆，略過 {skipped} 筆，錯誤 {errors} 筆。',
    'import.errorLine': '第 {row} 列：{message}',
    'import.needFile': '請選擇 Excel 檔案',
    'import.emptyFile': 'Excel 沒有可匯入資料',
    'import.emptyRow': '空白列',
    'import.documentNeedId': '文件清單匯入只支援用 ID 更新既有文件',
    'import.documentCreateBlocked': '文件新增請使用「新增文件」上傳附件',
    'import.accountNeedPassword': '新增帳號時密碼必填',
    'import.accountNeedRole': '新增帳號時至少要有一個角色',
    'import.policyNeedPermission': '新增角色時權限字串必填',
    'import.repairNeedContact': '新增報修時請填寫姓名或聯絡電話',
    'repair.empty': '目前沒有報修工單',
    'repair.metric.open': '處理中',
    'repair.metric.urgent': '緊急/迫切',
    'repair.metric.overdue': '逾期未結',
    'repair.metric.doneMonth': '本月完成',
    'repair.section.request': '報修資料',
    'repair.section.dispatch': '受理與派工',
    'repair.section.result': '處理與驗收',
    'repair.overdue': '逾期',
    'repair.status.new': '新報修',
    'repair.status.accepted': '已受理',
    'repair.status.assigned': '已派工',
    'repair.status.scheduled': '已預約',
    'repair.status.in_progress': '處理中',
    'repair.status.waiting_parts': '待料/待廠商',
    'repair.status.completed': '已完成',
    'repair.status.verified': '已驗收',
    'repair.status.closed': '已結案',
    'repair.status.canceled': '已取消',
    'repair.urgency.general': '一般（例行維修）',
    'repair.urgency.urgent': '緊急（24小時內處理）',
    'repair.urgency.immediate': '迫切（立即處理）',
    'repair.category.plumbing': '給排水',
    'repair.category.electrical': '電氣',
    'repair.category.elevator': '電梯',
    'repair.category.fire': '消防',
    'repair.category.aircon': '空調/通風',
    'repair.category.security': '門禁/安防',
    'repair.category.public_area': '公共區域',
    'repair.category.unit': '住戶室內',
    'repair.category.other': '其他',
    'repair.sort.label': '排序',
    'repair.sort.smart': '智能優先',
    'repair.sort.due': '到期最近',
    'repair.sort.urgency': '緊急程度',
    'repair.sort.newest': '最新建立',
    'repair.sort.status': '狀態流程',
    'preview.loading': '預覽載入中...',
    'preview.unsupportedTitle': '此格式無法線上預覽',
    'preview.unsupportedDesc': '請下載文件後使用本機軟體查看。',
    'preview.loadFailed': '文件載入失敗',
    'preview.textTruncated': '文件內容較大，僅顯示前段內容。',
    'lang.label': '語言',
    'lang.zh-TW': '繁體中文',
    'lang.zh-CN': '简体中文',
    'lang.en': 'English',
    yes: '是',
    no: '否',
  },
  en: {
    'app.name': 'Property Asset and Maintenance Management System',
    'app.subtitle': 'Property assets and maintenance operations',
    'login.subtitle': 'Sign in to manage assets, organization, performance, and maintenance work.',
    'login.account': 'Account',
    'login.password': 'Password',
    'login.remember': 'Remember me',
    'login.forgot': 'Forgot password?',
    'login.submit': 'Sign in',
    'nav.dashboard': 'Overview',
    'nav.access': 'Access & Accounts',
    'nav.asset': 'Asset Management',
    'nav.performance': 'Performance',
    'nav.organization': 'Organization',
    'nav.maintenance': 'Maintenance',
    'user.fallback': 'User',
    'action.logout': 'Sign out',
    'action.create': 'New',
    'action.createRole': 'New Role',
    'action.createAccount': 'New Account',
    'action.createFile': 'New File',
    'action.createRecord': 'New Record',
    'action.createRepair': 'New Request',
    'action.followRepair': 'Follow Up',
    'action.manageTags': 'Manage Tags',
    'action.edit': 'Edit',
    'action.delete': 'Delete',
    'action.download': 'Download',
    'action.preview': 'Preview',
    'action.downloadTemplate': 'Download Template',
    'action.importCsv': 'Import Excel',
    'action.exportCsv': 'Export Excel',
    'action.startImport': 'Start Import',
    'action.clearSearch': 'Clear',
    'action.save': 'Save',
    'action.cancel': 'Cancel',
    'action.close': 'Close',
    'action.copy': 'Copy',
    'action.applyTemplate': 'Apply Template',
    'action.expandAdvanced': 'Show Advanced Permissions',
    'action.hideAdvanced': 'Hide Advanced Permissions',
    'common.id': 'ID',
    'common.actions': 'Actions',
    'common.description': 'Description',
    'common.file': 'File',
    'common.tag': 'Tag',
    'common.noTag': 'No tag',
    'common.emptyData': 'No data yet',
    'common.emptyFile': 'No files yet',
    'common.emptyRecord': 'No records yet',
    'common.confirmDelete': 'Delete this item?',
    'common.search': 'Search',
    'common.searchPlaceholder': 'Search the current list',
    'common.noResults': 'No matching data',
    'common.filteredCount': 'Showing {filtered} / {total}',
    'table.filterColumn': 'Filter this column',
    'table.filterPlaceholder': 'Enter a column keyword',
    'table.applyFilter': 'Apply',
    'table.clearFilter': 'Clear',
    'table.sortAscending': 'Sort ascending',
    'table.sortDescending': 'Sort descending',
    'table.clearSort': 'Clear sorting',
    'pagination.summary': 'Showing {start}-{end} of {total}',
    'pagination.perPage': 'Rows per page',
    'pagination.first': 'First',
    'pagination.previous': 'Previous',
    'pagination.next': 'Next',
    'pagination.last': 'Last',
    'pagination.page': 'Page {page}',
    'common.saved': 'Saved',
    'common.deleted': 'Deleted',
    'common.tagCreated': 'Tag created',
    'common.needRole': 'Select at least one role',
    'common.needPermission': 'Select at least one permission',
    'dashboard.title': 'Overview',
    'dashboard.desc': 'See today\'s operational priorities and act on repairs, equipment, and management records.',
    'dashboard.greeting.morning': 'Good morning, {name}',
    'dashboard.greeting.afternoon': 'Good afternoon, {name}',
    'dashboard.greeting.evening': 'Good evening, {name}',
    'dashboard.summary.attention': '{count} items need your attention today.',
    'dashboard.summary.clear': 'Operations look healthy. There are no outstanding alerts.',
    'dashboard.quick.repair': 'New Repair',
    'dashboard.quick.work': 'Add Work Record',
    'dashboard.quick.document': 'Upload Asset Policy',
    'dashboard.quick.devices': 'View Devices',
    'dashboard.metric.pendingRepairs': 'Pending Repairs',
    'dashboard.metric.pendingRepairsHint': 'Not yet completed or closed',
    'dashboard.metric.overdueItems': 'Overdue Items',
    'dashboard.metric.overdueItemsHint': 'Repairs, licenses, and rentals',
    'dashboard.metric.abnormalDevices': 'Abnormal Devices',
    'dashboard.metric.abnormalDevicesHint': 'Equipment status needs review',
    'dashboard.metric.newDocuments': 'Files Added This Month',
    'dashboard.metric.newDocumentsHint': 'Management files uploaded this month',
    'dashboard.section.attention': 'Today\'s Focus',
    'dashboard.section.attentionHint': 'Ordered by urgency and due date',
    'dashboard.section.repairStatus': 'Repair Progress',
    'dashboard.section.repairStatusHint': 'Current work order distribution',
    'dashboard.section.recent': 'Recent Activity',
    'dashboard.section.recentHint': 'Latest business updates across the system',
    'dashboard.attention.repair_overdue': 'Repair overdue',
    'dashboard.attention.repair_urgent': 'Urgent repair',
    'dashboard.attention.license_expired': 'License expired',
    'dashboard.attention.license_expiring': 'License expiring soon',
    'dashboard.attention.equipment_rental_overdue': 'Equipment return overdue',
    'dashboard.attention.space_rental_overdue': 'Space use overdue',
    'dashboard.status.new': 'New / Accepted',
    'dashboard.status.assigned': 'Assigned / Scheduled',
    'dashboard.status.in_progress': 'In Progress',
    'dashboard.status.waiting_parts': 'Waiting for Parts / Vendor',
    'dashboard.status.completed': 'Completed',
    'dashboard.activity.document': 'Document',
    'dashboard.activity.repair': 'Repair',
    'dashboard.activity.performance': 'Performance',
    'dashboard.activity.work_record': 'Work Record',
    'dashboard.activity.meta': '{user} · {time}',
    'dashboard.empty.attention': 'Nothing needs attention right now',
    'dashboard.empty.attentionHint': 'Repairs, licenses, and rentals needing action will appear here.',
    'dashboard.empty.repairStatus': 'No repair data yet',
    'dashboard.empty.recent': 'No recent activity yet',
    'dashboard.loading': 'Preparing operational data...',
    'dashboard.unavailable': 'The overview is temporarily unavailable',
    'dashboard.view': 'View',
    'module.list': 'Data List',
    'module.fileList': 'File List',
    'module.recordList': 'Record List',
    'module.policies': 'Role Management',
    'module.accounts': 'Account Management',
    'module.auditLogs': 'Activity Log',
    'module.deviceIntegration': 'API Integration',
    'module.floors': 'Floor Management',
    'module.spaceTypes': 'Space Type Management',
    'module.spaces': 'Space Management',
    'module.systemCategories': 'System Categories',
    'module.deviceTypes': 'Device Types',
    'module.devices': 'Managed Devices',
    'module.desc.deviceIntegration': 'Manage the monitoring API key, source restrictions, and third-party integration specification.',
    'permission.group.integration': 'API Integration',
    'device.monitoringEnabled': 'Enable external monitoring',
    'device.heartbeatTimeout': 'Heartbeat timeout (minutes)',
    'device.healthStatus': 'Device health',
    'device.monitoringStatus': 'Monitoring',
    'device.lastReport': 'Last report',
    'device.statusSource': 'Status source',
    'device.alarmDetail': 'Alarm details',
    'device.pendingFirstReport': 'Awaiting first report',
    'device.monitoring.on': 'Enabled',
    'device.monitoring.off': 'Disabled',
    'device.status.normal': 'Normal',
    'device.status.warning': 'Warning',
    'device.status.fault': 'Fault',
    'device.status.offline': 'Offline',
    'device.status.maintenance': 'Maintenance',
    'device.source.api': 'Device Monitoring API',
    'device.source.manual': 'Manual',
    'device.healthFilter': 'Device condition',
    'device.filter.all': 'All devices',
    'device.filter.alert': 'Needs attention',
    'device.filter.normal': 'Normal',
    'device.filter.stale': 'Disconnected',
    'device.filter.pending': 'Awaiting first report',
    'device.filter.unmonitored': 'Monitoring disabled',
    'device.health.normal': 'Connected',
    'device.health.warning': 'Warning',
    'device.health.fault': 'Fault',
    'device.health.offline': 'Offline',
    'device.health.maintenance': 'Maintenance',
    'device.health.stale': 'Disconnected',
    'device.health.pending': 'Awaiting report',
    'device.health.unmonitored': 'Monitoring disabled',
    'device.history': 'Status History',
    'device.historyLoading': 'Loading status history...',
    'device.historyEmpty': 'No status changes have been recorded.',
    'device.observedAt': 'Observed at',
    'integration.downloadSpec': 'Download OpenAPI',
    'integration.keyOnceTitle': 'A new API key was created',
    'integration.keyOnceHint': 'This key is shown only once. Deliver and store it securely now.',
    'integration.keySettings': 'Shared API Key',
    'integration.status': 'Status',
    'integration.configured': 'Configured',
    'integration.notConfigured': 'Not configured',
    'integration.keyPrefix': 'Key identifier',
    'integration.createdAt': 'Created at',
    'integration.lastUsed': 'Last used',
    'integration.lastIp': 'Last source IP',
    'integration.never': 'No record',
    'integration.rotateKey': 'Rotate key',
    'integration.createKey': 'Create key',
    'integration.allowlist': 'IP Allowlist',
    'integration.allowlistHint': 'Enter one IP or CIDR per line. Leave blank to allow all sources.',
    'integration.endpoints': 'Integration Endpoints',
    'integration.authHint': 'Send Authorization: Bearer <API_KEY>. Serial-number matching is case-insensitive.',
    'integration.endpoint.list': 'List devices enabled for monitoring',
    'integration.endpoint.single': 'Report one device status and heartbeat',
    'integration.endpoint.batch': 'Report up to 500 devices per batch',
    'integration.rotateConfirm': 'The old key will stop working immediately. Continue?',
    'integration.keyCreated': 'A new API key was created',
    'integration.keyCopied': 'API key copied',
    'dashboard.attention.device_stale': 'Device connection issue',
    'dashboard.attention.device_alert': 'Device status alert',
    'dashboard.activity.device_status': 'Device Status',
    'audit.action.rotate_api_key': 'Rotated API Key',
    'audit.action.update_api_allowlist': 'Updated IP Allowlist',
    'audit.action.configure_monitoring': 'Changed Device Monitoring',
    'audit.action.device_status_update': 'Device Status Changed',
    'dashboard.section.deviceHealth': 'Device Health Overview',
    'dashboard.section.deviceHealthHint': 'Combines manually maintained state, device reports, and heartbeat connectivity.',
    'module.assetRegulations': 'Asset Regulations',
    'module.maintenanceRegulations': 'Repair Requests',
    'module.contractorRegulations': 'Contractor Regulations',
    'module.crmp': 'Crisis and Risk Plans',
    'module.ltmp': 'Long-Term Maintenance Plans',
    'module.repairList': 'Repair Work Orders',
    'module.desc.policies': 'Manage role templates and the actions each role can perform.',
    'module.desc.accounts': 'Create or disable accounts and assign roles to users.',
    'module.desc.auditLogs': 'Review account sign-ins, data changes, file access, and other traceable system activity.',
    'audit.list': 'Activity Log',
    'audit.time': 'Time',
    'audit.actor': 'User',
    'audit.action': 'Action',
    'audit.module': 'Area',
    'audit.target': 'Target',
    'audit.ip': 'Source IP',
    'audit.action.login': 'Signed In',
    'audit.action.logout': 'Signed Out',
    'audit.action.login_failed': 'Sign-in Failed',
    'audit.action.create': 'Created Data',
    'audit.action.update': 'Edited Data',
    'audit.action.delete': 'Deleted Data',
    'audit.action.add_permission': 'Added Permission',
    'audit.action.remove_permission': 'Removed Permission',
    'audit.action.assign_role': 'Assigned Role',
    'audit.action.remove_role': 'Removed Role',
    'audit.action.create_tag': 'Created Tag',
    'audit.action.update_tag': 'Edited Tag',
    'audit.action.delete_tag': 'Deleted Tag',
    'audit.action.preview': 'Previewed File',
    'audit.action.download': 'Downloaded File',
    'audit.action.export': 'Exported Excel',
    'audit.action.import': 'Read Import Excel',
    'audit.action.import_validate': 'Validated Import Excel',
    'audit.module.authentication': 'Sign-in & Authentication',
    'audit.module.excel': 'Excel Import / Export',
    'module.desc.floors': 'Manage floor names, codes, and notes used by space records.',
    'module.desc.spaceTypes': 'Define usage types for classifying and creating spaces.',
    'module.desc.spaces': 'Manage community spaces, floors, usage types, and rental information.',
    'module.desc.systemCategories': 'Classify the systems that equipment belongs to for easier maintenance tracking.',
    'module.desc.deviceTypes': 'Manage equipment types and codes for consistent asset records.',
    'module.desc.devices': 'Track managed equipment locations, identifiers, status, and basic information.',
    'module.desc.assetRegulations': 'Store asset management policies, descriptions, and category tags.',
    'module.desc.maintenanceRegulations': 'Log resident repair requests, dispatch work, track deadlines, and close after verification.',
    'module.desc.contractorRegulations': 'Store contractor agreements, standards, and related files.',
    'module.desc.crmp': 'Store crisis and emergency response plans for quick access during incidents.',
    'module.desc.ltmp': 'Manage long-term repair and renewal plans, attachments, and categories.',
    'module.desc.rental_equipment': 'Manage rentable equipment inventory, locations, quantities, and fees.',
    'module.desc.equipment_rentals': 'Track equipment rentals, return deadlines, condition, and fees.',
    'module.desc.space_rentals': 'Track space rentals, usage deadlines, return status, and fees.',
    'module.desc.performance_evaluations': 'Store management performance evaluations, publishing details, and attachments.',
    'module.desc.quality_management': 'Manage quality policy documents, publishing details, and category tags.',
    'module.desc.management_zones': 'Manage zone information, publishing details, and related attachments.',
    'module.desc.personnel_licenses': 'Manage personnel licenses, validity dates, scope, and attachments.',
    'module.desc.personnel_regulations': 'Manage personnel policies, publishing details, and related attachments.',
    'module.desc.duty_regulations': 'Manage duty policies, publishing details, and related attachments.',
    'module.desc.work_records': 'Record work times, subjects, details, staff, and related attachments.',
    'field.roleName': 'Role Name',
    'field.roleTemplate': 'Role Template',
    'field.rolePermissions': 'Module Permissions',
    'field.advancedPermissions': 'Advanced Permissions',
    'field.accountName': 'Display Name',
    'field.account': 'Login Account',
    'field.password': 'Password',
    'field.roles': 'Roles',
    'field.enable': 'Enabled',
    'field.floorName': 'Floor Name',
    'field.floorCode': 'Floor Code',
    'field.floorDesc': 'Floor Description',
    'field.spaceTypeName': 'Space Type Name',
    'field.spaceTypeCode': 'Space Type Code',
    'field.spaceName': 'Space Name',
    'field.spaceType': 'Space Type',
    'field.floor': 'Floor',
    'field.shortCode': 'Code',
    'field.spaceDesc': 'Space Description',
    'field.rent': 'Rentable',
    'field.rentPrice': 'Rental Price Description',
    'field.spaceCode': 'Space Code',
    'field.categoryName': 'System Category Name',
    'field.categoryCode': 'System Category Code',
    'field.deviceTypeName': 'Device Type Name',
    'field.deviceTypeCode': 'Device Type Code',
    'field.deviceName': 'Device Name',
    'field.deviceSpace': 'Space',
    'field.systemCategory': 'System Category',
    'field.deviceType': 'Device Type',
    'field.serialNumber': 'Serial Number',
    'field.deviceStatus': 'Device Status',
    'field.floorId': 'Floor ID',
    'field.spaceId': 'Space ID',
    'field.typeId': 'Type ID',
    'field.deviceShortCode': 'Device Short Code',
    'field.deviceCode': 'Device Code',
    'field.status': 'Status',
    'field.title': 'Title',
    'field.publishTime': 'Publish Time',
    'field.publisher': 'Publisher',
    'field.uploadTime': 'Publish Time',
    'field.user': 'Publisher',
    'field.filePath': 'File',
    'field.fileName': 'File Name',
    'field.relatedFile': 'Related File',
    'field.addTag': 'Add Tag',
    'field.permissionStrings': 'Permission Strings',
    'field.createdAt': 'Created At',
    'field.updatedAt': 'Updated At',
    'field.importFile': 'Excel File',
    'field.repairNo': 'Request No.',
    'field.requestDate': 'Request Date',
    'field.residentName': 'Name',
    'field.contactPhone': 'Contact Phone',
    'field.address': 'Address',
    'field.availableTime': 'Available Time',
    'field.faultLocation': 'Fault Location',
    'field.occurredAt': 'Occurred At',
    'field.urgency': 'Urgency',
    'field.repairCategory': 'Repair Category',
    'field.acceptedBy': 'Accepted By',
    'field.acceptedDate': 'Accepted Date',
    'field.assignee': 'Assignee',
    'field.contractor': 'Contractor',
    'field.scheduledAt': 'Scheduled Time',
    'field.dueAt': 'Target Due',
    'field.completionTime': 'Completion Time',
    'field.completionNotes': 'Completion Notes',
    'field.repairCost': 'Cost',
    'field.verificationResult': 'Verification Result',
    'field.repairAttachment': 'Photo / Attachment',
    'role.template.admin': 'System Administrator',
    'role.template.manager': 'Property Manager',
    'role.template.operator': 'Asset Maintenance Staff',
    'role.template.publisher': 'Document Publisher',
    'role.template.viewer': 'Read-only Guest',
    'role.template.custom': 'Custom',
    'permission.view': 'View',
    'permission.create': 'Create',
    'permission.update': 'Edit',
    'permission.delete': 'Delete',
    'permission.download': 'Download',
    'permission.tags': 'Tags',
    'permission.group.access': 'Access & Accounts',
    'permission.group.assetBase': 'Asset Master Data',
    'permission.group.device': 'Device Management',
    'permission.group.assetDocs': 'Asset Documents',
    'permission.group.maintenanceDocs': 'Maintenance Documents',
    'permission.group.records': 'Rental / Performance / Organization Records',
    'hint.advancedPermissions': 'For engineers or advanced administrators. Use comma-separated raw API permission strings.',
    'hint.passwordEdit': 'Leave blank to keep unchanged',
    'hint.importCsv': 'Use the Excel template for import. Existing data is updated by ID or unique code; unmatched rows are created.',
    'hint.importDocuments': 'Document Excel import only updates titles, descriptions, and tags for existing files. Use New File to upload attachments.',
    'hint.importRepair': 'Excel import updates by ID or request number. Unmatched rows are created. Upload photos or attachments through New Request or Follow Up.',
    'import.resultTitle': 'Import Result',
    'import.finished': 'Import complete: {created} created, {updated} updated, {skipped} skipped, {errors} errors.',
    'import.errorLine': 'Row {row}: {message}',
    'import.needFile': 'Choose an Excel file',
    'import.emptyFile': 'The Excel file has no importable rows',
    'import.emptyRow': 'Blank row',
    'import.documentNeedId': 'Document imports only update existing files by ID',
    'import.documentCreateBlocked': 'Use New File to upload attachments',
    'import.accountNeedPassword': 'Password is required for new accounts',
    'import.accountNeedRole': 'Select at least one role for new accounts',
    'import.policyNeedPermission': 'Permission strings are required for new roles',
    'import.repairNeedContact': 'Enter a name or contact phone for new repair requests',
    'repair.empty': 'No repair requests yet',
    'repair.metric.open': 'Open',
    'repair.metric.urgent': 'Urgent',
    'repair.metric.overdue': 'Overdue',
    'repair.metric.doneMonth': 'Completed This Month',
    'repair.section.request': 'Request Details',
    'repair.section.dispatch': 'Intake and Dispatch',
    'repair.section.result': 'Resolution and Verification',
    'repair.overdue': 'Overdue',
    'repair.status.new': 'New',
    'repair.status.accepted': 'Accepted',
    'repair.status.assigned': 'Assigned',
    'repair.status.scheduled': 'Scheduled',
    'repair.status.in_progress': 'In Progress',
    'repair.status.waiting_parts': 'Waiting for Parts/Vendor',
    'repair.status.completed': 'Completed',
    'repair.status.verified': 'Verified',
    'repair.status.closed': 'Closed',
    'repair.status.canceled': 'Canceled',
    'repair.urgency.general': 'Normal',
    'repair.urgency.urgent': 'Urgent (within 24 hours)',
    'repair.urgency.immediate': 'Immediate',
    'repair.category.plumbing': 'Plumbing',
    'repair.category.electrical': 'Electrical',
    'repair.category.elevator': 'Elevator',
    'repair.category.fire': 'Fire Safety',
    'repair.category.aircon': 'HVAC',
    'repair.category.security': 'Access / Security',
    'repair.category.public_area': 'Public Area',
    'repair.category.unit': 'Resident Unit',
    'repair.category.other': 'Other',
    'repair.sort.label': 'Sort',
    'repair.sort.smart': 'Smart Priority',
    'repair.sort.due': 'Due Soon',
    'repair.sort.urgency': 'Urgency',
    'repair.sort.newest': 'Newest',
    'repair.sort.status': 'Status Flow',
    'preview.loading': 'Loading preview...',
    'preview.unsupportedTitle': 'This format cannot be previewed online',
    'preview.unsupportedDesc': 'Download the file and open it with a local application.',
    'preview.loadFailed': 'File preview failed',
    'preview.textTruncated': 'This file is large, so only the first portion is shown.',
    'lang.label': 'Language',
    'lang.zh-TW': '繁體中文',
    'lang.zh-CN': '简体中文',
    'lang.en': 'English',
    yes: 'Yes',
    no: 'No',
  },
};

const rawTranslations = {
  'zh-TW': {
    资产管理: '資產管理',
    绩效管理: '績效管理',
    组织管理: '組織管理',
    维运管理: '維運管理',
    租赁设备清单: '租賃設備清單',
    设备租赁记录: '設備租賃記錄',
    空间租赁记录: '空間租賃記錄',
    管理绩效评估清单: '管理績效評估清單',
    质量管理制度清单: '品質管理制度清單',
    管理分区清单: '管理分區清單',
    人员专业证照清单: '人員專業證照清單',
    人事管理分区清单: '人事管理分區清單',
    勤务管理分区清单: '勤務管理分區清單',
    工作记录: '工作記錄',
    蕴含空间: '蘊含空間',
    即时位置: '即時位置',
    设备名称: '設備名稱',
    设备总数量: '設備總數量',
    在库数量: '在庫數量',
    设备分类编号: '設備分類編號',
    租赁费用说明: '租賃費用說明',
    申请时间: '申請時間',
    租赁时间: '租賃時間',
    归还期限: '歸還期限',
    设备编号: '設備編號',
    数量: '數量',
    申请人: '申請人',
    原暗示空间: '原暗示空間',
    原提示位置: '原提示位置',
    归还时间: '歸還時間',
    归还状态: '歸還狀態',
    房屋状态外观: '房屋狀態外觀',
    归还状态外观: '歸還狀態外觀',
    租赁费用: '租賃費用',
    使用期限: '使用期限',
    空间名称: '空間名稱',
    空间编号: '空間編號',
    空间楼层: '空間樓層',
    主席标题: '主旨標題',
    发布时间: '發布時間',
    发布人: '發布人',
    部门分类标签: '部門分類標籤',
    管理制度标题: '管理制度標題',
    管理制度分类标签: '管理制度分類標籤',
    证照分类标签: '證照分類標籤',
    证件照持有人姓名: '證照持有人姓名',
    证件照持有人商品名称: '證照持有人品項名稱',
    证件照内容相关说明: '證照內容相關說明',
    证件照有效期限: '證照有效期限',
    证件照适用范围说明: '證照適用範圍說明',
    记录时间: '記錄時間',
    工作主题: '工作主題',
    工作内容说明: '工作內容說明',
    栏人: '填寫人',
    工作类型标签: '工作類型標籤',
    工作单位标签: '工作單位標籤',
  },
  en: {
    资产管理: 'Asset Management',
    绩效管理: 'Performance',
    组织管理: 'Organization',
    维运管理: 'Maintenance',
    租赁设备清单: 'Rental Equipment List',
    设备租赁记录: 'Equipment Rental Records',
    空间租赁记录: 'Space Rental Records',
    管理绩效评估清单: 'Management Performance Evaluations',
    质量管理制度清单: 'Quality Management Policies',
    管理分区清单: 'Management Zones',
    人员专业证照清单: 'Personnel Licenses',
    人事管理分区清单: 'Personnel Management Zones',
    勤务管理分区清单: 'Duty Management Zones',
    工作记录: 'Work Records',
    蕴含空间: 'Containing Space',
    即时位置: 'Current Location',
    设备名称: 'Device Name',
    设备总数量: 'Total Quantity',
    在库数量: 'In Stock',
    设备分类编号: 'Category Code',
    租赁费用说明: 'Rental Price Description',
    申请时间: 'Application Time',
    租赁时间: 'Rental Time',
    归还期限: 'Return Due',
    设备编号: 'Device Code',
    数量: 'Quantity',
    申请人: 'Applicant',
    原暗示空间: 'Original Space',
    原提示位置: 'Original Location',
    归还时间: 'Return Time',
    归还状态: 'Return Status',
    房屋状态外观: 'Checkout Condition',
    归还状态外观: 'Return Condition',
    租赁费用: 'Rental Fee',
    使用期限: 'Usage Due',
    空间名称: 'Space Name',
    空间编号: 'Space Code',
    空间楼层: 'Space Floor',
    主席标题: 'Subject Title',
    发布时间: 'Publish Time',
    发布人: 'Publisher',
    部门分类标签: 'Department Tag',
    管理制度标题: 'Policy Title',
    管理制度分类标签: 'Policy Category Tag',
    证照分类标签: 'License Category Tag',
    证件照持有人姓名: 'License Holder',
    证件照持有人商品名称: 'License Item Name',
    证件照内容相关说明: 'License Description',
    证件照有效期限: 'Valid Until',
    证件照适用范围说明: 'Scope',
    记录时间: 'Record Time',
    工作主题: 'Work Subject',
    工作内容说明: 'Work Description',
    栏人: 'Recorder',
    工作类型标签: 'Work Type Tag',
    工作单位标签: 'Work Unit Tag',
  },
};

function t(key) {
  return i18n[state.currentLang]?.[key] || i18n['zh-CN'][key] || key;
}

function trRaw(value) {
  return rawTranslations[state.currentLang]?.[value] || value;
}

function formatText(key, values = {}) {
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), t(key));
}

function titleKey(key) {
  return `module.${key}`;
}

function moduleDescriptionKey(key) {
  return `module.desc.${key}`;
}

const app = document.getElementById('app');

const GROUP_KEYS = {
  access: 'nav.access',
  asset: 'nav.asset',
  performance: 'nav.performance',
  organization: 'nav.organization',
  maintenance: 'nav.maintenance',
};

const GROUP_ORDER = Object.keys(GROUP_KEYS);
const AUDIT_PAGE_KEY = 'auditLogs';
const INTEGRATION_PAGE_KEY = 'deviceIntegration';
const listRequestControllers = {};
const listSearchTimers = {};

const cgiModules = {
  policies: {
    titleKey: 'module.policies',
    service: 'PolicyManageService',
    listKey: 'policy_list',
    group: 'access',
    custom: 'policy',
  },
  accounts: {
    titleKey: 'module.accounts',
    service: 'AccountManageService',
    listKey: 'account_list',
    group: 'access',
    deps: ['policies'],
    fields: [
      { name: 'name', labelKey: 'field.accountName' },
      { name: 'account', labelKey: 'field.account' },
      { name: 'password', labelKey: 'field.password', type: 'password' },
      { name: 'policies', labelKey: 'field.roles', type: 'multiselect', options: () => optionList('policies', 'policy_list') },
      { name: 'description', labelKey: 'common.description', type: 'textarea' },
      { name: 'enable', labelKey: 'field.enable', type: 'checkbox' },
    ],
    columns: [
      { name: 'id', labelKey: 'common.id' },
      { name: 'name', labelKey: 'field.accountName' },
      { name: 'account', labelKey: 'field.account' },
      { name: 'policies', labelKey: 'field.roles', render: roleNames },
      { name: 'description', labelKey: 'common.description' },
      { name: 'enable', labelKey: 'field.enable' },
    ],
    custom: 'account',
  },
  floors: {
    titleKey: 'module.floors',
    service: 'FloorManageService',
    listKey: 'floor_list',
    group: 'asset',
    fields: [
      { name: 'name', labelKey: 'field.floorName' },
      { name: 'short_code', labelKey: 'field.floorCode' },
      { name: 'description', labelKey: 'field.floorDesc', type: 'textarea' },
    ],
  },
  spaceTypes: {
    titleKey: 'module.spaceTypes',
    service: 'SpaceTypeManageService',
    listKey: 'space_type_list',
    group: 'asset',
    fields: [
      { name: 'name', labelKey: 'field.spaceTypeName' },
      { name: 'short_code', labelKey: 'field.spaceTypeCode' },
    ],
  },
  spaces: {
    titleKey: 'module.spaces',
    service: 'SpaceManageService',
    listKey: 'space_list',
    group: 'asset',
    deps: ['floors', 'spaceTypes'],
    fields: [
      { name: 'name', labelKey: 'field.spaceName' },
      { name: 'type', labelKey: 'field.spaceType', type: 'select', options: () => optionList('spaceTypes', 'space_type_list') },
      { name: 'floor_id', labelKey: 'field.floor', type: 'select', options: () => optionList('floors', 'floor_list') },
      { name: 'short_code', labelKey: 'field.shortCode' },
      { name: 'description', labelKey: 'field.spaceDesc', type: 'textarea' },
      { name: 'rent', labelKey: 'field.rent', type: 'checkbox' },
      { name: 'rent_price_info', labelKey: 'field.rentPrice' },
    ],
    columns: [
      { name: 'id', labelKey: 'common.id' },
      { name: 'name', labelKey: 'field.spaceName' },
      { name: 'type', labelKey: 'field.typeId' },
      { name: 'floor_id', labelKey: 'field.floorId' },
      { name: 'short_code', labelKey: 'field.shortCode' },
      { name: 'rent', labelKey: 'field.rent' },
      { name: 'rent_price_info', labelKey: 'field.rentPrice' },
      { name: 'space_code', labelKey: 'field.spaceCode' },
    ],
  },
  systemCategories: {
    titleKey: 'module.systemCategories',
    service: 'SystemCategoryManageService',
    listKey: 'category_list',
    group: 'asset',
    fields: [
      { name: 'name', labelKey: 'field.categoryName' },
      { name: 'short_code', labelKey: 'field.categoryCode' },
      { name: 'description', labelKey: 'common.description', type: 'textarea' },
    ],
  },
  deviceTypes: {
    titleKey: 'module.deviceTypes',
    service: 'DeviceTypeManageService',
    listKey: 'device_type_list',
    group: 'asset',
    fields: [
      { name: 'name', labelKey: 'field.deviceTypeName' },
      { name: 'short_code', labelKey: 'field.deviceTypeCode' },
      { name: 'description', labelKey: 'common.description', type: 'textarea' },
    ],
  },
  devices: {
    titleKey: 'module.devices',
    service: 'DeviceManageService',
    listKey: 'device_list',
    group: 'asset',
    deps: ['spaces', 'systemCategories', 'deviceTypes'],
    fields: [
      { name: 'name', labelKey: 'field.deviceName' },
      { name: 'space_id', labelKey: 'field.deviceSpace', type: 'select', options: () => optionList('spaces', 'space_list', 'space_code') },
      { name: 'system_category_id', labelKey: 'field.systemCategory', type: 'select', options: () => optionList('systemCategories', 'category_list') },
      { name: 'device_type', labelKey: 'field.deviceType', type: 'select', options: () => optionList('deviceTypes', 'device_type_list') },
      { name: 'serial_number', labelKey: 'field.serialNumber' },
      { name: 'status', labelKey: 'field.deviceStatus', type: 'select', options: () => deviceStatusOptions.map((option) => ({ value: option.value, label: t(option.labelKey) })) },
      { name: 'monitoring_enabled', labelKey: 'device.monitoringEnabled', type: 'checkbox', default: false, permission: 'DeviceManage:ConfigureMonitoring' },
      { name: 'heartbeat_timeout_minutes', labelKey: 'device.heartbeatTimeout', type: 'number', min: 5, max: 1440, default: 15, permission: 'DeviceManage:ConfigureMonitoring' },
      { name: 'description', labelKey: 'common.description', type: 'textarea' },
    ],
    columns: [
      { name: 'id', labelKey: 'common.id' },
      { name: 'floor_id', labelKey: 'field.floorId' },
      { name: 'space_id', labelKey: 'field.spaceId' },
      { name: 'device_name', labelKey: 'field.deviceName' },
      { name: 'serial_number', labelKey: 'field.serialNumber' },
      { name: 'short_code', labelKey: 'field.deviceShortCode' },
      { name: 'device_code', labelKey: 'field.deviceCode' },
      { name: 'effective_status_code', labelKey: 'device.healthStatus', render: (_value, row) => deviceEffectiveStatusLabel(row) },
      { name: 'monitoring_enabled', labelKey: 'device.monitoringStatus', render: (_value, row) => row.monitoring_enabled ? t('device.monitoring.on') : t('device.monitoring.off') },
      { name: 'last_seen_at', labelKey: 'device.lastReport', render: (value, row) => row.pending_first_report ? t('device.pendingFirstReport') : deviceDateTime(value) },
      { name: 'status_source', labelKey: 'device.statusSource', render: (value) => deviceSourceLabel(value) },
      { name: 'status_message', labelKey: 'device.alarmDetail', render: (_value, row) => [row.alarm_code, row.status_message].filter(Boolean).join(' / ') },
    ],
  },
};

const deviceStatusOptions = [
  { value: 'normal', labelKey: 'device.status.normal' },
  { value: 'warning', labelKey: 'device.status.warning' },
  { value: 'fault', labelKey: 'device.status.fault' },
  { value: 'offline', labelKey: 'device.status.offline' },
  { value: 'maintenance', labelKey: 'device.status.maintenance' },
];

const documentModules = {
  assetRegulations: {
    titleKey: 'module.assetRegulations',
    service: 'AssetRegulationManageService',
    listKey: 'regulations_list',
    group: 'asset',
  },
  contractorRegulations: {
    titleKey: 'module.contractorRegulations',
    service: 'ContractorRegulationManageService',
    listKey: 'regulations_list',
    group: 'maintenance',
  },
  crmp: {
    titleKey: 'module.crmp',
    service: 'CRMPManageService',
    listKey: 'plans_list',
    group: 'maintenance',
  },
  ltmp: {
    titleKey: 'module.ltmp',
    service: 'LTMPManageService',
    listKey: 'plans_list',
    group: 'maintenance',
  },
};

const REPAIR_PAGE_KEY = 'maintenanceRegulations';
const REPAIR_RECORD_KEY = 'maintenance_requests';
const REPAIR_SORT_STORAGE_KEY = 'pm_repair_sort_mode';

const repairModule = {
  titleKey: 'module.maintenanceRegulations',
  group: 'maintenance',
  recordKey: REPAIR_RECORD_KEY,
};

const repairStatusOptions = [
  { value: 'new', labelKey: 'repair.status.new' },
  { value: 'accepted', labelKey: 'repair.status.accepted' },
  { value: 'assigned', labelKey: 'repair.status.assigned' },
  { value: 'scheduled', labelKey: 'repair.status.scheduled' },
  { value: 'in_progress', labelKey: 'repair.status.in_progress' },
  { value: 'waiting_parts', labelKey: 'repair.status.waiting_parts' },
  { value: 'completed', labelKey: 'repair.status.completed' },
  { value: 'verified', labelKey: 'repair.status.verified' },
  { value: 'closed', labelKey: 'repair.status.closed' },
  { value: 'canceled', labelKey: 'repair.status.canceled' },
];

const repairUrgencyOptions = [
  { value: 'general', labelKey: 'repair.urgency.general' },
  { value: 'urgent', labelKey: 'repair.urgency.urgent' },
  { value: 'immediate', labelKey: 'repair.urgency.immediate' },
];

const repairCategoryOptions = [
  { value: 'plumbing', labelKey: 'repair.category.plumbing' },
  { value: 'electrical', labelKey: 'repair.category.electrical' },
  { value: 'elevator', labelKey: 'repair.category.elevator' },
  { value: 'fire', labelKey: 'repair.category.fire' },
  { value: 'aircon', labelKey: 'repair.category.aircon' },
  { value: 'security', labelKey: 'repair.category.security' },
  { value: 'public_area', labelKey: 'repair.category.public_area' },
  { value: 'unit', labelKey: 'repair.category.unit' },
  { value: 'other', labelKey: 'repair.category.other' },
];

const repairSortOptions = [
  { value: 'smart', labelKey: 'repair.sort.smart' },
  { value: 'due', labelKey: 'repair.sort.due' },
  { value: 'urgency', labelKey: 'repair.sort.urgency' },
  { value: 'newest', labelKey: 'repair.sort.newest' },
  { value: 'status', labelKey: 'repair.sort.status' },
];

const repairFieldSections = [
  {
    titleKey: 'repair.section.request',
    fields: [
      { name: 'request_no', labelKey: 'field.repairNo', readonly: true },
      { name: 'request_date', labelKey: 'field.requestDate', type: 'date' },
      { name: 'resident_name', labelKey: 'field.residentName' },
      { name: 'contact_phone', labelKey: 'field.contactPhone' },
      { name: 'address', labelKey: 'field.address', span: 2 },
      { name: 'available_time', labelKey: 'field.availableTime' },
      { name: 'fault_location', labelKey: 'field.faultLocation' },
      { name: 'occurred_at', labelKey: 'field.occurredAt', type: 'datetime-local' },
      { name: 'urgency', labelKey: 'field.urgency', type: 'select', options: () => repairUrgencyOptions },
      { name: 'description', labelKey: 'common.description', type: 'textarea', span: 2 },
    ],
  },
  {
    titleKey: 'repair.section.dispatch',
    fields: [
      { name: 'status', labelKey: 'field.status', type: 'select', options: () => repairStatusOptions },
      { name: 'category', labelKey: 'field.repairCategory', type: 'select', options: () => repairCategoryOptions },
      { name: 'accepted_by', labelKey: 'field.acceptedBy' },
      { name: 'accepted_date', labelKey: 'field.acceptedDate', type: 'date' },
      { name: 'assignee', labelKey: 'field.assignee' },
      { name: 'contractor', labelKey: 'field.contractor' },
      { name: 'scheduled_at', labelKey: 'field.scheduledAt', type: 'datetime-local' },
      { name: 'due_at', labelKey: 'field.dueAt', type: 'datetime-local' },
    ],
  },
  {
    titleKey: 'repair.section.result',
    fields: [
      { name: 'completion_time', labelKey: 'field.completionTime', type: 'datetime-local' },
      { name: 'repair_cost', labelKey: 'field.repairCost', type: 'number' },
      { name: 'completion_notes', labelKey: 'field.completionNotes', type: 'textarea', span: 2 },
      { name: 'verification_result', labelKey: 'field.verificationResult', type: 'textarea', span: 2 },
    ],
  },
];

const repairFields = repairFieldSections.flatMap((section) => section.fields);

const permissionGroups = [
  {
    key: 'access',
    labelKey: 'permission.group.access',
    actions: {
      view: ['PolicyManage:ListAll', 'AccountManage:ListAll', 'AuditLogManage:ListAll'],
      create: ['PolicyManage:CreatePolicy', 'AccountManage:CreateAccount'],
      update: ['PolicyManage:UpdatePolicy', 'AccountManage:UpdateAccount'],
      delete: ['PolicyManage:RemovePolicy', 'AccountManage:RemoveAccount'],
      tags: ['PolicyManage:AddPermission', 'PolicyManage:RemovePermission', 'AccountManage:AssignPolicy', 'AccountManage:RemovePolicy'],
    },
  },
  {
    key: 'assetBase',
    labelKey: 'permission.group.assetBase',
    actions: {
      view: ['FloorManage:ListAll', 'SpaceTypeManage:ListAll', 'SpaceManage:ListAll', 'SystemCategoryManage:ListAll', 'DeviceTypeManage:ListAll'],
      create: ['FloorManage:AddFloor', 'SpaceTypeManage:AddSpaceType', 'SpaceManage:AddSpace', 'SystemCategoryManage:AddCategory', 'DeviceTypeManage:AddDeviceType'],
      update: ['FloorManage:UpdateFloor', 'SpaceTypeManage:UpdateSpaceType', 'SpaceManage:UpdateSpace', 'SystemCategoryManage:UpdateCategory', 'DeviceTypeManage:UpdateDeviceType'],
      delete: ['FloorManage:RemoveFloor', 'SpaceTypeManage:RemoveSpaceType', 'SpaceManage:RemoveSpace', 'SystemCategoryManage:RemoveCategory', 'DeviceTypeManage:RemoveDeviceType'],
    },
  },
  {
    key: 'device',
    labelKey: 'permission.group.device',
    actions: {
      view: ['DeviceManage:ListAll'],
      create: ['DeviceManage:AddDevice'],
      update: ['DeviceManage:UpdateDevice'],
      delete: ['DeviceManage:RemoveDevice'],
    },
  },
  {
    key: 'integration',
    labelKey: 'permission.group.integration',
    actions: {
      view: ['IntegrationManage:ListAll'],
      update: ['IntegrationManage:RotateKey', 'DeviceManage:ConfigureMonitoring'],
    },
  },
  {
    key: 'assetDocs',
    labelKey: 'permission.group.assetDocs',
    actions: {
      view: ['AssetRegulationManage:ListAll'],
      create: ['AssetRegulationManage:AddAssetRegulation'],
      update: ['AssetRegulationManage:UpdateAssetRegulation'],
      delete: ['AssetRegulationManage:RemoveAssetRegulation'],
      download: ['AssetRegulationManage:DownloadAssetRegulation'],
      tags: ['AssetRegulationManage:CreateTag', 'AssetRegulationManage:UpdateTag', 'AssetRegulationManage:RemoveTag'],
    },
  },
  {
    key: 'maintenanceDocs',
    labelKey: 'permission.group.maintenanceDocs',
    actions: {
      view: ['MaintenanceRegulationManage:ListAll', 'ContractorRegulationManage:ListAll', 'CRMPManage:ListAll', 'LTMPManage:ListAll'],
      create: ['MaintenanceRegulationManage:AddRegulation', 'ContractorRegulationManage:AddRegulation', 'CRMPManage:AddPlan', 'LTMPManage:AddPlan'],
      update: ['MaintenanceRegulationManage:UpdateRegulation', 'ContractorRegulationManage:UpdateRegulation', 'CRMPManage:UpdatePlan', 'LTMPManage:UpdatePlan'],
      delete: ['MaintenanceRegulationManage:RemoveRegulation', 'ContractorRegulationManage:RemoveRegulation', 'CRMPManage:RemovePlan', 'LTMPManage:RemovePlan'],
      download: ['MaintenanceRegulationManage:DownloadRegulation', 'ContractorRegulationManage:DownloadRegulation', 'CRMPManage:DownloadPlan', 'LTMPManage:DownloadPlan'],
      tags: ['MaintenanceRegulationManage:CreateTag', 'MaintenanceRegulationManage:UpdateTag', 'MaintenanceRegulationManage:RemoveTag', 'ContractorRegulationManage:CreateTag', 'ContractorRegulationManage:UpdateTag', 'ContractorRegulationManage:RemoveTag', 'CRMPManage:CreateTag', 'CRMPManage:UpdateTag', 'CRMPManage:RemoveTag', 'LTMPManage:CreateTag', 'LTMPManage:UpdateTag', 'LTMPManage:RemoveTag'],
    },
  },
  {
    key: 'records',
    labelKey: 'permission.group.records',
    actions: {
      view: ['ModuleRecords:ListAll'],
      create: ['ModuleRecords:Create'],
      update: ['ModuleRecords:Update'],
      delete: ['ModuleRecords:Remove'],
      download: ['ModuleRecords:Download'],
    },
  },
];

const ROLE_TEMPLATES = {
  admin: {
    labelKey: 'role.template.admin',
    permissions: allPermissionStrings(),
  },
  manager: {
    labelKey: 'role.template.manager',
    permissions: permissionsFromSelections({
      access: ['view'],
      assetBase: ['view', 'create', 'update', 'delete'],
      device: ['view', 'create', 'update', 'delete'],
      integration: ['view', 'update'],
      assetDocs: ['view', 'create', 'update', 'delete', 'download', 'tags'],
      maintenanceDocs: ['view', 'create', 'update', 'delete', 'download', 'tags'],
      records: ['view', 'create', 'update', 'delete', 'download'],
    }),
  },
  operator: {
    labelKey: 'role.template.operator',
    permissions: permissionsFromSelections({
      assetBase: ['view', 'update'],
      device: ['view', 'create', 'update'],
      assetDocs: ['view', 'download'],
      maintenanceDocs: ['view', 'download'],
      records: ['view', 'create', 'update', 'download'],
    }),
  },
  publisher: {
    labelKey: 'role.template.publisher',
    permissions: permissionsFromSelections({
      assetDocs: ['view', 'create', 'update', 'download', 'tags'],
      maintenanceDocs: ['view', 'create', 'update', 'download', 'tags'],
      records: ['view', 'create', 'update', 'download'],
    }),
  },
  viewer: {
    labelKey: 'role.template.viewer',
    permissions: permissionsFromSelections({
      assetBase: ['view'],
      device: ['view'],
      assetDocs: ['view', 'download'],
      maintenanceDocs: ['view', 'download'],
      records: ['view'],
    }),
  },
};

function allPermissionStrings() {
  return [...new Set(permissionGroups.flatMap((group) => Object.values(group.actions).flat()))].sort();
}

function permissionsFromSelections(selections) {
  const permissions = [];
  for (const group of permissionGroups) {
    for (const action of selections[group.key] || []) {
      permissions.push(...(group.actions[action] || []));
    }
  }
  return [...new Set(permissions)].sort();
}

function permissionSetFromRole(role) {
  return new Set(role?.permissions || []);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function roleNames(value) {
  const ids = Array.isArray(value) ? value : [];
  const roles = state.lookups.policies?.policy_list || state.data.policies || [];
  return ids.map((id) => roles.find((role) => Number(role.id) === Number(id))?.name || id).join(', ');
}

function optionList(key, listKey, subtitleKey = 'short_code') {
  const rows = state.lookups[key]?.[listKey] || state.data[key] || [];
  return rows.map((row) => ({
    value: row.id,
    label: subtitleKey && row[subtitleKey] ? `${row.name} / ${row[subtitleKey]}` : row.name,
  }));
}

function labelsForKey(key) {
  return SUPPORTED_LANGS.map((lang) => i18n[lang]?.[key]).filter(Boolean);
}

function labelsForRaw(value) {
  return [value, rawTranslations['zh-TW']?.[value], rawTranslations.en?.[value]].filter(Boolean);
}

function columnLabel(column) {
  if (column.labelKey) return t(column.labelKey);
  if (column.label) return trRaw(column.label);
  return column.key;
}

function columnAliases(column) {
  const aliases = new Set([column.key, column.labelKey, column.label, column.rawLabel, ...(column.aliases || [])].filter(Boolean));
  if (column.labelKey) labelsForKey(column.labelKey).forEach((label) => aliases.add(label));
  if (column.label) labelsForRaw(column.label).forEach((label) => aliases.add(label));
  aliases.add(columnLabel(column));
  return [...aliases].map(normalizeImportToken);
}

function normalizeImportToken(value) {
  return String(value ?? '').replace(/^\ufeff/, '').trim().toLowerCase();
}

function compactText(value) {
  return normalizeImportToken(value).replace(/\s+/g, '');
}

function safeFileName(value) {
  return String(value || 'export').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_');
}

function excelColumnsPayload(columns) {
  return columns.map((column) => ({ key: column.key, label: columnLabel(column) }));
}

async function downloadExcelFile(filename, columns, rows) {
  const payload = {
    filename,
    sheet_name: filename.replace(/\.xlsx$/i, ''),
    columns: excelColumnsPayload(columns),
    rows,
  };
  const blob = await requestJson('/api/excel/export', { method: 'POST', json: payload });
  downloadBlob(blob, filename);
}

async function downloadServerListExport(key) {
  const tableState = getTableState(key);
  const filename = `${safeFileName(moduleTitle(key))}-export.xlsx`;
  const payload = {
    filename,
    sheet_name: moduleTitle(key),
    q: state.filters[key] || '',
    sort_by: tableState.sortKey || '',
    sort_dir: tableState.sortDirection || '',
    sort_mode: isRepairModule(key) ? repairSortMode() : 'smart',
    filters: tableState.columnFilters || {},
    columns: excelColumnsPayload(getModuleExportColumns(key)),
  };
  const blob = await requestJson(`/api/list-data/${encodeURIComponent(key)}/export`, { method: 'POST', json: payload });
  downloadBlob(blob, filename);
}

async function excelObjectsFromFile(file) {
  const body = new FormData();
  body.append('file', file);
  const data = await requestJson('/api/excel/read', { method: 'POST', body });
  return data.rows || [];
}

function pathFileName(path) {
  return String(path || '').split('/').pop() || '';
}

function isRepairModule(key) {
  return key === REPAIR_PAGE_KEY;
}

function repairSortMode() {
  const saved = localStorage.getItem(REPAIR_SORT_STORAGE_KEY);
  return repairSortOptions.some((option) => option.value === saved) ? saved : 'smart';
}

function repairData(row) {
  return row?.data || {};
}

function localDateInput(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localDateTimeInput(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${localDateInput(date)}T${hours}:${minutes}`;
}

function compactDateForNo(value) {
  const text = String(value || '').slice(0, 10).replaceAll('-', '');
  return /^\d{8}$/.test(text) ? text : localDateInput().replaceAll('-', '');
}

function generatedRepairNo(id, requestDate) {
  return `MR-${compactDateForNo(requestDate)}-${String(id || '').padStart(4, '0')}`;
}

function repairRequestNo(row) {
  return repairData(row).request_no || generatedRepairNo(row?.id, repairData(row).request_date || row?.created_at);
}

function repairOptionLabel(options, value) {
  const match = options.find((option) => String(option.value) === String(value));
  return match ? t(match.labelKey) : displayValue(value);
}

function repairStatusLabel(value) {
  return repairOptionLabel(repairStatusOptions, value || 'new');
}

function repairUrgencyLabel(value) {
  return repairOptionLabel(repairUrgencyOptions, value || 'general');
}

function repairCategoryLabel(value) {
  return repairOptionLabel(repairCategoryOptions, value || 'other');
}

function closedRepairStatuses() {
  return new Set(['completed', 'verified', 'closed', 'canceled']);
}

function isRepairClosed(row) {
  return closedRepairStatuses().has(repairData(row).status || 'new');
}

function parseRepairDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isRepairOverdue(row) {
  if (isRepairClosed(row)) return false;
  const dueDate = parseRepairDate(repairData(row).due_at);
  return Boolean(dueDate && dueDate.getTime() < Date.now());
}

function repairTimeValue(value, fallback = Number.POSITIVE_INFINITY) {
  const date = parseRepairDate(value);
  return date ? date.getTime() : fallback;
}

function repairNewestTime(row) {
  return repairTimeValue(row?.updated_at || row?.created_at, 0);
}

function repairCreatedTime(row) {
  return repairTimeValue(row?.created_at, 0);
}

function displayRepairDateTime(value) {
  const date = parseRepairDate(value);
  return date ? date.toLocaleString() : displayValue(value);
}

function repairStatusClass(value) {
  if (['completed', 'verified', 'closed'].includes(value)) return 'done';
  if (value === 'canceled') return 'muted';
  if (value === 'waiting_parts') return 'waiting';
  if (['assigned', 'scheduled', 'in_progress'].includes(value)) return 'active';
  return 'new';
}

function repairUrgencyClass(value) {
  if (value === 'immediate') return 'critical';
  if (value === 'urgent') return 'urgent';
  return 'normal';
}

function repairUrgencyRank(row) {
  const ranks = { immediate: 0, urgent: 1, general: 2 };
  return ranks[repairData(row).urgency || 'general'] ?? 3;
}

function repairStatusRank(row) {
  const ranks = {
    new: 0,
    accepted: 1,
    assigned: 2,
    scheduled: 3,
    in_progress: 4,
    waiting_parts: 5,
    completed: 6,
    verified: 7,
    closed: 8,
    canceled: 9,
  };
  return ranks[repairData(row).status || 'new'] ?? 10;
}

function compareValues(...pairs) {
  for (const [left, right] of pairs) {
    if (left < right) return -1;
    if (left > right) return 1;
  }
  return 0;
}

function repairPriorityScore(row) {
  const closed = isRepairClosed(row);
  if (closed) {
    return [1, 0, 0, 0, 0, -repairNewestTime(row), -(Number(row?.id) || 0)];
  }
  return [
    0,
    isRepairOverdue(row) ? 0 : 1,
    repairUrgencyRank(row),
    repairStatusRank(row),
    repairTimeValue(repairData(row).due_at),
    -repairCreatedTime(row),
    -(Number(row?.id) || 0),
  ];
}

function compareScore(leftScore, rightScore) {
  for (let index = 0; index < Math.max(leftScore.length, rightScore.length); index += 1) {
    const left = leftScore[index] ?? 0;
    const right = rightScore[index] ?? 0;
    if (left < right) return -1;
    if (left > right) return 1;
  }
  return 0;
}

function compareRepairRows(left, right, mode = repairSortMode()) {
  const leftClosed = isRepairClosed(left) ? 1 : 0;
  const rightClosed = isRepairClosed(right) ? 1 : 0;
  const leftDue = repairTimeValue(repairData(left).due_at);
  const rightDue = repairTimeValue(repairData(right).due_at);
  const leftOverdue = isRepairOverdue(left) ? 0 : 1;
  const rightOverdue = isRepairOverdue(right) ? 0 : 1;

  if (mode === 'due') {
    return compareValues(
      [leftClosed, rightClosed],
      [leftDue, rightDue],
      [repairUrgencyRank(left), repairUrgencyRank(right)],
      [-repairCreatedTime(left), -repairCreatedTime(right)],
      [-(Number(left?.id) || 0), -(Number(right?.id) || 0)],
    );
  }
  if (mode === 'urgency') {
    return compareValues(
      [leftClosed, rightClosed],
      [repairUrgencyRank(left), repairUrgencyRank(right)],
      [leftOverdue, rightOverdue],
      [leftDue, rightDue],
      [-repairCreatedTime(left), -repairCreatedTime(right)],
      [-(Number(left?.id) || 0), -(Number(right?.id) || 0)],
    );
  }
  if (mode === 'newest') {
    return compareValues(
      [-repairCreatedTime(left), -repairCreatedTime(right)],
      [-(Number(left?.id) || 0), -(Number(right?.id) || 0)],
    );
  }
  if (mode === 'status') {
    return compareValues(
      [repairStatusRank(left), repairStatusRank(right)],
      [repairUrgencyRank(left), repairUrgencyRank(right)],
      [leftDue, rightDue],
      [-repairCreatedTime(left), -repairCreatedTime(right)],
      [-(Number(left?.id) || 0), -(Number(right?.id) || 0)],
    );
  }
  return compareScore(repairPriorityScore(left), repairPriorityScore(right));
}

function sortRepairRows(rows, mode = repairSortMode()) {
  return [...rows].sort((left, right) => compareRepairRows(left, right, mode));
}

function repairMetrics(rows) {
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    open: rows.filter((row) => !isRepairClosed(row)).length,
    urgent: rows.filter((row) => ['urgent', 'immediate'].includes(repairData(row).urgency)).length,
    overdue: rows.filter(isRepairOverdue).length,
    doneMonth: rows.filter((row) => {
      if (!['completed', 'verified', 'closed'].includes(repairData(row).status)) return false;
      return String(repairData(row).completion_time || row.updated_at || '').startsWith(thisMonth);
    }).length,
  };
}

function defaultRepairDue(urgency) {
  const due = new Date();
  if (urgency === 'immediate') due.setHours(due.getHours() + 4);
  else if (urgency === 'urgent') due.setDate(due.getDate() + 1);
  else due.setDate(due.getDate() + 7);
  return localDateTimeInput(due);
}

function normalizeRepairValues(values, isNew = false) {
  const normalized = { ...values };
  if (!normalized.request_date) normalized.request_date = localDateInput();
  if (!normalized.status) normalized.status = 'new';
  if (!normalized.urgency) normalized.urgency = 'general';
  if (!normalized.category) normalized.category = 'other';
  if (isNew && !normalized.due_at) normalized.due_at = defaultRepairDue(normalized.urgency);
  return normalized;
}

function repairPermission(action) {
  const map = {
    create: 'MaintenanceRegulationManage:AddRegulation',
    update: 'MaintenanceRegulationManage:UpdateRegulation',
    delete: 'MaintenanceRegulationManage:RemoveRegulation',
    download: 'MaintenanceRegulationManage:DownloadRegulation',
  };
  return map[action];
}

function canUseRepairAction(action) {
  return hasPermission(repairPermission(action));
}

function displayRepairField(field, row) {
  const data = repairData(row);
  if (field.name === 'request_no') return repairRequestNo(row);
  if (field.name === 'status') return repairStatusLabel(data.status);
  if (field.name === 'urgency') return repairUrgencyLabel(data.urgency);
  if (field.name === 'category') return repairCategoryLabel(data.category);
  if (['occurred_at', 'scheduled_at', 'due_at', 'completion_time'].includes(field.name)) return displayRepairDateTime(data[field.name]);
  return displayValue(data[field.name]);
}

const TEXT_PREVIEW_LIMIT = 180000;

function releasePreview() {
  if (state.preview?.objectUrl) URL.revokeObjectURL(state.preview.objectUrl);
}

function closePreview() {
  releasePreview();
  state.preview = null;
  render();
}

function previewKindFromFile(filename, contentType = '') {
  const type = String(contentType || '').toLowerCase();
  const ext = String(filename || '').split('.').pop().toLowerCase();
  if (type.includes('pdf') || ext === 'pdf') return 'pdf';
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return 'image';
  if (type.startsWith('text/') || ['txt', 'md', 'json', 'csv', 'log', 'xml', 'html', 'css', 'js', 'ts', 'yaml', 'yml'].includes(ext)) return 'text';
  return 'unsupported';
}

async function fetchPreviewBlob(source) {
  return requestJson(source.url, { method: 'GET' });
}

async function openPreview(source) {
  releasePreview();
  const previewId = `${Date.now()}-${Math.random()}`;
  const filename = source.filename || pathFileName(source.path) || t('common.file');
  state.preview = { id: previewId, status: 'loading', filename };
  state.error = '';
  render();

  try {
    const blob = await fetchPreviewBlob(source);
    if (state.preview?.id !== previewId) return;
    const kind = previewKindFromFile(filename, blob.type);
    if (kind === 'text') {
      const textBlob = blob.size > TEXT_PREVIEW_LIMIT ? blob.slice(0, TEXT_PREVIEW_LIMIT) : blob;
      const text = await textBlob.text();
      if (state.preview?.id !== previewId) return;
      state.preview = { id: previewId, status: 'ready', kind, filename, blob, text, truncated: blob.size > TEXT_PREVIEW_LIMIT };
      render();
      return;
    }
    if (kind === 'pdf' || kind === 'image') {
      const objectUrl = URL.createObjectURL(blob);
      if (state.preview?.id !== previewId) {
        URL.revokeObjectURL(objectUrl);
        return;
      }
      state.preview = { id: previewId, status: 'ready', kind, filename, blob, objectUrl };
      render();
      return;
    }
    state.preview = { id: previewId, status: 'unsupported', kind, filename, blob };
    render();
  } catch (error) {
    if (state.preview?.id !== previewId) return;
    state.preview = { id: previewId, status: 'error', filename, message: error.message };
    render();
  }
}

function fieldLabelColumn(field, overrides = {}) {
  return {
    key: field.name,
    labelKey: field.labelKey,
    label: field.label,
    field,
    aliases: [field.name, ...(overrides.aliases || [])],
    ...overrides,
  };
}

function simpleColumn(key, labelKey, overrides = {}) {
  return { key, labelKey, aliases: [key, ...(overrides.aliases || [])], ...overrides };
}

function optionsForField(field) {
  if (field.staticOptions) return field.staticOptions.map((option) => ({ value: option, label: trRaw(option) }));
  if (field.options) {
    return field.options().map((option) => ({
      ...option,
      label: option.labelKey ? t(option.labelKey) : option.label,
    }));
  }
  return [];
}

function optionLabelForValue(field, value) {
  const options = optionsForField(field);
  const match = options.find((option) => String(option.value) === String(value));
  return match?.label || value;
}

function displayFieldValue(field, value) {
  if (field.type === 'checkbox') return value === true || value === 'true' || value === 1 || value === '1' ? t('yes') : t('no');
  if (field.type === 'select') return optionLabelForValue(field, value);
  if (field.type === 'multiselect') {
    const values = Array.isArray(value) ? value : String(value || '').split(/[|;,、]/).map((item) => item.trim()).filter(Boolean);
    return values.map((item) => optionLabelForValue(field, item)).join(' | ');
  }
  return displayValue(value);
}

function exportCellValue(key, column, row) {
  if (column.value) return column.value(row);
  if (column.render) return displayValue(column.render(row[column.name], row));
  const module = cgiModules[key];
  const field = module?.fields?.find((item) => item.name === column.name);
  if (field) return displayFieldValue(field, fieldValue(field, row));
  return displayValue(row[column.name ?? column.key]);
}

function tagNameForDocument(key, id) {
  const tags = state.lookups[key]?.tags || [];
  return tags.find((tag) => String(tag.id) === String(id))?.name || '';
}

function dateFromSeconds(value) {
  return value ? new Date(Number(value) * 1000).toLocaleString() : '';
}

function getModuleExportColumns(key) {
  if (key === AUDIT_PAGE_KEY) return auditLogTableColumns();
  if (key === 'policies') {
    return [
      simpleColumn('id', 'common.id'),
      simpleColumn('name', 'field.roleName'),
      simpleColumn('permissions', 'field.permissionStrings', { value: (row) => (row.permissions || []).join(', ') }),
      simpleColumn('description', 'common.description'),
    ];
  }
  if (cgiModules[key]) {
    return defaultColumns(cgiModules[key]).map((column) => ({
      key: column.name,
      labelKey: column.labelKey,
      label: column.label,
      render: column.render,
      value: (row) => exportCellValue(key, column, row),
    }));
  }
  if (isRepairModule(key)) {
    return [
      simpleColumn('id', 'common.id'),
      ...repairFields.map((field) => ({ ...fieldLabelColumn(field), value: (row) => displayRepairField(field, row) })),
      simpleColumn('file_name', 'field.fileName', { value: (row) => pathFileName(row.file_path) }),
      simpleColumn('user', 'field.user'),
      simpleColumn('created_at', 'field.createdAt'),
      simpleColumn('updated_at', 'field.updatedAt'),
    ];
  }
  if (documentModules[key]) {
    return [
      simpleColumn('id', 'common.id'),
      simpleColumn('title', 'field.title'),
      simpleColumn('description', 'common.description'),
      simpleColumn('tag', 'common.tag', { value: (row) => tagNameForDocument(key, row.tag) }),
      simpleColumn('upload_time', 'field.uploadTime', { value: (row) => dateFromSeconds(row.upload_time) }),
      simpleColumn('user', 'field.user'),
      simpleColumn('file_name', 'field.fileName', { value: (row) => pathFileName(row.file_path) }),
    ];
  }
  const schema = state.recordSchemas[key];
  if (schema) {
    return [
      simpleColumn('id', 'common.id'),
      ...schema.fields.map((field) => ({ ...fieldLabelColumn(field), value: (row) => displayValue(row.data?.[field.name]) })),
      simpleColumn('file_name', 'field.fileName', { value: (row) => pathFileName(row.file_path) }),
      simpleColumn('user', 'field.user'),
      simpleColumn('created_at', 'field.createdAt'),
      simpleColumn('updated_at', 'field.updatedAt'),
    ];
  }
  return [];
}

function getModuleImportSchema(key) {
  if (key === 'policies') {
    return {
      helpKey: 'hint.importCsv',
      columns: [
        simpleColumn('id', 'common.id'),
        simpleColumn('name', 'field.roleName'),
        simpleColumn('description', 'common.description'),
        simpleColumn('permissions', 'field.permissionStrings', { aliases: ['advanced_permissions', 'permissions_csv'] }),
      ],
    };
  }
  if (cgiModules[key]) {
    const module = cgiModules[key];
    const fields = (module.fields || []).filter((field) => !field.permission || hasPermission(field.permission));
    const columns = [simpleColumn('id', 'common.id')];
    if (key === 'spaces') columns.push(simpleColumn('space_code', 'field.spaceCode'));
    if (key === 'devices') columns.push(simpleColumn('device_code', 'field.deviceCode'));
    columns.push(...fields.map((field) => fieldLabelColumn(field)));
    return { helpKey: 'hint.importCsv', columns };
  }
  if (isRepairModule(key)) {
    return { helpKey: 'hint.importRepair', columns: [simpleColumn('id', 'common.id'), ...repairFields.map((field) => fieldLabelColumn(field))] };
  }
  if (documentModules[key]) {
    return {
      helpKey: 'hint.importDocuments',
      columns: [
        simpleColumn('id', 'common.id'),
        simpleColumn('title', 'field.title'),
        simpleColumn('description', 'common.description'),
        fieldLabelColumn({ name: 'tag', labelKey: 'common.tag', type: 'select', options: () => (state.lookups[key]?.tags || []).map((tag) => ({ value: tag.id, label: tag.name })) }),
      ],
    };
  }
  const schema = state.recordSchemas[key];
  if (schema) {
    return { helpKey: 'hint.importCsv', columns: [simpleColumn('id', 'common.id'), ...schema.fields.map((field) => fieldLabelColumn(field))] };
  }
  return { helpKey: 'hint.importCsv', columns: [] };
}

function readImportCell(row, column) {
  for (const alias of columnAliases(column)) {
    if (Object.prototype.hasOwnProperty.call(row, alias)) return { present: true, value: row[alias] };
  }
  return { present: false, value: '' };
}

function readImportValue(row, schema, key) {
  const column = schema.columns.find((item) => item.key === key);
  return column ? readImportCell(row, column) : { present: false, value: '' };
}

function isBlankImportRow(row) {
  return Object.entries(row).every(([key, value]) => key === '__raw' || String(value || '').trim() === '');
}

function coerceOptionValue(value) {
  const text = String(value);
  return text !== '' && String(Number(text)) === text ? Number(text) : value;
}

function matchImportOption(field, rawValue) {
  const raw = compactText(rawValue);
  if (!raw) return null;
  return optionsForField(field).find((option) => {
    const label = String(option.label || '');
    const parts = label.split('/').map((part) => part.trim());
    return [option.value, label, ...parts].some((candidate) => compactText(candidate) === raw);
  }) || null;
}

function resolveImportValue(field, rawValue) {
  const text = String(rawValue ?? '').trim();
  if (field.type === 'checkbox') {
    if (!text) return '';
    return ['1', 'true', 'yes', 'y', 'on', '是', '否', '啟用', '启用'].includes(normalizeImportToken(text))
      ? !['0', 'false', 'no', 'n', 'off', '否'].includes(normalizeImportToken(text))
      : false;
  }
  if (field.type === 'number') return text === '' ? '' : Number(text);
  if (field.type === 'select') {
    if (text === '') return '';
    const match = matchImportOption(field, text);
    return match ? coerceOptionValue(match.value) : text;
  }
  if (field.type === 'multiselect') {
    if (text === '') return [];
    return text.split(/[|;,、]/).map((part) => {
      const match = matchImportOption(field, part);
      return match ? coerceOptionValue(match.value) : part.trim();
    }).filter((item) => item !== '');
  }
  return text;
}

function buildFieldImportValues(row, fields, schema) {
  const values = {};
  const present = {};
  fields.forEach((field) => {
    const column = schema.columns.find((item) => item.key === field.name);
    if (!column) return;
    const cell = readImportCell(row, column);
    if (!cell.present) return;
    values[field.name] = resolveImportValue(field, cell.value);
    present[field.name] = true;
  });
  return { values, present };
}

function flattenedValues(value) {
  if (Array.isArray(value)) return value.flatMap(flattenedValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(flattenedValues);
  return [value];
}

function searchableRowText(key, row) {
  const values = flattenedValues(row);
  if (key === AUDIT_PAGE_KEY) {
    values.push(auditActionLabel(row.action), auditModuleLabel(row.module_key), auditActorLabel(row), auditTargetLabel(row));
  }
  if (key === 'policies') {
    values.push(summarizeRole(row.permissions || []), (row.permissions || []).join(', '));
  }
  if (cgiModules[key]) {
    (cgiModules[key].fields || []).forEach((field) => values.push(displayFieldValue(field, fieldValue(field, row))));
  }
  if (documentModules[key]) {
    values.push(tagNameForDocument(key, row.tag), dateFromSeconds(row.upload_time), pathFileName(row.file_path));
  }
  if (isRepairModule(key)) {
    repairFields.forEach((field) => values.push(displayRepairField(field, row)));
    values.push(pathFileName(row.file_path), isRepairOverdue(row) ? t('repair.overdue') : '');
  }
  if (state.recordSchemas[key]) {
    values.push(pathFileName(row.file_path));
  }
  return values.map((value) => displayValue(value)).join(' ').toLowerCase();
}

function tableFieldType(field, columnKey) {
  if (columnKey === 'id' || field?.type === 'number' || String(columnKey).endsWith('_id')) return 'number';
  if (field?.type === 'date' || field?.type === 'datetime-local') return 'date';
  if (field?.type === 'checkbox') return 'boolean';
  return 'text';
}

function cgiTableColumns(key) {
  const module = cgiModules[key];
  return defaultColumns(module).map((column) => {
    const field = module.fields?.find((item) => item.name === column.name);
    const numericColumn = ['field.typeId', 'field.floorId', 'field.spaceId'].includes(column.labelKey);
    return {
      key: column.name,
      labelKey: column.labelKey,
      label: column.label,
      type: numericColumn ? 'number' : tableFieldType(field, column.name),
      value: (row) => {
        if (column.render) return displayValue(column.render(row[column.name], row));
        return displayValue(row[column.name]);
      },
      sortValue: (row) => {
        const value = fieldValue(field || { name: column.name }, row);
        if (field?.type !== 'checkbox') return row[column.name];
        return value === true || value === 1 || value === '1' || value === 'true';
      },
    };
  });
}

function policyTableColumns() {
  return [
    { key: 'id', labelKey: 'common.id', type: 'number', value: (row) => row.id },
    { key: 'name', labelKey: 'field.roleName', type: 'text', value: (row) => row.name },
    { key: 'permissions', labelKey: 'field.rolePermissions', type: 'text', value: (row) => summarizeRole(row.permissions || []) },
    { key: 'description', labelKey: 'common.description', type: 'text', value: (row) => row.description || '' },
  ];
}

function repairTableColumns() {
  return [
    { key: 'request_no', labelKey: 'field.repairNo', type: 'text', value: repairRequestNo },
    { key: 'status', labelKey: 'field.status', type: 'number', value: (row) => repairStatusLabel(repairData(row).status), sortValue: repairStatusRank },
    { key: 'urgency', labelKey: 'field.urgency', type: 'number', value: (row) => repairUrgencyLabel(repairData(row).urgency), sortValue: repairUrgencyRank },
    { key: 'resident_name', labelKey: 'field.residentName', type: 'text', value: (row) => repairData(row).resident_name || '' },
    { key: 'contact_phone', labelKey: 'field.contactPhone', type: 'text', value: (row) => repairData(row).contact_phone || '' },
    { key: 'address', labelKey: 'field.address', type: 'text', value: (row) => repairData(row).address || '' },
    { key: 'fault_location', labelKey: 'field.faultLocation', type: 'text', value: (row) => repairData(row).fault_location || '' },
    { key: 'category', labelKey: 'field.repairCategory', type: 'text', value: (row) => repairCategoryLabel(repairData(row).category) },
    { key: 'request_date', labelKey: 'field.requestDate', type: 'date', value: (row) => repairData(row).request_date || '', sortValue: (row) => repairData(row).request_date },
    { key: 'due_at', labelKey: 'field.dueAt', type: 'date', value: (row) => displayRepairDateTime(repairData(row).due_at), sortValue: (row) => repairData(row).due_at },
    { key: 'assignee', labelKey: 'field.assignee', type: 'text', value: (row) => repairData(row).assignee || '' },
    { key: 'file_name', labelKey: 'common.file', type: 'text', value: (row) => pathFileName(row.file_path) },
  ];
}

function documentTableColumns(key) {
  return [
    { key: 'id', labelKey: 'common.id', type: 'number', value: (row) => row.id },
    { key: 'title', labelKey: 'field.title', type: 'text', value: (row) => row.title || '' },
    { key: 'description', labelKey: 'common.description', type: 'text', value: (row) => row.description || '' },
    { key: 'tag', labelKey: 'common.tag', type: 'text', value: (row) => tagNameForDocument(key, row.tag) },
    { key: 'upload_time', labelKey: 'field.uploadTime', type: 'date', value: (row) => dateFromSeconds(row.upload_time), sortValue: (row) => row.upload_time ? Number(row.upload_time) * 1000 : null },
    { key: 'user', labelKey: 'field.user', type: 'text', value: (row) => row.user || '' },
    { key: 'file_name', labelKey: 'common.file', type: 'text', value: (row) => pathFileName(row.file_path) },
  ];
}

function auditActionLabel(action) {
  return t(`audit.action.${action}`);
}

function auditModuleLabel(moduleKey) {
  const labelKeys = {
    authentication: 'audit.module.authentication',
    excel: 'audit.module.excel',
    asset_regulation: 'module.assetRegulations',
    maintenance_regulation: 'module.maintenanceRegulations',
    contractor_regulation: 'module.contractorRegulations',
    crmp: 'module.crmp',
    ltmp: 'module.ltmp',
    maintenance_requests: 'module.maintenanceRegulations',
    device_integration: 'module.deviceIntegration',
  };
  if (labelKeys[moduleKey]) return t(labelKeys[moduleKey]);
  if (cgiModules[moduleKey]) return t(cgiModules[moduleKey].titleKey);
  if (state.recordSchemas[moduleKey]) return trRaw(state.recordSchemas[moduleKey].title || moduleKey);
  return moduleKey || '';
}

function auditActorLabel(row) {
  const name = row.actor_name || row.actor_account || '';
  if (row.actor_account && row.actor_account !== name) return `${name} (${row.actor_account})`;
  return name;
}

function auditTargetLabel(row) {
  const label = row.target_label || '';
  if (!row.target_id) return label;
  return label ? `${label} (#${row.target_id})` : `#${row.target_id}`;
}

function auditTimeLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? displayValue(value) : date.toLocaleString(tableLocale());
}

function auditLogTableColumns() {
  return [
    { key: 'created_at', labelKey: 'audit.time', type: 'date', width: 190, value: (row) => auditTimeLabel(row.created_at), sortValue: (row) => row.created_at },
    { key: 'actor', labelKey: 'audit.actor', type: 'text', width: 190, value: auditActorLabel },
    { key: 'action', labelKey: 'audit.action', type: 'text', width: 154, value: (row) => auditActionLabel(row.action) },
    { key: 'module_key', labelKey: 'audit.module', type: 'text', width: 190, value: (row) => auditModuleLabel(row.module_key) },
    { key: 'target', labelKey: 'audit.target', type: 'text', width: 280, value: auditTargetLabel },
    { key: 'ip_address', labelKey: 'audit.ip', type: 'text', width: 150, value: (row) => row.ip_address || '' },
  ];
}

function recordTableColumns(key) {
  const schema = state.recordSchemas[key];
  if (!schema) return [];
  return [
    { key: 'id', labelKey: 'common.id', type: 'number', value: (row) => row.id },
    ...schema.fields.slice(0, 7).map((field) => ({
      key: field.name,
      label: field.label,
      type: tableFieldType(field, field.name),
      value: (row) => displayValue(row.data?.[field.name]),
      sortValue: (row) => row.data?.[field.name],
    })),
    { key: 'file_name', labelKey: 'common.file', type: 'text', value: (row) => pathFileName(row.file_path) },
  ];
}

function getModuleTableColumns(key) {
  if (key === AUDIT_PAGE_KEY) return auditLogTableColumns();
  if (key === 'policies') return policyTableColumns();
  if (cgiModules[key]) return cgiTableColumns(key);
  if (isRepairModule(key)) return repairTableColumns();
  if (documentModules[key]) return documentTableColumns(key);
  return recordTableColumns(key);
}

function getTableState(key) {
  const existing = state.tableState[key] || {};
  const pageSize = TABLE_PAGE_SIZE_OPTIONS.includes(Number(existing.pageSize)) ? Number(existing.pageSize) : 20;
  const next = {
    sortKey: typeof existing.sortKey === 'string' ? existing.sortKey : '',
    sortDirection: ['asc', 'desc'].includes(existing.sortDirection) ? existing.sortDirection : '',
    columnFilters: existing.columnFilters && typeof existing.columnFilters === 'object' ? existing.columnFilters : {},
    page: Math.max(1, Number(existing.page) || 1),
    pageSize,
  };
  state.tableState[key] = next;
  return next;
}

function saveTablePreferences() {
  const preferences = {};
  Object.entries(state.tableState).forEach(([key, tableState]) => {
    preferences[key] = {
      sortKey: tableState.sortKey || '',
      sortDirection: tableState.sortDirection || '',
      pageSize: TABLE_PAGE_SIZE_OPTIONS.includes(Number(tableState.pageSize)) ? Number(tableState.pageSize) : 20,
    };
  });
  localStorage.setItem(TABLE_STATE_STORAGE_KEY, JSON.stringify(preferences));
}

function tableColumnValue(column, row) {
  return column.value ? column.value(row) : row[column.key];
}

function filterRowsByColumns(key, rows, columns = getModuleTableColumns(key)) {
  const filters = getTableState(key).columnFilters;
  const activeFilters = Object.entries(filters).filter(([, value]) => String(value || '').trim() !== '');
  if (!activeFilters.length) return rows;
  const columnMap = new Map(columns.map((column) => [column.key, column]));
  return rows.filter((row) => activeFilters.every(([columnKey, query]) => {
    const column = columnMap.get(columnKey);
    if (!column) return true;
    return String(tableColumnValue(column, row) ?? '').toLocaleLowerCase().includes(String(query).trim().toLocaleLowerCase());
  }));
}

function tableLocale() {
  if (state.currentLang === 'zh-TW') return 'zh-Hant-TW';
  if (state.currentLang === 'zh-CN') return 'zh-Hans-CN';
  return 'en';
}

function tableComparableValue(column, row) {
  const value = column.sortValue ? column.sortValue(row) : tableColumnValue(column, row);
  if (value === null || value === undefined || value === '') return null;
  if (column.type === 'number') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  if (column.type === 'date') {
    const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (column.type === 'boolean') return value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
  return String(value);
}

function compareTableColumnValues(left, right, column, direction) {
  const leftValue = tableComparableValue(column, left);
  const rightValue = tableComparableValue(column, right);
  if (leftValue === null && rightValue === null) return 0;
  if (leftValue === null) return 1;
  if (rightValue === null) return -1;
  let result;
  if (column.type === 'text') {
    result = String(leftValue).localeCompare(String(rightValue), tableLocale(), { numeric: true, sensitivity: 'base' });
  } else {
    result = leftValue < rightValue ? -1 : leftValue > rightValue ? 1 : 0;
  }
  return direction === 'desc' ? -result : result;
}

function sortRowsByTableState(key, rows, columns = getModuleTableColumns(key)) {
  const tableState = getTableState(key);
  const column = columns.find((item) => item.key === tableState.sortKey);
  if (!column || !tableState.sortDirection) return isRepairModule(key) ? sortRepairRows(rows, repairSortMode()) : rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => compareTableColumnValues(left.row, right.row, column, tableState.sortDirection) || left.index - right.index)
    .map((item) => item.row);
}

function filterRows(key, rows) {
  const query = String(state.filters[key] || '').trim().toLowerCase();
  if (!query) return rows;
  return rows.filter((row) => searchableRowText(key, row).includes(query));
}

function filteredRowsForModule(key) {
  const columns = getModuleTableColumns(key);
  const rows = filterRowsByColumns(key, filterRows(key, state.data[key] || []), columns);
  return sortRowsByTableState(key, rows, columns);
}

function tableViewForModule(key) {
  const serverMeta = state.listMeta[key];
  if (serverMeta) {
    const rows = state.data[key] || [];
    return {
      rows,
      pageRows: rows,
      page: serverMeta.page,
      pageSize: serverMeta.page_size,
      totalPages: serverMeta.total_pages,
      start: serverMeta.total ? ((serverMeta.page - 1) * serverMeta.page_size) + 1 : 0,
      end: Math.min(serverMeta.page * serverMeta.page_size, serverMeta.total),
      total: serverMeta.total,
      allTotal: serverMeta.all_total ?? serverMeta.total,
    };
  }
  const rows = filteredRowsForModule(key);
  const tableState = getTableState(key);
  const totalPages = Math.max(1, Math.ceil(rows.length / tableState.pageSize));
  tableState.page = Math.min(Math.max(1, tableState.page), totalPages);
  const startIndex = (tableState.page - 1) * tableState.pageSize;
  return {
    rows,
    pageRows: rows.slice(startIndex, startIndex + tableState.pageSize),
    page: tableState.page,
    pageSize: tableState.pageSize,
    totalPages,
    start: rows.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + tableState.pageSize, rows.length),
    total: rows.length,
    allTotal: (state.data[key] || []).length,
  };
}

function getModuleExportRows(key) {
  const columns = getModuleExportColumns(key);
  return filteredRowsForModule(key).map((row) => {
    const item = {};
    columns.forEach((column) => {
      item[column.key] = column.value ? column.value(row) : exportCellValue(key, column, row);
    });
    return item;
  });
}

function hasPermission(permission) {
  return state.permissions.includes(permission);
}

function canImportModule(key) {
  if (key === AUDIT_PAGE_KEY) return false;
  if (key === 'policies') return hasPermission('PolicyManage:CreatePolicy') || hasPermission('PolicyManage:UpdatePolicy');
  if (key === 'accounts') return hasPermission('AccountManage:CreateAccount') || hasPermission('AccountManage:UpdateAccount');
  const permissionPairs = {
    floors: ['FloorManage:AddFloor', 'FloorManage:UpdateFloor'],
    spaceTypes: ['SpaceTypeManage:AddSpaceType', 'SpaceTypeManage:UpdateSpaceType'],
    spaces: ['SpaceManage:AddSpace', 'SpaceManage:UpdateSpace'],
    systemCategories: ['SystemCategoryManage:AddCategory', 'SystemCategoryManage:UpdateCategory'],
    deviceTypes: ['DeviceTypeManage:AddDeviceType', 'DeviceTypeManage:UpdateDeviceType'],
    devices: ['DeviceManage:AddDevice', 'DeviceManage:UpdateDevice'],
  };
  if (permissionPairs[key]) return permissionPairs[key].some(hasPermission);
  if (isRepairModule(key)) return canUseRepairAction('create') || canUseRepairAction('update');
  const documentUpdatePermissions = {
    assetRegulations: ['AssetRegulationManage:UpdateAssetRegulation'],
    contractorRegulations: ['ContractorRegulationManage:UpdateRegulation'],
    crmp: ['CRMPManage:UpdatePlan'],
    ltmp: ['LTMPManage:UpdatePlan'],
  };
  if (documentUpdatePermissions[key]) return documentUpdatePermissions[key].some(hasPermission);
  if (state.recordSchemas[key]) return hasPermission('ModuleRecords:Create') || hasPermission('ModuleRecords:Update');
  return true;
}

function tableColumnLabel(column) {
  return column.labelKey ? t(column.labelKey) : trRaw(column.label || column.key);
}

function nextSortDirection(tableState, columnKey) {
  if (tableState.sortKey !== columnKey || !tableState.sortDirection) return 'asc';
  if (tableState.sortDirection === 'asc') return 'desc';
  return '';
}

function sortActionLabel(tableState, columnKey) {
  const nextDirection = nextSortDirection(tableState, columnKey);
  if (nextDirection === 'asc') return t('table.sortAscending');
  if (nextDirection === 'desc') return t('table.sortDescending');
  return t('table.clearSort');
}

function renderTableHeader(key, columns = getModuleTableColumns(key)) {
  const tableState = getTableState(key);
  return columns.map((column) => {
    const direction = tableState.sortKey === column.key ? tableState.sortDirection : '';
    const filterValue = tableState.columnFilters[column.key] || '';
    const ariaSort = direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
    const indicator = direction === 'asc' ? '&#9650;' : direction === 'desc' ? '&#9660;' : '&#8597;';
    return `
      <th aria-sort="${ariaSort}">
        <div class="table-column-head">
          <button
            class="column-sort ${direction ? 'active' : ''}"
            type="button"
            data-table-sort="${escapeHtml(key)}"
            data-column-key="${escapeHtml(column.key)}"
            title="${escapeHtml(sortActionLabel(tableState, column.key))}"
          >
            <span>${escapeHtml(tableColumnLabel(column))}</span>
            <span class="sort-indicator" aria-hidden="true">${indicator}</span>
          </button>
          <details class="column-filter ${filterValue ? 'active' : ''}">
            <summary title="${escapeHtml(t('table.filterColumn'))}" aria-label="${escapeHtml(t('table.filterColumn'))}">
              <span class="filter-icon" aria-hidden="true"></span>
            </summary>
            <div class="column-filter-popover">
              <input
                data-column-filter-input="${escapeHtml(column.key)}"
                data-module-key="${escapeHtml(key)}"
                value="${escapeHtml(filterValue)}"
                placeholder="${escapeHtml(t('table.filterPlaceholder'))}"
              />
              <div class="column-filter-actions">
                <button class="btn primary" type="button" data-column-filter-apply="${escapeHtml(column.key)}" data-module-key="${escapeHtml(key)}">${escapeHtml(t('table.applyFilter'))}</button>
                <button class="btn" type="button" data-column-filter-clear="${escapeHtml(column.key)}" data-module-key="${escapeHtml(key)}">${escapeHtml(t('table.clearFilter'))}</button>
              </div>
            </div>
          </details>
        </div>
      </th>
    `;
  }).join('');
}

function tableColumnWidth(column) {
  if (column.width) return column.width;
  if (column.key === 'id') return 86;
  if (column.key === 'file_name') return 210;
  if (['description', 'content', 'permissions'].includes(column.key)) return 260;
  if (column.type === 'date') return 176;
  if (column.type === 'number') return 116;
  if (column.type === 'boolean') return 120;
  return 180;
}

function renderStableTableStart(key, includeActions = true, columns = getModuleTableColumns(key)) {
  const widths = columns.map(tableColumnWidth);
  if (includeActions) widths.push(key === 'devices' ? 270 : 190);
  const minWidth = widths.reduce((sum, width) => sum + width, 0);
  return `
    <table class="data-table" style="--table-min-width: ${minWidth}px">
      <colgroup>
        ${widths.map((width) => `<col style="width: ${width}px" />`).join('')}
      </colgroup>
  `;
}

function paginationPageNumbers(page, totalPages) {
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const last = Math.min(totalPages, Math.max(page + 2, 5));
  const pages = [];
  for (let value = first; value <= last; value += 1) pages.push(value);
  return pages;
}

function renderPagination(key, view) {
  const disableFirst = view.page <= 1 ? 'disabled' : '';
  const disableLast = view.page >= view.totalPages ? 'disabled' : '';
  return `
    <div class="pagination-bar">
      <span class="pagination-summary">${escapeHtml(formatText('pagination.summary', { start: view.start, end: view.end, total: view.total }))}</span>
      <div class="pagination-controls">
        <label class="page-size-control">
          <span>${escapeHtml(t('pagination.perPage'))}</span>
          <select data-page-size="${escapeHtml(key)}">
            ${TABLE_PAGE_SIZE_OPTIONS.map((size) => `<option value="${size}" ${view.pageSize === size ? 'selected' : ''}>${size}</option>`).join('')}
          </select>
        </label>
        <button class="btn page-nav" type="button" data-page-target="1" data-module-key="${escapeHtml(key)}" ${disableFirst}>${escapeHtml(t('pagination.first'))}</button>
        <button class="btn page-nav" type="button" data-page-target="${Math.max(1, view.page - 1)}" data-module-key="${escapeHtml(key)}" ${disableFirst}>${escapeHtml(t('pagination.previous'))}</button>
        <div class="page-numbers">
          ${paginationPageNumbers(view.page, view.totalPages).map((page) => `
            <button
              class="btn page-number ${page === view.page ? 'active' : ''}"
              type="button"
              data-page-target="${page}"
              data-module-key="${escapeHtml(key)}"
              aria-label="${escapeHtml(formatText('pagination.page', { page }))}"
              ${page === view.page ? 'aria-current="page"' : ''}
            >${page}</button>
          `).join('')}
        </div>
        <button class="btn page-nav" type="button" data-page-target="${Math.min(view.totalPages, view.page + 1)}" data-module-key="${escapeHtml(key)}" ${disableLast}>${escapeHtml(t('pagination.next'))}</button>
        <button class="btn page-nav" type="button" data-page-target="${view.totalPages}" data-module-key="${escapeHtml(key)}" ${disableLast}>${escapeHtml(t('pagination.last'))}</button>
      </div>
    </div>
  `;
}

function renderListToolbar(key, filteredCount, totalCount) {
  const query = state.filters[key] || '';
  return `
    <div class="list-toolbar">
      <label class="search-control">
        <span>${escapeHtml(t('common.search'))}</span>
        <input data-list-search="${escapeHtml(key)}" value="${escapeHtml(query)}" placeholder="${escapeHtml(t('common.searchPlaceholder'))}" />
      </label>
      <span class="result-count">${escapeHtml(formatText('common.filteredCount', { filtered: filteredCount, total: totalCount }))}</span>
      ${isRepairModule(key) ? `
        <label class="sort-control">
          <span>${escapeHtml(t('repair.sort.label'))}</span>
          <select data-repair-sort="${escapeHtml(key)}">
            ${repairSortOptions.map((option) => `<option value="${escapeHtml(option.value)}" ${repairSortMode() === option.value ? 'selected' : ''}>${escapeHtml(t(option.labelKey))}</option>`).join('')}
          </select>
        </label>
      ` : ''}
      ${key === 'devices' ? `
        <label class="sort-control">
          <span>${escapeHtml(t('device.healthFilter'))}</span>
          <select data-device-health-filter="${escapeHtml(key)}">
            ${['', 'alert', 'normal', 'stale', 'pending', 'unmonitored'].map((value) => `<option value="${value}" ${(getTableState(key).columnFilters.health || '') === value ? 'selected' : ''}>${escapeHtml(t(value ? `device.filter.${value}` : 'device.filter.all'))}</option>`).join('')}
          </select>
        </label>
      ` : ''}
      <div class="actions">
        <button class="btn" type="button" data-list-clear="${escapeHtml(key)}">${escapeHtml(t('action.clearSearch'))}</button>
        ${key === AUDIT_PAGE_KEY ? '' : `
          <button class="btn" type="button" data-list-template="${escapeHtml(key)}">${escapeHtml(t('action.downloadTemplate'))}</button>
          <button class="btn" type="button" data-list-import="${escapeHtml(key)}" ${canImportModule(key) ? '' : 'disabled'}>${escapeHtml(t('action.importCsv'))}</button>
        `}
        <button class="btn" type="button" data-list-export="${escapeHtml(key)}">${escapeHtml(t('action.exportCsv'))}</button>
      </div>
    </div>
  `;
}

function bindListToolbar(key) {
  document.querySelector(`[data-list-search="${key}"]`)?.addEventListener('input', (event) => {
    const value = event.currentTarget.value;
    state.filters[key] = value;
    getTableState(key).page = 1;
    clearTimeout(listSearchTimers[key]);
    listSearchTimers[key] = setTimeout(() => reloadListPage(key), 350);
  });
  document.querySelector(`[data-list-clear="${key}"]`)?.addEventListener('click', async () => {
    state.filters[key] = '';
    getTableState(key).page = 1;
    await reloadListPage(key);
  });
  document.querySelector(`[data-repair-sort="${key}"]`)?.addEventListener('change', async (event) => {
    localStorage.setItem(REPAIR_SORT_STORAGE_KEY, event.currentTarget.value);
    const tableState = getTableState(key);
    tableState.sortKey = '';
    tableState.sortDirection = '';
    tableState.page = 1;
    saveTablePreferences();
    await reloadListPage(key);
  });
  document.querySelector(`[data-device-health-filter="${key}"]`)?.addEventListener('change', async (event) => {
    const tableState = getTableState(key);
    if (event.currentTarget.value) tableState.columnFilters.health = event.currentTarget.value;
    else delete tableState.columnFilters.health;
    tableState.page = 1;
    await reloadListPage(key);
  });
  document.querySelector(`[data-list-template="${key}"]`)?.addEventListener('click', async () => {
    try {
      const columns = getModuleImportSchema(key).columns;
      await downloadExcelFile(`${safeFileName(moduleTitle(key))}-template.xlsx`, columns, []);
    } catch (error) {
      setError(error.message);
    }
  });
  document.querySelector(`[data-list-import="${key}"]`)?.addEventListener('click', () => openDrawer('import'));
  document.querySelector(`[data-list-export="${key}"]`)?.addEventListener('click', async () => {
    try {
      await downloadServerListExport(key);
    } catch (error) {
      setError(error.message);
    }
  });
  bindTableControls(key);
}

function bindTableControls(key) {
  document.querySelectorAll(`[data-table-sort="${key}"]`).forEach((button) => {
    button.addEventListener('click', async () => {
      const tableState = getTableState(key);
      const columnKey = button.dataset.columnKey;
      const direction = nextSortDirection(tableState, columnKey);
      tableState.sortKey = direction ? columnKey : '';
      tableState.sortDirection = direction;
      tableState.page = 1;
      saveTablePreferences();
      await reloadListPage(key);
    });
  });

  const applyColumnFilter = async (columnKey) => {
    const tableState = getTableState(key);
    const input = Array.from(document.querySelectorAll('[data-column-filter-input]'))
      .find((item) => item.dataset.moduleKey === key && item.dataset.columnFilterInput === columnKey);
    tableState.columnFilters[columnKey] = input?.value || '';
    tableState.page = 1;
    await reloadListPage(key);
  };

  document.querySelectorAll('[data-column-filter-apply]').forEach((button) => {
    if (button.dataset.moduleKey !== key) return;
    button.addEventListener('click', () => applyColumnFilter(button.dataset.columnFilterApply));
  });
  document.querySelectorAll('[data-column-filter-clear]').forEach((button) => {
    if (button.dataset.moduleKey !== key) return;
    button.addEventListener('click', async () => {
      const tableState = getTableState(key);
      delete tableState.columnFilters[button.dataset.columnFilterClear];
      tableState.page = 1;
      await reloadListPage(key);
    });
  });
  document.querySelectorAll('[data-column-filter-input]').forEach((input) => {
    if (input.dataset.moduleKey !== key) return;
    input.addEventListener('keydown', async (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        await applyColumnFilter(input.dataset.columnFilterInput);
      }
    });
  });

  document.querySelectorAll('[data-page-target]').forEach((button) => {
    if (button.dataset.moduleKey !== key) return;
    button.addEventListener('click', async () => {
      getTableState(key).page = Math.max(1, Number(button.dataset.pageTarget) || 1);
      await reloadListPage(key);
    });
  });
  document.querySelector(`[data-page-size="${key}"]`)?.addEventListener('change', async (event) => {
    const tableState = getTableState(key);
    tableState.pageSize = TABLE_PAGE_SIZE_OPTIONS.includes(Number(event.currentTarget.value)) ? Number(event.currentTarget.value) : 20;
    tableState.page = 1;
    saveTablePreferences();
    await reloadListPage(key);
  });
}

async function requestJson(url, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.token) headers.set('Authorization', `Bearer ${state.token}`);
  if (options.json) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(options.json);
  }
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const data = await response.json();
      detail = data.detail || JSON.stringify(data);
    } catch (_err) {
      detail = await response.text();
    }
    throw new Error(detail);
  }
  const type = response.headers.get('content-type') || '';
  return type.includes('application/json') ? response.json() : response.blob();
}

function cgiUrl(service, params = {}) {
  const query = new URLSearchParams(params);
  return `/${service}.cgi?${query.toString()}`;
}

async function cgi(service, params = {}) {
  const compactActions = new Set(['add', 'update', 'remove', 'add_permission', 'remove_permission', 'add_policy', 'remove_policy', 'add_tag', 'update_tag', 'remove_tag']);
  const requestParams = compactActions.has(params.action) && params.compact === undefined ? { ...params, compact: 1 } : params;
  return requestJson(cgiUrl(service, requestParams), { method: 'POST' });
}

function setError(message) {
  state.error = message || '';
  state.message = '';
  render();
}

function setMessage(messageKey) {
  state.message = t(messageKey);
  state.error = '';
}

function setMessageText(message) {
  state.message = message || '';
  state.error = '';
}

function importSummary(result) {
  return formatText('import.finished', {
    created: result.created,
    updated: result.updated,
    skipped: result.skipped,
    errors: result.errors.length,
  });
}

async function reloadActiveModule() {
  if (state.active === 'dashboard') {
    await loadDashboard();
  } else if (state.active === AUDIT_PAGE_KEY) {
    await loadAuditLogs();
  } else if (state.active === INTEGRATION_PAGE_KEY) {
    await loadIntegrationSettings();
  } else if (cgiModules[state.active]) {
    await ensureDeps(cgiModules[state.active]);
    await loadCgiModule(state.active);
  } else if (isRepairModule(state.active)) {
    await loadRepairModule();
  } else if (documentModules[state.active]) {
    await loadDocumentModule(state.active);
  } else if (state.recordSchemas[state.active]) {
    await loadRecordModule(state.active);
  }
}

function findExistingCgiRow(key, row, values, schema) {
  const rows = state.data[key] || [];
  const idCell = readImportValue(row, schema, 'id');
  const id = Number(idCell.value);
  if (idCell.present && id) return rows.find((item) => Number(item.id) === id);
  if (key === 'accounts' && values.account) return rows.find((item) => compactText(item.account) === compactText(values.account));
  if (['floors', 'spaceTypes', 'systemCategories', 'deviceTypes'].includes(key) && values.short_code) {
    return rows.find((item) => compactText(item.short_code) === compactText(values.short_code));
  }
  const spaceCodeCell = readImportValue(row, schema, 'space_code');
  if (key === 'spaces' && spaceCodeCell.value) return rows.find((item) => compactText(item.space_code) === compactText(spaceCodeCell.value));
  if (key === 'spaces' && values.floor_id && values.type && values.short_code) {
    return rows.find((item) => Number(item.floor_id) === Number(values.floor_id) && Number(item.type) === Number(values.type) && compactText(item.short_code) === compactText(values.short_code));
  }
  const deviceCodeCell = readImportValue(row, schema, 'device_code');
  if (key === 'devices' && deviceCodeCell.value) return rows.find((item) => compactText(item.device_code) === compactText(deviceCodeCell.value));
  if (key === 'devices' && values.space_id && values.device_type && values.serial_number) {
    return rows.find((item) => Number(item.space_id) === Number(values.space_id) && Number(item.device_type) === Number(values.device_type) && compactText(item.serial_number) === compactText(values.serial_number));
  }
  return null;
}

async function importGenericCgiRow(key, row) {
  const module = cgiModules[key];
  const schema = getModuleImportSchema(key);
  const { values } = buildFieldImportValues(row, module.fields, schema);
  const existing = findExistingCgiRow(key, row, values, schema);
  const params = { action: existing ? 'update' : 'add', ...values };
  if (existing) params.id = existing.id;
  await cgi(module.service, params);
  return existing ? 'updated' : 'created';
}

async function importPolicyRow(row) {
  const schema = getModuleImportSchema('policies');
  const rows = state.data.policies || [];
  const idCell = readImportValue(row, schema, 'id');
  const nameCell = readImportValue(row, schema, 'name');
  const descriptionCell = readImportValue(row, schema, 'description');
  const permissionsCell = readImportValue(row, schema, 'permissions');
  const id = Number(idCell.value);
  const name = String(nameCell.value || '').trim();
  const existing = id ? rows.find((item) => Number(item.id) === id) : rows.find((item) => compactText(item.name) === compactText(name));
  const permissions = parsePermissionText(permissionsCell.value || '');
  if (!existing && !permissions.length) throw new Error(t('import.policyNeedPermission'));
  if (!existing) {
    const data = await cgi(cgiModules.policies.service, { action: 'add', name, description: descriptionCell.value || '' });
    await cgi(cgiModules.policies.service, { action: 'add_permission', id: data.new_policy, permissions: permissions.join(',') });
    return 'created';
  }
  const updateParams = { action: 'update', id: existing.id };
  if (nameCell.present && name) updateParams.name = name;
  if (descriptionCell.present) updateParams.description = descriptionCell.value || '';
  if (Object.keys(updateParams).length > 2) await cgi(cgiModules.policies.service, updateParams);
  if (permissionsCell.present && permissions.length) {
    const oldSet = new Set(existing.permissions || []);
    const newSet = new Set(permissions);
    const add = permissions.filter((item) => !oldSet.has(item));
    const remove = [...oldSet].filter((item) => !newSet.has(item));
    if (add.length) await cgi(cgiModules.policies.service, { action: 'add_permission', id: existing.id, permissions: add.join(',') });
    if (remove.length) await cgi(cgiModules.policies.service, { action: 'remove_permission', id: existing.id, permissions: remove.join(',') });
  }
  return 'updated';
}

async function importAccountRow(row) {
  const key = 'accounts';
  const module = cgiModules[key];
  const schema = getModuleImportSchema(key);
  const { values, present } = buildFieldImportValues(row, module.fields, schema);
  const existing = findExistingCgiRow(key, row, values, schema);
  const policies = values.policies || [];
  if (!existing) {
    if (!values.password) throw new Error(t('import.accountNeedPassword'));
    if (!policies.length) throw new Error(t('import.accountNeedRole'));
    const data = await cgi(module.service, {
      action: 'add',
      name: values.name || values.account,
      account: values.account,
      password: values.password,
      default_policy: policies[0],
      description: values.description || '',
      enable: present.enable ? values.enable : true,
    });
    for (const id of policies.slice(1)) await cgi(module.service, { action: 'add_policy', id: data.new_account, policy: id });
    return 'created';
  }
  const params = { action: 'update', id: existing.id };
  ['name', 'account', 'description', 'enable'].forEach((field) => {
    if (present[field]) params[field] = values[field];
  });
  if (present.password && values.password) params.password = values.password;
  if (Object.keys(params).length > 2) await cgi(module.service, params);
  if (present.policies && policies.length) {
    const oldSet = new Set((existing.policies || []).map(Number));
    const newSet = new Set(policies.map(Number));
    for (const id of newSet) {
      if (!oldSet.has(id)) await cgi(module.service, { action: 'add_policy', id: existing.id, policy: id });
    }
    for (const id of oldSet) {
      if (!newSet.has(id)) await cgi(module.service, { action: 'remove_policy', id: existing.id, policy: id });
    }
  }
  return 'updated';
}

async function importDocumentRow(key, row) {
  const schema = getModuleImportSchema(key);
  const idCell = readImportValue(row, schema, 'id');
  const id = Number(idCell.value);
  if (!id) throw new Error(t('import.documentNeedId'));
  const existing = (state.data[key] || []).find((item) => Number(item.id) === id);
  if (!existing) throw new Error(t('import.documentNeedId'));
  const tagColumn = schema.columns.find((item) => item.key === 'tag');
  const titleCell = readImportValue(row, schema, 'title');
  const descriptionCell = readImportValue(row, schema, 'description');
  const tagCell = readImportValue(row, schema, 'tag');
  const params = { action: 'update', id };
  if (titleCell.present) params.title = titleCell.value || existing.title;
  if (descriptionCell.present) params.description = descriptionCell.value || '';
  if (tagCell.present) params.tag = resolveImportValue(tagColumn.field, tagCell.value) || 0;
  await cgi(documentModules[key].service, params);
  return 'updated';
}

async function ensureRepairRequestNo(record) {
  const data = record.data || {};
  if (data.request_no) return record;
  const updatedData = { ...data, request_no: generatedRepairNo(record.id, data.request_date || record.created_at) };
  return requestJson(`/api/module-records/${REPAIR_RECORD_KEY}/${record.id}`, { method: 'PUT', json: updatedData });
}

async function importRepairRow(row) {
  const schema = getModuleImportSchema(REPAIR_PAGE_KEY);
  const idCell = readImportValue(row, schema, 'id');
  const requestNoCell = readImportValue(row, schema, 'request_no');
  const id = Number(idCell.value);
  const requestNo = String(requestNoCell.value || '').trim();
  const { values, present } = buildFieldImportValues(row, repairFields, schema);
  const rows = state.data[REPAIR_PAGE_KEY] || [];
  const existing = id
    ? rows.find((item) => Number(item.id) === id)
    : rows.find((item) => compactText(repairRequestNo(item)) === compactText(requestNo));

  if (existing) {
    const data = { ...(existing.data || {}) };
    Object.keys(present).forEach((field) => {
      data[field] = values[field];
    });
    await requestJson(`/api/module-records/${REPAIR_RECORD_KEY}/${existing.id}`, { method: 'PUT', json: normalizeRepairValues(data, false) });
    return 'updated';
  }

  if (!values.resident_name && !values.contact_phone) throw new Error(t('import.repairNeedContact'));
  const created = await requestJson(`/api/module-records/${REPAIR_RECORD_KEY}`, { method: 'POST', json: normalizeRepairValues(values, true) });
  await ensureRepairRequestNo(created);
  return 'created';
}

async function importRecordRow(key, row) {
  const schema = getModuleImportSchema(key);
  const recordSchema = state.recordSchemas[key];
  const idCell = readImportValue(row, schema, 'id');
  const id = Number(idCell.value);
  const { values, present } = buildFieldImportValues(row, recordSchema.fields, schema);
  const existing = id ? (state.data[key] || []).find((item) => Number(item.id) === id) : null;
  if (existing) {
    const data = { ...(existing.data || {}) };
    Object.keys(present).forEach((field) => {
      data[field] = values[field];
    });
    await requestJson(`/api/module-records/${key}/${existing.id}`, { method: 'PUT', json: data });
    return 'updated';
  }
  await requestJson(`/api/module-records/${key}`, { method: 'POST', json: values });
  return 'created';
}

async function importRow(key, row) {
  if (key === 'policies') return importPolicyRow(row);
  if (key === 'accounts') return importAccountRow(row);
  if (cgiModules[key]) return importGenericCgiRow(key, row);
  if (isRepairModule(key)) return importRepairRow(row);
  if (documentModules[key]) return importDocumentRow(key, row);
  if (state.recordSchemas[key]) return importRecordRow(key, row);
  return 'skipped';
}

async function importRows(key, rows) {
  if (!rows.length) throw new Error(t('import.emptyFile'));
  const schema = getModuleImportSchema(key);
  const canonicalRows = rows.map((row) => {
    const values = {};
    schema.columns.forEach((column) => {
      const cell = readImportCell(row, column);
      if (!cell.present) return;
      values[column.key] = column.field ? resolveImportValue(column.field, cell.value) : cell.value;
    });
    return values;
  });
  return requestJson(`/api/list-data/${encodeURIComponent(key)}/import`, {
    method: 'POST',
    json: { rows: canonicalRows },
  });
}

async function login(account, password) {
  const data = await requestJson(cgiUrl('LoginManageService', { action: 'login', account, password }), { method: 'POST' });
  state.token = data.token;
  state.refreshToken = data.refresh_token;
  state.user = data.name;
  state.permissions = data.permissions || [];
  localStorage.setItem('teamwork_token', data.token);
  localStorage.setItem('teamwork_refresh', data.refresh_token);
  localStorage.setItem('teamwork_user', data.name);
  localStorage.setItem('teamwork_permissions', JSON.stringify(state.permissions));
  await loadRecordSchemas();
  await openModule('dashboard');
}

async function logout() {
  if (state.token) {
    try {
      await requestJson('/api/audit-logs/logout', { method: 'POST' });
    } catch (_error) {
      // Logging out must still succeed if audit logging is unavailable.
    }
  }
  releasePreview();
  localStorage.removeItem('teamwork_token');
  localStorage.removeItem('teamwork_refresh');
  localStorage.removeItem('teamwork_user');
  localStorage.removeItem('teamwork_permissions');
  state.token = '';
  state.refreshToken = '';
  state.user = '';
  state.permissions = [];
  state.active = 'dashboard';
  state.drawer = null;
  state.preview = null;
  state.editing = null;
  state.data = {};
  state.lookups = {};
  state.listMeta = {};
  state.listSummary = {};
  state.listLoading = {};
  state.recordSchemas = {};
  state.dashboard = null;
  state.dashboardLoading = false;
  state.integrationSettings = null;
  state.integrationKeyOnce = '';
  state.deviceHistory = null;
  render();
}

async function loadRecordSchemas() {
  if (!state.token) return;
  const data = await requestJson('/api/module-records/schemas');
  state.recordSchemas = data.modules || {};
}

async function loadDashboard() {
  state.dashboardLoading = true;
  try {
    state.dashboard = await requestJson('/api/dashboard');
  } catch (error) {
    state.dashboard = null;
    state.error = error.message;
  } finally {
    state.dashboardLoading = false;
  }
}

async function loadIntegrationSettings() {
  state.integrationSettings = await requestJson('/api/integration-settings/device-monitoring');
}

function canViewAuditLogs() {
  return hasPermission('AuditLogManage:ListAll') || hasPermission('PolicyManage:ListAll');
}

function canViewIntegration() {
  return hasPermission('IntegrationManage:ListAll');
}

async function loadAuditLogs() {
  return loadServerList(AUDIT_PAGE_KEY);
}

async function ensureDeps(module) {
  for (const dep of module.deps || []) {
    if (!state.lookups[dep]?.__complete) await loadLookupCgiModule(dep);
  }
}

async function loadLookupCgiModule(key) {
  const module = cgiModules[key];
  const data = await cgi(module.service, { action: 'load' });
  state.lookups[key] = { ...data, __complete: true };
  return data;
}

function serverListParams(key) {
  const tableState = getTableState(key);
  const params = new URLSearchParams({
    page: String(tableState.page),
    page_size: String(tableState.pageSize),
    q: state.filters[key] || '',
    sort_by: tableState.sortKey || '',
    sort_dir: tableState.sortDirection || '',
    filters: JSON.stringify(tableState.columnFilters || {}),
  });
  if (isRepairModule(key)) params.set('sort_mode', repairSortMode());
  return params;
}

async function loadServerList(key) {
  listRequestControllers[key]?.abort();
  const controller = new AbortController();
  listRequestControllers[key] = controller;
  state.listLoading[key] = true;
  try {
    const params = serverListParams(key);
    const url = key === AUDIT_PAGE_KEY ? `/api/audit-logs?${params}` : `/api/list-data/${encodeURIComponent(key)}?${params}`;
    const data = await requestJson(url, { signal: controller.signal });
    state.data[key] = key === AUDIT_PAGE_KEY ? (data.audit_logs || []) : (data.items || []);
    state.listMeta[key] = data.pagination || { page: 1, page_size: 20, total: state.data[key].length, all_total: state.data[key].length, total_pages: 1 };
    if (data.lookups) state.lookups[key] = { ...(state.lookups[key] || {}), ...data.lookups };
    state.listSummary[key] = data.summary || {};
    getTableState(key).page = state.listMeta[key].page;
    return data;
  } finally {
    if (listRequestControllers[key] === controller) state.listLoading[key] = false;
  }
}

async function reloadListPage(key) {
  try {
    await loadServerList(key);
    if (state.active === key) render();
  } catch (error) {
    if (error.name !== 'AbortError') setError(error.message);
  }
}

async function loadCgiModule(key) {
  return loadServerList(key);
}

async function loadDocumentModule(key) {
  return loadServerList(key);
}

async function loadRecordModule(key) {
  return loadServerList(key);
}

async function loadRepairModule() {
  return loadServerList(REPAIR_PAGE_KEY);
}

async function openModule(key) {
  releasePreview();
  if (key !== INTEGRATION_PAGE_KEY) state.integrationKeyOnce = '';
  state.active = key;
  state.editing = null;
  state.drawer = null;
  state.preview = null;
  state.error = '';
  if (key === 'dashboard') {
    await loadDashboard();
    render();
    return;
  }
  if (key === AUDIT_PAGE_KEY) {
    await loadAuditLogs();
  } else if (key === INTEGRATION_PAGE_KEY) {
    await loadIntegrationSettings();
  } else if (cgiModules[key]) {
    await ensureDeps(cgiModules[key]);
    await loadCgiModule(key);
  } else if (isRepairModule(key)) {
    await loadRepairModule();
  } else if (documentModules[key]) {
    await loadDocumentModule(key);
  } else if (state.recordSchemas[key]) {
    await loadRecordModule(key);
  }
  render();
}

function openDrawer(mode, item = null) {
  state.drawer = mode;
  state.editing = item;
  state.importResult = mode === 'import' ? null : state.importResult;
  render();
}

function closeDrawer() {
  state.drawer = null;
  state.editing = null;
  state.deviceHistory = null;
  state.importResult = null;
  render();
}

function moduleTitle(key) {
  if (key === 'dashboard') return t('dashboard.title');
  if (key === AUDIT_PAGE_KEY) return t('module.auditLogs');
  if (key === INTEGRATION_PAGE_KEY) return t('module.deviceIntegration');
  if (cgiModules[key]) return t(cgiModules[key].titleKey);
  if (isRepairModule(key)) return t(repairModule.titleKey);
  if (documentModules[key]) return t(documentModules[key].titleKey);
  return trRaw(state.recordSchemas[key]?.title || '');
}

function recordGroupKey(groupName) {
  if (groupName === '资产管理') return 'asset';
  if (groupName === '绩效管理') return 'performance';
  if (groupName === '组织管理') return 'organization';
  return 'maintenance';
}

function moduleGroupKey(key) {
  if (key === AUDIT_PAGE_KEY) return 'access';
  if (key === INTEGRATION_PAGE_KEY) return 'access';
  if (cgiModules[key]) return cgiModules[key].group;
  if (isRepairModule(key)) return repairModule.group;
  if (documentModules[key]) return documentModules[key].group;
  if (state.recordSchemas[key]) return recordGroupKey(state.recordSchemas[key].group);
  return '';
}

function saveNavCollapsed() {
  localStorage.setItem('pm_nav_collapsed', JSON.stringify(state.navCollapsed));
}

function isNavGroupCollapsed(group) {
  if (moduleGroupKey(state.active) === group) return false;
  return state.navCollapsed[group] !== false;
}

function toggleNavGroup(group) {
  if (moduleGroupKey(state.active) === group) {
    state.navCollapsed[group] = false;
  } else {
    state.navCollapsed[group] = !isNavGroupCollapsed(group);
  }
  saveNavCollapsed();
  render();
}

function navGroups() {
  const groups = Object.fromEntries(GROUP_ORDER.map((group) => [group, []]));
  Object.entries(cgiModules).forEach(([key, module]) => groups[module.group].push([key, t(module.titleKey)]));
  if (canViewAuditLogs()) groups.access.push([AUDIT_PAGE_KEY, t('module.auditLogs')]);
  if (canViewIntegration()) groups.access.push([INTEGRATION_PAGE_KEY, t('module.deviceIntegration')]);
  groups[repairModule.group].push([REPAIR_PAGE_KEY, t(repairModule.titleKey)]);
  Object.entries(documentModules).forEach(([key, module]) => groups[module.group].push([key, t(module.titleKey)]));
  Object.entries(state.recordSchemas).forEach(([key, module]) => {
    if (module.hidden) return;
    groups[recordGroupKey(module.group)].push([key, trRaw(module.title)]);
  });
  return groups;
}

function languageSelect() {
  return `
    <label class="language-control">
      <span>${escapeHtml(t('lang.label'))}</span>
      <select class="language-select" id="language-select" aria-label="Language">
        ${SUPPORTED_LANGS.map((lang) => `<option value="${lang}" ${state.currentLang === lang ? 'selected' : ''}>${t(`lang.${lang}`)}</option>`).join('')}
      </select>
    </label>
  `;
}

function renderLogin() {
  document.title = t(APP_NAME_KEY);
  app.innerHTML = `
    <main class="login-screen">
      <section class="login-panel">
        <h1 class="login-title">${escapeHtml(t(APP_NAME_KEY))}</h1>
        <div class="login-body">
          <div class="login-lang">${languageSelect()}</div>
          <form id="login-form" class="form login-form">
            <div class="form-field login-field">
              <label for="account">${escapeHtml(t('login.account'))}</label>
              <div class="login-input-wrap">
                <span class="input-prefix user-prefix" aria-hidden="true"></span>
                <input id="account" name="account" value="admin" autocomplete="username" required placeholder="${escapeHtml(t('login.account'))}" />
              </div>
            </div>
            <div class="form-field login-field">
              <label for="password">${escapeHtml(t('login.password'))}</label>
              <div class="login-input-wrap">
                <span class="input-prefix lock-prefix" aria-hidden="true"></span>
                <input id="password" name="password" type="password" value="admin" autocomplete="current-password" required placeholder="${escapeHtml(t('login.password'))}" />
              </div>
            </div>
            <div class="login-options">
              <label class="remember-row"><input type="checkbox" name="remember" /> ${escapeHtml(t('login.remember'))}</label>
              <a href="#" aria-disabled="true">${escapeHtml(t('login.forgot'))}</a>
            </div>
            ${state.error ? `<div class="error">${escapeHtml(state.error)}</div>` : ''}
            <button class="btn primary login-submit" type="submit">${escapeHtml(t('login.submit'))}</button>
          </form>
        </div>
      </section>
    </main>
  `;
  bindLanguageSelect();
  document.getElementById('login-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await login(form.get('account'), form.get('password'));
    } catch (error) {
      state.error = error.message;
      renderLogin();
    }
  });
}

function renderShell(content) {
  document.title = `${moduleTitle(state.active)} - ${t(APP_NAME_KEY)}`;
  const groups = navGroups();
  const nav = Object.entries(groups)
    .map(([group, items]) => {
      if (!items.length) return '';
      const collapsed = isNavGroupCollapsed(group);
      return `
        <div class="nav-group ${collapsed ? 'collapsed' : ''}">
          <button class="nav-group-title" type="button" data-nav-group="${group}" aria-expanded="${collapsed ? 'false' : 'true'}">
            <span>${escapeHtml(t(GROUP_KEYS[group]))}</span>
            <span class="nav-group-arrow" aria-hidden="true">${collapsed ? '>' : 'v'}</span>
          </button>
          ${collapsed ? '' : `<div class="nav-group-items">${items.map(([key, label]) => `<button class="nav-button ${state.active === key ? 'active' : ''}" data-nav="${key}">${escapeHtml(label)}</button>`).join('')}</div>`}
        </div>
      `;
    })
    .join('');

  app.innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-title">${escapeHtml(t(APP_NAME_KEY))}</div>
          <div class="brand-subtitle">${escapeHtml(t('app.subtitle'))}</div>
        </div>
        <button class="nav-button ${state.active === 'dashboard' ? 'active' : ''}" data-nav="dashboard">${escapeHtml(t('nav.dashboard'))}</button>
        ${nav}
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="topbar-title">${escapeHtml(moduleTitle(state.active))}</div>
          <div class="user-line">
            ${languageSelect()}
            <span>${escapeHtml(state.user || t('user.fallback'))}</span>
            <button class="btn ghost" id="logout-button">${escapeHtml(t('action.logout'))}</button>
          </div>
        </header>
        <section class="content">
          ${state.message ? `<div class="notice">${escapeHtml(state.message)}</div>` : ''}
          ${state.error ? `<div class="error">${escapeHtml(state.error)}</div>` : ''}
          ${content}
        </section>
      </main>
    </div>
    ${renderPreviewModal()}
  `;
  bindLanguageSelect();
  document.querySelectorAll('[data-nav-group]').forEach((button) => {
    button.addEventListener('click', () => toggleNavGroup(button.dataset.navGroup));
  });
  document.querySelectorAll('[data-nav]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await openModule(button.dataset.nav);
      } catch (error) {
        setError(error.message);
      }
    });
  });
  document.getElementById('logout-button').addEventListener('click', logout);
  bindPreviewModal();
}

function bindLanguageSelect() {
  document.querySelectorAll('#language-select').forEach((select) => {
    select.addEventListener('change', () => {
      state.currentLang = select.value;
      localStorage.setItem('pm_lang', state.currentLang);
      render();
    });
  });
}

const DASHBOARD_LOCALES = {
  'zh-TW': 'zh-TW',
  'zh-CN': 'zh-CN',
  en: 'en-US',
};

function dashboardDate(value, options = {}) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(DASHBOARD_LOCALES[state.currentLang] || 'zh-TW', {
    timeZone: 'Asia/Taipei',
    ...options,
  }).format(date);
}

function dashboardGreeting(value) {
  const date = new Date(value);
  const hourPart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    hour: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date).find((part) => part.type === 'hour');
  const hour = Number(hourPart?.value || 0);
  const key = hour < 12
    ? 'dashboard.greeting.morning'
    : hour < 18
      ? 'dashboard.greeting.afternoon'
      : 'dashboard.greeting.evening';
  return formatText(key, { name: state.user || t('user.fallback') });
}

function dashboardNumber(value) {
  return new Intl.NumberFormat(DASHBOARD_LOCALES[state.currentLang] || 'zh-TW').format(Number(value) || 0);
}

function renderDashboardEmpty(titleKey, hintKey = '') {
  return `
    <div class="dashboard-empty-state">
      <span class="dashboard-health-mark" aria-hidden="true"></span>
      <strong>${escapeHtml(t(titleKey))}</strong>
      ${hintKey ? `<span>${escapeHtml(t(hintKey))}</span>` : ''}
    </div>
  `;
}

function dashboardQuickActions(data) {
  const sections = data.available_sections || {};
  const actions = [];
  if (sections.repairs?.create) {
    actions.push({ labelKey: 'dashboard.quick.repair', route: sections.repairs.route, create: true, primary: true });
  }
  if (sections.work_records?.create) {
    actions.push({ labelKey: 'dashboard.quick.work', route: sections.work_records.route, create: true });
  }
  if (sections.asset_documents?.create) {
    actions.push({ labelKey: 'dashboard.quick.document', route: sections.asset_documents.route, create: true });
  }
  if (sections.devices) {
    actions.push({ labelKey: 'dashboard.quick.devices', route: sections.devices.route });
  }
  return actions;
}

function renderDashboardKpis(data) {
  const summary = data.summary || {};
  const sections = data.available_sections || {};
  const cards = [];
  if (summary.pending_repairs !== null && summary.pending_repairs !== undefined) {
    cards.push({
      labelKey: 'dashboard.metric.pendingRepairs',
      hintKey: 'dashboard.metric.pendingRepairsHint',
      value: summary.pending_repairs,
      tone: summary.pending_repairs ? 'blue' : 'green',
      route: sections.repairs?.route,
    });
  }
  if (summary.overdue_items !== null && summary.overdue_items !== undefined) {
    cards.push({
      labelKey: 'dashboard.metric.overdueItems',
      hintKey: 'dashboard.metric.overdueItemsHint',
      value: summary.overdue_items,
      tone: summary.overdue_items ? 'red' : 'green',
      anchor: 'dashboard-attention',
    });
  }
  if (summary.abnormal_devices !== null && summary.abnormal_devices !== undefined) {
    cards.push({
      labelKey: 'dashboard.metric.abnormalDevices',
      hintKey: 'dashboard.metric.abnormalDevicesHint',
      value: summary.abnormal_devices,
      tone: summary.abnormal_devices ? 'amber' : 'green',
      route: sections.devices?.route,
    });
  }
  if (summary.new_documents_this_month !== null && summary.new_documents_this_month !== undefined) {
    cards.push({
      labelKey: 'dashboard.metric.newDocuments',
      hintKey: 'dashboard.metric.newDocumentsHint',
      value: summary.new_documents_this_month,
      tone: 'blue',
      route: sections.documents?.route,
    });
  }
  if (!cards.length) return '';
  return `
    <div class="dashboard-kpi-grid">
      ${cards.map((card) => `
        <button class="dashboard-kpi ${card.tone}" type="button"
          ${card.route ? `data-dashboard-route="${escapeHtml(card.route)}"` : ''}
          ${card.anchor ? `data-dashboard-anchor="${escapeHtml(card.anchor)}"` : ''}>
          <span class="dashboard-kpi-line"></span>
          <span class="dashboard-kpi-label">${escapeHtml(t(card.labelKey))}</span>
          <strong>${dashboardNumber(card.value)}</strong>
          <span class="dashboard-kpi-hint">${escapeHtml(t(card.hintKey))}</span>
          <span class="dashboard-kpi-link">${escapeHtml(t('dashboard.view'))} &gt;</span>
        </button>
      `).join('')}
    </div>
  `;
}

function renderDashboardAttention(data) {
  const items = data.attention_items || [];
  return `
    <section class="dashboard-tool" id="dashboard-attention">
      <div class="dashboard-tool-head">
        <div>
          <h3>${escapeHtml(t('dashboard.section.attention'))}</h3>
          <p>${escapeHtml(t('dashboard.section.attentionHint'))}</p>
        </div>
        ${items.length ? `<span class="dashboard-count">${dashboardNumber(data.summary?.attention_total || items.length)}</span>` : ''}
      </div>
      <div class="dashboard-attention-list">
        ${items.length ? items.map((item) => `
          <button class="dashboard-attention-row ${item.severity || 'warning'}" type="button" data-dashboard-route="${escapeHtml(item.route || '')}">
            <span class="dashboard-attention-indicator" aria-hidden="true"></span>
            <span class="dashboard-attention-content">
              <span class="dashboard-attention-meta">
                <span>${escapeHtml(t(`dashboard.attention.${item.kind}`))}</span>
                ${item.date ? `<time>${escapeHtml(dashboardDate(item.date, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</time>` : ''}
              </span>
              <strong>${escapeHtml(item.title || '')}</strong>
              ${item.detail ? `<small>${escapeHtml(dashboardAttentionDetail(item))}</small>` : ''}
            </span>
            <span class="dashboard-row-arrow" aria-hidden="true">&gt;</span>
          </button>
        `).join('') : renderDashboardEmpty('dashboard.empty.attention', 'dashboard.empty.attentionHint')}
      </div>
    </section>
  `;
}

function dashboardAttentionDetail(item) {
  if (!['device_stale', 'device_alert'].includes(item.kind)) return item.detail || '';
  if (!item.status_code && !item.device_health_kind) return item.detail || '';
  const status = item.device_health_kind === 'pending'
    ? t('device.pendingFirstReport')
    : item.device_health_kind === 'stale'
      ? t('device.filter.stale')
      : t(`device.status.${item.status_code || 'normal'}`);
  return [item.detail, status].filter(Boolean).join(' · ');
}

function renderDashboardRepairStatus(data) {
  const status = data.repair_status;
  const rows = [
    ['new', 'dashboard.status.new'],
    ['assigned', 'dashboard.status.assigned'],
    ['in_progress', 'dashboard.status.in_progress'],
    ['waiting_parts', 'dashboard.status.waiting_parts'],
    ['completed', 'dashboard.status.completed'],
  ];
  const total = status ? rows.reduce((sum, [key]) => sum + Number(status[key] || 0), 0) : 0;
  return `
    <section class="dashboard-tool dashboard-repair-progress">
      <div class="dashboard-tool-head">
        <div>
          <h3>${escapeHtml(t('dashboard.section.repairStatus'))}</h3>
          <p>${escapeHtml(t('dashboard.section.repairStatusHint'))}</p>
        </div>
      </div>
      ${status && total ? `
        <div class="dashboard-status-list">
          ${rows.map(([key, labelKey]) => {
            const count = Number(status[key] || 0);
            const width = count ? Math.max(4, (count / total) * 100) : 0;
            return `
              <div class="dashboard-status-row ${key}">
                <div><span>${escapeHtml(t(labelKey))}</span><strong>${dashboardNumber(count)}</strong></div>
                <div class="dashboard-status-track"><span style="width: ${width}%"></span></div>
              </div>
            `;
          }).join('')}
        </div>
      ` : renderDashboardEmpty('dashboard.empty.repairStatus')}
    </section>
  `;
}

function renderDashboardDeviceHealth(data) {
  const health = data.summary?.device_health;
  const route = data.available_sections?.devices?.route;
  if (!health || !route) return '';
  const segments = [
    ['normal', Number(health.normal || 0), 'normal'],
    ['warning', Number(health.warning || 0), 'warning'],
    ['fault', Number(health.fault || 0), 'fault'],
    ['offline', Number(health.offline || 0), 'offline'],
    ['stale', Number(health.stale || 0), 'stale'],
    ['pending', Number(health.pending || 0), 'pending'],
    ['maintenance', Number(health.maintenance || 0), 'maintenance'],
    ['unmonitored', Number(health.unmonitored || 0), 'unmonitored'],
  ];
  const total = Math.max(1, segments.reduce((sum, item) => sum + item[1], 0));
  return `
    <section class="dashboard-tool dashboard-device-health">
      <div class="dashboard-tool-head">
        <div>
          <h3>${escapeHtml(t('dashboard.section.deviceHealth'))}</h3>
          <p>${escapeHtml(t('dashboard.section.deviceHealthHint'))}</p>
        </div>
        <button class="btn" type="button" data-dashboard-route="${escapeHtml(route)}">${escapeHtml(t('dashboard.view'))}</button>
      </div>
      <div class="device-health-bar" aria-label="${escapeHtml(t('dashboard.section.deviceHealth'))}">
        ${segments.filter((item) => item[1]).map(([key, count, tone]) => `<span class="${tone}" style="width:${Math.max(1.5, (count / total) * 100)}%" title="${escapeHtml(`${t(`device.health.${key}`)}: ${count}`)}"></span>`).join('')}
      </div>
      <div class="device-health-legend">
        ${segments.map(([key, count, tone]) => `<span class="${tone}"><i></i>${escapeHtml(t(`device.health.${key}`))}<strong>${dashboardNumber(count)}</strong></span>`).join('')}
      </div>
    </section>
  `;
}

function renderDashboardActivity(data) {
  const items = data.recent_activity || [];
  return `
    <section class="dashboard-tool dashboard-recent">
      <div class="dashboard-tool-head">
        <div>
          <h3>${escapeHtml(t('dashboard.section.recent'))}</h3>
          <p>${escapeHtml(t('dashboard.section.recentHint'))}</p>
        </div>
      </div>
      <div class="dashboard-activity-list">
        ${items.length ? items.map((item) => {
          const meta = formatText('dashboard.activity.meta', {
            user: item.user || t('user.fallback'),
            time: dashboardDate(item.occurred_at, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
          });
          const tag = item.route ? 'button' : 'div';
          return `
            <${tag} class="dashboard-activity-row" ${item.route ? `type="button" data-dashboard-route="${escapeHtml(item.route)}"` : ''}>
              <span class="dashboard-activity-kind ${escapeHtml(item.kind || '')}">${escapeHtml(t(`dashboard.activity.${item.kind}`))}</span>
              <span class="dashboard-activity-content">
                <strong>${escapeHtml(item.title || '')}</strong>
                <small>${escapeHtml(meta)}</small>
              </span>
              ${item.route ? '<span class="dashboard-row-arrow" aria-hidden="true">&gt;</span>' : ''}
            </${tag}>
          `;
        }).join('') : renderDashboardEmpty('dashboard.empty.recent')}
      </div>
    </section>
  `;
}

function bindDashboardControls() {
  document.querySelectorAll('[data-dashboard-route]').forEach((button) => {
    button.addEventListener('click', async () => {
      const route = button.dataset.dashboardRoute;
      if (!route) return;
      try {
        await openModule(route);
        if (button.dataset.dashboardCreate === 'true') openDrawer('form');
      } catch (error) {
        setError(error.message);
      }
    });
  });
  document.querySelectorAll('[data-dashboard-anchor]').forEach((button) => {
    button.addEventListener('click', () => document.getElementById(button.dataset.dashboardAnchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  });
}

function renderDashboard() {
  if (state.dashboardLoading) {
    renderShell(`<div class="dashboard-loading">${escapeHtml(t('dashboard.loading'))}</div>`);
    return;
  }
  const data = state.dashboard;
  if (!data) {
    renderShell(`<div class="dashboard-loading">${escapeHtml(t('dashboard.unavailable'))}</div>`);
    return;
  }
  const quickActions = dashboardQuickActions(data);
  const attentionCount = Number(data.summary?.attention_total || 0);
  renderShell(`
    <div class="dashboard-page">
      <section class="dashboard-welcome">
        <div class="dashboard-welcome-copy">
          <time>${escapeHtml(dashboardDate(data.generated_at, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }))}</time>
          <h2>${escapeHtml(dashboardGreeting(data.generated_at))}</h2>
          <p>${escapeHtml(attentionCount
            ? formatText('dashboard.summary.attention', { count: dashboardNumber(attentionCount) })
            : t('dashboard.summary.clear'))}</p>
        </div>
        ${quickActions.length ? `
          <div class="dashboard-quick-actions">
            ${quickActions.map((action) => `
              <button class="btn ${action.primary ? 'primary' : ''}" type="button" data-dashboard-route="${escapeHtml(action.route)}" ${action.create ? 'data-dashboard-create="true"' : ''}>
                ${escapeHtml(t(action.labelKey))}
              </button>
            `).join('')}
          </div>
        ` : ''}
      </section>
      ${renderDashboardKpis(data)}
      ${renderDashboardDeviceHealth(data)}
      <div class="dashboard-work-grid">
        ${renderDashboardAttention(data)}
        ${renderDashboardRepairStatus(data)}
      </div>
      ${renderDashboardActivity(data)}
    </div>
  `);
  bindDashboardControls();
}

function fieldValue(field, item) {
  if (!item) return field.default ?? (field.type === 'checkbox' ? true : '');
  if (field.name === 'name' && item.device_name) return item.device_name;
  if (field.name === 'status' && item.status_code) return item.status_code;
  const value = item[field.name];
  if (Array.isArray(value)) return value.join(',');
  return value ?? '';
}

function renderField(field, item = null) {
  const value = fieldValue(field, item);
  const label = field.labelKey ? t(field.labelKey) : trRaw(field.label);
  if (field.type === 'checkbox') {
    return `
      <label class="check-row">
        <input type="checkbox" name="${field.name}" ${value === true || value === 'true' ? 'checked' : ''} />
        ${escapeHtml(label)}
      </label>
    `;
  }
  if (field.type === 'textarea') {
    return `
      <div class="form-field">
        <label>${escapeHtml(label)}</label>
        <textarea name="${field.name}">${escapeHtml(value)}</textarea>
      </div>
    `;
  }
  if (field.type === 'select' || field.type === 'multiselect') {
    const options = field.staticOptions
      ? field.staticOptions.map((option) => ({ value: option, label: trRaw(option) }))
      : field.options();
    const selectedValues = Array.isArray(item?.[field.name])
      ? item[field.name].map(String)
      : String(value || '').split(',').filter(Boolean);
    return `
      <div class="form-field">
        <label>${escapeHtml(label)}</label>
        <select name="${field.name}" ${field.type === 'multiselect' ? 'multiple size="5"' : ''}>
          ${options.map((option) => `<option value="${escapeHtml(option.value)}" ${selectedValues.includes(String(option.value)) ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('')}
        </select>
      </div>
    `;
  }
  return `
    <div class="form-field">
      <label>${escapeHtml(label)}</label>
      <input name="${field.name}" type="${field.type || 'text'}" value="${escapeHtml(value)}" ${field.min !== undefined ? `min="${escapeHtml(field.min)}"` : ''} ${field.max !== undefined ? `max="${escapeHtml(field.max)}"` : ''} ${field.name === 'password' && state.editing ? `placeholder="${escapeHtml(t('hint.passwordEdit'))}"` : ''} />
    </div>
  `;
}

function formValues(form, fields) {
  const values = {};
  fields.forEach((field) => {
    const control = form.elements[field.name];
    if (!control) return;
    if (field.type === 'checkbox') values[field.name] = control.checked;
    else if (field.type === 'multiselect') values[field.name] = Array.from(control.selectedOptions).map((option) => Number(option.value));
    else if (field.type === 'number') values[field.name] = control.value === '' ? '' : Number(control.value);
    else values[field.name] = control.value;
  });
  return values;
}

function defaultColumns(module) {
  return module.columns || [{ name: 'id', labelKey: 'common.id' }, ...module.fields.map((field) => ({ name: field.name, labelKey: field.labelKey, label: field.label }))];
}

function displayValue(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? t('yes') : t('no');
  return trRaw(value ?? '');
}

function deviceEffectiveStatusLabel(row) {
  if (row?.pending_first_report) return t('device.pendingFirstReport');
  const code = row?.effective_status_code || row?.status_code || 'normal';
  return t(`device.status.${code}`);
}

function deviceSourceLabel(value) {
  if (value === 'device_api') return t('device.source.api');
  if (value === 'manual') return t('device.source.manual');
  return value || '';
}

function deviceDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? displayValue(value) : date.toLocaleString(tableLocale());
}

function renderDeviceHealthSummary() {
  const health = state.listSummary.devices?.device_health;
  if (!health) return '';
  const metrics = [
    ['normal', health.normal, 'normal'],
    ['warning', health.warning, 'warning'],
    ['fault', health.fault, 'critical'],
    ['stale', health.stale, 'critical'],
    ['pending', health.pending, 'warning'],
    ['unmonitored', health.unmonitored, 'neutral'],
  ];
  return `
    <div class="device-health-grid">
      ${metrics.map(([key, value, tone]) => `
        <div class="device-health-item ${tone}">
          <span>${escapeHtml(t(`device.health.${key}`))}</span>
          <strong>${escapeHtml(dashboardNumber(value))}</strong>
        </div>
      `).join('')}
    </div>
  `;
}

function renderTable(key, rows, columns, kind, emptyKey = 'common.emptyData') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  return `
    <div class="table-wrap">
      ${renderStableTableStart(key)}
        <thead>
          <tr>
            ${renderTableHeader(key)}
            <th>${escapeHtml(t('common.actions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              ${columns.map((column) => `<td>${escapeHtml(displayValue(column.render ? column.render(row[column.name], row) : row[column.name]))}</td>`).join('')}
              <td>
                <div class="row-actions">
                  ${key === 'devices' ? `<button class="btn" data-device-history="${row.id}">${escapeHtml(t('device.history'))}</button>` : ''}
                  <button class="btn" data-edit="${row.id}" data-kind="${kind}">${escapeHtml(t('action.edit'))}</button>
                  <button class="btn danger" data-delete="${row.id}" data-kind="${kind}">${escapeHtml(t('action.delete'))}</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function auditActionClass(action) {
  if (['delete', 'delete_tag', 'login_failed'].includes(action)) return 'danger';
  if (['create', 'create_tag', 'assign_role', 'login'].includes(action)) return 'success';
  if (['update', 'update_tag', 'add_permission', 'remove_permission', 'remove_role'].includes(action)) return 'active';
  return 'neutral';
}

function renderAuditLogTable(rows, emptyKey = 'common.emptyData') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  const columns = auditLogTableColumns();
  return `
    <div class="table-wrap audit-table-wrap">
      ${renderStableTableStart(AUDIT_PAGE_KEY, false, columns)}
        <thead>
          <tr>${renderTableHeader(AUDIT_PAGE_KEY, columns)}</tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${escapeHtml(auditTimeLabel(row.created_at))}</td>
              <td><strong>${escapeHtml(auditActorLabel(row))}</strong></td>
              <td><span class="audit-action ${auditActionClass(row.action)}">${escapeHtml(auditActionLabel(row.action))}</span></td>
              <td>${escapeHtml(auditModuleLabel(row.module_key))}</td>
              <td>${escapeHtml(auditTargetLabel(row))}</td>
              <td>${escapeHtml(row.ip_address || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderAuditLogs() {
  const rows = state.data[AUDIT_PAGE_KEY] || [];
  const view = tableViewForModule(AUDIT_PAGE_KEY);
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t('module.auditLogs'))}</h2>
        <p>${escapeHtml(t('module.desc.auditLogs'))}</p>
      </div>
    </div>
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('audit.list'))}</div>
      ${renderListToolbar(AUDIT_PAGE_KEY, view.total, view.allTotal)}
      ${renderAuditLogTable(view.pageRows, view.allTotal ? 'common.noResults' : 'common.emptyData')}
      ${renderPagination(AUDIT_PAGE_KEY, view)}
    </section>
  `);
  bindListToolbar(AUDIT_PAGE_KEY);
}

function integrationDate(value) {
  return value ? deviceDateTime(value) : t('integration.never');
}

function renderIntegrationPage() {
  const settings = state.integrationSettings || {};
  const canRotate = hasPermission('IntegrationManage:RotateKey');
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t('module.deviceIntegration'))}</h2>
        <p>${escapeHtml(t('module.desc.deviceIntegration'))}</p>
      </div>
      <button class="btn" id="download-integration-openapi" type="button">${escapeHtml(t('integration.downloadSpec'))}</button>
    </div>
    ${state.integrationKeyOnce ? `
      <section class="integration-key-once">
        <strong>${escapeHtml(t('integration.keyOnceTitle'))}</strong>
        <p>${escapeHtml(t('integration.keyOnceHint'))}</p>
        <div class="integration-key-row">
          <input id="integration-key-once" value="${escapeHtml(state.integrationKeyOnce)}" readonly />
          <button class="btn primary" id="copy-integration-key" type="button">${escapeHtml(t('action.copy'))}</button>
        </div>
      </section>
    ` : ''}
    <div class="integration-grid">
      <section class="panel integration-panel">
        <div class="panel-title">${escapeHtml(t('integration.keySettings'))}</div>
        <dl class="integration-details">
          <div><dt>${escapeHtml(t('integration.status'))}</dt><dd>${escapeHtml(settings.configured ? t('integration.configured') : t('integration.notConfigured'))}</dd></div>
          <div><dt>${escapeHtml(t('integration.keyPrefix'))}</dt><dd><code>${escapeHtml(settings.key_prefix || '-')}</code></dd></div>
          <div><dt>${escapeHtml(t('integration.createdAt'))}</dt><dd>${escapeHtml(integrationDate(settings.created_at))}</dd></div>
          <div><dt>${escapeHtml(t('integration.lastUsed'))}</dt><dd>${escapeHtml(integrationDate(settings.last_used_at))}</dd></div>
          <div><dt>${escapeHtml(t('integration.lastIp'))}</dt><dd>${escapeHtml(settings.last_used_ip || '-')}</dd></div>
        </dl>
        ${canRotate ? `<button class="btn primary" id="rotate-integration-key" type="button">${escapeHtml(settings.configured ? t('integration.rotateKey') : t('integration.createKey'))}</button>` : ''}
      </section>
      <section class="panel integration-panel">
        <div class="panel-title">${escapeHtml(t('integration.allowlist'))}</div>
        <p class="integration-hint">${escapeHtml(t('integration.allowlistHint'))}</p>
        <form id="integration-allowlist-form" class="form">
          <div class="form-field">
            <textarea name="ip_allowlist" rows="7" placeholder="203.0.113.10&#10;198.51.100.0/24" ${canRotate ? '' : 'disabled'}>${escapeHtml(settings.ip_allowlist || '')}</textarea>
          </div>
          ${canRotate ? `<button class="btn primary" type="submit" ${settings.configured ? '' : 'disabled'}>${escapeHtml(t('action.save'))}</button>` : ''}
        </form>
      </section>
    </div>
    <section class="panel integration-api-panel">
      <div class="panel-title">${escapeHtml(t('integration.endpoints'))}</div>
      <p class="integration-hint">${escapeHtml(t('integration.authHint'))}</p>
      <div class="integration-endpoints">
        <div><span class="http-method get">GET</span><code>/api/integrations/v1/devices</code><small>${escapeHtml(t('integration.endpoint.list'))}</small></div>
        <div><span class="http-method patch">PATCH</span><code>/api/integrations/v1/devices/{serial_number}/status</code><small>${escapeHtml(t('integration.endpoint.single'))}</small></div>
        <div><span class="http-method post">POST</span><code>/api/integrations/v1/device-status/batch</code><small>${escapeHtml(t('integration.endpoint.batch'))}</small></div>
      </div>
    </section>
  `);
  bindIntegrationPage();
}

function bindIntegrationPage() {
  document.getElementById('rotate-integration-key')?.addEventListener('click', async () => {
    if (!confirm(t('integration.rotateConfirm'))) return;
    try {
      const data = await requestJson('/api/integration-settings/device-monitoring/rotate-key', { method: 'POST' });
      state.integrationKeyOnce = data.api_key || '';
      state.integrationSettings = data;
      setMessage('integration.keyCreated');
      renderIntegrationPage();
    } catch (error) {
      setError(error.message);
    }
  });
  document.getElementById('copy-integration-key')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.integrationKeyOnce);
      setMessage('integration.keyCopied');
      renderIntegrationPage();
    } catch (error) {
      setError(error.message);
    }
  });
  document.getElementById('integration-allowlist-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      state.integrationSettings = await requestJson('/api/integration-settings/device-monitoring/allowlist', {
        method: 'PUT',
        json: { ip_allowlist: event.currentTarget.elements.ip_allowlist.value },
      });
      setMessage('common.saved');
      renderIntegrationPage();
    } catch (error) {
      setError(error.message);
    }
  });
  document.getElementById('download-integration-openapi')?.addEventListener('click', async () => {
    try {
      const spec = await requestJson('/api/integration-settings/device-monitoring/openapi.json');
      downloadBlob(new Blob([JSON.stringify(spec, null, 2)], { type: 'application/json' }), 'property-device-monitoring-openapi.json');
    } catch (error) {
      setError(error.message);
    }
  });
}

function renderCgiModule(key) {
  const module = cgiModules[key];
  if (key === 'policies') {
    renderPolicyModule(key);
    return;
  }
  const rows = state.data[key] || [];
  const view = tableViewForModule(key);
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t(module.titleKey))}</h2>
        <p>${escapeHtml(t(moduleDescriptionKey(key)))}</p>
      </div>
      <button class="btn primary" id="new-row">${escapeHtml(key === 'accounts' ? t('action.createAccount') : t('action.create'))}</button>
    </div>
    ${key === 'devices' ? renderDeviceHealthSummary() : ''}
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('module.list'))}</div>
      ${renderListToolbar(key, view.total, view.allTotal)}
      ${renderTable(key, view.pageRows, defaultColumns(module), 'cgi', view.allTotal ? 'common.noResults' : 'common.emptyData')}
      ${renderPagination(key, view)}
    </section>
    ${renderDrawerIfNeeded(() => state.drawer === 'import' ? renderImportDrawer(key) : state.drawer === 'device-history' ? renderDeviceHistory() : renderCgiForm(key))}
  `);
  bindCgiModule(key);
}

function renderCgiForm(key) {
  const module = cgiModules[key];
  const fields = module.fields.filter((field) => !field.permission || hasPermission(field.permission));
  return `
    <form id="module-form" class="form">
      ${fields.map((field) => renderField(field, state.editing)).join('')}
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.save'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function bindCgiModule(key) {
  const newButton = document.getElementById('new-row');
  if (newButton) newButton.addEventListener('click', () => openDrawer('form'));
  const form = document.getElementById('module-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        if (cgiModules[key].custom === 'account') await saveAccount(key, form);
        else await saveSimpleCgi(key, form);
        setMessage('common.saved');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  }
  bindCommonDrawer();
  bindListToolbar(key);
  bindImportForm(key);
  bindTableButtons(key, 'cgi');
  if (key === 'devices') {
    document.querySelectorAll('[data-device-history]').forEach((button) => {
      button.addEventListener('click', async () => {
        const device = (state.data.devices || []).find((row) => String(row.id) === String(button.dataset.deviceHistory));
        await openDeviceHistory(device);
      });
    });
  }
}

async function openDeviceHistory(device) {
  if (!device) return;
  state.drawer = 'device-history';
  state.editing = device;
  state.deviceHistory = { loading: true, device, items: [] };
  render();
  try {
    const data = await requestJson(`/api/device-monitoring/${device.id}/history?page=1&page_size=50`);
    state.deviceHistory = { ...data, device, loading: false };
    render();
  } catch (error) {
    state.deviceHistory = { loading: false, device, items: [], error: error.message };
    render();
  }
}

function renderDeviceHistory() {
  const history = state.deviceHistory;
  if (!history || history.loading) return `<div class="drawer-loading">${escapeHtml(t('device.historyLoading'))}</div>`;
  if (history.error) return `<div class="error">${escapeHtml(history.error)}</div>`;
  return `
    <div class="device-history-head">
      <strong>${escapeHtml(history.device?.device_name || '')}</strong>
      <span>${escapeHtml(history.device?.serial_number || '')}</span>
    </div>
    ${history.items.length ? `
      <div class="table-wrap">
        <table class="data-table device-history-table">
          <thead><tr>
            <th>${escapeHtml(t('device.observedAt'))}</th>
            <th>${escapeHtml(t('field.status'))}</th>
            <th>${escapeHtml(t('device.statusSource'))}</th>
            <th>${escapeHtml(t('device.alarmDetail'))}</th>
          </tr></thead>
          <tbody>${history.items.map((item) => `<tr>
            <td>${escapeHtml(deviceDateTime(item.observed_at))}</td>
            <td>${escapeHtml(t(`device.status.${item.status_code}`))}</td>
            <td>${escapeHtml(deviceSourceLabel(item.source))}</td>
            <td>${escapeHtml([item.alarm_code, item.message].filter(Boolean).join(' / '))}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>
    ` : `<div class="empty">${escapeHtml(t('device.historyEmpty'))}</div>`}
  `;
}

async function saveSimpleCgi(key, form) {
  const module = cgiModules[key];
  const fields = module.fields.filter((field) => !field.permission || hasPermission(field.permission));
  const values = formValues(form, fields);
  const params = { action: state.editing ? 'update' : 'add', ...values };
  if (state.editing) params.id = state.editing.id;
  await cgi(module.service, params);
}

function parsePermissionText(raw) {
  return String(raw || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function renderPolicyModule(key) {
  const rows = state.data[key] || [];
  const view = tableViewForModule(key);
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t('module.policies'))}</h2>
        <p>${escapeHtml(t(moduleDescriptionKey(key)))}</p>
      </div>
      <button class="btn primary" id="new-row">${escapeHtml(t('action.createRole'))}</button>
    </div>
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('module.list'))}</div>
      ${renderListToolbar(key, view.total, view.allTotal)}
      ${renderPolicyTable(key, view.pageRows, view.allTotal ? 'common.noResults' : 'common.emptyData')}
      ${renderPagination(key, view)}
    </section>
    ${renderDrawerIfNeeded(() => state.drawer === 'import' ? renderImportDrawer(key) : renderPolicyForm())}
  `);
  bindPolicyModule(key);
}

function renderPolicyTable(key, rows, emptyKey = 'common.emptyData') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  return `
    <div class="table-wrap">
      ${renderStableTableStart(key)}
        <thead>
          <tr>
            ${renderTableHeader(key)}
            <th>${escapeHtml(t('common.actions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${row.id}</td>
              <td>${escapeHtml(row.name)}</td>
              <td>${escapeHtml(summarizeRole(row.permissions || []))}</td>
              <td>${escapeHtml(row.description || '')}</td>
              <td>
                <div class="row-actions">
                  <button class="btn" data-edit="${row.id}" data-kind="policy">${escapeHtml(t('action.edit'))}</button>
                  <button class="btn danger" data-delete="${row.id}" data-kind="policy">${escapeHtml(t('action.delete'))}</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function summarizeRole(permissions) {
  const set = new Set(permissions);
  return permissionGroups
    .map((group) => {
      const count = Object.values(group.actions).flat().filter((permission) => set.has(permission)).length;
      return count ? `${t(group.labelKey)} ${count}` : '';
    })
    .filter(Boolean)
    .join(' / ');
}

function renderPolicyForm() {
  const role = state.editing;
  const permissions = role ? role.permissions || [] : ROLE_TEMPLATES.viewer.permissions;
  return `
    <form id="role-form" class="form">
      <div class="form-field">
        <label>${escapeHtml(t('field.roleName'))}</label>
        <input name="name" value="${escapeHtml(role?.name || '')}" required />
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('common.description'))}</label>
        <textarea name="description">${escapeHtml(role?.description || '')}</textarea>
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('field.roleTemplate'))}</label>
        <div class="inline-control">
          <select id="role-template">
            ${Object.entries(ROLE_TEMPLATES).map(([key, template]) => `<option value="${key}">${escapeHtml(t(template.labelKey))}</option>`).join('')}
            <option value="custom">${escapeHtml(t('role.template.custom'))}</option>
          </select>
          <button class="btn" type="button" id="apply-role-template">${escapeHtml(t('action.applyTemplate'))}</button>
        </div>
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('field.rolePermissions'))}</label>
        ${renderPermissionMatrix(permissions)}
      </div>
      <details class="advanced-permissions">
        <summary>${escapeHtml(t('field.advancedPermissions'))}</summary>
        <p>${escapeHtml(t('hint.advancedPermissions'))}</p>
        <textarea name="advanced_permissions">${escapeHtml(permissions.join(', '))}</textarea>
      </details>
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.save'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function renderPermissionMatrix(permissions) {
  const set = new Set(permissions);
  const actions = ['view', 'create', 'update', 'delete', 'download', 'tags'];
  return `
    <div class="permission-matrix">
      <div class="permission-row permission-head">
        <span></span>
        ${actions.map((action) => `<span>${escapeHtml(t(`permission.${action}`))}</span>`).join('')}
      </div>
      ${permissionGroups.map((group) => `
        <div class="permission-row">
          <strong>${escapeHtml(t(group.labelKey))}</strong>
          ${actions.map((action) => {
            const actionPermissions = group.actions[action] || [];
            const disabled = actionPermissions.length === 0;
            const checked = actionPermissions.length > 0 && actionPermissions.every((permission) => set.has(permission));
            return `<label><input type="checkbox" data-permission-group="${group.key}" data-permission-action="${action}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} /></label>`;
          }).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

function selectedMatrixPermissions(form) {
  const permissions = [];
  form.querySelectorAll('[data-permission-group]:checked').forEach((input) => {
    const group = permissionGroups.find((item) => item.key === input.dataset.permissionGroup);
    permissions.push(...(group?.actions[input.dataset.permissionAction] || []));
  });
  permissions.push(...parsePermissionText(form.elements.advanced_permissions.value));
  return [...new Set(permissions)].sort();
}

function syncAdvancedPermissions(form) {
  form.elements.advanced_permissions.value = selectedMatrixPermissions(form).join(', ');
}

function bindPolicyModule(key) {
  document.getElementById('new-row')?.addEventListener('click', () => openDrawer('form'));
  document.querySelectorAll('[data-edit][data-kind="policy"]').forEach((button) => {
    button.addEventListener('click', () => {
      const rows = state.data[key] || [];
      openDrawer('form', rows.find((row) => String(row.id) === String(button.dataset.edit)));
    });
  });
  document.querySelectorAll('[data-delete][data-kind="policy"]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!confirm(t('common.confirmDelete'))) return;
      try {
        await cgi(cgiModules[key].service, { action: 'remove', id: button.dataset.delete });
        setMessage('common.deleted');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  });
  bindCommonDrawer();
  bindListToolbar(key);
  bindImportForm(key);
  const form = document.getElementById('role-form');
  if (!form) return;
  form.querySelectorAll('[data-permission-group]').forEach((input) => input.addEventListener('change', () => syncAdvancedPermissions(form)));
  document.getElementById('apply-role-template')?.addEventListener('click', () => {
    const template = ROLE_TEMPLATES[document.getElementById('role-template').value];
    if (!template) return;
    state.editing = {
      ...(state.editing || {}),
      name: form.elements.name.value,
      description: form.elements.description.value,
      permissions: template.permissions,
    };
    renderPolicyModule(key);
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await savePolicy(key, form);
      setMessage('common.saved');
      await openModule(key);
    } catch (error) {
      setError(error.message);
    }
  });
}

async function savePolicy(key, form) {
  const module = cgiModules[key];
  const requested = selectedMatrixPermissions(form);
  if (!requested.length) throw new Error(t('common.needPermission'));
  const values = {
    name: form.elements.name.value,
    description: form.elements.description.value,
  };
  if (state.editing?.id) {
    await cgi(module.service, { action: 'update', id: state.editing.id, name: values.name, description: values.description });
    const oldSet = new Set(state.editing.permissions || []);
    const newSet = new Set(requested);
    const add = requested.filter((item) => !oldSet.has(item));
    const remove = [...oldSet].filter((item) => !newSet.has(item));
    if (add.length) await cgi(module.service, { action: 'add_permission', id: state.editing.id, permissions: add.join(',') });
    if (remove.length) await cgi(module.service, { action: 'remove_permission', id: state.editing.id, permissions: remove.join(',') });
  } else {
    const data = await cgi(module.service, { action: 'add', name: values.name, description: values.description });
    await cgi(module.service, { action: 'add_permission', id: data.new_policy, permissions: requested.join(',') });
  }
}

async function saveAccount(key, form) {
  const module = cgiModules[key];
  const values = formValues(form, module.fields);
  const policies = values.policies || [];
  if (!policies.length && !state.editing) throw new Error(t('common.needRole'));
  if (state.editing) {
    const params = {
      action: 'update',
      id: state.editing.id,
      name: values.name,
      account: values.account,
      description: values.description,
      enable: values.enable,
    };
    if (values.password) params.password = values.password;
    await cgi(module.service, params);
    const oldSet = new Set((state.editing.policies || []).map(Number));
    const newSet = new Set(policies.map(Number));
    for (const id of newSet) {
      if (!oldSet.has(id)) await cgi(module.service, { action: 'add_policy', id: state.editing.id, policy: id });
    }
    for (const id of oldSet) {
      if (!newSet.has(id)) await cgi(module.service, { action: 'remove_policy', id: state.editing.id, policy: id });
    }
  } else {
    const data = await cgi(module.service, {
      action: 'add',
      name: values.name,
      account: values.account,
      password: values.password,
      default_policy: policies[0],
      description: values.description,
      enable: values.enable,
    });
    for (const id of policies.slice(1)) await cgi(module.service, { action: 'add_policy', id: data.new_account, policy: id });
  }
}

function bindTableButtons(key, kind) {
  document.querySelectorAll(`[data-edit][data-kind="${kind}"]`).forEach((button) => {
    button.addEventListener('click', () => {
      const rows = state.data[key] || [];
      openDrawer('form', rows.find((row) => String(row.id) === String(button.dataset.edit)));
    });
  });
  document.querySelectorAll(`[data-delete][data-kind="${kind}"]`).forEach((button) => {
    button.addEventListener('click', async () => {
      if (!confirm(t('common.confirmDelete'))) return;
      try {
        if (kind === 'cgi') await deleteCgiRow(key, button.dataset.delete);
        if (kind === 'document') await deleteDocumentRow(key, button.dataset.delete);
        if (kind === 'record') await deleteRecordRow(key, button.dataset.delete);
        setMessage('common.deleted');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  });
}

async function deleteCgiRow(key, id) {
  await cgi(cgiModules[key].service, { action: 'remove', id });
}

function renderRepairMetrics(rows) {
  const metrics = state.listSummary[REPAIR_PAGE_KEY]?.repair || repairMetrics(rows);
  return `
    <div class="repair-metrics">
      <div class="metric repair-metric-card"><span>${escapeHtml(t('repair.metric.open'))}</span><strong>${metrics.open}</strong></div>
      <div class="metric repair-metric-card"><span>${escapeHtml(t('repair.metric.urgent'))}</span><strong>${metrics.urgent}</strong></div>
      <div class="metric repair-metric-card ${metrics.overdue ? 'attention' : ''}"><span>${escapeHtml(t('repair.metric.overdue'))}</span><strong>${metrics.overdue}</strong></div>
      <div class="metric repair-metric-card"><span>${escapeHtml(t('repair.metric.doneMonth'))}</span><strong>${metrics.doneMonth}</strong></div>
    </div>
  `;
}

function renderStatusBadge(value) {
  const status = value || 'new';
  return `<span class="status-badge ${repairStatusClass(status)}">${escapeHtml(repairStatusLabel(status))}</span>`;
}

function renderUrgencyBadge(value) {
  const urgency = value || 'general';
  return `<span class="urgency-badge ${repairUrgencyClass(urgency)}">${escapeHtml(repairUrgencyLabel(urgency))}</span>`;
}

function renderRepairModule() {
  const rows = state.data[REPAIR_PAGE_KEY] || [];
  const view = tableViewForModule(REPAIR_PAGE_KEY);
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t(repairModule.titleKey))}</h2>
        <p>${escapeHtml(t(moduleDescriptionKey(REPAIR_PAGE_KEY)))}</p>
      </div>
      <button class="btn primary" id="new-row" ${canUseRepairAction('create') ? '' : 'disabled'}>${escapeHtml(t('action.createRepair'))}</button>
    </div>
    ${renderRepairMetrics(rows)}
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('module.repairList'))}</div>
      ${renderListToolbar(REPAIR_PAGE_KEY, view.total, view.allTotal)}
      ${renderRepairTable(view.pageRows, view.allTotal ? 'common.noResults' : 'repair.empty')}
      ${renderPagination(REPAIR_PAGE_KEY, view)}
    </section>
    ${renderDrawerIfNeeded(() => state.drawer === 'import' ? renderImportDrawer(REPAIR_PAGE_KEY) : renderRepairForm())}
  `);
  bindRepairModule();
}

function renderRepairTable(rows, emptyKey = 'repair.empty') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  return `
    <div class="table-wrap repair-table">
      ${renderStableTableStart(REPAIR_PAGE_KEY)}
        <thead>
          <tr>
            ${renderTableHeader(REPAIR_PAGE_KEY)}
            <th>${escapeHtml(t('common.actions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => {
            const data = repairData(row);
            const overdue = isRepairOverdue(row);
            return `
              <tr class="${overdue ? 'repair-row-overdue' : ''}">
                <td><strong class="repair-no">${escapeHtml(repairRequestNo(row))}</strong></td>
                <td>${renderStatusBadge(data.status)}</td>
                <td>${renderUrgencyBadge(data.urgency)}</td>
                <td>${escapeHtml(data.resident_name || '')}</td>
                <td>${escapeHtml(data.contact_phone || '')}</td>
                <td>${escapeHtml(data.address || '')}</td>
                <td>${escapeHtml(data.fault_location || '')}</td>
                <td>${escapeHtml(repairCategoryLabel(data.category))}</td>
                <td>${escapeHtml(data.request_date || '')}</td>
                <td>
                  <div class="repair-due">
                    <span>${escapeHtml(displayRepairDateTime(data.due_at))}</span>
                    ${overdue ? `<span class="overdue-chip">${escapeHtml(t('repair.overdue'))}</span>` : ''}
                  </div>
                </td>
                <td>${escapeHtml(data.assignee || '')}</td>
                <td>${row.file_path && canUseRepairAction('download') ? `
                  <div class="file-actions">
                    <button class="btn" data-repair-preview="${row.id}" data-filename="${escapeHtml(pathFileName(row.file_path) || `${REPAIR_PAGE_KEY}-${row.id}`)}">${escapeHtml(t('action.preview'))}</button>
                    <button class="btn" data-repair-download="${row.id}" data-filename="${escapeHtml(pathFileName(row.file_path) || `${REPAIR_PAGE_KEY}-${row.id}`)}">${escapeHtml(t('action.download'))}</button>
                  </div>
                ` : ''}</td>
                <td>
                  <div class="row-actions">
                    <button class="btn" data-repair-edit="${row.id}" ${canUseRepairAction('update') ? '' : 'disabled'}>${escapeHtml(t('action.followRepair'))}</button>
                    ${canUseRepairAction('delete') ? `<button class="btn danger" data-repair-delete="${row.id}">${escapeHtml(t('action.delete'))}</button>` : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function repairFieldValue(field, record = null) {
  if (record) {
    if (field.name === 'request_no') return repairRequestNo(record);
    const data = repairData(record);
    if (data[field.name] !== undefined && data[field.name] !== null) return data[field.name];
  }
  if (field.name === 'request_date') return localDateInput();
  if (field.name === 'status') return 'new';
  if (field.name === 'urgency') return 'general';
  if (field.name === 'category') return 'other';
  return '';
}

function renderRepairField(field) {
  const value = repairFieldValue(field, state.editing);
  const className = `form-field ${field.span === 2 ? 'span-2' : ''}`;
  if (field.type === 'textarea') {
    return `
      <div class="${className}">
        <label>${escapeHtml(t(field.labelKey))}</label>
        <textarea name="${field.name}">${escapeHtml(value)}</textarea>
      </div>
    `;
  }
  if (field.type === 'select') {
    const options = field.options();
    return `
      <div class="${className}">
        <label>${escapeHtml(t(field.labelKey))}</label>
        <select name="${field.name}">
          ${options.map((option) => `<option value="${escapeHtml(option.value)}" ${String(value) === String(option.value) ? 'selected' : ''}>${escapeHtml(t(option.labelKey))}</option>`).join('')}
        </select>
      </div>
    `;
  }
  return `
    <div class="${className}">
      <label>${escapeHtml(t(field.labelKey))}</label>
      <input name="${field.name}" type="${field.type || 'text'}" value="${escapeHtml(value)}" ${field.readonly ? 'readonly' : ''} ${field.type === 'number' ? 'step="0.01"' : ''} />
    </div>
  `;
}

function renderRepairForm() {
  return `
    <form id="repair-form" class="form repair-form">
      ${repairFieldSections.map((section) => `
        <fieldset class="repair-form-section">
          <legend>${escapeHtml(t(section.titleKey))}</legend>
          <div class="repair-form-grid">
            ${section.fields.map(renderRepairField).join('')}
          </div>
        </fieldset>
      `).join('')}
      <div class="form-field">
        <label>${escapeHtml(t('field.repairAttachment'))}</label>
        <input name="file" type="file" />
      </div>
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.save'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function repairFormValues(form) {
  const values = {};
  repairFields.forEach((field) => {
    const control = form.elements[field.name];
    if (!control) return;
    values[field.name] = field.type === 'number' && control.value !== '' ? Number(control.value) : control.value;
  });
  return values;
}

async function saveRepair(form) {
  const values = normalizeRepairValues(repairFormValues(form), !state.editing);
  const file = form.elements.file.files[0];
  let options;
  if (file) {
    const body = new FormData();
    body.append('param', JSON.stringify(values));
    body.append('file', file);
    options = { method: state.editing ? 'PUT' : 'POST', body };
  } else {
    options = { method: state.editing ? 'PUT' : 'POST', json: values };
  }
  const url = state.editing
    ? `/api/module-records/${REPAIR_RECORD_KEY}/${state.editing.id}`
    : `/api/module-records/${REPAIR_RECORD_KEY}`;
  const saved = await requestJson(url, options);
  if (!state.editing) await ensureRepairRequestNo(saved);
}

function bindRepairModule() {
  document.getElementById('new-row')?.addEventListener('click', () => openDrawer('form'));
  bindListToolbar(REPAIR_PAGE_KEY);
  bindImportForm(REPAIR_PAGE_KEY);
  bindCommonDrawer();

  const form = document.getElementById('repair-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        await saveRepair(event.currentTarget);
        setMessage('common.saved');
        await openModule(REPAIR_PAGE_KEY);
      } catch (error) {
        setError(error.message);
      }
    });
  }

  document.querySelectorAll('[data-repair-edit]').forEach((button) => {
    button.addEventListener('click', () => {
      const rows = state.data[REPAIR_PAGE_KEY] || [];
      openDrawer('form', rows.find((row) => String(row.id) === String(button.dataset.repairEdit)));
    });
  });
  document.querySelectorAll('[data-repair-delete]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!confirm(t('common.confirmDelete'))) return;
      try {
        await requestJson(`/api/module-records/${REPAIR_RECORD_KEY}/${button.dataset.repairDelete}`, { method: 'DELETE' });
        setMessage('common.deleted');
        await openModule(REPAIR_PAGE_KEY);
      } catch (error) {
        setError(error.message);
      }
    });
  });
  document.querySelectorAll('[data-repair-preview]').forEach((button) => {
    button.addEventListener('click', async () => {
      await openPreview({
        url: `/api/module-records/${REPAIR_RECORD_KEY}/${button.dataset.repairPreview}/file?audit_action=preview`,
        filename: button.dataset.filename || `${REPAIR_PAGE_KEY}-${button.dataset.repairPreview}`,
      });
    });
  });
  document.querySelectorAll('[data-repair-download]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        const blob = await requestJson(`/api/module-records/${REPAIR_RECORD_KEY}/${button.dataset.repairDownload}/file?audit_action=download`, { method: 'GET' });
        downloadBlob(blob, button.dataset.filename || `${REPAIR_PAGE_KEY}-${button.dataset.repairDownload}`);
      } catch (error) {
        setError(error.message);
      }
    });
  });
}

function renderDocumentModule(key) {
  const module = documentModules[key];
  const rows = state.data[key] || [];
  const view = tableViewForModule(key);
  const tags = state.lookups[key]?.tags || [];
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(t(module.titleKey))}</h2>
        <p>${escapeHtml(t(moduleDescriptionKey(key)))}</p>
      </div>
      <div class="actions">
        <button class="btn" id="manage-tags">${escapeHtml(t('action.manageTags'))}</button>
        <button class="btn primary" id="new-row">${escapeHtml(t('action.createFile'))}</button>
      </div>
    </div>
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('module.fileList'))}</div>
      ${renderListToolbar(key, view.total, view.allTotal)}
      ${renderDocumentTable(key, view.pageRows, tags, view.allTotal ? 'common.noResults' : 'common.emptyFile')}
      ${renderPagination(key, view)}
    </section>
    ${renderDrawerIfNeeded(() => state.drawer === 'tags' ? renderTagForm(tags) : state.drawer === 'import' ? renderImportDrawer(key) : renderDocumentForm(key, tags))}
  `);
  bindDocumentModule(key);
}

function renderDocumentForm(key, tags) {
  return `
    <form id="document-form" class="form">
      ${renderField({ name: 'title', labelKey: 'field.title' }, state.editing)}
      ${renderField({ name: 'description', labelKey: 'common.description', type: 'textarea' }, state.editing)}
      <div class="form-field">
        <label>${escapeHtml(t('common.tag'))}</label>
        <select name="tag">
          <option value="0">${escapeHtml(t('common.noTag'))}</option>
          ${tags.map((tag) => `<option value="${tag.id}" ${String(state.editing?.tag || 0) === String(tag.id) ? 'selected' : ''}>${escapeHtml(tag.name)}</option>`).join('')}
        </select>
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('common.file'))}</label>
        <input name="file" type="file" ${state.editing ? '' : 'required'} />
      </div>
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.save'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function renderTagForm(tags) {
  return `
    <form id="tag-form" class="form">
      <div class="tag-list">
        ${tags.map((tag) => `<span>${escapeHtml(tag.name)}</span>`).join('') || `<span>${escapeHtml(t('common.noTag'))}</span>`}
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('field.addTag'))}</label>
        <input name="name" />
      </div>
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('field.addTag'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function renderDocumentTable(key, rows, tags, emptyKey = 'common.emptyFile') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  const tagName = (id) => tags.find((tag) => String(tag.id) === String(id))?.name || '';
  return `
    <div class="table-wrap">
      ${renderStableTableStart(key)}
        <thead>
          <tr>
            ${renderTableHeader(key)}
            <th>${escapeHtml(t('common.actions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${row.id}</td>
              <td>${escapeHtml(row.title)}</td>
              <td>${escapeHtml(row.description)}</td>
              <td>${escapeHtml(tagName(row.tag))}</td>
              <td>${escapeHtml(row.upload_time ? new Date(row.upload_time * 1000).toLocaleString() : '')}</td>
              <td>${escapeHtml(row.user)}</td>
              <td>${row.file_path ? `
                <div class="file-actions">
                  <button class="btn" data-preview-document="${row.id}" data-path="${escapeHtml(row.file_path)}" data-filename="${escapeHtml(pathFileName(row.file_path))}">${escapeHtml(t('action.preview'))}</button>
                  <button class="btn" data-download="${row.id}" data-path="${escapeHtml(row.file_path)}">${escapeHtml(t('action.download'))}</button>
                </div>
              ` : ''}</td>
              <td>
                <div class="row-actions">
                  <button class="btn" data-edit="${row.id}" data-kind="document">${escapeHtml(t('action.edit'))}</button>
                  <button class="btn danger" data-delete="${row.id}" data-kind="document">${escapeHtml(t('action.delete'))}</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function bindDocumentModule(key) {
  const module = documentModules[key];
  document.getElementById('new-row')?.addEventListener('click', () => openDrawer('form'));
  document.getElementById('manage-tags')?.addEventListener('click', () => openDrawer('tags'));
  const documentForm = document.getElementById('document-form');
  if (documentForm) {
    documentForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const form = event.currentTarget;
        const payload = {
          action: state.editing ? 'update' : 'add',
          compact: 1,
          title: form.elements.title.value,
          description: form.elements.description.value,
          tag: Number(form.elements.tag.value || 0),
        };
        if (state.editing) payload.id = state.editing.id;
        const body = new FormData();
        body.append('param', JSON.stringify(payload));
        if (form.elements.file.files[0]) body.append('file', form.elements.file.files[0]);
        await requestJson(`/${module.service}.cgi`, { method: 'POST', body });
        setMessage('common.saved');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  }
  const tagForm = document.getElementById('tag-form');
  if (tagForm) {
    tagForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const name = event.currentTarget.elements.name.value;
        if (!name) return;
        await cgi(module.service, { action: 'add_tag', name });
        setMessage('common.tagCreated');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  }
  bindCommonDrawer();
  bindListToolbar(key);
  bindImportForm(key);
  bindTableButtons(key, 'document');
  document.querySelectorAll('[data-preview-document]').forEach((button) => {
    button.addEventListener('click', async () => {
      await openPreview({
        url: cgiUrl(module.service, { action: 'get_file', file_path: button.dataset.path, audit_action: 'preview' }),
        filename: button.dataset.filename || button.dataset.path.split('/').pop(),
        path: button.dataset.path,
      });
    });
  });
  document.querySelectorAll('[data-download]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        const blob = await requestJson(cgiUrl(module.service, { action: 'get_file', file_path: button.dataset.path, audit_action: 'download' }), { method: 'GET' });
        downloadBlob(blob, button.dataset.path.split('/').pop());
      } catch (error) {
        setError(error.message);
      }
    });
  });
}

async function deleteDocumentRow(key, id) {
  await cgi(documentModules[key].service, { action: 'remove', id });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function renderRecordModule(key) {
  const schema = state.recordSchemas[key];
  const rows = state.data[key] || [];
  const view = tableViewForModule(key);
  renderShell(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(trRaw(schema.title))}</h2>
        <p>${escapeHtml(t(moduleDescriptionKey(key)))}</p>
      </div>
      <button class="btn primary" id="new-row">${escapeHtml(t('action.createRecord'))}</button>
    </div>
    <section class="panel">
      <div class="panel-title">${escapeHtml(t('module.recordList'))}</div>
      ${renderListToolbar(key, view.total, view.allTotal)}
      ${renderRecordTable(key, view.pageRows, schema, view.allTotal ? 'common.noResults' : 'common.emptyRecord')}
      ${renderPagination(key, view)}
    </section>
    ${renderDrawerIfNeeded(() => state.drawer === 'import' ? renderImportDrawer(key) : renderRecordForm(schema))}
  `);
  bindRecordModule(key);
}

function renderRecordForm(schema) {
  const itemData = state.editing?.data || null;
  return `
    <form id="record-form" class="form">
      ${schema.fields.map((field) => renderField(field, itemData)).join('')}
      ${schema.file ? `<div class="form-field"><label>${escapeHtml(t('field.relatedFile'))}</label><input name="file" type="file" /></div>` : ''}
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.save'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function renderRecordTable(key, rows, schema, emptyKey = 'common.emptyRecord') {
  if (!rows.length) return `<div class="empty">${escapeHtml(t(emptyKey))}</div>`;
  return `
    <div class="table-wrap">
      ${renderStableTableStart(key)}
        <thead>
          <tr>
            ${renderTableHeader(key)}
            <th>${escapeHtml(t('common.actions'))}</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row) => `
            <tr>
              <td>${row.id}</td>
              ${schema.fields.slice(0, 7).map((field) => `<td>${escapeHtml(displayValue(row.data[field.name]))}</td>`).join('')}
              <td>${row.file_path ? `
                <div class="file-actions">
                  <button class="btn" data-record-preview="${row.id}" data-filename="${escapeHtml(pathFileName(row.file_path) || `${key}-${row.id}`)}">${escapeHtml(t('action.preview'))}</button>
                  <button class="btn" data-record-download="${row.id}" data-filename="${escapeHtml(pathFileName(row.file_path) || `${key}-${row.id}`)}">${escapeHtml(t('action.download'))}</button>
                </div>
              ` : ''}</td>
              <td>
                <div class="row-actions">
                  <button class="btn" data-edit="${row.id}" data-kind="record">${escapeHtml(t('action.edit'))}</button>
                  <button class="btn danger" data-delete="${row.id}" data-kind="record">${escapeHtml(t('action.delete'))}</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function bindRecordModule(key) {
  const schema = state.recordSchemas[key];
  document.getElementById('new-row')?.addEventListener('click', () => openDrawer('form'));
  const form = document.getElementById('record-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try {
        const values = formValues(form, schema.fields);
        let options;
        if (schema.file && form.elements.file.files[0]) {
          const body = new FormData();
          body.append('param', JSON.stringify(values));
          body.append('file', form.elements.file.files[0]);
          options = { method: state.editing ? 'PUT' : 'POST', body };
        } else {
          options = { method: state.editing ? 'PUT' : 'POST', json: values };
        }
        const url = state.editing ? `/api/module-records/${key}/${state.editing.id}` : `/api/module-records/${key}`;
        await requestJson(url, options);
        setMessage('common.saved');
        await openModule(key);
      } catch (error) {
        setError(error.message);
      }
    });
  }
  bindCommonDrawer();
  bindListToolbar(key);
  bindImportForm(key);
  bindTableButtons(key, 'record');
  document.querySelectorAll('[data-record-preview]').forEach((button) => {
    button.addEventListener('click', async () => {
      await openPreview({
        url: `/api/module-records/${key}/${button.dataset.recordPreview}/file?audit_action=preview`,
        filename: button.dataset.filename || `${key}-${button.dataset.recordPreview}`,
      });
    });
  });
  document.querySelectorAll('[data-record-download]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        const blob = await requestJson(`/api/module-records/${key}/${button.dataset.recordDownload}/file?audit_action=download`, { method: 'GET' });
        downloadBlob(blob, button.dataset.filename || `${key}-${button.dataset.recordDownload}`);
      } catch (error) {
        setError(error.message);
      }
    });
  });
}

async function deleteRecordRow(key, id) {
  await requestJson(`/api/module-records/${key}/${id}`, { method: 'DELETE' });
}

function renderImportResult(result) {
  if (!result) return '';
  return `
    <div class="import-result">
      <strong>${escapeHtml(t('import.resultTitle'))}</strong>
      <p>${escapeHtml(importSummary(result))}</p>
      ${result.errors.length ? `
        <div class="import-errors">
          ${result.errors.slice(0, 12).map((error) => `<div>${escapeHtml(formatText('import.errorLine', { row: error.row, message: error.message }))}</div>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderImportDrawer(key) {
  const schema = getModuleImportSchema(key);
  return `
    <form id="import-form" class="form">
      <p class="import-help">${escapeHtml(t(schema.helpKey))}</p>
      <div class="import-columns">
        ${schema.columns.map((column) => `<span>${escapeHtml(columnLabel(column))}</span>`).join('')}
      </div>
      <div class="form-field">
        <label>${escapeHtml(t('field.importFile'))}</label>
        <input name="file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required />
      </div>
      ${renderImportResult(state.importResult)}
      <div class="actions">
        <button class="btn primary" type="submit">${escapeHtml(t('action.startImport'))}</button>
        <button class="btn" type="button" id="cancel-edit">${escapeHtml(t('action.cancel'))}</button>
      </div>
    </form>
  `;
}

function bindImportForm(key) {
  const form = document.getElementById('import-form');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = event.currentTarget.elements.file.files[0];
    if (!file) {
      setError(t('import.needFile'));
      return;
    }
    try {
      const rows = await excelObjectsFromFile(file);
      const result = await importRows(key, rows);
      await reloadActiveModule();
      state.drawer = 'import';
      state.editing = null;
      state.importResult = result;
      setMessageText(importSummary(result));
      render();
    } catch (error) {
      setError(error.message);
    }
  });
}

function renderDrawerIfNeeded(contentRenderer) {
  if (!state.drawer) return '';
  const title = drawerTitle();
  return `
    <div class="drawer-backdrop" role="presentation">
      <aside class="drawer ${isRepairModule(state.active) ? 'repair-drawer' : ''}" role="dialog" aria-modal="true">
        <div class="drawer-head">
          <h3>${escapeHtml(title)}</h3>
          <button class="btn" id="drawer-close" type="button">${escapeHtml(t('action.close'))}</button>
        </div>
        ${contentRenderer()}
      </aside>
    </div>
  `;
}

function drawerTitle() {
  if (state.drawer === 'import') return t('action.importCsv');
  if (state.drawer === 'tags') return t('action.manageTags');
  if (state.drawer === 'device-history') return t('device.history');
  if (isRepairModule(state.active) && state.editing) return t('action.followRepair');
  if (isRepairModule(state.active)) return t('action.createRepair');
  if (state.editing) return t('action.edit');
  if (state.active === 'policies') return t('action.createRole');
  if (state.active === 'accounts') return t('action.createAccount');
  if (documentModules[state.active]) return t('action.createFile');
  if (state.recordSchemas[state.active]) return t('action.createRecord');
  return t('action.create');
}

function bindCommonDrawer() {
  document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);
  document.getElementById('cancel-edit')?.addEventListener('click', closeDrawer);
}

function renderPreviewBody(preview) {
  if (!preview || preview.status === 'loading') {
    return `<div class="preview-message">${escapeHtml(t('preview.loading'))}</div>`;
  }
  if (preview.status === 'error') {
    return `
      <div class="preview-message error">
        <strong>${escapeHtml(t('preview.loadFailed'))}</strong>
        <span>${escapeHtml(preview.message || '')}</span>
      </div>
    `;
  }
  if (preview.status === 'unsupported') {
    return `
      <div class="preview-message">
        <strong>${escapeHtml(t('preview.unsupportedTitle'))}</strong>
        <span>${escapeHtml(t('preview.unsupportedDesc'))}</span>
      </div>
    `;
  }
  if (preview.kind === 'pdf') {
    return `<iframe class="preview-frame" src="${escapeHtml(preview.objectUrl)}" title="${escapeHtml(preview.filename)}"></iframe>`;
  }
  if (preview.kind === 'image') {
    return `<div class="preview-image-wrap"><img src="${escapeHtml(preview.objectUrl)}" alt="${escapeHtml(preview.filename)}" /></div>`;
  }
  if (preview.kind === 'text') {
    return `
      ${preview.truncated ? `<div class="preview-truncated">${escapeHtml(t('preview.textTruncated'))}</div>` : ''}
      <pre class="preview-text">${escapeHtml(preview.text || '')}</pre>
    `;
  }
  return '';
}

function renderPreviewModal() {
  const preview = state.preview;
  if (!preview) return '';
  const canDownload = preview.blob;
  return `
    <div class="preview-backdrop" data-preview-backdrop="true">
      <section class="preview-modal" role="dialog" aria-modal="true">
        <div class="preview-head">
          <div>
            <h3>${escapeHtml(t('action.preview'))}</h3>
            <span>${escapeHtml(preview.filename || t('common.file'))}</span>
          </div>
          <button class="btn" id="preview-close" type="button">${escapeHtml(t('action.close'))}</button>
        </div>
        <div class="preview-body">
          ${renderPreviewBody(preview)}
        </div>
        <div class="preview-foot">
          ${canDownload ? `<button class="btn primary" id="preview-download" type="button">${escapeHtml(t('action.download'))}</button>` : ''}
          <button class="btn" id="preview-close-bottom" type="button">${escapeHtml(t('action.close'))}</button>
        </div>
      </section>
    </div>
  `;
}

function bindPreviewModal() {
  document.getElementById('preview-close')?.addEventListener('click', closePreview);
  document.getElementById('preview-close-bottom')?.addEventListener('click', closePreview);
  document.getElementById('preview-download')?.addEventListener('click', () => {
    if (state.preview?.blob) downloadBlob(state.preview.blob, state.preview.filename);
  });
  document.querySelector('[data-preview-backdrop]')?.addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closePreview();
  });
}

function render() {
  if (!state.token) {
    renderLogin();
    return;
  }
  if (state.active === 'dashboard') {
    renderDashboard();
    return;
  }
  if (state.active === AUDIT_PAGE_KEY) {
    renderAuditLogs();
    return;
  }
  if (state.active === INTEGRATION_PAGE_KEY) {
    renderIntegrationPage();
    return;
  }
  if (cgiModules[state.active]) {
    renderCgiModule(state.active);
    return;
  }
  if (isRepairModule(state.active)) {
    renderRepairModule();
    return;
  }
  if (documentModules[state.active]) {
    renderDocumentModule(state.active);
    return;
  }
  if (state.recordSchemas[state.active]) {
    renderRecordModule(state.active);
    return;
  }
  renderDashboard();
}

async function bootstrap() {
  if (!state.token) {
    renderLogin();
    return;
  }
  try {
    const info = await cgi('LoginManageService', { action: 'check_token', token: state.token });
    state.user = info.name;
    state.permissions = info.permissions || [];
    localStorage.setItem('teamwork_permissions', JSON.stringify(state.permissions));
    await loadRecordSchemas();
    await loadDashboard();
    render();
  } catch (_error) {
    await logout();
  }
}

bootstrap();
