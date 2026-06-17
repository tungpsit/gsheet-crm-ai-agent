import { createLLM } from "../../config/llm";
import { buildSystemPrompt } from "../../prompts/system-prompt";
import { AgentStateType } from "../state";
import { searchOrders, searchCustomers, searchProducts, getOrdersDashboard } from "../../tools/google-sheets";
import { lookupInternalInfo } from "../../tools/knowledge-base";
import { SystemMessage } from "@langchain/core/messages";
import { RunnableConfig } from "@langchain/core/runnables";

const tools = [
  searchOrders,
  searchCustomers,
  searchProducts,
  getOrdersDashboard,
  lookupInternalInfo,
];

/**
 * Node xử lý AI:
 * - Build system prompt động từ file markdown.
 * - Gọi LLM đã bind các tools.
 */
export async function agentNode(state: AgentStateType, config?: RunnableConfig) {
  console.log("   └─ [Agent Node] Đang tạo system prompt động...");
  const model = createLLM();
  const boundModel = model.bindTools(tools);
  
  const systemPrompt = await buildSystemPrompt();
  
  // Inject system prompt vào vị trí đầu tiên của chuỗi hội thoại
  const messages = [
    new SystemMessage({ content: systemPrompt }),
    ...state.messages,
  ];

  console.log(`   └─ [Agent Node] Đang gọi LLM (Model: ${process.env.LLM_MODEL || "ds/deepseek-chat"})...`);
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

