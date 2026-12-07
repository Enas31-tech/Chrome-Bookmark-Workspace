/* Shared payment methods; QR images are pinned to the verified template commit. */
window.SUPPORT_PAYMENTS = [
  { enabled: true, type: "online", name: "PayPal", logo: "paypal", image: "https://raw.githubusercontent.com/Enas31-tech/Support-Page-Template/32f866e8e5646b0af69df85bc7d5d992ac6aaaae/template/assets/%E8%AB%8B%E6%88%91%E5%96%9D%E5%92%96%E5%95%A1-pay%20pla%20qrcode.png", paymentUrl: "https://www.paypal.com/ncp/payment/TGQYT6FMRA7J4" },
  { enabled: true, type: "bank", name: "中國信託商業銀行", logo: "ctbc", image: "https://raw.githubusercontent.com/Enas31-tech/Support-Page-Template/32f866e8e5646b0af69df85bc7d5d992ac6aaaae/template/assets/%E4%B8%AD%E4%BF%A1QR.png" },
  { enabled: true, type: "bank", name: "臺灣銀行", logo: "bot", image: "https://raw.githubusercontent.com/Enas31-tech/Support-Page-Template/32f866e8e5646b0af69df85bc7d5d992ac6aaaae/template/assets/%E5%8F%B0%E9%8A%80QR.png" },
  { enabled: true, type: "bank", name: "中華郵政", logo: "post", image: "https://raw.githubusercontent.com/Enas31-tech/Support-Page-Template/32f866e8e5646b0af69df85bc7d5d992ac6aaaae/template/assets/%E9%83%B5%E5%B1%80QR.png" }
];
