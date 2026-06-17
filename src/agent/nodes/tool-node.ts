import { ToolNode } from "@langchain/langgraph/prebuilt";
import { searchOrders, searchCustomers, searchProducts, getOrdersDashboard } from "../../tools/google-sheets";
import { lookupInternalInfo } from "../../tools/knowledge-base";

const tools = [
  searchOrders,
  searchCustomers,
  searchProducts,
  getOrdersDashboard,
  lookupInternalInfo,
];

/**
 * Node thực thi các tools và lưu kết quả vào state.
 */
export const toolNode = new ToolNode(tools);
