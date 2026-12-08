"""Header Content-Disposition cho tên tệp bất kỳ (RFC 6266 + RFC 5987).

Bản gốc. Service trả tệp tải về mang bản sao y hệt ở ``app/services/content_disposition.py``;
``scripts/verify-content-disposition.py --sync`` chép, chạy không tham số để kiểm.

Vì sao (04/11/2026): header HTTP chỉ mã hoá được latin-1. ``f'attachment; filename="{name}"'``
với tên tiếng Việt ("Hợp đồng xử lý dữ liệu.pdf") làm Starlette ném UnicodeEncodeError → tải về
500 (DPA của vendor, bằng chứng consent, đính kèm hồ sơ, báo cáo, RoPA...). Dấu ``"`` hay xuống
dòng trong tên còn phá cú pháp header.

Kết quả: ``attachment; filename="<ASCII thay thế>"; filename*=UTF-8''<tên gốc mã hoá %>``.
Trình duyệt hiện đại và utils/authDownload.ts của portal dùng ``filename*`` (giữ nguyên tiếng
Việt); máy khách cũ dùng bản ASCII.
"""
from __future__ import annotations

import re
import unicodedata
from urllib.parse import quote

_UNSAFE_ASCII = re.compile(r"[^A-Za-z0-9._ ()\[\]+,-]+")


def ascii_filename(filename: str, default: str = "download") -> str:
    """Bản ASCII của tên tệp: bỏ dấu tiếng Việt (đ → d), ký tự lạ thành ``_``."""
    name = (filename or "").replace("đ", "d").replace("Đ", "D")
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    name = _UNSAFE_ASCII.sub("_", name).strip(" ._")
    return name or default


def content_disposition(filename: str, disposition: str = "attachment") -> str:
    """Giá trị header ``Content-Disposition`` an toàn cho mọi tên tệp."""
    original = re.sub(r"[\x00-\x1f\x7f]+", " ", filename or "").strip() or "download"
    fallback = ascii_filename(original)
    if fallback == original:
        return f'{disposition}; filename="{fallback}"'
    return f"{disposition}; filename=\"{fallback}\"; filename*=UTF-8''{quote(original, safe='')}"
