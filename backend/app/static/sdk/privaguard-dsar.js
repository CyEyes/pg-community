/*!
 * PrivaGuard Community — DSAR request widget
 * (c) CyEyes — PolyForm Noncommercial 1.0.0
 *
 * Usage:
 *   <div id="pg-dsar"></div>
 *   <script async src="https://privacy.example.com/sdk/privaguard-dsar.js"
 *           data-pg-form-key="<form key or slug>"
 *           data-pg-target="#pg-dsar"
 *           data-pg-api="https://privacy.example.com"   (optional, defaults to script origin)
 *           data-pg-lang="vi"                            (optional: vi | en | ko | zh)
 *           data-pg-track="1"></script>                  (optional: show the tracking panel)
 *
 * All text from the server is inserted with textContent (never innerHTML).
 */
(function () {
  "use strict";

  var script = document.currentScript || (function () {
    var s = document.querySelectorAll("script[data-pg-form-key]");
    return s[s.length - 1];
  })();
  if (!script) return;

  var FORM_KEY = script.getAttribute("data-pg-form-key");
  var TARGET = script.getAttribute("data-pg-target") || "#pg-dsar";
  var SHOW_TRACK = script.getAttribute("data-pg-track") === "1";
  var API_BASE = (script.getAttribute("data-pg-api") || new URL(script.src, window.location.href).origin).replace(/\/$/, "");
  var LANGS = ["vi", "en", "ko", "zh"];
  var lang = (script.getAttribute("data-pg-lang") || (navigator.language || "vi").slice(0, 2)).toLowerCase();
  if (LANGS.indexOf(lang) < 0) lang = "vi";

  var T = {
    vi: { type: "Loại yêu cầu", name: "Họ và tên", email: "Email", phone: "Số điện thoại", ref: "Mã khách hàng (nếu có)",
      desc: "Mô tả yêu cầu", submit: "Gửi yêu cầu", sending: "Đang gửi...", ticket: "Mã yêu cầu", code: "Mã tra cứu",
      due: "Hạn phản hồi", track: "Tra cứu yêu cầu", trackBtn: "Tra cứu", status: "Trạng thái", messages: "Phản hồi",
      required: "Vui lòng điền các trường bắt buộc.", contact: "Cần email hoặc số điện thoại để chúng tôi phản hồi.",
      error: "Không gửi được yêu cầu. Vui lòng thử lại.", powered: "Vận hành bởi PrivaGuard",
      st: { PENDING: "Đã tiếp nhận", IN_PROGRESS: "Đang xử lý", NEEDS_INFO: "Cần bổ sung thông tin", COMPLETED: "Hoàn thành", REJECTED: "Từ chối", CANCELLED: "Đã huỷ" } },
    en: { type: "Request type", name: "Full name", email: "Email", phone: "Phone", ref: "Customer ID (optional)",
      desc: "Describe your request", submit: "Submit request", sending: "Sending...", ticket: "Ticket number", code: "Tracking code",
      due: "Response due", track: "Track a request", trackBtn: "Track", status: "Status", messages: "Replies",
      required: "Please fill in the required fields.", contact: "An email or phone number is required so we can reply.",
      error: "The request could not be sent. Please try again.", powered: "Powered by PrivaGuard",
      st: { PENDING: "Received", IN_PROGRESS: "In progress", NEEDS_INFO: "More information needed", COMPLETED: "Completed", REJECTED: "Rejected", CANCELLED: "Cancelled" } },
    ko: { type: "요청 유형", name: "성명", email: "이메일", phone: "전화번호", ref: "고객 번호(선택)",
      desc: "요청 내용", submit: "요청 제출", sending: "전송 중...", ticket: "티켓 번호", code: "조회 코드",
      due: "응답 기한", track: "요청 조회", trackBtn: "조회", status: "상태", messages: "답변",
      required: "필수 항목을 입력하세요.", contact: "답변을 위해 이메일 또는 전화번호가 필요합니다.",
      error: "요청을 보낼 수 없습니다. 다시 시도하세요.", powered: "PrivaGuard 제공",
      st: { PENDING: "접수됨", IN_PROGRESS: "처리 중", NEEDS_INFO: "추가 정보 필요", COMPLETED: "완료", REJECTED: "거부됨", CANCELLED: "취소됨" } },
    zh: { type: "请求类型", name: "姓名", email: "电子邮件", phone: "电话", ref: "客户编号（可选）",
      desc: "请求说明", submit: "提交请求", sending: "发送中...", ticket: "工单号", code: "查询码",
      due: "答复期限", track: "查询请求", trackBtn: "查询", status: "状态", messages: "答复",
      required: "请填写必填字段。", contact: "需要电子邮件或电话以便我们答复。",
      error: "请求发送失败，请重试。", powered: "由 PrivaGuard 提供",
      st: { PENDING: "已受理", IN_PROGRESS: "处理中", NEEDS_INFO: "需要补充信息", COMPLETED: "已完成", REJECTED: "已拒绝", CANCELLED: "已取消" } }
  };

  function t(k) { return (T[lang] || T.en)[k]; }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "style") n.setAttribute("style", attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ "Accept-Language": lang }, opts.headers || {});
    return fetch(API_BASE + "/api/v1/dsar/public" + path, opts).then(function (r) {
      return r.json().then(function (body) {
        if (!r.ok) throw new Error((body && body.detail && typeof body.detail === "string") ? body.detail : t("error"));
        return body;
      });
    });
  }

  var CSS = ".pgd{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;box-shadow:0 1px 3px rgba(0,0,0,.06)}" +
    ".pgd h2{margin:0 0 6px;font-size:20px}.pgd p.d{margin:0 0 16px;color:#475569;font-size:14px}" +
    ".pgd label{display:block;font-size:13px;font-weight:600;margin:12px 0 4px}.pgd .req{color:#dc2626}" +
    ".pgd input,.pgd select,.pgd textarea{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-size:14px}" +
    ".pgd textarea{min-height:90px}.pgd button{margin-top:16px;border:0;border-radius:8px;padding:10px 18px;color:#fff;font-weight:600;cursor:pointer}" +
    ".pgd button[disabled]{opacity:.6}.pgd .err{color:#b91c1c;font-size:13px;margin-top:10px}.pgd .ok{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:14px;margin-top:8px;font-size:14px}" +
    ".pgd .ok b{font-family:ui-monospace,monospace}.pgd .top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}" +
    ".pgd .langs button{margin:0 0 0 4px;padding:3px 8px;font-size:12px;background:#e2e8f0;color:#0f172a}.pgd .langs button.on{background:#0f172a;color:#fff}" +
    ".pgd .foot{margin-top:18px;font-size:11px;color:#94a3b8;text-align:right}.pgd hr{border:0;border-top:1px solid #e2e8f0;margin:22px 0}";

  function injectCss() {
    if (document.getElementById("pgd-css")) return;
    var s = el("style", { id: "pgd-css" });
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function field(def) {
    var id = "pgd-" + def.key;
    var label = el("label", { "for": id, text: def.label });
    if (def.required) label.appendChild(el("span", { "class": "req", text: " *" }));
    var input;
    if (def.type === "textarea") input = el("textarea", { id: id, name: def.key });
    else if (def.type === "select") {
      input = el("select", { id: id, name: def.key });
      input.appendChild(el("option", { value: "", text: "—" }));
      (def.options || []).forEach(function (o) { input.appendChild(el("option", { value: o.value, text: o.label })); });
    } else if (def.type === "checkbox") input = el("input", { id: id, name: def.key, type: "checkbox", style: "width:auto" });
    else input = el("input", { id: id, name: def.key, type: def.type || "text" });
    if (def.placeholder) input.setAttribute("placeholder", def.placeholder);
    if (def.max_length) input.setAttribute("maxlength", String(def.max_length));
    if (def.required) input.setAttribute("required", "required");
    return el("div", {}, [label, input]);
  }

  function render(root, cfg) {
    root.textContent = "";
    var color = /^#[0-9a-fA-F]{3,6}$/.test(cfg.primary_color || "") ? cfg.primary_color : "#1f6feb";
    var box = el("div", { "class": "pgd" });

    var langs = el("div", { "class": "langs" });
    LANGS.forEach(function (l) {
      var b = el("button", { type: "button", text: l.toUpperCase(), "class": l === lang ? "on" : "" });
      b.addEventListener("click", function () { lang = l; load(root); });
      langs.appendChild(b);
    });
    var head = el("div", {}, [el("h2", { text: cfg.title }), el("p", { "class": "d", text: cfg.description })]);
    box.appendChild(el("div", { "class": "top" }, [head, langs]));

    var form = el("form", { novalidate: "novalidate" });
    var typeSel = el("select", { id: "pgd-type", name: "request_type", required: "required" });
    (cfg.request_types || []).forEach(function (o) { typeSel.appendChild(el("option", { value: o.value, text: o.label })); });
    form.appendChild(el("div", {}, [el("label", { "for": "pgd-type", text: t("type") }), typeSel]));
    [{ key: "full_name", label: t("name"), required: true },
     { key: "email", label: t("email"), type: "email" },
     { key: "phone", label: t("phone"), type: "tel" },
     { key: "subject_ref", label: t("ref") }].forEach(function (d) { form.appendChild(field(d)); });
    (cfg.fields || []).forEach(function (d) { form.appendChild(field(d)); });
    form.appendChild(field({ key: "description", label: t("desc"), type: "textarea", max_length: 5000 }));

    var err = el("div", { "class": "err", role: "alert" });
    var btn = el("button", { type: "submit", text: t("submit"), style: "background:" + color });
    form.appendChild(btn);
    form.appendChild(err);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.textContent = "";
      var v = function (k) { var n = form.querySelector("[name='" + k + "']"); return n ? (n.type === "checkbox" ? n.checked : n.value.trim()) : ""; };
      var missing = false;
      form.querySelectorAll("[required]").forEach(function (n) { if (n.type === "checkbox" ? !n.checked : !n.value.trim()) missing = true; });
      if (missing) { err.textContent = t("required"); return; }
      if (!v("email") && !v("phone")) { err.textContent = t("contact"); return; }
      var data = {};
      (cfg.fields || []).forEach(function (d) { var val = v(d.key); if (val !== "" && val !== false) data[d.key] = val; });
      var body = { request_type: v("request_type"), full_name: v("full_name"), locale: lang, data: data };
      ["email", "phone", "subject_ref", "description"].forEach(function (k) { if (v(k)) body[k] = v(k); });
      btn.setAttribute("disabled", "disabled");
      btn.textContent = t("sending");
      api("/forms/" + encodeURIComponent(FORM_KEY) + "/submit", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      }).then(function (res) {
        form.textContent = "";
        var ok = el("div", { "class": "ok" });
        ok.appendChild(el("p", { text: res.message }));
        [[t("ticket"), res.ticket_no], [t("code"), res.tracking_code],
         [t("due"), res.due_at ? new Date(res.due_at + "Z").toLocaleString(lang) : "—"]].forEach(function (row) {
          var p = el("p", {}, [el("span", { text: row[0] + ": " }), el("b", { text: row[1] })]);
          ok.appendChild(p);
        });
        form.appendChild(ok);
      }).catch(function (ex) {
        err.textContent = ex.message || t("error");
        btn.removeAttribute("disabled");
        btn.textContent = t("submit");
      });
    });
    box.appendChild(form);

    if (SHOW_TRACK) box.appendChild(trackPanel(color));
    box.appendChild(el("div", { "class": "foot", text: t("powered") }));
    root.appendChild(box);
  }

  function trackPanel(color) {
    var wrap = el("div", {}, [el("hr"), el("h2", { text: t("track"), style: "font-size:16px" })]);
    var ticket = el("input", { placeholder: t("ticket"), id: "pgd-tk" });
    var code = el("input", { placeholder: t("code"), id: "pgd-tc", style: "margin-top:8px" });
    var out = el("div", {});
    var btn = el("button", { type: "button", text: t("trackBtn"), style: "background:" + color });
    btn.addEventListener("click", function () {
      out.textContent = "";
      api("/track", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_no: ticket.value.trim(), tracking_code: code.value.trim() }) })
        .then(function (r) {
          var ok = el("div", { "class": "ok" });
          ok.appendChild(el("p", {}, [el("span", { text: t("status") + ": " }), el("b", { text: (t("st")[r.status] || r.status) })]));
          if (r.messages && r.messages.length) {
            ok.appendChild(el("p", { text: t("messages") + ":" }));
            r.messages.forEach(function (m) { ok.appendChild(el("p", { text: "• " + m.content })); });
          }
          out.appendChild(ok);
        })
        .catch(function (ex) { out.appendChild(el("div", { "class": "err", text: ex.message })); });
    });
    wrap.appendChild(ticket); wrap.appendChild(code); wrap.appendChild(btn); wrap.appendChild(out);
    return wrap;
  }

  function load(root) {
    api("/forms/" + encodeURIComponent(FORM_KEY) + "?lang=" + lang)
      .then(function (cfg) { render(root, cfg); })
      .catch(function (ex) { root.textContent = ex.message || t("error"); });
  }

  function start() {
    var root = document.querySelector(TARGET);
    if (!root) return;
    injectCss();
    load(root);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
