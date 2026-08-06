from __future__ import annotations

import json
from datetime import datetime

from sqlalchemy.orm import Session

from .catalog import ALL_PERMISSIONS
from .models import Account, Device, DeviceType, DocumentTag, Floor, ModuleRecord, Policy, Space, SpaceType, SystemCategory
from .security import hash_password


def _permissions_from_groups(groups: dict[str, list[str]]) -> list[str]:
    permission_groups = {
        "access": {
            "view": ["PolicyManage:ListAll", "AccountManage:ListAll", "AuditLogManage:ListAll", "IntegrationManage:ListAll"],
            "create": ["PolicyManage:CreatePolicy", "AccountManage:CreateAccount"],
            "update": ["PolicyManage:UpdatePolicy", "AccountManage:UpdateAccount"],
            "delete": ["PolicyManage:RemovePolicy", "AccountManage:RemoveAccount"],
            "tags": ["PolicyManage:AddPermission", "PolicyManage:RemovePermission", "AccountManage:AssignPolicy", "AccountManage:RemovePolicy"],
        },
        "asset_base": {
            "view": ["FloorManage:ListAll", "SpaceTypeManage:ListAll", "SpaceManage:ListAll", "SystemCategoryManage:ListAll", "DeviceTypeManage:ListAll"],
            "create": ["FloorManage:AddFloor", "SpaceTypeManage:AddSpaceType", "SpaceManage:AddSpace", "SystemCategoryManage:AddCategory", "DeviceTypeManage:AddDeviceType"],
            "update": ["FloorManage:UpdateFloor", "SpaceTypeManage:UpdateSpaceType", "SpaceManage:UpdateSpace", "SystemCategoryManage:UpdateCategory", "DeviceTypeManage:UpdateDeviceType"],
            "delete": ["FloorManage:RemoveFloor", "SpaceTypeManage:RemoveSpaceType", "SpaceManage:RemoveSpace", "SystemCategoryManage:RemoveCategory", "DeviceTypeManage:RemoveDeviceType"],
        },
        "device": {
            "view": ["DeviceManage:ListAll"],
            "create": ["DeviceManage:AddDevice"],
            "update": ["DeviceManage:UpdateDevice"],
            "delete": ["DeviceManage:RemoveDevice"],
        },
        "integration": {
            "view": ["IntegrationManage:ListAll"],
            "update": ["IntegrationManage:RotateKey", "DeviceManage:ConfigureMonitoring"],
        },
        "asset_docs": {
            "view": ["AssetRegulationManage:ListAll"],
            "create": ["AssetRegulationManage:AddAssetRegulation"],
            "update": ["AssetRegulationManage:UpdateAssetRegulation"],
            "delete": ["AssetRegulationManage:RemoveAssetRegulation"],
            "download": ["AssetRegulationManage:DownloadAssetRegulation"],
            "tags": ["AssetRegulationManage:CreateTag", "AssetRegulationManage:UpdateTag", "AssetRegulationManage:RemoveTag"],
        },
        "maintenance_docs": {
            "view": ["MaintenanceRegulationManage:ListAll", "ContractorRegulationManage:ListAll", "CRMPManage:ListAll", "LTMPManage:ListAll"],
            "create": ["MaintenanceRegulationManage:AddRegulation", "ContractorRegulationManage:AddRegulation", "CRMPManage:AddPlan", "LTMPManage:AddPlan"],
            "update": ["MaintenanceRegulationManage:UpdateRegulation", "ContractorRegulationManage:UpdateRegulation", "CRMPManage:UpdatePlan", "LTMPManage:UpdatePlan"],
            "delete": ["MaintenanceRegulationManage:RemoveRegulation", "ContractorRegulationManage:RemoveRegulation", "CRMPManage:RemovePlan", "LTMPManage:RemovePlan"],
            "download": ["MaintenanceRegulationManage:DownloadRegulation", "ContractorRegulationManage:DownloadRegulation", "CRMPManage:DownloadPlan", "LTMPManage:DownloadPlan"],
            "tags": ["MaintenanceRegulationManage:CreateTag", "MaintenanceRegulationManage:UpdateTag", "MaintenanceRegulationManage:RemoveTag", "ContractorRegulationManage:CreateTag", "ContractorRegulationManage:UpdateTag", "ContractorRegulationManage:RemoveTag", "CRMPManage:CreateTag", "CRMPManage:UpdateTag", "CRMPManage:RemoveTag", "LTMPManage:CreateTag", "LTMPManage:UpdateTag", "LTMPManage:RemoveTag"],
        },
        "records": {
            "view": ["ModuleRecords:ListAll"],
            "create": ["ModuleRecords:Create"],
            "update": ["ModuleRecords:Update"],
            "delete": ["ModuleRecords:Remove"],
            "download": ["ModuleRecords:Download"],
        },
    }
    permissions: set[str] = set()
    for group, actions in groups.items():
        for action in actions:
            permissions.update(permission_groups[group][action])
    return sorted(permissions)


def ensure_role_templates(db: Session) -> None:
    templates = {
        "系统管理员": ("完整系统权限", sorted(ALL_PERMISSIONS)),
        "物业主管": ("日常管理与审核角色", _permissions_from_groups({
            "access": ["view"],
            "asset_base": ["view", "create", "update", "delete"],
            "device": ["view", "create", "update", "delete"],
            "integration": ["view", "update"],
            "asset_docs": ["view", "create", "update", "delete", "download", "tags"],
            "maintenance_docs": ["view", "create", "update", "delete", "download", "tags"],
            "records": ["view", "create", "update", "delete", "download"],
        })),
        "资产维运人员": ("资产与维运执行角色", _permissions_from_groups({
            "asset_base": ["view", "update"],
            "device": ["view", "create", "update"],
            "asset_docs": ["view", "download"],
            "maintenance_docs": ["view", "download"],
            "records": ["view", "create", "update", "download"],
        })),
        "文件发布人员": ("制度与计划文件维护角色", _permissions_from_groups({
            "asset_docs": ["view", "create", "update", "download", "tags"],
            "maintenance_docs": ["view", "create", "update", "download", "tags"],
            "records": ["view", "create", "update", "download"],
        })),
        "只读访客": ("只读浏览角色", _permissions_from_groups({
            "asset_base": ["view"],
            "device": ["view"],
            "asset_docs": ["view", "download"],
            "maintenance_docs": ["view", "download"],
            "records": ["view"],
        })),
    }
    changed = False
    for name, (description, permissions) in templates.items():
        if db.query(Policy).filter(Policy.name == name).first():
            continue
        db.add(Policy(name=name, description=description, permissions_csv=",".join(permissions)))
        changed = True
    if changed:
        db.commit()

    management_permissions = {
        "AuditLogManage:ListAll",
        "IntegrationManage:ListAll",
        "IntegrationManage:RotateKey",
        "DeviceManage:ConfigureMonitoring",
    }
    for role_name in ["系统管理员", "系統管理員", "物业主管", "物業主管"]:
        role = db.query(Policy).filter(Policy.name == role_name).first()
        if not role:
            continue
        existing = {item.strip() for item in role.permissions_csv.split(",") if item.strip()}
        if not management_permissions.issubset(existing):
            existing.update(management_permissions)
            role.permissions_csv = ",".join(sorted(existing))
            changed = True
    if changed:
        db.commit()


def seed_data(db: Session) -> None:
    if db.query(Policy).count() == 0:
        admin_policy = Policy(
            name="系统管理员",
            description="系统管理员",
            permissions_csv=",".join(ALL_PERMISSIONS),
        )
        viewer_policy = Policy(
            name="只读访客",
            description="只读浏览角色",
            permissions_csv=",".join(permission for permission in ALL_PERMISSIONS if permission.endswith(":ListAll")),
        )
        db.add_all([admin_policy, viewer_policy])
        db.commit()

    ensure_role_templates(db)

    if db.query(Account).count() == 0:
        admin_policy = db.query(Policy).filter(Policy.name == "系统管理员").first()
        admin = Account(
            name="Administrator",
            account="admin",
            password_hash=hash_password("admin"),
            password_plain="admin",
            description="初始管理员",
            enable=True,
        )
        if admin_policy:
            admin.policies.append(admin_policy)
        db.add(admin)
        db.commit()

    if db.query(Floor).count() == 0:
        db.add_all([
            Floor(name="1楼", short_code="1F", description="主要服务楼层"),
            Floor(name="2楼", short_code="2F", description="会议与办公空间"),
            Floor(name="15楼", short_code="15F", description="公共休憩空间"),
        ])
        db.commit()

    if db.query(SpaceType).count() == 0:
        db.add_all([
            SpaceType(name="会议室", short_code="meet"),
            SpaceType(name="走道", short_code="corridor"),
            SpaceType(name="空中花园", short_code="garden"),
        ])
        db.commit()

    if db.query(Space).count() == 0:
        floor_1 = db.query(Floor).filter(Floor.short_code == "1F").first()
        floor_2 = db.query(Floor).filter(Floor.short_code == "2F").first()
        floor_15 = db.query(Floor).filter(Floor.short_code == "15F").first()
        meeting = db.query(SpaceType).filter(SpaceType.short_code == "meet").first()
        garden = db.query(SpaceType).filter(SpaceType.short_code == "garden").first()
        spaces = []
        if floor_1 and meeting:
            spaces.append(Space(name="大厅会议室", type=meeting.id, floor_id=floor_1.id, short_code="BM", description="", rent=True, rent_price_info="每小时 50 元", space_code="1F-meetBM"))
        if floor_2 and meeting:
            spaces.append(Space(name="协作会议室", type=meeting.id, floor_id=floor_2.id, short_code="A", description="", rent=True, rent_price_info="每小时 80 元", space_code="2F-meetA"))
        if floor_15 and garden:
            spaces.append(Space(name="空中花园", type=garden.id, floor_id=floor_15.id, short_code="AG", description="", rent=False, rent_price_info="", space_code="15F-gardenAG"))
        db.add_all(spaces)
        db.commit()

    if db.query(SystemCategory).count() == 0:
        db.add_all([
            SystemCategory(name="消防系统", short_code="fire", description=""),
            SystemCategory(name="电气系统", short_code="elec", description=""),
            SystemCategory(name="给水系统", short_code="water", description=""),
        ])
        db.commit()

    if db.query(DeviceType).count() == 0:
        db.add_all([
            DeviceType(name="红外线感测器", short_code="sensor", description=""),
            DeviceType(name="综合消防栓箱", short_code="hydrant", description=""),
            DeviceType(name="小型送风机", short_code="sair", description=""),
        ])
        db.commit()

    if db.query(Device).count() == 0:
        space = db.query(Space).filter(Space.space_code == "1F-meetBM").first()
        category = db.query(SystemCategory).filter(SystemCategory.short_code == "fire").first()
        device_type = db.query(DeviceType).filter(DeviceType.short_code == "sensor").first()
        if space and category and device_type:
            short_code = f"{category.short_code}-{device_type.short_code}-001"
            db.add(Device(
                floor_id=space.floor_id,
                space_id=space.id,
                serial_number="001",
                short_code=short_code,
                device_code=f"{space.space_code}-{short_code}",
                system_category_id=category.id,
                device_type=device_type.id,
                device_name="大厅红外线感测器",
                description="",
                status="正常运转",
            ))
            db.commit()

    if db.query(DocumentTag).count() == 0:
        for service_key in ["asset_regulation", "maintenance_regulation", "contractor_regulation", "crmp", "ltmp"]:
            db.add(DocumentTag(service_key=service_key, name="默认分类"))
        db.commit()

    if db.query(ModuleRecord).count() == 0:
        now = datetime.utcnow()
        samples = [
            ("rental_equipment", {"containing_space": "1F 大厅", "current_location": "设备柜 A", "device_name": "投影机", "total_quantity": 6, "stock_quantity": 4, "category_code": "LT135", "rent_price_info": "每日 200 元"}),
            ("space_rentals", {"apply_time": "", "rental_time": "", "due_time": "", "space_name": "协作会议室", "space_code": "2F-meetA", "applicant": "王小明", "floor_name": "2楼", "return_time": "", "return_status": "良好", "rental_fee": 80}),
            ("work_records", {"record_time": "", "subject": "例行巡检", "content": "消防与照明设备检查", "recorder": "Administrator", "work_type_tag": "巡检", "unit_tag": "维运"}),
        ]
        for module_key, data in samples:
            db.add(ModuleRecord(module_key=module_key, data_json=json.dumps(data, ensure_ascii=False), user="Administrator", created_at=now, updated_at=now))
        db.commit()
