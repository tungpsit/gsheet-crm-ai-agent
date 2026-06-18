import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as fs from "fs/promises";
import * as path from "path";

/**
 * Tool tra cứu điều khoản dịch vụ và chính sách chung của công ty từ file terms-of-service.md
 */
export const lookupTermsOfService = tool(
  async () => {
    console.log("      [Tool: lookup_terms_of_service] Đang đọc tài liệu điều khoản và chính sách...");
    try {
      const filePath = path.join(process.cwd(), "knowledge", "terms-of-service.md");
      const content = await fs.readFile(filePath, "utf-8");
      console.log(`      [Tool: lookup_terms_of_service] ✅ Đọc tài liệu thành công (${content.length} ký tự).`);
      return content;
    } catch (error: any) {
      console.error("      [Tool: lookup_terms_of_service] ❌ Lỗi:", error);
      return `Lỗi khi đọc tài liệu điều khoản và chính sách: ${error.message}. Vui lòng đảm bảo file 'knowledge/terms-of-service.md' tồn tại.`;
    }
  },
  {
    name: "lookup_terms_of_service",
    description: "Đọc tài liệu chính sách công ty (điều khoản dịch vụ, bảo hành, giao hàng, đổi trả, thông tin showroom,...). Khách hàng hoặc nhân viên đều có thể sử dụng tool này để giải đáp thắc mắc về chính sách.",
    schema: z.object({}),
  }
);

/**
 * Tool tra cứu hướng dẫn nội bộ (Guides) dành riêng cho nhân viên
 */
export const lookupGuides = tool(
  async ({ filename }) => {
    try {
      const guidesDir = path.join(process.cwd(), "knowledge", "guides");
      
      // Nếu không cung cấp tên file, mặc định đọc file mục lục _index.md
      const targetFile = filename || "_index.md";
      console.log(`      [Tool: lookup_guides] Đang đọc tài liệu hướng dẫn nội bộ: ${targetFile}`);

      // Chống path traversal
      if (targetFile.includes("..") || targetFile.includes("/") || targetFile.includes("\\")) {
        return "Lỗi: Tên tài liệu không hợp lệ.";
      }

      const filePath = path.join(guidesDir, targetFile);
      const content = await fs.readFile(filePath, "utf-8");
      console.log(`      [Tool: lookup_guides] ✅ Đọc tài liệu thành công (${content.length} ký tự).`);
      return content;
    } catch (error: any) {
      console.error("      [Tool: lookup_guides] ❌ Lỗi:", error);
      return `Lỗi khi đọc tài liệu hướng dẫn nội bộ: ${error.message}. Nếu chưa biết tài liệu chi tiết nằm ở đâu, hãy gọi tool mà không truyền tham số filename để xem file mục lục (_index.md).`;
    }
  },
  {
    name: "lookup_guides",
    description: "Tra cứu tài liệu hướng dẫn nội bộ của công ty (quy trình, cẩm nang tư vấn, nghiệp vụ,...). Nếu không truyền filename, tool sẽ trả về file mục lục chính (_index.md) giúp tìm ra tên các file tài liệu nghiệp vụ chi tiết khác.",
    schema: z.object({
      filename: z.string().optional().describe("Tên file tài liệu chi tiết (ví dụ: 'quy-trinh-xu-ly-don-hang.md', 'quy-trinh-bao-hanh.md')"),
    }),
  }
);
