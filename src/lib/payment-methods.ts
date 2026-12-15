export type StorePaymentMethod = {
  value: string;
  label: string;
  instructions: string;
  active: boolean;
};
export type StoredPaymentMethod = string;

export const DEFAULT_PAYMENT_METHODS: StorePaymentMethod[] = [
  {
    value: "card",
    label: "Credit or debit card",
    instructions: "After we review your order, we’ll confirm the total and provide secure payment instructions. Do not send card details by email or in this form.",
    active: true,
  },
  {
    value: "paypal",
    label: "PayPal",
    instructions: "We’ll confirm your order total and provide PayPal payment instructions before payment is due.",
    active: true,
  },
  {
    value: "zelle",
    label: "Zelle",
    instructions: "We’ll confirm your order total and provide Zelle payment instructions. Please wait for our confirmation before sending payment.",
    active: true,
  },
  {
    value: "cash-app",
    label: "Cash App",
    instructions: "We’ll confirm your order total and provide Cash App payment instructions. Please wait for our confirmation before sending payment.",
    active: true,
  },
  {
    value: "apple-pay",
    label: "Apple Pay",
    instructions: "We’ll confirm your order total and provide Apple Pay payment instructions. Please wait for our confirmation before sending payment.",
    active: true,
  },
  {
    value: "bank-transfer",
    label: "Bank Transfer (Bank-to-Bank)",
    instructions: "We’ll confirm your order total and provide bank-to-bank transfer instructions. Please wait for our confirmation before sending payment.",
    active: true,
  },
];

export function parsePaymentMethods(value: unknown): StorePaymentMethod[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    throw new Error("Add between 1 and 50 payment methods.");
  }
  const methods = value.map((entry) => {
    if (!isRecord(entry)) throw new Error("Each payment method must be an object.");
    const methodId = entry.value;
    const label = entry.label;
    const instructions = entry.instructions;
    if (typeof methodId !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(methodId)) {
      throw new Error("Payment method IDs must use lowercase letters, numbers, and hyphens.");
    }
    if (typeof label !== "string" || !label.trim() || label.trim().length > 100) {
      throw new Error("Each payment method needs a name of 1–100 characters.");
    }
    if (typeof instructions !== "string" || !instructions.trim() || instructions.trim().length > 4000) {
      throw new Error("Each payment method needs customer instructions of 1–4,000 characters.");
    }
    if (typeof entry.active !== "boolean") {
      throw new Error("Each payment method must specify whether it is available.");
    }
    return {
      value: methodId,
      label: label.trim(),
      instructions: instructions.trim(),
      active: entry.active,
    };
  });
  if (new Set(methods.map((method) => method.value)).size !== methods.length) {
    throw new Error("Payment method IDs must be unique.");
  }
  return methods;
}

export function findActivePaymentMethod(value: unknown, methods: StorePaymentMethod[]) {
  if (typeof value !== "string") return undefined;
  return methods.find((method) => method.value === value && method.active);
}

export function isStoredPaymentMethod(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 80;
}

export function paymentMethodLabel(value: string) {
  return DEFAULT_PAYMENT_METHODS.find((method) => method.value === value)?.label ?? "Payment method";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
