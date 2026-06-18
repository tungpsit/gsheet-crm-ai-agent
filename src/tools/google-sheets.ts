import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createSheetsClient, getSpreadsheetId } from "../config/google-auth";

// Helper function to normalize Vietnamese text for fuzzy search
function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

// Helper function to normalize phone numbers for accurate matching
function normalizePhoneNumber(phone: string): string {
  if (!phone) return "";
  // Loại bỏ mọi ký tự không phải số
  let clean = phone.replace(/\D/g, "");
  // Bỏ mã quốc gia 84 ở đầu
  if (clean.startsWith("84")) {
    clean = clean.substring(2);
  }
  // Bỏ số 0 ở đầu
  if (clean.startsWith("0")) {
    clean = clean.substring(1);
  }
  return clean;
}

/**
 * Tool lấy thông tin Dashboard của Đơn hàng (Tổng doanh thu, Đơn đang chờ)
 */
export const getOrdersDashboard = tool(
  async () => {
    console.log("      [Tool: get_orders_dashboard] Đang lấy dữ liệu dashboard...");
    try {
      const sheets = createSheetsClient();
      const spreadsheetId = getSpreadsheetId();

      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "'Đơn hàng'!B4:D5",
      });

      const rows = response.data.values;
      if (!rows || rows.length < 2) {
        console.log("      [Tool: get_orders_dashboard] ⚠️ Không tìm thấy dữ liệu dashboard.");
        return "Không tìm thấy dữ liệu dashboard.";
      }

      const headers = rows[0].map((h: string) => h?.trim());
      const values = rows[1].map((v: string) => v?.trim());

      const dashboardInfo: Record<string, string> = {};
      headers.forEach((header: string, index: number) => {
        if (header) {
          dashboardInfo[header] = values[index] || "0";
        }
      });

      console.log("      [Tool: get_orders_dashboard] ✅ Lấy dữ liệu thành công:", JSON.stringify(dashboardInfo));
      return JSON.stringify({
        status: "success",
        data: dashboardInfo,
      });
    } catch (error: any) {
      console.error("      [Tool: get_orders_dashboard] ❌ Lỗi:", error);
      return `Lỗi khi lấy dữ liệu dashboard: ${error.message}`;
    }
  },
  {
    name: "get_orders_dashboard",
    description: "Lấy thông tin tổng hợp về CRM (Tổng doanh thu, Số lượng đơn hàng đang chờ xử lý).",
    schema: z.object({}),
  }
);

/**
 * Tool tìm kiếm đơn hàng
 */
export const searchOrders = tool(
  async ({ query }, config) => {
    const userRole = config?.configurable?.userRole || "customer";
    const phoneNumber = config?.configurable?.phoneNumber;

    console.log(`      [Tool: search_orders] Đang tìm đơn hàng (Role: ${userRole}, SĐT: ${phoneNumber || "Chưa định danh"}) | Query: "${query}"`);
    try {
      const sheets = createSheetsClient();
      const spreadsheetId = getSpreadsheetId();

      // Danh sách các tên khách hàng được phép xem đơn hàng
      let allowedCustomerNames: string[] = [];

      // 1. Phân quyền: Nếu là Khách hàng, bắt buộc phải định danh số điện thoại và tìm tên khách hàng tương ứng
      if (userRole === "customer") {
        if (!phoneNumber) {
          console.log("      [Tool: search_orders] ❌ Không có SĐT định danh khi truy cập vai trò Customer.");
          return JSON.stringify({
            status: "error",
            message: "Dạ, em chưa nhận diện được số điện thoại của anh/chị. Anh/chị vui lòng nhập số điện thoại trên giao diện để em hỗ trợ tra cứu đơn hàng nhé ạ!"
          });
        }

        const normalizedPhone = normalizePhoneNumber(phoneNumber);
        console.log(`      [Tool: search_orders] 🔒 Đang truy xuất thông tin khách hàng từ Sheet để so khớp SĐT: "${normalizedPhone}"`);

        // Đọc sheet Khách hàng
        const customersResponse = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: "'Khách hàng'!B2:F1000",
        });

        const customerRows = customersResponse.data.values;
        if (customerRows && customerRows.length > 0) {
          const custHeaders = customerRows[0].map((h: string) => h?.trim());
          const nameIndex = custHeaders.indexOf("Họ và tên");
          const phoneIndex = custHeaders.indexOf("Số điện thoại");

          if (nameIndex !== -1 && phoneIndex !== -1) {
            const dataCustRows = customerRows.slice(1);
            dataCustRows.forEach((row) => {
              const rowPhone = normalizePhoneNumber(row[phoneIndex] || "");
              const rowName = row[nameIndex]?.trim();
              if (rowPhone && rowPhone === normalizedPhone && rowName) {
                allowedCustomerNames.push(rowName);
              }
            });
          }
        }

        console.log(`      [Tool: search_orders] Tên khách hàng khớp với SĐT:`, allowedCustomerNames);

        if (allowedCustomerNames.length === 0) {
          return JSON.stringify({
            status: "success",
            data: [],
            message: "Dạ, hiện tại em chưa tìm thấy thông tin khách hàng nào đăng ký với số điện thoại này trên hệ thống của Tượng Gỗ Đẹp ạ."
          });
        }
      }

      // 2. Truy xuất dữ liệu đơn hàng
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "'Đơn hàng'!B7:K1000",
      });

      const rows = response.data.values;
      if (!rows || rows.length === 0) {
        console.log("      [Tool: search_orders] ⚠️ Không có dữ liệu đơn hàng.");
        return "Không có dữ liệu đơn hàng.";
      }

      const headers = rows[0].map((h: string) => h?.trim());
      const dataRows = rows.slice(1);

      console.log(`      [Tool: search_orders] Đọc được ${dataRows.length} dòng đơn hàng từ Google Sheet.`);

      let orders = dataRows
        .filter((row) => row[0] && row[0].trim() !== "")
        .map((row) => {
          const order: Record<string, string> = {};
          headers.forEach((header: string, index: number) => {
            order[header || `Column_${index}`] = row[index]?.trim() || "";
          });
          return order;
        });

      // 3. Thực thi bộ lọc bảo mật phân quyền cho Khách hàng
      if (userRole === "customer") {
        orders = orders.filter((order) => {
          const orderCustomerName = order["Tên khách hàng"]?.trim();
          return orderCustomerName && allowedCustomerNames.includes(orderCustomerName);
        });
        console.log(`      [Tool: search_orders] 🔒 Đã lọc bảo mật: còn lại ${orders.length} đơn hàng thuộc quyền sở hữu của khách.`);
      }

      // 4. Lọc theo Query tìm kiếm nếu có
      if (!query || query.trim() === "") {
        return JSON.stringify({ status: "success", data: orders });
      }

      const normalizedQuery = removeVietnameseTones(query);
      const cleanQuery = normalizePhoneNumber(query);
      
      // Nếu là Khách hàng và query trùng khớp hoặc liên quan chặt chẽ đến SĐT định danh,
      // ta không thực hiện lọc từ khóa text trên các trường của dòng đơn hàng nữa.
      const isQueryMatchPhone = userRole === "customer" && phoneNumber && (
        cleanQuery === normalizePhoneNumber(phoneNumber) ||
        normalizePhoneNumber(phoneNumber).includes(cleanQuery) ||
        cleanQuery.includes(normalizePhoneNumber(phoneNumber))
      );

      let filteredOrders = orders;
      if (!isQueryMatchPhone) {
        filteredOrders = orders.filter((order) => {
          return Object.values(order).some((val) =>
            removeVietnameseTones(val).includes(normalizedQuery)
          );
        });
      } else {
        console.log(`      [Tool: search_orders] 🔒 Query khớp với SĐT định danh khách hàng. Bỏ qua lọc từ khóa văn bản trên dòng đơn.`);
      }

      console.log(`      [Tool: search_orders] Tìm thấy ${filteredOrders.length} đơn hàng phù hợp sau bộ lọc.`);
      return JSON.stringify({
        status: "success",
        data: filteredOrders,
        message: filteredOrders.length ? `Tìm thấy ${filteredOrders.length} đơn hàng.` : "Không tìm thấy đơn hàng nào phù hợp với yêu cầu."
      });
    } catch (error: any) {
      console.error("      [Tool: search_orders] ❌ Lỗi:", error);
      return `Lỗi khi tìm kiếm đơn hàng: ${error.message}`;
    }
  },
  {
    name: "search_orders",
    description: "Tìm kiếm thông tin đơn hàng theo mã đơn hàng (Mã ĐH), tên khách hàng, tên sản phẩm hoặc trạng thái đơn hàng.",
    schema: z.object({
      query: z.string().describe("Từ khóa tìm kiếm (ví dụ: 'DH001', 'Nguyễn Văn A', 'Đang xử lý')"),
    }),
  }
);

/**
 * Tool tìm kiếm khách hàng
 */
export const searchCustomers = tool(
  async ({ query }) => {
    console.log(`      [Tool: search_customers] Đang tìm khách hàng với query: "${query}"`);
    try {
      const sheets = createSheetsClient();
      const spreadsheetId = getSpreadsheetId();

      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "'Khách hàng'!B2:F1000",
      });

      const rows = response.data.values;
      if (!rows || rows.length === 0) {
        console.log("      [Tool: search_customers] ⚠️ Không có dữ liệu khách hàng.");
        return "Không có dữ liệu khách hàng.";
      }

      const headers = rows[0].map((h: string) => h?.trim());
      const dataRows = rows.slice(1);

      console.log(`      [Tool: search_customers] Đọc được ${dataRows.length} dòng khách hàng từ Google Sheet.`);

      const customers = dataRows
        .filter((row) => row[0] && row[0].trim() !== "")
        .map((row) => {
          const customer: Record<string, string> = {};
          headers.forEach((header: string, index: number) => {
            customer[header || `Column_${index}`] = row[index]?.trim() || "";
          });
          return customer;
        });

      if (!query || query.trim() === "") {
        console.log("      [Tool: search_customers] Trả về toàn bộ danh sách khách hàng.");
        return JSON.stringify({ status: "success", data: customers });
      }

      const normalizedQuery = removeVietnameseTones(query);
      const filteredCustomers = customers.filter((customer) => {
        return Object.values(customer).some((val) =>
          removeVietnameseTones(val).includes(normalizedQuery)
        );
      });

      console.log(`      [Tool: search_customers] Tìm thấy ${filteredCustomers.length} khách hàng phù hợp.`);
      return JSON.stringify({
        status: "success",
        data: filteredCustomers,
        message: filteredCustomers.length ? `Tìm thấy ${filteredCustomers.length} khách hàng.` : "Không tìm thấy khách hàng nào phù hợp."
      });
    } catch (error: any) {
      console.error("      [Tool: search_customers] ❌ Lỗi:", error);
      return `Lỗi khi tìm kiếm khách hàng: ${error.message}`;
    }
  },
  {
    name: "search_customers",
    description: "Tìm kiếm thông tin khách hàng dựa trên họ tên, mã khách hàng (Mã KH), số điện thoại, địa chỉ hoặc hạng thành viên.",
    schema: z.object({
      query: z.string().describe("Từ khóa tìm kiếm (ví dụ: 'KH001', '0901234567', 'Hà Nội')"),
    }),
  }
);

/**
 * Tool tìm kiếm sản phẩm
 */
export const searchProducts = tool(
  async ({ query }) => {
    console.log(`      [Tool: search_products] Đang tìm sản phẩm với query: "${query}"`);
    try {
      const sheets = createSheetsClient();
      const spreadsheetId = getSpreadsheetId();

      const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: "'Sản phẩm'!B2:F1000",
      });

      const rows = response.data.values;
      if (!rows || rows.length === 0) {
        console.log("      [Tool: search_products] ⚠️ Không có dữ liệu sản phẩm.");
        return "Không có dữ liệu sản phẩm.";
      }

      const headers = rows[0].map((h: string) => h?.trim());
      const dataRows = rows.slice(1);

      console.log(`      [Tool: search_products] Đọc được ${dataRows.length} dòng sản phẩm từ Google Sheet.`);

      const products = dataRows
        .filter((row) => row[0] && row[0].trim() !== "")
        .map((row) => {
          const product: Record<string, string> = {};
          headers.forEach((header: string, index: number) => {
            product[header || `Column_${index}`] = row[index]?.trim() || "";
          });
          return product;
        });

      if (!query || query.trim() === "") {
        console.log("      [Tool: search_products] Trả về toàn bộ danh sách sản phẩm.");
        return JSON.stringify({ status: "success", data: products });
      }

      const normalizedQuery = removeVietnameseTones(query);
      const filteredProducts = products.filter((product) => {
        return Object.values(product).some((val) =>
          removeVietnameseTones(val).includes(normalizedQuery)
        );
      });

      console.log(`      [Tool: search_products] Tìm thấy ${filteredProducts.length} sản phẩm phù hợp.`);
      return JSON.stringify({
        status: "success",
        data: filteredProducts,
        message: filteredProducts.length ? `Tìm thấy ${filteredProducts.length} sản phẩm.` : "Không tìm thấy sản phẩm nào phù hợp."
      });
    } catch (error: any) {
      console.error("      [Tool: search_products] ❌ Lỗi:", error);
      return `Lỗi khi tìm kiếm sản phẩm: ${error.message}`;
    }
  },
  {
    name: "search_products",
    description: "Tìm kiếm thông tin sản phẩm dựa trên tên sản phẩm, mã sản phẩm (Mã SP), loại gỗ hoặc kích thước.",
    schema: z.object({
      query: z.string().describe("Từ khóa tìm kiếm (ví dụ: 'SP001', 'Bàn ăn', 'Gỗ sồi')"),
    }),
  }
);
