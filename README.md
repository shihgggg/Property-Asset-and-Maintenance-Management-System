# 物业资产与维运管理系统

根据 `apimd档案` 与需求 PDF 建立的前后端原型系统，系统名称统一为「物业资产与维运管理系统」。

## 结构

- `backend/`: FastAPI + SQLite 后端，保留 API 文件中的 `.cgi?action=...` 介面。
- `frontend/`: 静态管理前端，由后端直接提供。
- `backend/storage/`: 上传文件存放目录。
- `backend/data/`: SQLite 数据库目录。

## 已覆盖范围

- 登录、Token 检查、Token 刷新。
- 角色权限与账号管理。
- 楼层、空间类型、空间、系统分类、设备类型、纳管设备。
- 资产管理制度、维护计划、协约厂商、CRMP、LTMP 等文件型服务，含标签与上传下载。
- PDF 中没有独立 API md 的模块，以 `/api/module-records/*` 形式实现：
  - 租赁设备清单、设备租赁记录、空间租赁记录。
  - 管理绩效评估、质量管理制度。
  - 管理分区、人事管理分区、勤务管理分区、人员专业证照、工作记录。
- 前端支援繁体中文、简体中文、英文，并会记忆使用者选择。
- 清单采用后端分页、检索、栏位筛选与排序，Excel 汇入会整批验证后以单一交易写入。
- 纳管设备支援外部监控、心跳失联判断、状态历史、设备健康总览与共享 API Key。

## 设备监控 API

系统管理员或物业主管可从「权限与账号 > API 对接」建立或轮换共享 API Key，并下载 OpenAPI 规格。正式端点为：

- `GET /api/integrations/v1/devices`
- `PATCH /api/integrations/v1/devices/{serial_number}/status`
- `POST /api/integrations/v1/device-status/batch`

请求使用 `Authorization: Bearer <API_KEY>`。API Key 只在建立或轮换时显示一次，数据库仅保存 SHA-256 哈希。

## 启动

```powershell
cd D:\shih\物管系统开发\teamwork_space_system\backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn app.main:app --reload --host 127.0.0.1 --port 8010
```

打开：

- 前端：`http://127.0.0.1:8010/`
- Swagger：`http://127.0.0.1:8010/docs`

本机若沿用既有后台虚拟环境，也可在 `backend` 目录执行：

```powershell
D:\shih\物管系统开发\teamwork_backend\teamwork_backend\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8010
```

默认账号：

- account: `admin`
- password: `admin`
