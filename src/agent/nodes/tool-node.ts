import { ToolNode } from "@langchain/langgraph/prebuilt";
import { searchOrders, searchCustomers, searchProducts, getOrdersDashboard } from "../../tools/google-sheets";
import { lookupTermsOfService, lookupGuides } from "../../tools/knowledge-base";

// ToolNode chứa toàn bộ tools mà Agent có thể thực thi
const tools = [
  searchOrders,
  searchCustomers,
  searchProducts,
  getOrdersDashboard,
  lookupTermsOfService,
  lookupGuides,
];

/**
 * Node thực thi các tools và lưu kết quả vào state.
 */
export const toolNode = new ToolNode(tools);
