import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as fs from "fs/promises";
import * as path from "path";

/**
 * Tool tra cứu thông tin nội bộ của công ty từ file internal-info.md
 */
export const lookupInternalInfo = tool(
  async () => {
    console.log("      [Tool: lookup_internal_info] Đang đọc tài liệu thông tin nội bộ...");
    try {
      const filePath = path.join(process.cwd(), "knowledge", "internal-info.md");
      const content = await fs.readFile(filePath, "utf-8");
      console.log(`      [Tool: lookup_internal_info] ✅ Đọc tài liệu thành công (${content.length} ký tự).`);
      return content;
    } catch (error: any) {
      console.error("      [Tool: lookup_internal_info] ❌ Lỗi:", error);
      return `Lỗi khi đọc tài liệu thông tin nội bộ: ${error.message}. Vui lòng đảm bảo file 'knowledge/internal-info.md' tồn tại.`;
    }
  },

  {
    name: "lookup_internal_info",
    description: "Đọc tài liệu thông tin nội bộ của công ty (chính sách, quy định, thông tin bảo hành, FAQ,...). Hãy gọi tool này khi người dùng hỏi các câu hỏi chung, chính sách, bảo hành, giao hàng thay vì hỏi dữ liệu cụ thể trong CRM.",
    schema: z.object({}),
  }
);
