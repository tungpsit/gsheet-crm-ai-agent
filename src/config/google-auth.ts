import { google } from "googleapis";
import * as fs from "fs";
import * as path from "path";

/**
 * Đọc thủ công file .env để đảm bảo cập nhật hot-reloading của các biến môi trường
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
    console.error("Lỗi khi load .env thủ công:", err);
  }
}

/**
 * Google Sheets authentication & client
 * Sử dụng Service Account với credentials từ env
 */
export function createSheetsClient() {
  loadEnvManual();

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  // Xử lý private key xuống dòng chuẩn
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!email || !privateKey) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY are required. Set them in .env file."
    );
  }

  const auth = new google.auth.JWT({
    email,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  return google.sheets({ version: "v4", auth });
}

/**
 * Lấy Spreadsheet ID từ env
 */
export function getSpreadsheetId(): string {
  loadEnvManual();

  const id = process.env.GOOGLE_SHEETS_ID;
  if (!id) {
    throw new Error("GOOGLE_SHEETS_ID is required. Set it in .env file.");
  }
  return id;
}

