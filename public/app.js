document.addEventListener("DOMContentLoaded", () => {
  const messagesContainer = document.getElementById("messages-container");
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const sendButton = document.getElementById("send-button");
  const clearChatBtn = document.getElementById("clear-chat");
  const promptButtons = document.querySelectorAll(".prompt-btn");

  // Khởi tạo mảng lưu lịch sử tin nhắn trong session hiện tại
  let messageHistory = [];

  // Lấy hoặc tạo sessionId duy nhất cho tab/phiên làm việc này
  let sessionId = sessionStorage.getItem("crm_agent_session_id");
  if (!sessionId) {
    sessionId = "session_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
    sessionStorage.setItem("crm_agent_session_id", sessionId);
  }

  // Hàm parse Markdown an toàn đề phòng lỗi load CDN
  function safeMarkdown(text) {
    if (!text) return "";
    try {
      if (typeof marked !== "undefined" && marked.parse) {
        return marked.parse(text);
      }
    } catch (e) {
      console.warn("Lỗi dùng marked.js, chuyển sang fallback regex parser:", e);
    }
    
    // Fallback regex đơn giản cho in đậm, xuống dòng, và bảng biểu cơ bản
    let html = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
      
    return html;
  }

  // Gửi tin nhắn
  if (chatForm) {
    chatForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = userInput.value.trim();
      if (!text) return;

      sendMessage(text);
    });
  }

  // Xử lý khi nhấn vào các quick prompt ở sidebar
  promptButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.getAttribute("data-text");
      if (text) {
        sendMessage(text);
      }
    });
  });

  // Xử lý nút xóa hội thoại
  if (clearChatBtn) {
    clearChatBtn.addEventListener("click", () => {
      if (confirm("Bạn có chắc chắn muốn xóa lịch sử cuộc hội thoại này không?")) {
        messageHistory = [];
        messagesContainer.innerHTML = "";
        
        // Tạo sessionId mới khi xóa hội thoại để tạo thread mới trong Langfuse
        sessionId = "session_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now();
        sessionStorage.setItem("crm_agent_session_id", sessionId);
        
        showWelcomeCard();
      }
    });
  }

  // Hàm hiển thị lại welcome card
  function showWelcomeCard() {
    if (!messagesContainer) return;
    const welcomeHTML = `
      <div class="welcome-card">
        <div class="welcome-icon">
            <i class="fa-solid fa-handshake-angle"></i>
        </div>
        <h2>Xin chào anh/chị!</h2>
        <p>Em là **Trợ lý Gỗ Xinh AI**, được thiết kế để hỗ trợ tra cứu thông tin đơn hàng, khách hàng, sản phẩm trên Google Sheets và giải đáp các chính sách nội bộ của Gỗ Xinh.</p>
        <div class="features-grid">
            <div class="feature-item">
                <i class="fa-solid fa-database text-green"></i>
                <span>Tra cứu CRM từ Sheets thực tế</span>
            </div>
            <div class="feature-item">
                <i class="fa-solid fa-comment-dots text-purple"></i>
                <span>Giao tiếp văn phong thân thiện</span>
            </div>
            <div class="feature-item">
                <i class="fa-solid fa-book-open text-orange"></i>
                <span>Nắm vững chính sách nội bộ</span>
            </div>
        </div>
      </div>
    `;
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = welcomeHTML;
    const p = tempDiv.querySelector("p");
    if (p) p.innerHTML = safeMarkdown(p.textContent);
    messagesContainer.appendChild(tempDiv.firstElementChild);
  }

  // Khởi chạy ban đầu để render welcome card bằng markdown
  if (messagesContainer) {
    const initWelcome = messagesContainer.querySelector(".welcome-card");
    if (initWelcome) {
      const p = initWelcome.querySelector("p");
      if (p) p.innerHTML = safeMarkdown(p.textContent);
    }
  }

  // Hàm xử lý logic gửi tin nhắn
  async function sendMessage(text) {
    if (!messagesContainer) return;
    
    // Ẩn welcome card nếu đây là tin nhắn đầu tiên
    const welcomeCard = messagesContainer.querySelector(".welcome-card");
    if (welcomeCard) {
      welcomeCard.remove();
    }

    // Render User message
    appendMessage("user", text);
    if (userInput) {
      userInput.value = "";
      userInput.focus();
    }

    // Thêm vào lịch sử gửi lên API
    messageHistory.push({ role: "user", content: text });

    // Hiển thị typing indicator
    const typingIndicator = appendTypingIndicator();

    // Khóa input và button gửi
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
        }),
      });

      const result = await response.json();
      typingIndicator.remove();

      if (result.status === "success" && result.reply) {
        // Render AI message
        appendMessage("assistant", result.reply);
        // Lưu câu trả lời của AI vào history
        messageHistory.push({ role: "assistant", content: result.reply });
      } else {
        appendMessage("assistant", "Dạ, hệ thống đang gặp lỗi xử lý thông tin. Anh/chị vui lòng thử lại sau giây lát ạ!");
      }
    } catch (error) {
      console.error("Lỗi kết nối API:", error);
      typingIndicator.remove();
      appendMessage("assistant", "Dạ, em không kết nối được với máy chủ. Anh/chị vui lòng kiểm tra lại đường truyền mạng nhé!");
    } finally {
      // Mở lại input
      if (userInput) userInput.disabled = false;
      if (sendButton) sendButton.disabled = false;
      if (userInput) userInput.focus();
      scrollToBottom();
    }
  }

  // Thêm bubble chat vào container
  function appendMessage(role, content) {
    if (!messagesContainer) return;
    
    const row = document.createElement("div");
    row.className = `message-row ${role}`;

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    
    // Parse Markdown thành HTML an toàn
    bubble.innerHTML = safeMarkdown(content);

    row.appendChild(bubble);
    messagesContainer.appendChild(row);
    scrollToBottom();
  }

  // Tạo hiệu ứng ba dấu chấm đang gõ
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

  // Auto cuộn trang xuống cuối
  function scrollToBottom() {
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

});
