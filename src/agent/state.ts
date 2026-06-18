import { Annotation, MessagesAnnotation } from "@langchain/langgraph";

/**
 * Agent State Schema
 * Sử dụng MessagesAnnotation kết hợp thêm các metadata
 */
export const AgentState = Annotation.Root({
  ...MessagesAnnotation.spec,
  userRole: Annotation<"customer" | "employee">({
    reducer: (x, y) => y ?? x,
    default: () => "customer",
  }),
  phoneNumber: Annotation<string | undefined>({
    reducer: (x, y) => y ?? x,
    default: () => undefined,
  }),
});

export type AgentStateType = typeof AgentState.State;
