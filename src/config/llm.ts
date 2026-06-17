import { ChatOpenAI } from "@langchain/openai";
import * as fs from "fs";
import * as path from "path";

/**
 * Đọc thủ công file .env để đảm bảo cập nhật hot-reloading của các biến môi trường
 * mà không cần phải restart terminal.
 */
function loadEnvManual() {
  try {
    const envPath = path.join(process.cwd(), ".env");
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf-8");
      content.split(/\r?\n/).forEach((line) => {
        // Bỏ qua comments và dòng trống
        if (line.trim().startsWith("#") || !line.includes("=")) return;
        const index = line.indexOf("=");
        const key = line.substring(0, index).trim();
        let value = line.substring(index + 1).trim();
        
        // Loại bỏ dấu nháy kép hoặc nháy đơn bao quanh nếu có
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.substring(1, value.length - 1);
        }
        process.env[key] = value;
      });
    }
  } catch (err) {
    console.error("Lỗi khi load .env thủ công:", err);
  }
}

/**
 * Custom fetch để sửa lỗi định dạng của cổng API 9router.
 * 9router thỉnh thoảng tự động append chuỗi "data: [DONE]" vào cuối phản hồi JSON non-stream,
 * gây lỗi JSON parse cho OpenAI SDK.
 */
const customFetch = async (url: string | URL | Request, init?: RequestInit) => {
  const response = await fetch(url, init);
  
  if (response.ok) {
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      const originalText = await response.text();
      let cleanText = originalText.trim();
      
      // Nếu phản hồi có chứa thừa phần data: [DONE] ở cuối JSON đóng
      if (cleanText.endsWith("data: [DONE]")) {
        cleanText = cleanText.substring(0, cleanText.length - "data: [DONE]".length).trim();
      }
      
      return new Response(cleanText, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    }
  }
  
  return response;
};

/**
 * LLM client configuration
 * Sử dụng custom OpenAI-compatible API (9router)
 */
export function createLLM() {
  loadEnvManual();

  const baseURL = process.env.LLM_BASE_URL || "https://9router.tungps.dev/v1";
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || "ds/deepseek-chat"; // Fallback sang model hoạt động

  if (!apiKey) {
    throw new Error("LLM_API_KEY is required. Set it in .env file.");
  }

  return new ChatOpenAI({
    modelName: model,
    openAIApiKey: apiKey,
    temperature: 0.7,
    maxTokens: 2048,
    configuration: {
      baseURL,
      fetch: customFetch, // Sử dụng custom fetch để clean JSON response
    },
  });
}


