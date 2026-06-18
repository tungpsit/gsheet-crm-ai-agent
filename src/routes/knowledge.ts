import { Hono } from "hono";
import * as fs from "fs/promises";
import * as path from "path";

export const knowledgeRouter = new Hono();

const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
const GUIDES_DIR = path.join(KNOWLEDGE_DIR, "guides");

// Helper đọc file an toàn
async function getFileContent(filePath: string): Promise<string> {
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch (error: any) {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

// Helper ghi file
async function saveFileContent(filePath: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf-8");
}

// 1. GET Persona
knowledgeRouter.get("/persona", async (c) => {
  try {
    const filePath = path.join(KNOWLEDGE_DIR, "persona.md");
    const content = await getFileContent(filePath);
    return c.json({ status: "success", content });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 2. PUT Persona
knowledgeRouter.put("/persona", async (c) => {
  try {
    const body = await c.req.json<{ content: string }>();
    if (typeof body.content !== "string") {
      return c.json({ status: "error", message: "Nội dung không hợp lệ." }, 400);
    }
    const filePath = path.join(KNOWLEDGE_DIR, "persona.md");
    await saveFileContent(filePath, body.content);
    return c.json({ status: "success", message: "Đã cập nhật Persona thành công." });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 3. GET Terms of Service (Chính sách)
knowledgeRouter.get("/terms-of-service", async (c) => {
  try {
    const filePath = path.join(KNOWLEDGE_DIR, "terms-of-service.md");
    const content = await getFileContent(filePath);
    return c.json({ status: "success", content });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 4. PUT Terms of Service
knowledgeRouter.put("/terms-of-service", async (c) => {
  try {
    const body = await c.req.json<{ content: string }>();
    if (typeof body.content !== "string") {
      return c.json({ status: "error", message: "Nội dung không hợp lệ." }, 400);
    }
    const filePath = path.join(KNOWLEDGE_DIR, "terms-of-service.md");
    await saveFileContent(filePath, body.content);
    return c.json({ status: "success", message: "Đã cập nhật Chính sách/ToS thành công." });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 5. GET Guides List (lấy danh sách tên file + nội dung trong guides/)
knowledgeRouter.get("/guides", async (c) => {
  try {
    await fs.mkdir(GUIDES_DIR, { recursive: true });
    const files = await fs.readdir(GUIDES_DIR);
    
    // Chỉ lấy các file .md
    const mdFiles = files.filter(f => f.endsWith(".md"));
    
    const guides = await Promise.all(
      mdFiles.map(async (filename) => {
        const filePath = path.join(GUIDES_DIR, filename);
        const content = await fs.readFile(filePath, "utf-8");
        return {
          filename,
          content,
        };
      })
    );

    return c.json({ status: "success", guides });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 6. GET Single Guide
knowledgeRouter.get("/guides/:filename", async (c) => {
  try {
    const filename = c.req.param("filename");
    // Bảo mật: ngăn chặn path traversal
    if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
      return c.json({ status: "error", message: "Tên file không hợp lệ." }, 400);
    }
    const filePath = path.join(GUIDES_DIR, filename);
    const content = await getFileContent(filePath);
    return c.json({ status: "success", content });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 7. PUT Single Guide (Cập nhật hoặc Tạo mới)
knowledgeRouter.put("/guides/:filename", async (c) => {
  try {
    const filename = c.req.param("filename");
    const body = await c.req.json<{ content: string }>();
    
    if (filename.includes("..") || filename.includes("/") || filename.includes("\\") || !filename.endsWith(".md")) {
      return c.json({ status: "error", message: "Tên file không hợp lệ. Phải kết thúc bằng .md và không chứa đường dẫn thư mục." }, 400);
    }
    if (typeof body.content !== "string") {
      return c.json({ status: "error", message: "Nội dung không hợp lệ." }, 400);
    }

    const filePath = path.join(GUIDES_DIR, filename);
    await saveFileContent(filePath, body.content);
    return c.json({ status: "success", message: `Đã cập nhật file ${filename} thành công.` });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});

// 8. DELETE Single Guide
knowledgeRouter.delete("/guides/:filename", async (c) => {
  try {
    const filename = c.req.param("filename");
    if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
      return c.json({ status: "error", message: "Tên file không hợp lệ." }, 400);
    }
    
    // Ngăn chặn xóa file _index.md vì đây là file điều hướng quan trọng
    if (filename === "_index.md") {
      return c.json({ status: "error", message: "Không được phép xóa file điều hướng chính (_index.md)." }, 400);
    }

    const filePath = path.join(GUIDES_DIR, filename);
    await fs.unlink(filePath);
    return c.json({ status: "success", message: `Đã xóa file ${filename} thành công.` });
  } catch (error: any) {
    return c.json({ status: "error", message: error.message }, 500);
  }
});
