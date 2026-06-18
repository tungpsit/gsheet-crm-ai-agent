import { createLLM } from "../../config/llm";
import { buildSystemPrompt } from "../../prompts/system-prompt";
import { AgentStateType } from "../state";
import { searchOrders, searchCustomers, searchProducts, getOrdersDashboard } from "../../tools/google-sheets";
import { lookupTermsOfService, lookupGuides } from "../../tools/knowledge-base";
import { SystemMessage } from "@langchain/core/messages";
import { RunnableConfig } from "@langchain/core/runnables";

// Danh sách toàn bộ tools khả dụng trong hệ thống
const employeeTools = [
  searchOrders,
  searchCustomers,
  searchProducts,
  getOrdersDashboard,
  lookupTermsOfService,
  lookupGuides,
];

// Danh sách tools hạn chế dành riêng cho khách hàng
const customerTools = [
  searchOrders,
  searchProducts,
  lookupTermsOfService,
];

/**
 * Node xử lý AI:
 * - Lấy vai trò userRole và số điện thoại định danh từ state.
 * - Lọc bộ tools và xây dựng system prompt động theo quyền hạn.
 * - Gọi LLM đã được bind bộ tools tương ứng.
 */
export async function agentNode(state: AgentStateType, config?: RunnableConfig) {
  const userRole = state.userRole || "customer";
  const phoneNumber = state.phoneNumber;

  console.log(`   └─ [Agent Node] Vai trò: ${userRole.toUpperCase()} | SĐT: ${phoneNumber || "Chưa định danh"}`);
  console.log("   └─ [Agent Node] Đang tạo system prompt động phân quyền...");
  
  // Tạo system prompt động
  const systemPrompt = await buildSystemPrompt(userRole, phoneNumber);
  
  // Xác định bộ tools được phép sử dụng
  const allowedTools = userRole === "employee" ? employeeTools : customerTools;

  const model = createLLM();
  const boundModel = model.bindTools(allowedTools);
  
  // Inject system prompt vào vị trí đầu tiên của chuỗi hội thoại
  const messages = [
    new SystemMessage({ content: systemPrompt }),
    ...state.messages,
  ];

  console.log(`   └─ [Agent Node] Đang gọi LLM với ${allowedTools.length} tools được bind...`);
  const response = await boundModel.invoke(messages, config);

  const toolCalls = (response as any).tool_calls || [];
  if (toolCalls.length > 0) {
    console.log(`   └─ [Agent Node] LLM yêu cầu gọi ${toolCalls.length} tool(s):`);
    toolCalls.forEach((tc: any) => {
      console.log(`      👉 Tool: "${tc.name}" | Arguments: ${JSON.stringify(tc.args)}`);
    });
  } else {
    console.log("   └─ [Agent Node] LLM tự trả lời trực tiếp (không dùng tool).");
  }

  return {
    messages: [response],
  };
}
