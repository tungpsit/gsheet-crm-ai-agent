# CRM Agent - Trợ lý CRM Tượng Gỗ Đẹp

Dự án xây dựng một **AI CRM Agent** thông minh, được vận hành bởi **LangGraph.js**, chạy trên runtime **Bun** và phục vụ giao diện chat qua **Hono** web server. Agent có nhiệm vụ hỗ trợ tra cứu thông tin khách hàng, đơn hàng, sản phẩm trực tiếp từ Google Sheets và giải đáp thắc mắc về các chính sách nội bộ của công ty Tượng Gỗ Đẹp (ngành nội thất gỗ).

Dự án được tích hợp sẵn **Langfuse Tracing & Observability** để giám sát cuộc gọi LLM, đo lường lượng token tiêu thụ và ghi vết quá trình thực thi các công cụ (tool call).

---

## 🛠️ Kiến trúc Hệ thống

- **Runtime**: [Bun](https://bun.sh/) (nhanh, hỗ trợ TypeScript trực tiếp, quản lý gói tối ưu).
- **Core Framework**: [@langchain/langgraph](https://github.com/langchain-ai/langgraphjs) để điều phối trạng thái (StateGraph) của Agent.
- **LLM API Provider**: Tích hợp với mô hình qua custom endpoint (9router) hỗ trợ DeepSeek/GPT-4o.
- **Data Source**: Google Sheets API (`googleapis`) tra cứu dữ liệu thời gian thực.
- **Observability**: [Langfuse](https://langfuse.com/) (qua gói `langfuse-langchain`) theo dõi dấu vết hoạt động bất đồng bộ, chi phí và hiệu suất của Agent.
- **Giao diện người dùng**: Chat UI thiết kế Premium, Dark Mode hiện đại (glassmorphism) viết bằng HTML, Vanilla CSS và JS.

---

## 📁 Cấu trúc Thư mục

```text
crm-agent/
├── src/
│   ├── index.ts                # Entry point - Hono server & static file serving
│   ├── agent/
│   │   ├── graph.ts            # Khai báo StateGraph và các cạnh điều kiện (conditional edges)
│   │   ├── state.ts            # Định nghĩa trạng thái Agent (AgentState)
│   │   └── nodes/
│   │       ├── agent-node.ts   # Node gọi LLM để lập luận và định tuyến
│   │       └── tool-node.ts    # Node thực thi các công cụ (Tool Node)
│   ├── config/
│   │   ├── google-auth.ts      # Khởi tạo xác thực Google Service Account
│   │   ├── langfuse.ts         # Khởi tạo CallbackHandler cho Langfuse (hot-reload)
│   │   └── llm.ts              # Khởi tạo ChatOpenAI client với custom endpoint
│   ├── prompts/
│   │   └── system-prompt.ts    # Ghép persona và tài liệu thông tin nội bộ vào System Prompt
│   ├── tools/
│   │   ├── google-sheets.ts    # Định nghĩa các tool tra cứu đơn hàng, KH, sản phẩm trên Sheets
│   │   └── knowledge-base.ts   # Tool đọc tài liệu nội bộ markdown
│   └── routes/
│       ├── chat.ts             # API chat (POST /api/chat) nhận tin nhắn & sessionId
│       └── health.ts           # API kiểm tra sức khỏe server (GET /api/health)
├── knowledge/
│   ├── persona.md              # Định nghĩa tính cách, văn phong của trợ lý Tượng Gỗ Đẹp
│   └── terms-of-service.md     # Tài liệu điều khoản dịch vụ và chính sách công ty công khai
├── public/                     # Thư mục chứa mã nguồn giao diện web (HTML/CSS/JS)
├── .env                        # File chứa các token và cấu hình nhạy cảm (bị gitignore)
├── .env.example                # Bản mẫu hướng dẫn điền các biến cấu hình
├── package.json                # Danh sách thư viện và script vận hành dự án
└── tsconfig.json               # Cấu hình TypeScript cho dự án
```

---

## ⚙️ Cài đặt & Cấu hình

### 1. Chuẩn bị
- Cài đặt **Bun** trên máy của bạn (nếu chưa có):
  ```bash
  powershell -c "irm bun.sh/install.ps1 | iex"
  ```

### 2. Thiết lập Biến môi trường
Sao chép tệp cấu hình mẫu và tạo tệp `.env`:
```bash
cp .env.example .env
```
Mở tệp `.env` và điền đầy đủ các thông tin cấu hình:
- **LLM Configuration**: Địa chỉ API và khóa LLM (`LLM_API_KEY`, `LLM_MODEL`).
- **Google Sheets**: 
  - `GOOGLE_SHEETS_ID`: ID của bảng tính Google Sheets CRM của bạn.
  - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: Email của Google Service Account.
  - `GOOGLE_PRIVATE_KEY`: Khóa riêng tư dạng chuỗi (bắt đầu bằng `-----BEGIN PRIVATE KEY-----`).
- **Langfuse Configuration** (Không bắt buộc, nhưng cần để tracing):
  - `LANGFUSE_PUBLIC_KEY`: Khóa công khai của dự án Langfuse.
  - `LANGFUSE_SECRET_KEY`: Khóa bí mật của dự án Langfuse.
  - `LANGFUSE_BASE_URL`: Endpoint Langfuse Cloud (VD: `"https://us.cloud.langfuse.com"` hoặc `"https://cloud.langfuse.com"`).

---

## 🚀 Chạy ứng dụng

### 1. Cài đặt các thư viện phụ thuộc
Sử dụng Bun để cài đặt nhanh chóng:
```bash
bun install
```

### 2. Khởi chạy Server ở chế độ Phát triển (Dev Mode)
Chạy server kèm tính năng hot-reload tự động khi sửa code:
```bash
bun run dev
```
Server sẽ chạy tại: **`http://localhost:3000`**

### 3. Biên dịch và Build dự án (Production)
```bash
bun run build
bun start
```

---

## 🧪 Kiểm thử & Xác minh

1. **Kiểm thử qua Giao diện Web**:
   Mở trình duyệt truy cập `http://localhost:3000`, nhập câu hỏi để chat với trợ lý Tượng Gỗ Đẹp.
2. **Kiểm thử API qua cURL**:
   ```bash
   curl -X POST http://localhost:3000/api/chat \
     -H "Content-Type: application/json" \
     -d '{"messages": [{"role": "user", "content": "Tìm đơn hàng DH001"}], "sessionId": "session_test_123"}'
   ```

---

## 📊 Giám sát & Tracing với Langfuse

Mỗi yêu cầu gửi lên API chat sẽ được gắn kèm một `sessionId` duy nhất từ client. Langfuse sẽ tự động nhóm các vết (traces) theo session này để bạn có thể xem lại toàn bộ lịch sử trò chuyện trực quan:
- **Trace Graph**: Hiển thị chu trình chạy của LangGraph: `graph.invoke` -> `agentNode` -> `toolNode` -> `agentNode` -> `response`.
- **LLM Generation**: Xem chi tiết Prompt mẫu và kết quả sinh từ mô hình, kèm thống kê số lượng token tiêu thụ và độ trễ.
- **Tool Spans**: Theo dõi chính xác các tham số đầu vào và đầu ra của các Sheets/Knowledge tools được gọi.
- **Flush tức thì**: Hệ thống gọi `.flushAsync()` ngay sau mỗi request để đảm bảo log xuất hiện trên Dashboard Langfuse tức thì mà không bị delay.
