import { MessagesAnnotation } from "@langchain/langgraph";

/**
 * Agent State Schema
 * Sử dụng MessagesAnnotation chuẩn từ LangGraph
 * State chỉ chứa messages history trong 1 session (không persist)
 */
export const AgentState = MessagesAnnotation;

export type AgentStateType = typeof AgentState.State;
