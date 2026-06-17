import { CallbackHandler } from "langfuse-langchain";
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
        if (line.trim().startsWith("#") || !line.includes("=")) return;
        const index = line.indexOf("=");
        const key = line.substring(0, index).trim();
        let value = line.substring(index + 1).trim();
        
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.substring(1, value.length - 1);
        }
        process.env[key] = value;
      });
    }
  } catch (err) {
    console.error("Lỗi khi load .env thủ công trong Langfuse config:", err);
  }
}

/**
 * Tạo CallbackHandler cho Langfuse để theo dõi LangGraph run.
 * Mỗi request nên sử dụng một instance mới để tránh conflict thông tin session/user.
 */
export function createLangfuseCallback(sessionId?: string, userId?: string) {
  loadEnvManual();

  const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_SECRET_KEY;
  const baseUrl = process.env.LANGFUSE_BASE_URL || "https://us.cloud.langfuse.com";

  // Nếu không cấu hình API Key, trả về null để chạy bình thường không trace
  if (!publicKey || !secretKey) {
    console.warn("⚠️ Langfuse keys (LANGFUSE_PUBLIC_KEY / LANGFUSE_SECRET_KEY) are missing. Tracing is disabled.");
    return null;
  }

  console.log(`📡 Langfuse tracing enabled (BaseUrl: ${baseUrl}, Session: ${sessionId})`);

  return new CallbackHandler({
    publicKey,
    secretKey,
    baseUrl,
    sessionId,
    userId,
    tags: [process.env.NODE_ENV || "development", "crm-agent"],
  });
}
