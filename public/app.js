document.addEventListener("DOMContentLoaded", () => {
  const messagesContainer = document.getElementById("messages-container");
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const sendButton = document.getElementById("send-button");
  const clearChatBtn = document.getElementById("clear-chat");
  const quickPromptsContainer = document.getElementById("quick-prompts-container");
  
  // Elements cho phân vai trò
  const tabCustomer = document.getElementById("tab-customer");
  const tabEmployee = document.getElementById("tab-employee");
  const chatTitle = document.getElementById("chat-title");
  const chatSubtitle = document.getElementById("chat-subtitle");
  
  // Elements cho định danh SĐT
  const phoneIdentifierBar = document.getElementById("phone-identifier-bar");
  const customerPhoneInput = document.getElementById("customer-phone");
  const savePhoneBtn = document.getElementById("save-phone-btn");
  const phoneStatus = document.getElementById("phone-status");
  
  // Elements quản lý tài liệu
  const openDocsBtn = document.getElementById("open-docs-btn");
  const closeDocsBtn = document.getElementById("close-docs-btn");
  const docsPanel = document.getElementById("docs-panel");
  const docSelect = document.getElementById("doc-select");
  const guidesOptgroup = document.getElementById("guides-optgroup");
  const deleteGuideBtn = document.getElementById("delete-guide-btn");
  const filePathIndicator = document.getElementById("file-path-indicator");
  const saveStatus = document.getElementById("save-status");
  const docEditor = document.getElementById("doc-editor");
  const saveDocBtn = document.getElementById("save-doc-btn");
  const newGuideBtn = document.getElementById("new-guide-btn");
  
  // Elements modal tạo file
  const newGuideModal = document.getElementById("new-guide-modal");
  const newGuideFilenameInput = document.getElementById("new-guide-filename");
  const cancelGuideBtn = document.getElementById("cancel-guide-btn");
  const confirmGuideBtn = document.getElementById("confirm-guide-btn");

  // State hiện tại của ứng dụng khách hàng
  let userRole = "customer"; // Mặc định là Khách hàng
  let phoneNumber = localStorage.getItem("crm_customer_phone") || "";
  let messageHistory = [];
  let sessionId = sessionStorage.getItem("crm_agent_session_id");

  if (!sessionId) {
    generateNewSessionId();
  }

  // Set giá trị SĐT nếu có sẵn trong localStorage
  if (phoneNumber) {
    customerPhoneInput.value = phoneNumber;
    updatePhoneStatus(true);
  }

  // Khởi tạo app ban đầu
  switchRole(userRole);

  function generateNewSessionId() {
    sessionId = "session_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
    sessionStorage.setItem("crm_agent_session_id", sessionId);
  }

  // Hàm parse Markdown an toàn
  function safeMarkdown(text) {
    if (!text) return "";
    try {
      if (typeof marked !== "undefined" && marked.parse) {
        return marked.parse(text);
      }
    } catch (e) {
      console.warn("Lỗi dùng marked.js, chuyển sang fallback:", e);
    }
    
    let html = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
    return html;
  }

  // Chuyển đổi vai trò người dùng (Customer vs Employee)
  function switchRole(role) {
    userRole = role;
    messageHistory = [];
    if (messagesContainer) messagesContainer.innerHTML = "";
    generateNewSessionId(); // reset session khi đổi vai trò để tránh mix context

    if (role === "customer") {
      tabCustomer.classList.add("active");
      tabEmployee.classList.remove("active");
      chatTitle.textContent = "Trợ lý Tượng Gỗ Đẹp (Khách hàng)";
      chatSubtitle.textContent = "Hỗ trợ tra cứu đơn hàng & chính sách Tượng Gỗ Đẹp";
      
      phoneIdentifierBar.style.display = "flex";
      openDocsBtn.style.display = "none";
      docsPanel.classList.remove("open"); // Đóng panel soạn thảo nếu đang mở

      // Thay đổi placeholder
      userInput.placeholder = "Nhập câu hỏi tại đây... (Ví dụ: Đơn hàng của tôi đã giao chưa em?)";

      renderQuickPrompts([
        { text: "Đơn hàng của tôi đang ở trạng thái nào rồi em?", label: "Tra cứu đơn hàng của tôi", icon: "fa-receipt" },
        { text: "Bên mình bảo hành bàn ghế gỗ như thế nào?", label: "Chính sách bảo hành", icon: "fa-shield-halved" },
        { text: "Phí vận chuyển và lắp đặt tính như thế nào anh?", label: "Phí giao hàng & lắp đặt", icon: "fa-truck-fast" },
        { text: "Các sản phẩm làm từ gỗ sồi bên mình có giá bao nhiêu và kích thước thế nào?", label: "Tìm sản phẩm gỗ sồi", icon: "fa-tree" },
      ]);
    } else {
      tabEmployee.classList.add("active");
      tabCustomer.classList.remove("active");
      chatTitle.textContent = "Trợ lý Tượng Gỗ Đẹp (Nhân viên)";
      chatSubtitle.textContent = "Toàn quyền quản trị CRM, báo cáo & hướng dẫn nội bộ";
      
      phoneIdentifierBar.style.display = "none";
      openDocsBtn.style.display = "inline-flex";

      userInput.placeholder = "Hỏi nghiệp vụ hoặc tra cứu CRM... (Ví dụ: Quy trình xử lý đơn hàng chi tiết thế nào?)";

      renderQuickPrompts([
        { text: "Tổng doanh thu và số đơn đang chờ xử lý hiện tại là bao nhiêu?", label: "Báo cáo doanh thu & Đơn chờ", icon: "fa-chart-line" },
        { text: "Cho tôi xem tài liệu hướng dẫn quy trình xử lý đơn hàng nội bộ.", label: "Quy trình xử lý đơn hàng", icon: "fa-gears" },
        { text: "Xem tài liệu hướng dẫn quy trình bảo hành sản phẩm.", label: "Quy trình xử lý bảo hành", icon: "fa-screwdriver-wrench" },
        { text: "Hướng dẫn tư vấn chất liệu gỗ và kích thước sản phẩm.", label: "Cẩm nang tư vấn chất liệu", icon: "fa-book-open" },
        { text: "Tìm thông tin khách hàng có số điện thoại 0901234567.", label: "Tra cứu KH 0901234567", icon: "fa-user-shield" }
      ]);

      // Tải danh sách guides
      loadGuidesList();
    }

    showWelcomeCard();
  }

  // Đăng ký sự kiện đổi Tab
  tabCustomer.addEventListener("click", () => switchRole("customer"));
  tabEmployee.addEventListener("click", () => switchRole("employee"));

  // Lưu số điện thoại định danh khách hàng
  savePhoneBtn.addEventListener("click", () => {
    const phone = customerPhoneInput.value.trim();
    if (!phone) {
      alert("Vui lòng nhập số điện thoại hợp lệ.");
      return;
    }
    phoneNumber = phone;
    localStorage.setItem("crm_customer_phone", phone);
    updatePhoneStatus(true);
    
    // Gợi ý cho khách hàng
    appendMessage("assistant", `Dạ, Tượng Gỗ Đẹp đã ghi nhận số điện thoại của anh/chị là **${phoneNumber}** để hỗ trợ định danh tra cứu đơn hàng rồi ạ. Anh/chị có cần em kiểm tra đơn hàng nào không ạ?`);
  });

  // Hủy/Xóa số điện thoại
  customerPhoneInput.addEventListener("input", () => {
    if (customerPhoneInput.value.trim() !== phoneNumber) {
      updatePhoneStatus(false);
    }
  });

  function updatePhoneStatus(isSaved) {
    if (isSaved) {
      phoneStatus.textContent = "Đã xác nhận";
      phoneStatus.className = "phone-status verified";
    } else {
      phoneStatus.textContent = "Chưa định danh SĐT";
      phoneStatus.className = "phone-status";
    }
  }

  // Render các gợi ý câu hỏi
  function renderQuickPrompts(prompts) {
    quickPromptsContainer.innerHTML = "";
    prompts.forEach((p) => {
      const btn = document.createElement("button");
      btn.className = "prompt-btn";
      btn.setAttribute("data-text", p.text);
      btn.innerHTML = `<i class="fa-solid ${p.icon}"></i> ${p.label}`;
      btn.addEventListener("click", () => {
        sendMessage(p.text);
      });
      quickPromptsContainer.appendChild(btn);
    });
  }

  // Hiển thị Welcome Card
  function showWelcomeCard() {
    if (!messagesContainer) return;
    
    let welcomeHTML = "";
    if (userRole === "customer") {
      welcomeHTML = `
        <div class="welcome-card">
          <div class="welcome-icon">
              <i class="fa-solid fa-handshake-angle"></i>
          </div>
          <h2>Kính chào Quý khách!</h2>
          <p>Em là **Trợ lý Tượng Gỗ Đẹp AI**, hân hạnh được hỗ trợ anh/chị. Anh/chị có thể nhập số điện thoại ở thanh phía trên để em tra cứu nhanh thông tin đơn hàng, hoặc hỏi em bất kỳ chính sách mua hàng, giao hàng, bảo hành nào của Tượng Gỗ Đẹp nhé ạ!</p>
          <div class="features-grid">
              <div class="feature-item">
                  <i class="fa-solid fa-receipt text-green"></i>
                  <span>Tra cứu đơn hàng cá nhân</span>
              </div>
              <div class="feature-item">
                  <i class="fa-solid fa-comment-dots text-purple"></i>
                  <span>Tư vấn chất liệu & Kích thước</span>
              </div>
              <div class="feature-item">
                  <i class="fa-solid fa-book-open text-orange"></i>
                  <span>Chính sách đổi trả, bảo hành công khai</span>
              </div>
          </div>
        </div>
      `;
    } else {
      welcomeHTML = `
        <div class="welcome-card">
          <div class="welcome-icon">
              <i class="fa-solid fa-user-gear"></i>
          </div>
          <h2>Chào anh/chị nhân viên!</h2>
          <p>Đây là giao diện **Trợ lý CRM AI dành cho Nhân viên**. Anh/chị có toàn quyền tra cứu bất kỳ thông tin đơn hàng, thông tin khách hàng trên hệ thống Sheets, xem báo cáo doanh thu, hoặc tra cứu các quy trình, tài liệu hướng dẫn nội bộ của Tượng Gỗ Đẹp.</p>
          <div class="features-grid">
              <div class="feature-item">
                  <i class="fa-solid fa-chart-pie text-green"></i>
                  <span>Xem báo cáo dashboard CRM</span>
              </div>
              <div class="feature-item">
                  <i class="fa-solid fa-magnifying-glass-dollar text-purple"></i>
                  <span>Tra cứu toàn bộ đơn & khách hàng</span>
              </div>
              <div class="feature-item">
                  <i class="fa-solid fa-folder-open text-orange"></i>
                  <span>Đọc tài liệu nghiệp vụ nội bộ</span>
              </div>
          </div>
        </div>
      `;
    }
    
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = welcomeHTML;
    const p = tempDiv.querySelector("p");
    if (p) p.innerHTML = safeMarkdown(p.textContent);
    messagesContainer.appendChild(tempDiv.firstElementChild);
  }

  // Xử lý nút xóa hội thoại
  if (clearChatBtn) {
    clearChatBtn.addEventListener("click", () => {
      if (confirm("Bạn có chắc chắn muốn xóa lịch sử cuộc hội thoại này không?")) {
        messageHistory = [];
        messagesContainer.innerHTML = "";
        generateNewSessionId();
        showWelcomeCard();
      }
    });
  }

  // Gửi tin nhắn chat
  if (chatForm) {
    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = userInput.value.trim();
      if (!text) return;
      sendMessage(text);
    });
  }

  async function sendMessage(text) {
    if (!messagesContainer) return;
    
    // Ẩn welcome card nếu đây là tin nhắn đầu tiên
    const welcomeCard = messagesContainer.querySelector(".welcome-card");
    if (welcomeCard) {
      welcomeCard.remove();
    }

    // Render tin nhắn của User
    appendMessage("user", text);
    if (userInput) {
      userInput.value = "";
      userInput.focus();
    }

    // Thêm vào history
    messageHistory.push({ role: "user", content: text });

    // Hiển thị typing indicator
    const typingIndicator = appendTypingIndicator();

    // Khóa input
    if (userInput) userInput.disabled = true;
    if (sendButton) sendButton.disabled = true;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: messageHistory,
          sessionId: sessionId,
          userRole: userRole,
          phoneNumber: userRole === "customer" ? phoneNumber : undefined,
        }),
      });

      const result = await response.json();
      typingIndicator.remove();

      if (result.status === "success" && result.reply) {
        appendMessage("assistant", result.reply);
        messageHistory.push({ role: "assistant", content: result.reply });
      } else {
        appendMessage("assistant", "Dạ, hệ thống đang gặp lỗi xử lý thông tin. Anh/chị vui lòng thử lại sau giây lát ạ!");
      }
    } catch (error) {
      console.error("Lỗi kết nối API:", error);
      typingIndicator.remove();
      appendMessage("assistant", "Dạ, em không kết nối được với máy chủ. Anh/chị vui lòng kiểm tra lại đường truyền mạng nhé!");
    } finally {
      if (userInput) userInput.disabled = false;
      if (sendButton) sendButton.disabled = false;
      if (userInput) userInput.focus();
      scrollToBottom();
    }
  }

  // Add message bubble
  function appendMessage(role, content) {
    if (!messagesContainer) return;
    
    const row = document.createElement("div");
    row.className = `message-row ${role}`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.innerHTML = safeMarkdown(content);

    row.appendChild(bubble);
    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  // Typing indicator
  function appendTypingIndicator() {
    const row = document.createElement("div");
    row.className = "message-row assistant";

    const bubble = document.createElement("div");
    bubble.className = "typing-bubble";
    bubble.innerHTML = `
      <div class="dot"></div>
      <div class="dot"></div>
      <div class="dot"></div>
    `;

    row.appendChild(bubble);
    messagesContainer.appendChild(row);
    scrollToBottom();
    return row;
  }

  function scrollToBottom() {
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

  // -------------------------------------------------------------
  // LOGIC SOẠN THẢO TÀI LIỆU (KNOWLEDGE BASE EDITOR)
  // -------------------------------------------------------------

  // Mở/Đóng panel tài liệu
  openDocsBtn.addEventListener("click", () => {
    docsPanel.classList.add("open");
    loadSelectedDocument();
  });

  closeDocsBtn.addEventListener("click", () => {
    docsPanel.classList.remove("open");
  });

  // Khi thay đổi tài liệu trong ô chọn select
  docSelect.addEventListener("change", () => {
    loadSelectedDocument();
  });

  // Tải danh sách guides từ server và điền vào optgroup
  async function loadGuidesList() {
    try {
      const response = await fetch("/api/knowledge/guides");
      const result = await response.json();
      
      if (result.status === "success" && Array.isArray(result.guides)) {
        guidesOptgroup.innerHTML = "";
        result.guides.forEach((g) => {
          const option = document.createElement("option");
          option.value = `guide:${g.filename}`;
          option.textContent = g.filename;
          guidesOptgroup.appendChild(option);
        });
      }
    } catch (error) {
      console.error("Lỗi tải danh sách guides:", error);
    }
  }

  // Tải nội dung tài liệu đang chọn
  async function loadSelectedDocument() {
    const val = docSelect.value;
    let url = "";
    
    if (val === "persona") {
      url = "/api/knowledge/persona";
      filePathIndicator.textContent = "knowledge/persona.md";
      deleteGuideBtn.style.display = "none";
    } else if (val === "terms-of-service") {
      url = "/api/knowledge/terms-of-service";
      filePathIndicator.textContent = "knowledge/terms-of-service.md";
      deleteGuideBtn.style.display = "none";
    } else if (val.startsWith("guide:")) {
      const filename = val.replace("guide:", "");
      url = `/api/knowledge/guides/${filename}`;
      filePathIndicator.textContent = `knowledge/guides/${filename}`;
      
      // Không được xóa file _index.md
      if (filename === "_index.md") {
        deleteGuideBtn.style.display = "none";
      } else {
        deleteGuideBtn.style.display = "block";
      }
    }

    saveStatus.textContent = "Đang tải...";
    try {
      const response = await fetch(url);
      const result = await response.json();
      if (result.status === "success") {
        docEditor.value = result.content || "";
        saveStatus.textContent = "Đã đồng bộ";
      } else {
        docEditor.value = "";
        saveStatus.textContent = "Lỗi tải dữ liệu";
      }
    } catch (error) {
      console.error("Lỗi tải nội dung file:", error);
      saveStatus.textContent = "Lỗi kết nối";
    }
  }

  // Lưu tài liệu đang sửa đổi
  saveDocBtn.addEventListener("click", async () => {
    const val = docSelect.value;
    const content = docEditor.value;
    let url = "";
    let method = "PUT";

    if (val === "persona") {
      url = "/api/knowledge/persona";
    } else if (val === "terms-of-service") {
      url = "/api/knowledge/terms-of-service";
    } else if (val.startsWith("guide:")) {
      const filename = val.replace("guide:", "");
      url = `/api/knowledge/guides/${filename}`;
    }

    saveStatus.textContent = "Đang lưu...";
    try {
      const response = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });
      const result = await response.json();
      if (result.status === "success") {
        saveStatus.textContent = "Đã đồng bộ";
        alert("Đã lưu thay đổi tài liệu thành công!");
      } else {
        saveStatus.textContent = "Lỗi lưu file";
        alert("Lỗi khi lưu tài liệu: " + result.message);
      }
    } catch (error) {
      console.error("Lỗi gửi dữ liệu lưu:", error);
      saveStatus.textContent = "Lỗi kết nối";
      alert("Không kết nối được server để lưu tài liệu.");
    }
  });

  // Xử lý Xóa file guide
  deleteGuideBtn.addEventListener("click", async () => {
    const val = docSelect.value;
    if (!val.startsWith("guide:")) return;
    
    const filename = val.replace("guide:", "");
    if (filename === "_index.md") {
      alert("Không thể xóa file điều hướng mục lục chính (_index.md).");
      return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa file hướng dẫn nội bộ "${filename}" không?`)) {
      saveStatus.textContent = "Đang xóa...";
      try {
        const response = await fetch(`/api/knowledge/guides/${filename}`, {
          method: "DELETE",
        });
        const result = await response.json();
        if (result.status === "success") {
          alert(`Đã xóa file ${filename} thành công.`);
          docSelect.value = "persona";
          await loadGuidesList();
          await loadSelectedDocument();
        } else {
          alert("Lỗi khi xóa file: " + result.message);
          saveStatus.textContent = "Đã đồng bộ";
        }
      } catch (error) {
        console.error("Lỗi xóa file:", error);
        saveStatus.textContent = "Lỗi kết nối";
      }
    }
  });

  // Mở modal tạo guide mới
  newGuideBtn.addEventListener("click", () => {
    newGuideModal.classList.add("open");
    newGuideFilenameInput.value = "";
    newGuideFilenameInput.focus();
  });

  cancelGuideBtn.addEventListener("click", () => {
    newGuideModal.classList.remove("open");
  });

  confirmGuideBtn.addEventListener("click", async () => {
    let filename = newGuideFilenameInput.value.trim();
    if (!filename) {
      alert("Vui lòng nhập tên file.");
      return;
    }
    if (!filename.endsWith(".md")) {
      filename += ".md";
    }

    // Kiểm tra tên file hợp lệ (chữ thường, gạch ngang, số)
    const validPattern = /^[a-z0-9-_]+\.md$/;
    if (!validPattern.test(filename)) {
      alert("Tên file không hợp lệ! Vui lòng chỉ dùng chữ thường, số, dấu gạch ngang (ví dụ: quy-trinh-bao-hanh.md).");
      return;
    }

    try {
      const response = await fetch(`/api/knowledge/guides/${filename}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: `# ${filename.replace(".md", "").toUpperCase()}\n\nNhập nội dung quy trình nghiệp vụ mới tại đây...` }),
      });
      const result = await response.json();
      
      if (result.status === "success") {
        newGuideModal.classList.remove("open");
        alert(`Đã tạo mới file hướng dẫn "${filename}" thành công.`);
        
        // Cập nhật lại dropdown và chọn file mới tạo
        await loadGuidesList();
        docSelect.value = `guide:${filename}`;
        await loadSelectedDocument();
      } else {
        alert("Lỗi khi tạo file: " + result.message);
      }
    } catch (error) {
      console.error("Lỗi tạo file mới:", error);
      alert("Không kết nối được server để tạo file mới.");
    }
  });

});
