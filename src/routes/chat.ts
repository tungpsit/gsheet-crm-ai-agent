import { Hono } from "hono";
import { graph } from "../agent/graph";
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { createLangfuseCallback } from "../config/langfuse";

export const chatRouter = new Hono();

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  sessionId?: string;
  userId?: string;
  userRole?: "customer" | "employee";
  phoneNumber?: string;
}

chatRouter.post("/", async (c) => {
  const requestId = Math.random().toString(36).substring(7);
  try {
    const body = await c.req.json<ChatRequest>();
    
    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return c.json(
        {
          status: "error",
          message: "Danh sách tin nhắn (messages) không hợp lệ.",
        },
        400
      );
    }

    const sessionId = body.sessionId || `session_${requestId}`;
    const userId = body.userId || "anonymous";
    const userRole = body.userRole || "customer";
    const phoneNumber = body.phoneNumber || undefined;

    const lastUserMessage = body.messages[body.messages.length - 1]?.content || "";
    console.log(`\n[${new Date().toLocaleTimeString()}] [Request #${requestId}] 📥 Nhận tin nhắn (Role: ${userRole}, Session: ${sessionId}): "${lastUserMessage}"`);

    // Chuyển đổi tin nhắn từ client sang định dạng LangChain Message
    const formattedMessages = body.messages.map((msg) => {
      if (msg.role === "user") {
        return new HumanMessage({ content: msg.content });
      } else {
        return new AIMessage({ content: msg.content });
      }
    });

    // Khởi tạo Langfuse Callback
    const langfuseHandler = createLangfuseCallback(sessionId, userId);
    const callbacks = langfuseHandler ? [langfuseHandler] : [];

    // Chạy LangGraph với danh sách messages hiện có và các metadata phân quyền
    console.log(`[Request #${requestId}] 🧠 Đang kích hoạt LangGraph Agent...`);
    const result = await graph.invoke({
      messages: formattedMessages,
      userRole,
      phoneNumber,
    }, {
      callbacks,
      configurable: {
        userRole,
        phoneNumber,
      }
    });

    // Flush trace lên Langfuse tức thì để tránh delay/batching
    if (langfuseHandler) {
      console.log(`[Request #${requestId}] 📡 Đang flush trace lên Langfuse...`);
      await langfuseHandler.flushAsync();
      console.log(`[Request #${requestId}] ✅ Flush hoàn thành!`);
    }

    // Lấy tin nhắn trả lời cuối cùng từ AI
    const lastMessage = result.messages[result.messages.length - 1];
    
    console.log(`[Request #${requestId}] 📤 Phản hồi thành công!`);
    console.log(`[Request #${requestId}] 💬 Trả lời: "${lastMessage.content.substring(0, 100)}..."\n`);

    return c.json({
      status: "success",
      reply: lastMessage.content,
    });
  } catch (error: any) {
    console.error(`\n[Request #${requestId}] ❌ Lỗi xử lý API:`, error);
    return c.json(
      {
        status: "error",
        message: error.message || "Đã xảy ra lỗi hệ thống.",
      },
      500
    );
  }
});

