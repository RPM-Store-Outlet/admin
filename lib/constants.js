export const ORDER_STATUS = {
  pending: { label: "New", color: "bg-amber-100 text-amber-800 ring-amber-200" },
  confirmed: { label: "Confirmed", color: "bg-sky-100 text-sky-800 ring-sky-200" },
  packed: { label: "Packed", color: "bg-indigo-100 text-indigo-800 ring-indigo-200" },
  shipped: { label: "Out for delivery", color: "bg-violet-100 text-violet-800 ring-violet-200" },
  delivered: { label: "Delivered", color: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
  cancelled: { label: "Cancelled", color: "bg-gray-100 text-gray-600 ring-gray-200" },
};

export const PAYMENT_STATUS = {
  unpaid: { label: "Unpaid", color: "bg-orange-50 text-orange-700 ring-orange-200" },
  paid: { label: "Paid", color: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  refunded: { label: "Refunded", color: "bg-gray-100 text-gray-600 ring-gray-200" },
};

export const PAYMENT_METHOD = { cod: "Cash on Delivery", upi: "UPI" };
export const DELIVERY_METHOD = { home: "Home delivery", pickup: "Store pickup" };

// Button labels for moving an order to the next status.
export const STATUS_ACTION = {
  confirmed: "Confirm order",
  packed: "Mark as packed",
  shipped: "Out for delivery",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
};

// A pickup order marked "cod" is paid at the counter, not on delivery.
export function paymentLabel(o) {
  if (o.paymentMethod === "cod" && o.deliveryMethod === "pickup") return "Pay at Store";
  return PAYMENT_METHOD[o.paymentMethod] || o.paymentMethod;
}
