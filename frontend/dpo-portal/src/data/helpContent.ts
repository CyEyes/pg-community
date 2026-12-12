/**
 * In-app user guide and knowledge base (Markdown), in the four portal languages.
 * Rendered by pages/Help.tsx. Keep the four languages in step when editing.
 */
export type HelpLang = 'vi' | 'en' | 'ko' | 'zh';
type L = Record<HelpLang, string>;

export interface HelpArticle {
  id: string;
  group: 'guide' | 'kb';
  title: L;
  body: L;
}

export const HELP_ARTICLES: HelpArticle[] = [
  // ------------------------------------------------------------------ guide
  {
    id: 'getting-started',
    group: 'guide',
    title: {
      vi: 'Bắt đầu nhanh',
      en: 'Getting started',
      ko: '빠른 시작',
      zh: '快速入门',
    },
    body: {
      vi: `PrivaGuard Community giúp DPO quản lý **đồng thuận**, **yêu cầu của chủ thể dữ liệu (DSAR)** và **cookie consent** theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, NĐ 356/2025/NĐ-CP (thay thế NĐ 13/2023) và GDPR.

**5 bước đầu tiên**
1. Đăng nhập bằng tài khoản quản trị khởi tạo (xem log container \`api\` nếu chưa đặt \`ADMIN_PASSWORD\`) và **đổi mật khẩu** tại *Cài đặt → Bảo mật*.
2. Vào *Quản lý đồng thuận → Mục đích xử lý*, rà soát 3 mục đích mẫu và tạo mục đích của tổ chức (tên bằng 4 ngôn ngữ).
3. Vào *Biểu mẫu DSAR*, chỉnh biểu mẫu \`default\` (loại yêu cầu, trường thu thập, SLA) rồi xuất bản link/đoạn nhúng.
4. Vào *Cookie Consent*, thêm tên miền website, thiết kế banner và chèn đoạn script vào \`<head>\`.
5. Vào *Cài đặt → API keys*, tạo key cho từng kênh (web, app, tổng đài…) để tích hợp qua OpenAPI.

Tài liệu API tương tác: \`/docs\` (Swagger) và \`/redoc\` trên địa chỉ API.`,
      en: `PrivaGuard Community helps the DPO manage **consents**, **data subject requests (DSAR)** and **cookie consent** under Vietnam's PDP Law 91/2025/QH15 and Decree 356/2025/NĐ-CP (which replaced Decree 13/2023), and the GDPR.

**First five steps**
1. Sign in with the bootstrap admin (see the \`api\` container log if \`ADMIN_PASSWORD\` was not set) and **change the password** in *Settings → Security*.
2. Open *Consent management → Purposes*, review the three sample purposes and add your own (names in four languages).
3. Open *DSAR forms*, adjust the \`default\` form (request types, fields, SLA) and publish its link or embed snippet.
4. Open *Cookie Consent*, add your website domain, design the banner and paste the script into \`<head>\`.
5. Open *Settings → API keys* and create one key per channel (web, app, call centre…) to integrate through OpenAPI.

Interactive API docs: \`/docs\` (Swagger) and \`/redoc\` on the API address.`,
      ko: `PrivaGuard Community는 DPO가 베트남 개인정보보호법 91/2025/QH15 및 시행령 356/2025(시행령 13/2023 대체), GDPR에 따라 **동의**, **정보주체 요청(DSAR)**, **쿠키 동의**를 관리하도록 돕습니다.

**처음 5단계**
1. 초기 관리자 계정으로 로그인하고(\`ADMIN_PASSWORD\`를 설정하지 않았다면 \`api\` 컨테이너 로그 확인) *설정 → 보안*에서 **비밀번호를 변경**합니다.
2. *동의 관리 → 처리 목적*에서 샘플 목적 3개를 검토하고 조직의 목적을 추가합니다(4개 언어 이름).
3. *DSAR 양식*에서 \`default\` 양식(요청 유형, 필드, SLA)을 수정하고 링크 또는 임베드 코드를 게시합니다.
4. *쿠키 동의*에서 웹사이트 도메인을 추가하고 배너를 디자인한 뒤 스크립트를 \`<head>\`에 넣습니다.
5. *설정 → API 키*에서 채널(웹, 앱, 콜센터 등)별 키를 만들어 OpenAPI로 연동합니다.

대화형 API 문서: API 주소의 \`/docs\`(Swagger), \`/redoc\`.`,
      zh: `PrivaGuard 社区版帮助 DPO 按照越南《个人数据保护法》第 91/2025/QH15 号、第 356/2025 号法令（取代第 13/2023 号法令）和 GDPR 管理**同意**、**数据主体请求（DSAR）**和 **Cookie 同意**。

**前五步**
1. 使用初始管理员登录（若未设置 \`ADMIN_PASSWORD\`，请查看 \`api\` 容器日志），并在 *设置 → 安全* 中**修改密码**。
2. 打开 *同意管理 → 处理目的*，检查三个示例目的并添加本组织的目的（四种语言名称）。
3. 打开 *DSAR 表单*，调整 \`default\` 表单（请求类型、字段、SLA），然后发布链接或嵌入代码。
4. 打开 *Cookie 同意*，添加网站域名、设计横幅并将脚本粘贴到 \`<head>\`。
5. 打开 *设置 → API 密钥*，为每个渠道（网站、应用、呼叫中心等）创建密钥，通过 OpenAPI 集成。

交互式 API 文档：API 地址上的 \`/docs\`（Swagger）和 \`/redoc\`。`,
    },
  },
  {
    id: 'consent',
    group: 'guide',
    title: { vi: 'Quản lý đồng thuận', en: 'Consent management', ko: '동의 관리', zh: '同意管理' },
    body: {
      vi: `**Mục đích xử lý** là điều chủ thể đồng ý (ví dụ: tiếp thị, phân tích). Mỗi mục đích có mã (\`code\`) dùng trong API, tên/mô tả 4 ngôn ngữ, cơ sở pháp lý, nhóm dữ liệu và thời hạn lưu trữ.

- Sửa tên, mô tả, cơ sở pháp lý hoặc nhóm dữ liệu sẽ **tăng phiên bản** mục đích; bản ghi đồng thuận giữ phiên bản chủ thể đã đồng ý.
- Mục đích đã có đồng thuận không xoá được — hãy **ngừng kích hoạt**.

**Bản ghi đồng thuận**: mỗi cặp *(chủ thể, mục đích)* có một bản ghi hiện hành; mọi thay đổi được lưu vào **lịch sử** kèm \`proof_hash\` (SHA-256) để chứng minh toàn vẹn.

- Trạng thái: *Đồng ý*, *Từ chối*, *Đã rút*, *Hết hạn* (tự tính từ thời hạn lưu trữ).
- Nút **Rút đồng ý** ghi nhận lý do; nút **Cấp lại** khi chủ thể đồng ý trở lại.
- **Xuất CSV** để lưu hồ sơ; các ô bắt đầu bằng \`= + - @\` được vô hiệu hoá để tránh chèn công thức Excel.`,
      en: `A **purpose** is what the data subject agrees to (e.g. marketing, analytics). Each purpose has a \`code\` used by the API, a name/description in four languages, a legal basis, data categories and a retention period.

- Changing the wording, legal basis or data categories **bumps the purpose version**; consents keep the version the subject agreed to.
- A purpose that has consents cannot be deleted — **deactivate** it instead.

**Consent records**: each *(subject, purpose)* pair has one current record; every change goes to the **history** with a \`proof_hash\` (SHA-256) for integrity.

- Statuses: *Granted*, *Denied*, *Withdrawn*, *Expired* (computed from the retention period).
- **Withdraw** records a reason; **Re-grant** when the subject agrees again.
- **Export CSV** for records; cells starting with \`= + - @\` are neutralised against Excel formula injection.`,
      ko: `**처리 목적**은 정보주체가 동의하는 내용입니다(예: 마케팅, 분석). 각 목적에는 API에서 쓰는 \`code\`, 4개 언어 이름/설명, 법적 근거, 데이터 범주, 보존 기간이 있습니다.

- 문구, 법적 근거, 데이터 범주를 바꾸면 **목적 버전이 증가**하며, 동의 기록은 정보주체가 동의한 버전을 유지합니다.
- 동의가 있는 목적은 삭제할 수 없으며 **비활성화**해야 합니다.

**동의 기록**: *(정보주체, 목적)* 쌍마다 현재 기록이 하나 있으며, 모든 변경은 무결성 증명용 \`proof_hash\`(SHA-256)와 함께 **이력**에 남습니다.

- 상태: *동의*, *거부*, *철회*, *만료*(보존 기간으로 계산).
- **동의 철회**는 사유를 기록하고, 다시 동의하면 **재동의**를 사용합니다.
- **CSV 내보내기** 시 \`= + - @\`로 시작하는 셀은 Excel 수식 주입을 막기 위해 무력화됩니다.`,
      zh: `**处理目的**是数据主体所同意的内容（例如营销、分析）。每个目的都有供 API 使用的 \`code\`、四种语言的名称/描述、法律依据、数据类别和保留期限。

- 修改措辞、法律依据或数据类别会**提升目的版本**；同意记录保留主体所同意的版本。
- 已有同意记录的目的不能删除，请改为**停用**。

**同意记录**：每个 *(主体, 目的)* 只有一条当前记录；所有变更都会连同 \`proof_hash\`（SHA-256）写入**历史**，以证明完整性。

- 状态：*已同意*、*已拒绝*、*已撤回*、*已过期*（按保留期限计算）。
- **撤回同意**会记录原因；主体再次同意时使用**重新授予**。
- **导出 CSV** 时，以 \`= + - @\` 开头的单元格会被处理，防止 Excel 公式注入。`,
    },
  },
  {
    id: 'integration',
    group: 'guide',
    title: { vi: 'Tích hợp đa kênh qua OpenAPI', en: 'Multi-channel integration (OpenAPI)', ko: 'OpenAPI 다채널 연동', zh: '通过 OpenAPI 多渠道集成' },
    body: {
      vi: `Mỗi kênh (website, ứng dụng di động, tổng đài, quầy giao dịch, CRM…) dùng một **API key** riêng tạo tại *Cài đặt → API keys*. Key chỉ hiển thị **một lần**; hệ thống chỉ lưu bản băm SHA-256.

| Quyền (scope) | Cho phép |
|---|---|
| \`consent:read\` | Đọc mục đích (đã bản địa hoá) và trạng thái đồng thuận |
| \`consent:write\` | Ghi nhận / rút đồng thuận |
| \`dsar:submit\` | Tạo yêu cầu DSAR |
| \`dsar:read\` | Tra cứu trạng thái DSAR |

\`\`\`bash
curl -X POST https://<api>/api/v1/integration/consents \\
  -H "X-API-Key: pgc_..." -H "Content-Type: application/json" \\
  -d '{"subject_ref":"CUS-001","choices":{"marketing":true,"analytics":false}}'
\`\`\`

- \`GET /api/v1/integration/purposes?lang=vi\` — danh sách mục đích để hiển thị cho chủ thể.
- \`GET /api/v1/integration/consents/{subject_ref}\` — trạng thái hiện tại theo từng mã mục đích.
- \`POST /api/v1/integration/consents/withdraw\` — rút một phần hoặc toàn bộ.
- Kênh mặc định lấy từ key; có thể ghi đè bằng trường \`channel\`.

Đặc tả đầy đủ: \`/openapi.json\` — có thể sinh SDK bằng OpenAPI Generator.`,
      en: `Each channel (website, mobile app, call centre, branch, CRM…) uses its own **API key** created in *Settings → API keys*. The key is shown **once**; only its SHA-256 hash is stored.

| Scope | Allows |
|---|---|
| \`consent:read\` | Read localised purposes and consent state |
| \`consent:write\` | Record / withdraw consent |
| \`dsar:submit\` | Open DSAR tickets |
| \`dsar:read\` | Read DSAR ticket status |

\`\`\`bash
curl -X POST https://<api>/api/v1/integration/consents \\
  -H "X-API-Key: pgc_..." -H "Content-Type: application/json" \\
  -d '{"subject_ref":"CUS-001","choices":{"marketing":true,"analytics":false}}'
\`\`\`

- \`GET /api/v1/integration/purposes?lang=en\` — purposes to show the subject.
- \`GET /api/v1/integration/consents/{subject_ref}\` — current state per purpose code.
- \`POST /api/v1/integration/consents/withdraw\` — withdraw some or all purposes.
- The channel defaults to the key's channel and can be overridden with \`channel\`.

Full spec: \`/openapi.json\` — generate client SDKs with OpenAPI Generator.`,
      ko: `각 채널(웹사이트, 모바일 앱, 콜센터, 지점, CRM 등)은 *설정 → API 키*에서 만든 전용 **API 키**를 사용합니다. 키는 **한 번만** 표시되며 SHA-256 해시만 저장됩니다.

| 권한(scope) | 허용 |
|---|---|
| \`consent:read\` | 현지화된 목적과 동의 상태 조회 |
| \`consent:write\` | 동의 기록/철회 |
| \`dsar:submit\` | DSAR 티켓 생성 |
| \`dsar:read\` | DSAR 상태 조회 |

\`\`\`bash
curl -X POST https://<api>/api/v1/integration/consents \\
  -H "X-API-Key: pgc_..." -H "Content-Type: application/json" \\
  -d '{"subject_ref":"CUS-001","choices":{"marketing":true,"analytics":false}}'
\`\`\`

- \`GET /api/v1/integration/purposes?lang=ko\` — 정보주체에게 보여줄 목적 목록.
- \`GET /api/v1/integration/consents/{subject_ref}\` — 목적 코드별 현재 상태.
- \`POST /api/v1/integration/consents/withdraw\` — 일부 또는 전체 철회.
- 채널은 기본적으로 키의 채널이며 \`channel\` 필드로 변경할 수 있습니다.

전체 명세: \`/openapi.json\` — OpenAPI Generator로 SDK를 생성할 수 있습니다.`,
      zh: `每个渠道（网站、移动应用、呼叫中心、网点、CRM 等）使用在 *设置 → API 密钥* 中创建的独立 **API 密钥**。密钥只显示**一次**，系统仅存储其 SHA-256 哈希。

| 权限（scope） | 允许 |
|---|---|
| \`consent:read\` | 读取本地化目的和同意状态 |
| \`consent:write\` | 记录/撤回同意 |
| \`dsar:submit\` | 创建 DSAR 工单 |
| \`dsar:read\` | 查询 DSAR 状态 |

\`\`\`bash
curl -X POST https://<api>/api/v1/integration/consents \\
  -H "X-API-Key: pgc_..." -H "Content-Type: application/json" \\
  -d '{"subject_ref":"CUS-001","choices":{"marketing":true,"analytics":false}}'
\`\`\`

- \`GET /api/v1/integration/purposes?lang=zh\` — 向主体展示的目的列表。
- \`GET /api/v1/integration/consents/{subject_ref}\` — 按目的代码的当前状态。
- \`POST /api/v1/integration/consents/withdraw\` — 撤回部分或全部目的。
- 渠道默认取密钥的渠道，可通过 \`channel\` 字段覆盖。

完整规范：\`/openapi.json\` —— 可用 OpenAPI Generator 生成 SDK。`,
    },
  },
  {
    id: 'dsar',
    group: 'guide',
    title: { vi: 'Quản lý yêu cầu DSAR', en: 'DSAR management', ko: 'DSAR 관리', zh: 'DSAR 管理' },
    body: {
      vi: `**Thiết kế biểu mẫu** (*Biểu mẫu DSAR*): chọn loại yêu cầu được phép, thêm trường tuỳ chỉnh (văn bản, email, danh sách chọn, ngày…), nhập nhãn 4 ngôn ngữ, đặt **SLA** (giờ) và màu thương hiệu. Tab *Xuất bản* cung cấp:
- **Link công khai** \`/dsar/<slug>\` — trang yêu cầu có sẵn tra cứu tiến độ.
- **Đoạn nhúng** \`<script src=".../sdk/privaguard-dsar.js">\` — chèn vào website; giới hạn website được nhúng bằng *Origin được phép*.
- **API** \`POST /api/v1/dsar/public/forms/{key}/submit\` cho ứng dụng tự dựng giao diện.

**Xử lý ticket** (*Quản lý yêu cầu*): mỗi yêu cầu có mã \`DSAR-YYYYMMDD-XXXXXX\`, hạn phản hồi theo SLA, mức ưu tiên và người phụ trách.

Luồng trạng thái: *Chờ xử lý → Đang xử lý ⇄ Cần bổ sung → Hoàn thành / Từ chối / Huỷ*. Mỗi lần chuyển trạng thái được ghi nhật ký tự động.

- **Ghi chú nội bộ** chỉ DPO thấy; **phản hồi cho chủ thể** hiển thị khi chủ thể tra cứu bằng mã yêu cầu + mã tra cứu.
- Lọc *Chỉ quá hạn* để ưu tiên; xuất CSV để báo cáo.
- Yêu cầu nhận qua tổng đài/quầy: bấm **Tạo yêu cầu** và chọn kênh tiếp nhận.`,
      en: `**Form designer** (*DSAR forms*): choose the allowed request types, add custom fields (text, email, select, date…), enter labels in four languages, set the **SLA** (hours) and brand colour. The *Publish* tab gives you:
- A **public link** \`/dsar/<slug>\` — a hosted request page with status tracking.
- An **embed snippet** \`<script src=".../sdk/privaguard-dsar.js">\` for your website; restrict hosts with *Allowed origins*.
- An **API** \`POST /api/v1/dsar/public/forms/{key}/submit\` for apps with their own UI.

**Ticket handling** (*Request management*): each request gets a \`DSAR-YYYYMMDD-XXXXXX\` number, a due date from the SLA, a priority and an assignee.

Workflow: *Pending → In progress ⇄ Needs info → Completed / Rejected / Cancelled*. Every transition is logged automatically.

- **Internal notes** are for the DPO team; **replies to the subject** appear when the subject tracks the request with its ticket number + tracking code.
- Filter *Overdue only* to prioritise; export CSV for reporting.
- Requests received by phone or at a branch: click **New request** and pick the intake channel.`,
      ko: `**양식 디자이너**(*DSAR 양식*): 허용할 요청 유형을 선택하고, 사용자 정의 필드(텍스트, 이메일, 선택 목록, 날짜 등)를 추가하고, 4개 언어 라벨을 입력하고, **SLA**(시간)와 브랜드 색상을 설정합니다. *게시* 탭에서 제공:
- **공개 링크** \`/dsar/<slug>\` — 진행 상황 조회가 포함된 요청 페이지.
- **임베드 코드** \`<script src=".../sdk/privaguard-dsar.js">\` — *허용된 출처*로 삽입 가능한 사이트를 제한합니다.
- 자체 UI용 **API** \`POST /api/v1/dsar/public/forms/{key}/submit\`.

**티켓 처리**(*요청 관리*): 각 요청에는 \`DSAR-YYYYMMDD-XXXXXX\` 번호, SLA 기반 기한, 우선순위, 담당자가 있습니다.

상태 흐름: *대기 → 처리 중 ⇄ 추가 정보 필요 → 완료 / 거부 / 취소*. 모든 상태 변경은 자동으로 기록됩니다.

- **내부 메모**는 DPO 팀 전용이며, **정보주체 답변**은 티켓 번호 + 조회 코드로 조회할 때 표시됩니다.
- *기한 초과만* 필터로 우선 처리하고 CSV로 보고합니다.
- 전화/지점 접수: **요청 생성**을 누르고 접수 채널을 선택합니다.`,
      zh: `**表单设计器**（*DSAR 表单*）：选择允许的请求类型，添加自定义字段（文本、邮箱、下拉、日期等），填写四种语言的标签，设置 **SLA**（小时）和品牌颜色。*发布* 选项卡提供：
- **公开链接** \`/dsar/<slug>\` —— 带进度查询的托管请求页面。
- **嵌入代码** \`<script src=".../sdk/privaguard-dsar.js">\` —— 用 *允许的来源* 限制可嵌入的网站。
- 供自建界面应用使用的 **API** \`POST /api/v1/dsar/public/forms/{key}/submit\`。

**工单处理**（*请求管理*）：每个请求有 \`DSAR-YYYYMMDD-XXXXXX\` 编号、按 SLA 计算的截止时间、优先级和负责人。

状态流转：*待处理 → 处理中 ⇄ 需补充信息 → 已完成 / 已拒绝 / 已取消*。每次状态变更都会自动记录。

- **内部备注**仅 DPO 团队可见；**给主体的答复**会在主体用工单号 + 查询码查询时显示。
- 使用 *仅逾期* 筛选优先处理；导出 CSV 用于报告。
- 电话或网点受理：点击 **新建请求** 并选择受理渠道。`,
    },
  },
  {
    id: 'cookie',
    group: 'guide',
    title: { vi: 'Cookie Consent: banner & script nhúng', en: 'Cookie consent: banner & embed script', ko: '쿠키 동의: 배너 및 임베드 스크립트', zh: 'Cookie 同意：横幅与嵌入脚本' },
    body: {
      vi: `1. **Thêm tên miền** và danh sách *origin được phép* (để trống = mọi origin, \`*\` = mọi origin). Hệ thống tạo sẵn 4 nhóm cookie: Bắt buộc, Chức năng, Phân tích, Quảng cáo.
2. **Nhóm & cookie**: khai báo từng cookie (tên, nhà cung cấp, thời hạn, bên thứ ba, mẫu script). Có thể gắn tín hiệu Google Consent Mode v2.
3. **Banner**: chọn bố cục (bar/modal/popup/sidebar), vị trí, giao diện, màu, nội dung 4 ngôn ngữ, hiển thị nút *Từ chối tất cả* và *Tuỳ chọn*. Mỗi lần lưu tăng **phiên bản banner**; khách đã đồng ý với phiên bản cũ sẽ được hỏi lại.
4. **Nhúng**: dán đoạn \`web_snippet\` vào \`<head>\`. Để chặn script trước khi có đồng ý, đổi \`type="text/javascript"\` thành \`type="text/plain" data-pg-category="analytics"\`.
5. **Ứng dụng di động / AMP**: dùng REST \`/api/v1/cookies/public/{key}/config\` và \`/consent/mobile\`; xem hướng dẫn iOS/Android/React Native/Flutter trong tab *Nhúng*.

Bản ghi đồng ý lưu IP đã cắt ngắn (/24), \`proof_hash\` và hạn hiệu lực; tôn trọng tín hiệu **GPC** (\`Sec-GPC: 1\`).`,
      en: `1. **Add a domain** and its *allowed origins* (empty = any origin, \`*\` = any origin). Four categories are created: Necessary, Functional, Analytics, Advertising.
2. **Categories & cookies**: declare each cookie (name, provider, duration, third party, script pattern). Google Consent Mode v2 signals are supported.
3. **Banner**: choose layout (bar/modal/popup/sidebar), position, theme, colours, copy in four languages, and whether to show *Reject all* and *Preferences*. Each save bumps the **banner version**; visitors who consented to an older version are asked again.
4. **Embed**: paste the \`web_snippet\` into \`<head>\`. To block scripts until consent, change \`type="text/javascript"\` to \`type="text/plain" data-pg-category="analytics"\`.
5. **Mobile apps / AMP**: use REST \`/api/v1/cookies/public/{key}/config\` and \`/consent/mobile\`; see the iOS/Android/React Native/Flutter guide in the *Embed* tab.

Consent records store a truncated IP (/24), a \`proof_hash\` and an expiry, and honour the **GPC** signal (\`Sec-GPC: 1\`).`,
      ko: `1. **도메인을 추가**하고 *허용된 출처*를 입력합니다(비워두거나 \`*\` = 모든 출처). 필수, 기능, 분석, 광고 4개 카테고리가 생성됩니다.
2. **카테고리 및 쿠키**: 각 쿠키(이름, 제공자, 기간, 제3자 여부, 스크립트 패턴)를 등록합니다. Google Consent Mode v2 신호를 지원합니다.
3. **배너**: 레이아웃(bar/modal/popup/sidebar), 위치, 테마, 색상, 4개 언어 문구, *모두 거부*/*환경설정* 버튼 표시를 선택합니다. 저장할 때마다 **배너 버전**이 올라가며 이전 버전에 동의한 방문자에게 다시 묻습니다.
4. **임베드**: \`web_snippet\`을 \`<head>\`에 붙여넣습니다. 동의 전 스크립트를 차단하려면 \`type="text/javascript"\`를 \`type="text/plain" data-pg-category="analytics"\`로 바꿉니다.
5. **모바일 앱 / AMP**: REST \`/api/v1/cookies/public/{key}/config\` 및 \`/consent/mobile\`을 사용하고, *임베드* 탭의 iOS/Android/React Native/Flutter 가이드를 참고하세요.

동의 기록은 축약된 IP(/24), \`proof_hash\`, 만료일을 저장하며 **GPC** 신호(\`Sec-GPC: 1\`)를 존중합니다.`,
      zh: `1. **添加域名**及其 *允许的来源*（留空或 \`*\` = 任意来源）。系统会创建四个类别：必要、功能、分析、广告。
2. **类别与 Cookie**：登记每个 Cookie（名称、提供方、期限、是否第三方、脚本模式），支持 Google Consent Mode v2 信号。
3. **横幅**：选择布局（bar/modal/popup/sidebar）、位置、主题、颜色、四种语言文案，以及是否显示 *全部拒绝* 和 *偏好设置*。每次保存都会提升**横幅版本**，曾同意旧版本的访客会被再次询问。
4. **嵌入**：将 \`web_snippet\` 粘贴到 \`<head>\`。若要在同意前阻止脚本，将 \`type="text/javascript"\` 改为 \`type="text/plain" data-pg-category="analytics"\`。
5. **移动应用 / AMP**：使用 REST \`/api/v1/cookies/public/{key}/config\` 和 \`/consent/mobile\`，参阅 *嵌入* 选项卡中的 iOS/Android/React Native/Flutter 指南。

同意记录保存截断的 IP（/24）、\`proof_hash\` 和有效期，并遵守 **GPC** 信号（\`Sec-GPC: 1\`）。`,
    },
  },
  {
    id: 'users',
    group: 'guide',
    title: { vi: 'Người dùng, vai trò & ngôn ngữ', en: 'Users, roles & languages', ko: '사용자, 역할 및 언어', zh: '用户、角色与语言' },
    body: {
      vi: `| Vai trò | Quyền |
|---|---|
| **Quản trị** | Toàn quyền, quản lý người dùng, xem nhật ký |
| **DPO** | Tạo/sửa đồng thuận, DSAR, cookie, API key |
| **Chỉ xem** | Xem dữ liệu, không chỉnh sửa |

- Tài khoản mới phải **đổi mật khẩu** ở lần đăng nhập đầu. Mật khẩu ≥ 10 ký tự, có chữ và số.
- Đăng nhập sai 5 lần sẽ khoá tài khoản 15 phút.
- **Đa ngôn ngữ**: chọn ngôn ngữ ở góc phải (VI/EN/KO/ZH); lựa chọn được lưu vào hồ sơ. API trả thông báo lỗi theo \`Accept-Language\` hoặc \`?lang=\`. Biểu mẫu DSAR, banner cookie và tên mục đích đều có nội dung 4 ngôn ngữ.`,
      en: `| Role | Permissions |
|---|---|
| **Admin** | Everything, user management, audit log |
| **DPO** | Create/edit consents, DSAR, cookies, API keys |
| **Viewer** | Read-only |

- New accounts must **change their password** at first sign-in. Passwords need ≥ 10 characters with letters and digits.
- Five failed sign-ins lock the account for 15 minutes.
- **Languages**: pick VI/EN/KO/ZH at the top right; the choice is saved to your profile. The API localises errors from \`Accept-Language\` or \`?lang=\`. DSAR forms, cookie banners and purpose names all carry four-language content.`,
      ko: `| 역할 | 권한 |
|---|---|
| **관리자** | 전체 권한, 사용자 관리, 감사 로그 |
| **DPO** | 동의, DSAR, 쿠키, API 키 생성/수정 |
| **조회자** | 읽기 전용 |

- 새 계정은 첫 로그인 시 **비밀번호를 변경**해야 합니다. 비밀번호는 10자 이상, 문자와 숫자를 포함해야 합니다.
- 로그인 5회 실패 시 계정이 15분간 잠깁니다.
- **다국어**: 오른쪽 상단에서 VI/EN/KO/ZH를 선택하면 프로필에 저장됩니다. API는 \`Accept-Language\` 또는 \`?lang=\`에 따라 오류 메시지를 현지화합니다. DSAR 양식, 쿠키 배너, 목적 이름은 모두 4개 언어를 지원합니다.`,
      zh: `| 角色 | 权限 |
|---|---|
| **管理员** | 全部权限、用户管理、审计日志 |
| **DPO** | 创建/编辑同意、DSAR、Cookie、API 密钥 |
| **只读** | 仅查看 |

- 新账户首次登录时必须**修改密码**。密码至少 10 个字符，包含字母和数字。
- 连续 5 次登录失败将锁定账户 15 分钟。
- **多语言**：在右上角选择 VI/EN/KO/ZH，选择会保存到个人资料。API 根据 \`Accept-Language\` 或 \`?lang=\` 返回本地化错误信息。DSAR 表单、Cookie 横幅和目的名称均支持四种语言。`,
    },
  },
  {
    id: 'deploy',
    group: 'guide',
    title: { vi: 'Triển khai & cấu hình', en: 'Deployment & configuration', ko: '배포 및 구성', zh: '部署与配置' },
    body: {
      vi: `\`\`\`bash
cp .env.example .env      # đặt SECRET_KEY, POSTGRES_PASSWORD, ADMIN_EMAIL...
docker compose up -d --build
\`\`\`

| Biến | Ý nghĩa |
|---|---|
| \`SECRET_KEY\` | Khoá ký JWT (≥ 32 ký tự, bắt buộc ở production) |
| \`POSTGRES_PASSWORD\` | Mật khẩu CSDL |
| \`ADMIN_EMAIL\` / \`ADMIN_PASSWORD\` | Tài khoản quản trị khởi tạo (để trống mật khẩu → sinh ngẫu nhiên, in ra log) |
| \`PUBLIC_BASE_URL\` | Địa chỉ công khai dùng trong đoạn nhúng |
| \`BACKEND_CORS_ORIGINS\` | Origin của DPO Portal |
| \`WEB_PORT\` / \`API_PORT\` | Cổng xuất ra máy chủ |

Sao lưu: \`docker compose exec db pg_dump -U privaguard privaguard > backup.sql\`. Xem README để biết chi tiết.`,
      en: `\`\`\`bash
cp .env.example .env      # set SECRET_KEY, POSTGRES_PASSWORD, ADMIN_EMAIL...
docker compose up -d --build
\`\`\`

| Variable | Meaning |
|---|---|
| \`SECRET_KEY\` | JWT signing key (≥ 32 chars, required in production) |
| \`POSTGRES_PASSWORD\` | Database password |
| \`ADMIN_EMAIL\` / \`ADMIN_PASSWORD\` | Bootstrap admin (empty password → random, printed to the log) |
| \`PUBLIC_BASE_URL\` | Public address used in embed snippets |
| \`BACKEND_CORS_ORIGINS\` | DPO Portal origin(s) |
| \`WEB_PORT\` / \`API_PORT\` | Host ports |

Backup: \`docker compose exec db pg_dump -U privaguard privaguard > backup.sql\`. See the README for details.`,
      ko: `\`\`\`bash
cp .env.example .env      # SECRET_KEY, POSTGRES_PASSWORD, ADMIN_EMAIL 등 설정
docker compose up -d --build
\`\`\`

| 변수 | 의미 |
|---|---|
| \`SECRET_KEY\` | JWT 서명 키(32자 이상, 운영 환경 필수) |
| \`POSTGRES_PASSWORD\` | 데이터베이스 비밀번호 |
| \`ADMIN_EMAIL\` / \`ADMIN_PASSWORD\` | 초기 관리자(비밀번호를 비우면 무작위 생성 후 로그 출력) |
| \`PUBLIC_BASE_URL\` | 임베드 코드에 쓰이는 공개 주소 |
| \`BACKEND_CORS_ORIGINS\` | DPO Portal 출처 |
| \`WEB_PORT\` / \`API_PORT\` | 호스트 포트 |

백업: \`docker compose exec db pg_dump -U privaguard privaguard > backup.sql\`. 자세한 내용은 README를 참고하세요.`,
      zh: `\`\`\`bash
cp .env.example .env      # 设置 SECRET_KEY、POSTGRES_PASSWORD、ADMIN_EMAIL 等
docker compose up -d --build
\`\`\`

| 变量 | 含义 |
|---|---|
| \`SECRET_KEY\` | JWT 签名密钥（≥ 32 个字符，生产环境必填） |
| \`POSTGRES_PASSWORD\` | 数据库密码 |
| \`ADMIN_EMAIL\` / \`ADMIN_PASSWORD\` | 初始管理员（密码留空 → 随机生成并打印到日志） |
| \`PUBLIC_BASE_URL\` | 嵌入代码使用的公开地址 |
| \`BACKEND_CORS_ORIGINS\` | DPO Portal 来源 |
| \`WEB_PORT\` / \`API_PORT\` | 主机端口 |

备份：\`docker compose exec db pg_dump -U privaguard privaguard > backup.sql\`。详见 README。`,
    },
  },
  // ------------------------------------------------------------------ knowledge base
  {
    id: 'kb-forgot-admin',
    group: 'kb',
    title: { vi: 'Quên mật khẩu quản trị?', en: 'Forgot the admin password?', ko: '관리자 비밀번호를 잊었나요?', zh: '忘记管理员密码？' },
    body: {
      vi: 'Một quản trị khác có thể đặt lại tại *Cài đặt → Người dùng → biểu tượng chìa khoá*. Nếu không còn quản trị nào, chạy trong container: `docker compose exec api python -m app.cli reset-password admin@example.com` để in mật khẩu tạm.',
      en: 'Another admin can reset it in *Settings → Users → key icon*. If no admin is left, run inside the container: `docker compose exec api python -m app.cli reset-password admin@example.com` to print a temporary password.',
      ko: '다른 관리자가 *설정 → 사용자 → 열쇠 아이콘*에서 재설정할 수 있습니다. 관리자가 없다면 컨테이너에서 `docker compose exec api python -m app.cli reset-password admin@example.com`을 실행해 임시 비밀번호를 출력합니다.',
      zh: '其他管理员可在 *设置 → 用户 → 钥匙图标* 中重置。如果没有其他管理员，请在容器中运行 `docker compose exec api python -m app.cli reset-password admin@example.com` 以打印临时密码。',
    },
  },
  {
    id: 'kb-banner-not-showing',
    group: 'kb',
    title: { vi: 'Banner cookie không hiển thị trên website', en: 'The cookie banner does not appear', ko: '쿠키 배너가 표시되지 않습니다', zh: 'Cookie 横幅不显示' },
    body: {
      vi: '- Kiểm tra tên miền ở trạng thái *active* và `data-pg-domain-key` đúng (đổi key sẽ vô hiệu đoạn nhúng cũ).\n- Thuộc tính `data-pg-api` phải trỏ tới địa chỉ API công khai (HTTPS nếu website dùng HTTPS).\n- Origin của website phải nằm trong *origin được phép* — lỗi 403 trong tab Network là dấu hiệu.\n- Xoá cookie `pg_consent` của trình duyệt để xem lại banner.',
      en: '- Check the domain is *active* and `data-pg-domain-key` is correct (rotating the key invalidates old snippets).\n- `data-pg-api` must point to the public API address (HTTPS if the site uses HTTPS).\n- The site origin must be in *allowed origins* — a 403 in the Network tab is the tell-tale sign.\n- Clear the browser `pg_consent` cookie to see the banner again.',
      ko: '- 도메인이 *active* 상태이고 `data-pg-domain-key`가 올바른지 확인합니다(키를 교체하면 이전 코드는 무효).\n- `data-pg-api`는 공개 API 주소를 가리켜야 합니다(사이트가 HTTPS면 HTTPS).\n- 사이트 출처가 *허용된 출처*에 있어야 합니다 — Network 탭의 403이 그 신호입니다.\n- 브라우저의 `pg_consent` 쿠키를 지우면 배너를 다시 볼 수 있습니다.',
      zh: '- 检查域名是否为 *active*，`data-pg-domain-key` 是否正确（轮换密钥会使旧代码失效）。\n- `data-pg-api` 必须指向公开 API 地址（网站使用 HTTPS 时也需 HTTPS）。\n- 网站来源必须在 *允许的来源* 中 —— Network 选项卡中的 403 即为此原因。\n- 清除浏览器的 `pg_consent` Cookie 可再次看到横幅。',
    },
  },
  {
    id: 'kb-sla',
    group: 'kb',
    title: { vi: 'Hạn xử lý DSAR được tính thế nào?', en: 'How is the DSAR due date computed?', ko: 'DSAR 기한은 어떻게 계산되나요?', zh: 'DSAR 截止时间如何计算？' },
    body: {
      vi: 'Hạn = thời điểm tiếp nhận + **SLA (giờ)** của biểu mẫu (mặc định 72 giờ — mặc định của sản phẩm; thời hạn luật định xem Luật 91/2025/QH15 và NĐ 356/2025/NĐ-CP). Yêu cầu tạo thủ công/qua API không gắn biểu mẫu dùng `DSAR_DEFAULT_SLA_HOURS`. DPO có thể sửa hạn qua API (`due_at`). Trạng thái *Cần bổ sung* **không dừng** đồng hồ. Bản Enterprise hỗ trợ SLA theo loại yêu cầu, gia hạn có lý do và nhắc hạn qua email.',
      en: 'Due = intake time + the form **SLA (hours)** (72 hours by default — a product default; for statutory deadlines see the PDP Law 91/2025/QH15 and Decree 356/2025/NĐ-CP). Manual/API requests without a form use `DSAR_DEFAULT_SLA_HOURS`. The DPO can change it through the API (`due_at`). *Needs info* does **not** pause the clock. Enterprise adds per-type SLAs, justified extensions and e-mail reminders.',
      ko: '기한 = 접수 시각 + 양식의 **SLA(시간)**(기본 72시간 — 제품 기본값; 법정 기한은 개인정보보호법 91/2025/QH15 및 시행령 356/2025 참조). 양식 없이 수동/API로 만든 요청은 `DSAR_DEFAULT_SLA_HOURS`를 사용합니다. DPO는 API(`due_at`)로 변경할 수 있습니다. *추가 정보 필요* 상태에서도 시간은 **멈추지 않습니다**. Enterprise는 유형별 SLA, 사유 있는 연장, 이메일 알림을 제공합니다.',
      zh: '截止时间 = 受理时间 + 表单 **SLA（小时）**（默认 72 小时，为产品默认值；法定期限见《个人数据保护法》第 91/2025/QH15 号和第 356/2025 号法令）。未关联表单的手动/API 请求使用 `DSAR_DEFAULT_SLA_HOURS`。DPO 可通过 API（`due_at`）修改。*需补充信息* 状态**不会暂停**计时。企业版提供按类型 SLA、附理由延期和邮件提醒。',
    },
  },
  {
    id: 'kb-api-401',
    group: 'kb',
    title: { vi: 'API tích hợp trả 401/403', en: 'Integration API returns 401/403', ko: '연동 API가 401/403을 반환합니다', zh: '集成 API 返回 401/403' },
    body: {
      vi: '- **401** `apikey.invalid`: thiếu header `X-API-Key`, gõ sai hoặc key đã bị thu hồi.\n- **403** `apikey.missing_scope`: key không có quyền cần thiết — tạo key mới với scope phù hợp.\n- Các API của DPO Portal dùng `Authorization: Bearer <token>` lấy từ `POST /api/v1/auth/login`, không dùng API key.',
      en: '- **401** `apikey.invalid`: missing `X-API-Key` header, a typo, or a revoked key.\n- **403** `apikey.missing_scope`: the key lacks the scope — create a key with the right scopes.\n- DPO Portal APIs use `Authorization: Bearer <token>` from `POST /api/v1/auth/login`, not API keys.',
      ko: '- **401** `apikey.invalid`: `X-API-Key` 헤더 누락, 오타 또는 폐기된 키.\n- **403** `apikey.missing_scope`: 키에 필요한 권한이 없습니다 — 올바른 권한으로 새 키를 만드세요.\n- DPO Portal API는 API 키가 아니라 `POST /api/v1/auth/login`에서 받은 `Authorization: Bearer <token>`을 사용합니다.',
      zh: '- **401** `apikey.invalid`：缺少 `X-API-Key` 请求头、拼写错误或密钥已被撤销。\n- **403** `apikey.missing_scope`：密钥缺少所需权限 —— 请创建具有正确权限的新密钥。\n- DPO Portal 接口使用 `POST /api/v1/auth/login` 获取的 `Authorization: Bearer <token>`，而不是 API 密钥。',
    },
  },
  {
    id: 'kb-erasure',
    group: 'kb',
    title: { vi: 'Xử lý yêu cầu xoá dữ liệu', en: 'Handling an erasure request', ko: '삭제 요청 처리', zh: '处理删除请求' },
    body: {
      vi: '1. Xác minh danh tính chủ thể (đặt *Xác minh* = Đã xác minh).\n2. Tra cứu đồng thuận bằng `subject_ref`/email ở *Quản lý đồng thuận*; rút hoặc xoá bản ghi theo chính sách lưu trữ.\n3. Thông báo cho các hệ thống nguồn (CRM, marketing) — bản Enterprise tự động hoá qua Workflow.\n4. Gửi phản hồi cho chủ thể (ghi chú *phản hồi cho chủ thể*) và chuyển ticket sang *Hoàn thành*.',
      en: '1. Verify the subject (set *Verification* = Verified).\n2. Look up consents by `subject_ref`/email in *Consent management*; withdraw or delete records according to your retention policy.\n3. Notify source systems (CRM, marketing) — Enterprise automates this with Workflows.\n4. Reply to the subject (a *reply to subject* note) and move the ticket to *Completed*.',
      ko: '1. 정보주체를 확인합니다(*확인* = 확인됨).\n2. *동의 관리*에서 `subject_ref`/이메일로 동의를 조회하고 보존 정책에 따라 철회 또는 삭제합니다.\n3. 원천 시스템(CRM, 마케팅)에 알립니다 — Enterprise는 워크플로로 자동화합니다.\n4. 정보주체에게 답변(*정보주체 답변* 메모)하고 티켓을 *완료*로 변경합니다.',
      zh: '1. 核实主体身份（将 *核验* 设为 已核验）。\n2. 在 *同意管理* 中按 `subject_ref`/邮箱查找同意记录，并按保留策略撤回或删除。\n3. 通知源系统（CRM、营销）—— 企业版可通过工作流自动完成。\n4. 答复主体（*给主体的答复* 备注），并将工单改为 *已完成*。',
    },
  },
  {
    id: 'kb-upgrade',
    group: 'kb',
    title: { vi: 'Community và Enterprise khác gì?', en: 'Community vs Enterprise', ko: 'Community와 Enterprise의 차이', zh: '社区版与企业版有何不同？' },
    body: {
      vi: 'Community gồm: đồng thuận (CRUD + API đa kênh), DSAR (thiết kế biểu mẫu + quản lý ticket), cookie consent (banner + script nhúng), 4 ngôn ngữ.\n\n**Enterprise** bổ sung: RoPA & Data mapping, DPIA theo NĐ 356, đánh giá tuân thủ, quản lý sự cố & nhà cung cấp, luồng phê duyệt, AI Assistant, OCR phiếu đồng thuận, xác minh danh tính OTP/eKYC cho DSAR, cookie scanner, A/B banner, luật theo quốc gia, webhooks, SSO/MFA, báo cáo kiểm toán và hỗ trợ SLA.\n\nLiên hệ **CyEyes — xinchao@cyeyes.io** để được tư vấn nâng cấp.',
      en: 'Community includes: consent (CRUD + multi-channel API), DSAR (form designer + ticket management), cookie consent (banner + embed script) and four languages.\n\n**Enterprise** adds: RoPA & data mapping, DPIA (Decree 356), compliance assessment, incident & vendor management, approval workflows, AI assistant, consent-form OCR, OTP/eKYC identity verification for DSAR, cookie scanner, banner A/B tests, per-country rules, webhooks, SSO/MFA, audit reports and SLA-backed support.\n\nContact **CyEyes — xinchao@cyeyes.io** to upgrade.',
      ko: 'Community 포함 기능: 동의(CRUD + 다채널 API), DSAR(양식 디자이너 + 티켓 관리), 쿠키 동의(배너 + 임베드 스크립트), 4개 언어.\n\n**Enterprise** 추가 기능: RoPA 및 데이터 매핑, DPIA(시행령 356), 컴플라이언스 평가, 사고 및 공급업체 관리, 승인 워크플로, AI 어시스턴트, 동의서 OCR, DSAR용 OTP/eKYC 본인 확인, 쿠키 스캐너, 배너 A/B 테스트, 국가별 규칙, 웹훅, SSO/MFA, 감사 보고서, SLA 기반 지원.\n\n업그레이드는 **CyEyes — xinchao@cyeyes.io**로 문의하세요.',
      zh: '社区版包含：同意（CRUD + 多渠道 API）、DSAR（表单设计 + 工单管理）、Cookie 同意（横幅 + 嵌入脚本）以及四种语言。\n\n**企业版**另外提供：RoPA 与数据映射、DPIA（第 356 号法令）、合规评估、事件与供应商管理、审批工作流、AI 助手、同意书 OCR、DSAR 的 OTP/eKYC 身份核验、Cookie 扫描器、横幅 A/B 测试、按国家规则、Webhook、SSO/MFA、审计报告和 SLA 支持。\n\n如需升级，请联系 **CyEyes — xinchao@cyeyes.io**。',
    },
  },
];
