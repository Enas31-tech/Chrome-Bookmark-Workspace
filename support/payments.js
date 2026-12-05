/*
 * Shared payment methods for every project using this template.
 * Bank logo identifiers are rendered locally by support.js.
 * Keep QR image files byte-for-byte identical to the supplied originals.
 */
window.SUPPORT_PAYMENTS = [
  {
    enabled: true,
    type: "online",
    name: "PayPal",
    logo: "paypal",
    image: "assets/paypal.png",
    paymentUrl: "https://www.paypal.com/ncp/payment/TGQYT6FMRA7J4"
  },
  {
    enabled: true,
    type: "bank",
    name: "中國信託商業銀行",
    logo: "ctbc",
    image: "assets/ctbc.png"
  },
  {
    enabled: true,
    type: "bank",
    name: "臺灣銀行",
    logo: "bot",
    image: "assets/bot.png"
  },
  {
    enabled: true,
    type: "bank",
    name: "中華郵政",
    logo: "post",
    image: "assets/post.png"
  }
];
