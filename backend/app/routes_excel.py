from __future__ import annotations

from datetime import date, datetime
from io import BytesIO
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import StreamingResponse
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .audit import record_audit
from .database import get_db
from .security import account_from_token, bearer_token


router = APIRouter(prefix="/api/excel", tags=["excel"])

XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


class ExcelColumn(BaseModel):
    key: str
    label: str


class ExcelExportPayload(BaseModel):
    filename: str = "export.xlsx"
    sheet_name: str = "Sheet1"
    columns: list[ExcelColumn]
    rows: list[dict[str, object]] = []


def require_login(authorization: str | None, db: Session):
    return account_from_token(db, bearer_token(authorization))


def normalize_header(value: object) -> str:
    return str(value or "").replace("\ufeff", "").strip().lower()


def clean_sheet_name(value: str) -> str:
    invalid_chars = set('[]:*?/\\')
    cleaned = "".join("_" if char in invalid_chars else char for char in value).strip()
    return (cleaned or "Sheet1")[:31]


def excel_value(value: object) -> object:
    if value is None:
        return ""
    if isinstance(value, (str, int, float, bool, datetime, date)):
        return value
    if isinstance(value, list):
        return " | ".join(str(item) for item in value)
    return str(value)


def json_value(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.isoformat(timespec="minutes")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


@router.post("/export")
def export_excel(payload: ExcelExportPayload, request: Request, authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    account = require_login(authorization, db)
    if not payload.columns:
        raise HTTPException(status_code=400, detail="Missing columns")

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = clean_sheet_name(payload.sheet_name)
    sheet.freeze_panes = "A2"

    header_fill = PatternFill("solid", fgColor="F5F7FA")
    for index, column in enumerate(payload.columns, start=1):
        cell = sheet.cell(row=1, column=index, value=column.label)
        cell.font = Font(bold=True)
        cell.fill = header_fill

    for row_index, row in enumerate(payload.rows, start=2):
        for column_index, column in enumerate(payload.columns, start=1):
            sheet.cell(row=row_index, column=column_index, value=excel_value(row.get(column.key, "")))

    sheet.auto_filter.ref = sheet.dimensions
    for column_index, column in enumerate(payload.columns, start=1):
        values = [column.label, *[excel_value(row.get(column.key, "")) for row in payload.rows[:100]]]
        width = min(max(len(str(value)) for value in values) + 2, 42)
        sheet.column_dimensions[get_column_letter(column_index)].width = width

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    filename = payload.filename if payload.filename.lower().endswith(".xlsx") else f"{payload.filename}.xlsx"
    disposition = f"attachment; filename*=UTF-8''{quote(filename)}"
    record_audit(db, account, action="export", module_key="excel", target_type="workbook", target_label=filename, request=request)
    return StreamingResponse(output, media_type=XLSX_MEDIA_TYPE, headers={"Content-Disposition": disposition})


@router.post("/read")
async def read_excel(request: Request, file: UploadFile = File(...), authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    account = require_login(authorization, db)
    if not (file.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Only .xlsx files are supported")

    content = await file.read()
    workbook = load_workbook(BytesIO(content), read_only=True, data_only=True)
    sheet = workbook.active
    row_iterator = sheet.iter_rows(values_only=True)
    first_row = next(row_iterator, None)
    if first_row is None:
        return {"headers": [], "rows": []}

    headers = [json_value(value) for value in first_row]
    normalized_headers = [normalize_header(value) for value in headers]
    items: list[dict[str, object]] = []
    for row_number, values in enumerate(row_iterator, start=2):
        if row_number > 20_001:
            raise HTTPException(status_code=413, detail="Workbook exceeds the 20,000-row import limit")
        raw = [json_value(value) for value in values]
        if not any(str(value).strip() for value in raw):
            continue
        item: dict[str, object] = {"__raw": raw}
        for index, header in enumerate(normalized_headers):
            if header:
                item[header] = raw[index] if index < len(raw) else ""
        items.append(item)

    record_audit(db, account, action="import_validate", module_key="excel", target_type="workbook", target_label=file.filename or "", request=request)
    return {"headers": headers, "rows": items}
