(() => {
  "use strict";

  const config = window.SUPPORT_CONFIG || {};
  const sharedPayments = window.SUPPORT_PAYMENTS;
  const optionsRoot = document.getElementById("payment-options");
  const panel = document.getElementById("payment-panel");
  const PAYPAL_PAYMENT_URL = "https://www.paypal.com/ncp/payment/TGQYT6FMRA7J4";
  const text = (value, fallback = "") =>
    typeof value === "string" ? value.trim() : fallback;

  function safeLocalImagePath(value) {
    const path = text(value);
    const trustedAssetPrefix = "https://raw.githubusercontent.com/Enas31-tech/Support-Page-Template/32f866e8e5646b0af69df85bc7d5d992ac6aaaae/template/assets/";
    if (path.startsWith(trustedAssetPrefix)) return path;
    if (!path || path.startsWith("/") || path.startsWith("//") ||
        /^[a-z][a-z0-9+.-]*:/i.test(path) || path.includes("..")) return "";
    return path;
  }

  function safeHomeUrl(value) {
    const url = text(config.homeUrl, "../");
    if (!url || url.startsWith("//") || /[\u0000-\u001f\u007f]/.test(url)) return "../";
    if (/^https?:\/\//i.test(url) || /^(?:\.{1,2}\/|\/|#)/.test(url)) return url;
    return "../";
  }

  function addText(parent, tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    parent.appendChild(node);
    return node;
  }

  function createPayment(method, index) {
    const name = text(method.name);
    const imagePath = safeLocalImagePath(method.image);
    if (!name || !imagePath) return null;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "method-option";
    button.id = "payment-tab-" + index;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "payment-panel");
    button.setAttribute("aria-selected", "false");
    button.tabIndex = -1;
    addText(button, "strong", "method-name", name);
    addText(button, "span", "method-kind", method.type === "online" ? "線上付款" : "銀行／郵局轉帳");
    button.addEventListener("click", () => selectPayment(index));
    optionsRoot.appendChild(button);
    return { method, name, imagePath, button };
  }

  function renderPanel(item) {
    panel.replaceChildren();
    panel.setAttribute("aria-labelledby", item.button.id);
    const content = document.createElement("div");
    content.className = "payment-content";
    const copy = document.createElement("div");
    copy.className = "payment-copy";
    addText(copy, "p", "payment-kicker", item.method.type === "online" ? "ONLINE PAYMENT" : "SCAN TO PAY");
    addText(copy, "h3", "", item.name);
    addText(copy, "p", "payment-description",
      item.method.type === "online"
        ? "使用 PayPal 安全付款，也可以掃描右側 QR Code。"
        : "可使用任一支援掃碼付款的銀行或支付 App 掃描 QR Code；切換上方選項即可查看其他付款方式。");
    if (item.method.type === "online" && item.method.paymentUrl === PAYPAL_PAYMENT_URL) {
      const action = document.createElement("a");
      action.className = "payment-action";
      action.href = PAYPAL_PAYMENT_URL;
      action.target = "_blank";
      action.rel = "noopener noreferrer";
      action.textContent = "前往 PayPal 收款頁面 ↗";
      copy.appendChild(action);
      addText(copy, "p", "payment-footnote", "付款金額、幣別及收款資訊以 PayPal 頁面為準。");
    } else {
      addText(copy, "p", "payment-footnote", "付款前請於 App 確認交易資訊及付款對象。");
    }
    const stage = document.createElement("div");
    stage.className = "qr-stage";
    const link = document.createElement("a");
    link.className = "qr-link";
    link.href = item.imagePath;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "開啟 " + item.name + " 的 QR 圖片原檔");
    const image = document.createElement("img");
    image.className = "qr-image";
    image.src = item.imagePath;
    image.alt = item.name + " QR Code";
    image.addEventListener("error", () => {
      link.remove();
      addText(stage, "p", "qr-error", "QR 圖片目前無法載入，請稍後再試。");
    }, { once: true });
    link.appendChild(image);
    stage.appendChild(link);
    content.append(copy, stage);
    panel.appendChild(content);
    panel.setAttribute("aria-busy", "false");
  }

  document.title = "請作者喝杯咖啡 ☕";
  document.getElementById("page-title").textContent = "請作者喝杯咖啡 ☕";
  document.getElementById("intro").textContent =
    "如果這個專案幫上了你的忙，你的鼓勵就是持續開發與更新的最大動力♡";
  document.getElementById("footer-project").textContent =
    "謝謝你的支持！每一份心意，都是讓專案繼續前進的小小動力 ♡";
  const homeUrl = safeHomeUrl(config.homeUrl);
  document.getElementById("project-home").href = homeUrl;
  document.getElementById("footer-home").href = homeUrl;

  const methods = Array.isArray(sharedPayments) ? sharedPayments : [];
  const items = methods
    .filter((method) => method && method.enabled === true)
    .map((method, index) => createPayment(method, index))
    .filter(Boolean);

  function selectPayment(index) {
    const item = items[index];
    if (!item) return;
    items.forEach((entry, entryIndex) => {
      const selected = entryIndex === index;
      entry.button.setAttribute("aria-selected", String(selected));
      entry.button.tabIndex = selected ? 0 : -1;
    });
    renderPanel(item);
  }

  optionsRoot.addEventListener("keydown", (event) => {
    const current = items.findIndex((item) => item.button === document.activeElement);
    if (current < 0 || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % items.length;
    if (event.key === "ArrowLeft") next = (current - 1 + items.length) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = items.length - 1;
    items[next].button.focus();
    selectPayment(next);
  });

  if (items.length) {
    const paypalIndex = items.findIndex((item) => item.method.type === "online");
    selectPayment(paypalIndex >= 0 ? paypalIndex : 0);
  } else {
    optionsRoot.hidden = true;
    panel.replaceChildren();
    addText(panel, "p", "empty-state", "目前沒有可顯示的支持方式。");
    panel.setAttribute("aria-busy", "false");
  }
})();
