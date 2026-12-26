import loadRazorpayScript from "./loadRazorpayScript";
import { api } from "../api";

export async function payForService(serviceKey, details = {}) {
  const checkout = await api("/user/payments/service/order", {
    method: "POST",
    body: JSON.stringify({ serviceKey, ...details }),
  });
  if (checkout.demoMode) throw new Error("Razorpay is not configured on the server.");

  const sdkLoaded = await loadRazorpayScript();
  if (!sdkLoaded || !window.Razorpay) throw new Error("Could not load Razorpay Checkout.");

  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (message) => {
      if (settled) return;
      settled = true;
      reject(new Error(message || "Payment was cancelled."));
    };
    const razorpay = new window.Razorpay({
      key: checkout.keyId,
      amount: checkout.order.amount,
      currency: checkout.order.currency || "INR",
      name: "Eternia Wellbeing",
      description: `${checkout.serviceKey} service`,
      order_id: checkout.order.id,
      handler: async (response) => {
        try {
          const result = await api("/user/payments/service/verify", {
            method: "POST",
            body: JSON.stringify({ ...response, merchantOrderId: checkout.merchantOrderId }),
          });
          settled = true;
          resolve(result.order.merchant_order_id);
        } catch (err) {
          fail(err.message || "Payment verification failed.");
        }
      },
      modal: { ondismiss: () => fail("Checkout closed. You can try again.") },
      theme: { color: "#24074d" },
    });
    razorpay.on("payment.failed", (response) => fail(response.error?.description || "Payment failed."));
    razorpay.open();
  });
}
