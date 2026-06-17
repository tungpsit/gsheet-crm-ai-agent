import { StateGraph } from "@langchain/langgraph";
import { AgentState, AgentStateType } from "./state";
import { agentNode } from "./nodes/agent-node";
import { toolNode } from "./nodes/tool-node";

/**
 * Hàm điều hướng có điều kiện:
 * Nếu tin nhắn cuối của AI có chứa tool_calls -> đi tới node "tools".
 * Ngược lại -> kết thúc.
 */
function shouldContinue(state: AgentStateType) {
  const lastMessage = state.messages[state.messages.length - 1];
  
  if (lastMessage && (lastMessage as any).tool_calls && (lastMessage as any).tool_calls.length > 0) {
    return "tools";
  }
  
  return "__end__";
}

// Khởi tạo graph với AgentState
const workflow = new StateGraph(AgentState)
  .addNode("agent", agentNode)
  .addNode("tools", toolNode)
  // Điểm bắt đầu
  .addEdge("__start__", "agent")
  // Kiểm tra điều kiện để chuyển tiếp sau khi AI trả lời
  .addConditionalEdges("agent", shouldContinue)
  // Sau khi thực thi tool, quay trở lại Agent để tổng hợp câu trả lời
  .addEdge("tools", "agent");

// Compile graph
export const graph = workflow.compile();
export type GraphType = typeof graph;
