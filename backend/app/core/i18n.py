"""Backend message localisation (vi / en / ko / zh).

API errors are raised as `AppError(status, code, **params)`. The exception
handler renders `{"detail": <localised text>, "code": <code>}` in the language
chosen by `?lang=` or the `Accept-Language` header, falling back to English.
"""
from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import Request
from fastapi.responses import JSONResponse

SUPPORTED = ("vi", "en", "ko", "zh")
FALLBACK = "en"

MESSAGES: Dict[str, Dict[str, str]] = {
    "auth.invalid_credentials": {
        "en": "Incorrect email or password.",
        "vi": "Email hoặc mật khẩu không đúng.",
        "ko": "이메일 또는 비밀번호가 올바르지 않습니다.",
        "zh": "邮箱或密码不正确。",
    },
    "auth.locked": {
        "en": "Too many failed attempts. Try again in {minutes} minutes.",
        "vi": "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau {minutes} phút.",
        "ko": "로그인 실패가 너무 많습니다. {minutes}분 후에 다시 시도하세요.",
        "zh": "失败次数过多，请在 {minutes} 分钟后重试。",
    },
    "auth.inactive": {
        "en": "This account is disabled.",
        "vi": "Tài khoản đã bị vô hiệu hoá.",
        "ko": "비활성화된 계정입니다.",
        "zh": "该账户已被停用。",
    },
    "auth.not_authenticated": {
        "en": "Not authenticated.",
        "vi": "Chưa đăng nhập.",
        "ko": "인증되지 않았습니다.",
        "zh": "未认证。",
    },
    "auth.invalid_token": {
        "en": "Invalid or expired token.",
        "vi": "Token không hợp lệ hoặc đã hết hạn.",
        "ko": "유효하지 않거나 만료된 토큰입니다.",
        "zh": "令牌无效或已过期。",
    },
    "auth.forbidden": {
        "en": "You do not have permission to perform this action.",
        "vi": "Bạn không có quyền thực hiện thao tác này.",
        "ko": "이 작업을 수행할 권한이 없습니다.",
        "zh": "您无权执行此操作。",
    },
    "auth.wrong_password": {
        "en": "Current password is incorrect.",
        "vi": "Mật khẩu hiện tại không đúng.",
        "ko": "현재 비밀번호가 올바르지 않습니다.",
        "zh": "当前密码不正确。",
    },
    "auth.weak_password": {
        "en": "Password must be at least {min} characters and contain letters and digits.",
        "vi": "Mật khẩu phải có ít nhất {min} ký tự, gồm cả chữ và số.",
        "ko": "비밀번호는 최소 {min}자 이상이며 문자와 숫자를 포함해야 합니다.",
        "zh": "密码至少需要 {min} 个字符，并包含字母和数字。",
    },
    "apikey.invalid": {
        "en": "Invalid or revoked API key.",
        "vi": "API key không hợp lệ hoặc đã bị thu hồi.",
        "ko": "유효하지 않거나 폐기된 API 키입니다.",
        "zh": "API 密钥无效或已被撤销。",
    },
    "apikey.missing_scope": {
        "en": "API key lacks the required scope: {scope}.",
        "vi": "API key thiếu quyền: {scope}.",
        "ko": "API 키에 필요한 권한이 없습니다: {scope}.",
        "zh": "API 密钥缺少所需权限：{scope}。",
    },
    "common.not_found": {
        "en": "{resource} not found.",
        "vi": "Không tìm thấy {resource}.",
        "ko": "{resource}을(를) 찾을 수 없습니다.",
        "zh": "未找到{resource}。",
    },
    "common.conflict": {
        "en": "{resource} already exists.",
        "vi": "{resource} đã tồn tại.",
        "ko": "{resource}이(가) 이미 존재합니다.",
        "zh": "{resource}已存在。",
    },
    "common.invalid_value": {
        "en": "Invalid value for {field}.",
        "vi": "Giá trị không hợp lệ cho trường {field}.",
        "ko": "{field}의 값이 올바르지 않습니다.",
        "zh": "{field} 的值无效。",
    },
    "user.self_action": {
        "en": "You cannot disable or delete your own account.",
        "vi": "Bạn không thể vô hiệu hoá hoặc xoá chính tài khoản của mình.",
        "ko": "자신의 계정은 비활성화하거나 삭제할 수 없습니다.",
        "zh": "不能停用或删除自己的账户。",
    },
    "consent.purpose_inactive": {
        "en": "Purpose {purpose} is not active.",
        "vi": "Mục đích {purpose} đang không hoạt động.",
        "ko": "목적 {purpose}이(가) 활성 상태가 아닙니다.",
        "zh": "目的 {purpose} 未启用。",
    },
    "consent.purpose_in_use": {
        "en": "Purpose is referenced by consents; deactivate it instead.",
        "vi": "Mục đích đang được sử dụng bởi các đồng thuận; hãy ngừng kích hoạt thay vì xoá.",
        "ko": "동의에서 사용 중인 목적입니다. 삭제 대신 비활성화하세요.",
        "zh": "该目的已被同意记录引用，请改为停用。",
    },
    "consent.already_withdrawn": {
        "en": "Consent is already withdrawn.",
        "vi": "Đồng thuận đã được rút trước đó.",
        "ko": "이미 철회된 동의입니다.",
        "zh": "该同意已被撤回。",
    },
    "dsar.invalid_transition": {
        "en": "Cannot change status from {from_status} to {to_status}.",
        "vi": "Không thể chuyển trạng thái từ {from_status} sang {to_status}.",
        "ko": "상태를 {from_status}에서 {to_status}(으)로 변경할 수 없습니다.",
        "zh": "无法将状态从 {from_status} 更改为 {to_status}。",
    },
    "dsar.form_inactive": {
        "en": "This request form is not available.",
        "vi": "Biểu mẫu yêu cầu này hiện không khả dụng.",
        "ko": "이 요청 양식은 사용할 수 없습니다.",
        "zh": "该请求表单不可用。",
    },
    "dsar.type_not_allowed": {
        "en": "Request type {type} is not enabled on this form.",
        "vi": "Loại yêu cầu {type} không được bật trên biểu mẫu này.",
        "ko": "이 양식에서 요청 유형 {type}은(는) 사용할 수 없습니다.",
        "zh": "此表单未启用请求类型 {type}。",
    },
    "dsar.field_required": {
        "en": "Field {field} is required.",
        "vi": "Trường {field} là bắt buộc.",
        "ko": "{field} 필드는 필수입니다.",
        "zh": "字段 {field} 为必填项。",
    },
    "dsar.tracking_failed": {
        "en": "Ticket number or tracking code is incorrect.",
        "vi": "Mã yêu cầu hoặc mã tra cứu không đúng.",
        "ko": "티켓 번호 또는 조회 코드가 올바르지 않습니다.",
        "zh": "工单号或查询码不正确。",
    },
    "cookie.origin_not_allowed": {
        "en": "Origin not allowed for this domain.",
        "vi": "Origin không được phép cho tên miền này.",
        "ko": "이 도메인에 허용되지 않은 출처입니다.",
        "zh": "此域名不允许该来源。",
    },
    "cookie.domain_inactive": {
        "en": "Domain is not active.",
        "vi": "Tên miền không còn hoạt động.",
        "ko": "도메인이 활성 상태가 아닙니다.",
        "zh": "域名未启用。",
    },
    "cookie.required_category": {
        "en": "Cannot delete a required category.",
        "vi": "Không thể xoá nhóm cookie bắt buộc.",
        "ko": "필수 카테고리는 삭제할 수 없습니다.",
        "zh": "无法删除必要类别。",
    },
    "edition.enterprise_only": {
        "en": "{feature} is available in PrivaGuard Enterprise. Contact {email} to upgrade.",
        "vi": "{feature} chỉ có trong PrivaGuard Enterprise. Liên hệ {email} để nâng cấp.",
        "ko": "{feature}은(는) PrivaGuard Enterprise에서 제공됩니다. 업그레이드는 {email}로 문의하세요.",
        "zh": "{feature} 仅在 PrivaGuard 企业版中提供。请联系 {email} 升级。",
    },
}

RESOURCE_NAMES: Dict[str, Dict[str, str]] = {
    "user": {"en": "User", "vi": "người dùng", "ko": "사용자", "zh": "用户"},
    "api_key": {"en": "API key", "vi": "API key", "ko": "API 키", "zh": "API 密钥"},
    "purpose": {"en": "Purpose", "vi": "mục đích", "ko": "목적", "zh": "目的"},
    "consent": {"en": "Consent", "vi": "đồng thuận", "ko": "동의", "zh": "同意记录"},
    "dsar_form": {"en": "Request form", "vi": "biểu mẫu yêu cầu", "ko": "요청 양식", "zh": "请求表单"},
    "dsar_request": {"en": "Request", "vi": "yêu cầu", "ko": "요청", "zh": "请求"},
    "cookie_domain": {"en": "Domain", "vi": "tên miền", "ko": "도메인", "zh": "域名"},
    "cookie_category": {"en": "Category", "vi": "nhóm cookie", "ko": "카테고리", "zh": "类别"},
    "cookie": {"en": "Cookie", "vi": "cookie", "ko": "쿠키", "zh": "Cookie"},
}


def normalize_locale(value: Optional[str]) -> str:
    """'vi-VN,vi;q=0.9,en;q=0.8' -> 'vi'. Unknown -> fallback."""
    if not value:
        return FALLBACK
    for part in value.split(","):
        code = part.split(";")[0].strip().lower().replace("_", "-").split("-")[0]
        if code in SUPPORTED:
            return code
    return FALLBACK


def request_locale(request: Request) -> str:
    return normalize_locale(request.query_params.get("lang") or request.headers.get("accept-language"))


def translate(code: str, lang: str = FALLBACK, **params: Any) -> str:
    table = MESSAGES.get(code)
    if not table:
        return code
    template = table.get(lang) or table.get(FALLBACK) or code
    if "resource" in params and params["resource"] in RESOURCE_NAMES:
        params["resource"] = RESOURCE_NAMES[params["resource"]].get(lang, params["resource"])
    try:
        return template.format(**params)
    except (KeyError, IndexError):
        return template


def pick(i18n_map: Optional[Dict[str, str]], lang: str, default: str = "vi") -> str:
    """Choose a value from a {lang: text} map with sensible fallbacks."""
    if not i18n_map:
        return ""
    return i18n_map.get(lang) or i18n_map.get(default) or i18n_map.get(FALLBACK) or next(iter(i18n_map.values()), "")


class AppError(Exception):
    def __init__(self, status_code: int, code: str, headers: Optional[Dict[str, str]] = None, **params: Any):
        super().__init__(code)
        self.status_code = status_code
        self.code = code
        self.params = params
        self.headers = headers


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    lang = request_locale(request)
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": translate(exc.code, lang, **exc.params), "code": exc.code},
        headers=exc.headers,
    )
