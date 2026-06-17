# AI Agent CRM - LangGraph

## Mô tả

Xây dựng AI Agent hỗ trợ tra cứu thông tin CRM (đơn hàng, khách hàng, sản phẩm) từ Google Sheets. Agent có tính cách, văn phong riêng được cấu hình qua file Markdown và nắm thông tin nội bộ công ty. Lĩnh vực kinh doanh: **nội thất gỗ**.

---

## Phân tích dữ liệu Google Sheets

> [!NOTE]
> Spreadsheet ID: `1wc1zRpPIqoZ3XNnT6BWTSsA9mrw41iYrsFbcqBReeZc`
> File có **3 sheets**, layout dashboard (không phải dạng bảng chuẩn từ row 1).

### Sheet 1: "Đơn hàng"

| Vị trí | Nội dung |
|---|---|
| **Dashboard** (Row 2-5) | Tổng doanh thu, Đơn đang chờ (tính toán tự động) |
| **Header** (Row 7) | Các cột dữ liệu |
| **Data** (Row 8+) | Dữ liệu đơn hàng |

**Cấu trúc cột (Col B → Col J):**

| Cột | Header | Ví dụ |
|---|---|---|
| B | Mã ĐH | DH001 |
| C | Ngày tạo | 2026-06-15 |
| D | Tên khách hàng | Nguyễn Văn A |
| E | Sản phẩm | Bàn ăn chữ nhật |
| F | Số lượng | 1 |
| G | Đơn giá | 5,000,000 ₫ |
| H | Chiết khấu | 0 ₫ |
| I | Phí vận chuyển | 100,000 ₫ |
| J | Thành tiền | 5,100,000 ₫ |

**Trạng thái đơn:** Hoàn thành, Đang xử lý, Đang chờ

---

### Sheet 2: "Khách hàng"

**Header ở Row 2, Data từ Row 3+:**

| Cột | Header | Ví dụ |
|---|---|---|
| B | Mã KH | KH001 |
| C | Họ và tên | Nguyễn Văn A |
| D | Số điện thoại | 0901234567 |
| E | Địa chỉ | Hà Nội |
| F | Hạng thành viên | Vàng |

**Hạng thành viên:** Vàng, Bạc, Đồng

---

### Sheet 3: "Sản phẩm"

**Header ở Row 2, Data từ Row 3+:**

| Cột | Header | Ví dụ |
|---|---|---|
| B | Mã SP | SP001 |
| C | Tên sản phẩm | Bàn ăn chữ nhật |
| D | Loại gỗ | Gỗ sồi |
| E | Kích thước | 160x80x75 |
| F | Giá bán | 5000000 |

---

## Kiến trúc tổng quan

```mermaid
graph TD
    User["👤 Người dùng"] -->|Chat| WebUI["🖥️ Chat UI Web"]
    User -->|API call| RestAPI["🔌 REST API"]
    
    WebUI --> Server["⚡ Bun Server (Hono)"]
    RestAPI --> Server
    
    Server --> LangGraph["🧠 LangGraph Agent"]
    
    LangGraph --> Router{"🔀 Intent Router"}
    
    Router -->|"Hỏi đơn hàng/KH/SP"| SheetTools["📊 Google Sheets Tools"]
    Router -->|"Hỏi thông tin nội bộ"| KnowledgeBase["📚 Knowledge Base"]
    Router -->|"Chat thông thường"| DirectReply["💬 Direct Reply"]
    
    SheetTools --> GoogleSheets["Google Sheets API"]
    KnowledgeBase --> MDFiles["📄 MD Files"]
    
    LangGraph -.->|"Đọc tính cách"| Persona["🎭 persona.md"]
    LangGraph -.->|"Đọc thông tin nội bộ"| Internal["📋 internal-info.md"]

    style LangGraph fill:#4F46E5,color:#fff
    style Router fill:#F59E0B,color:#fff
    style SheetTools fill:#10B981,color:#fff
    style KnowledgeBase fill:#8B5CF6,color:#fff
```

## Tech Stack

| Thành phần | Công nghệ |
|---|---|
| Runtime | Bun |
| Language | TypeScript |
| AI Framework | LangGraph.js (`@langchain/langgraph`) |
| LLM | GPT-4o qua custom endpoint (`9router`) |
| Web Server | Hono |
| Google Sheets | `googleapis` |
| Chat UI | HTML + Vanilla CSS + JS |
| Validation | Zod |

## Cấu trúc thư mục

```
d:\workspace\bixovn\crm-agent\
├── src/
│   ├── index.ts                    # Entry point - Hono server
│   ├── agent/
│   │   ├── graph.ts                # LangGraph workflow definition
│   │   ├── state.ts                # Agent state schema
│   │   └── nodes/
│   │       ├── agent-node.ts       # Main agent node (LLM call)
│   │       └── tool-node.ts        # Tool execution node
│   ├── tools/
│   │   ├── google-sheets.ts        # Google Sheets tools (đọc đơn hàng, KH, SP)
│   │   └── knowledge-base.ts       # Knowledge base lookup tool
│   ├── config/
│   │   ├── llm.ts                  # LLM client configuration
│   │   └── google-auth.ts          # Google Sheets authentication
│   ├── prompts/
│   │   └── system-prompt.ts        # System prompt builder (đọc persona + inject)
│   └── routes/
│       ├── chat.ts                 # POST /api/chat endpoint
│       └── health.ts               # GET /api/health
├── knowledge/
│   ├── persona.md                  # Tính cách, văn phong, cách nói chuyện mẫu
│   └── internal-info.md            # Thông tin nội bộ công ty
├── public/
│   ├── index.html                  # Chat UI
│   ├── style.css                   # Styling
│   └── app.js                      # Client-side JS
├── .env                            # Environment variables
├── .env.example                    # Example env file
├── tsconfig.json
├── package.json
└── README.md
```

---

## Proposed Changes

### Component 1: Project Setup

#### [NEW] [package.json](file:///d:/workspace/bixovn/crm-agent/package.json)
- Dependencies: `@langchain/langgraph`, `@langchain/core`, `@langchain/openai`, `googleapis`, `hono`, `zod`
- Scripts: `dev`, `build`, `start`

#### [NEW] [tsconfig.json](file:///d:/workspace/bixovn/crm-agent/tsconfig.json)
- Config TypeScript cho Bun runtime

#### [NEW] [.env.example](file:///d:/workspace/bixovn/crm-agent/.env.example)
- Template biến môi trường: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `GOOGLE_SHEETS_ID`, `GOOGLE_SERVICE_ACCOUNT_KEY_PATH`

---

### Component 2: LLM & Google Sheets Configuration

#### [NEW] [src/config/llm.ts](file:///d:/workspace/bixovn/crm-agent/src/config/llm.ts)
- Khởi tạo `ChatOpenAI` với:
  - `configuration.baseURL`: `https://9router.tungps.dev/v1`
  - `modelName`: `gpt-4o`
  - `openAIApiKey`: từ env

#### [NEW] [src/config/google-auth.ts](file:///d:/workspace/bixovn/crm-agent/src/config/google-auth.ts)
- Đọc Service Account credentials từ file JSON
- Tạo Google Auth client với scope `spreadsheets.readonly`
- Export sheets client instance

---

### Component 3: Tools (Google Sheets + Knowledge Base)

#### [NEW] [src/tools/google-sheets.ts](file:///d:/workspace/bixovn/crm-agent/src/tools/google-sheets.ts)

Tạo 3 tools, mỗi tool biết chính xác layout của sheet:

**1. `search_orders`** — Tìm kiếm đơn hàng
- Đọc sheet `"Đơn hàng"`, range `B7:J` (header ở row 7, data từ row 8)
- Parse theo cột: Mã ĐH, Ngày tạo, Tên KH, Sản phẩm, Số lượng, Đơn giá, Chiết khấu, Phí vận chuyển, Thành tiền
- Ngoài ra đọc thêm **trạng thái** từ cột riêng (nếu có)
- Input schema: `{ query: string }` — có thể tìm theo mã đơn, tên KH, sản phẩm, trạng thái
- Logic: fuzzy matching (lowercase + includes) trên tất cả các cột

**2. `search_customers`** — Tìm kiếm khách hàng
- Đọc sheet `"Khách hàng"`, range `B2:F` (header ở row 2, data từ row 3)
- Parse: Mã KH, Họ tên, SĐT, Địa chỉ, Hạng thành viên
- Input: `{ query: string }` — tìm theo tên, SĐT, mã KH, địa chỉ, hạng

**3. `search_products`** — Tìm kiếm sản phẩm
- Đọc sheet `"Sản phẩm"`, range `B2:F` (header ở row 2, data từ row 3)
- Parse: Mã SP, Tên SP, Loại gỗ, Kích thước, Giá bán
- Input: `{ query: string }` — tìm theo tên, mã, loại gỗ

> [!IMPORTANT]
> **Đặc biệt với sheet "Đơn hàng":** Layout dashboard với summary ở trên (row 2-5), header ở row 7. Tool cũng sẽ đọc được thông tin tổng hợp (tổng doanh thu, số đơn đang chờ) từ vùng dashboard.

#### [NEW] [src/tools/knowledge-base.ts](file:///d:/workspace/bixovn/crm-agent/src/tools/knowledge-base.ts)

**`lookup_internal_info`** — Tra cứu thông tin nội bộ
- Đọc file `knowledge/internal-info.md` 
- Trả toàn bộ nội dung cho LLM tìm phần liên quan

---

### Component 4: LangGraph Agent

#### [NEW] [src/agent/state.ts](file:///d:/workspace/bixovn/crm-agent/src/agent/state.ts)
- State dùng `MessagesAnnotation` (messages history trong 1 session)

#### [NEW] [src/agent/nodes/agent-node.ts](file:///d:/workspace/bixovn/crm-agent/src/agent/nodes/agent-node.ts)
- Gọi LLM với system prompt (persona + internal info đã inject)
- Bind tools vào model

#### [NEW] [src/agent/nodes/tool-node.ts](file:///d:/workspace/bixovn/crm-agent/src/agent/nodes/tool-node.ts)
- `ToolNode` từ `@langchain/langgraph/prebuilt`

#### [NEW] [src/agent/graph.ts](file:///d:/workspace/bixovn/crm-agent/src/agent/graph.ts)

```mermaid
graph LR
    START["__start__"] --> Agent["agent"]
    Agent -->|"has tool_calls"| Tools["tools"]
    Agent -->|"no tool_calls"| END["__end__"]
    Tools --> Agent
```

---

### Component 5: System Prompt & Knowledge Files

#### [NEW] [src/prompts/system-prompt.ts](file:///d:/workspace/bixovn/crm-agent/src/prompts/system-prompt.ts)
- Đọc `persona.md` + `internal-info.md` lúc khởi động
- Build system prompt kết hợp persona + knowledge + tool instructions

#### [NEW] [knowledge/persona.md](file:///d:/workspace/bixovn/crm-agent/knowledge/persona.md)
Template mẫu cho ngành nội thất:
- Tên: "Nội thất AI" hoặc tương tự
- Phong cách: chuyên nghiệp, thân thiện, am hiểu nội thất
- Ngôn ngữ: tiếng Việt
- Cách xưng hô: "em" - "anh/chị"
- Ví dụ mẫu câu trả lời

#### [NEW] [knowledge/internal-info.md](file:///d:/workspace/bixovn/crm-agent/knowledge/internal-info.md)
Template mẫu:
- Giới thiệu công ty (nội thất gỗ)
- Chính sách bảo hành, đổi trả
- Quy trình xử lý đơn hàng
- Thông tin vận chuyển
- FAQ nội bộ

---

### Component 6: REST API Server

#### [NEW] [src/routes/chat.ts](file:///d:/workspace/bixovn/crm-agent/src/routes/chat.ts)
- `POST /api/chat` — `{ message: string }` → `{ reply: string }`
- Mỗi request tạo graph mới (không lưu history giữa sessions)

#### [NEW] [src/routes/health.ts](file:///d:/workspace/bixovn/crm-agent/src/routes/health.ts)
- `GET /api/health`

#### [NEW] [src/index.ts](file:///d:/workspace/bixovn/crm-agent/src/index.ts)
- Hono server, mount routes, serve static, CORS

---

### Component 7: Chat UI Web

#### [NEW] [public/index.html](file:///d:/workspace/bixovn/crm-agent/public/index.html)
- Chat interface premium, dark mode
- Message bubbles, typing indicator, auto-scroll

#### [NEW] [public/style.css](file:///d:/workspace/bixovn/crm-agent/public/style.css)
- Glassmorphism, gradient accents
- Smooth animations, mobile responsive

#### [NEW] [public/app.js](file:///d:/workspace/bixovn/crm-agent/public/app.js)
- Gửi message → render response (hỗ trợ Markdown)
- Session-based conversation (trong cùng tab)

---

## LangGraph Flow chi tiết

```mermaid
sequenceDiagram
    participant U as User
    participant API as Hono API
    participant G as LangGraph
    participant LLM as GPT-4o (9router)
    participant T as Tools
    participant GS as Google Sheets

    U->>API: POST /api/chat {message}
    API->>G: invoke(messages)
    
    Note over G: System prompt =<br/>persona.md + internal-info.md<br/>+ tool instructions

    G->>LLM: [system, ...messages] + tools
    
    alt LLM dùng tool (VD: tìm đơn hàng)
        LLM-->>G: tool_calls: [search_orders({query: "DH001"})]
        G->>T: Execute search_orders
        T->>GS: sheets.values.get("Đơn hàng!B7:J")
        GS-->>T: raw data
        T-->>G: parsed & filtered results
        G->>LLM: messages + tool results
        LLM-->>G: final response (persona style)
    else Trả lời trực tiếp
        LLM-->>G: response (persona style)
    end
    
    G-->>API: AI response
    API-->>U: {reply}
```

---

## Open Questions

> [!IMPORTANT]
> **Cột "Trạng thái" trong sheet Đơn hàng** — Từ dữ liệu export, trạng thái nằm ở cột cuối nhưng header bị cách (cột K hoặc xa hơn do merge cells). Khi implement, tool sẽ đọc range rộng hơn (`B7:K`) để bắt cả cột trạng thái. Nếu không chính xác, sẽ điều chỉnh sau khi test với API thực.

---

## Verification Plan

### Automated Tests
```bash
# Build check
bun run build

# Start dev server
bun run dev

# Test API
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Cho tôi xem đơn hàng DH001"}'

# Test tìm khách hàng
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Thông tin khách hàng Nguyễn Văn A"}'

# Test tìm sản phẩm
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Có sản phẩm bàn ăn nào không?"}'

# Test thông tin nội bộ
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Chính sách bảo hành như thế nào?"}'
```

### Manual Verification
1. Mở Chat UI tại `http://localhost:3000`
2. Test từng loại query: đơn hàng, khách hàng, sản phẩm, nội bộ
3. Kiểm tra văn phong theo persona.md
4. Kiểm tra responsive mobile
5. Kiểm tra tool gọi đúng sheet và parse đúng data
