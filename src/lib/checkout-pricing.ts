export type ShippingMethod = "standard" | "express";
export type TaxPriceMode = "included" | "excluded";

export type CheckoutSettings = {
  shippingRates: {
    standard: number;
    express: number;
  };
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
};

export type CheckoutTotals = {
  subtotal: number;
  shippingMethod: ShippingMethod;
  shippingCost: number;
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
  taxAmount: number;
  total: number;
};

export const DEFAULT_CHECKOUT_SETTINGS: CheckoutSettings = {
  shippingRates: { standard: 0, express: 0 },
  taxRatePercent: 0,
  taxPriceMode: "excluded",
};

const MAX_AMOUNT = 9_999_999_999.99;

export function parseCheckoutSettings(value: unknown): CheckoutSettings {
  if (!isRecord(value) || !isRecord(value.shippingRates)) {
    throw new Error("Checkout settings must include Standard and Express shipping rates.");
  }
  const standard = readAmount(value.shippingRates.standard, "Standard shipping rate");
  const express = readAmount(value.shippingRates.express, "Express shipping rate");
  const taxRatePercent = value.taxRatePercent;
  if (typeof taxRatePercent !== "number" || !Number.isFinite(taxRatePercent) || taxRatePercent < 0 || taxRatePercent > 100) {
    throw new Error("Tax rate must be a percentage from 0 to 100.");
  }
  if (value.taxPriceMode !== "included" && value.taxPriceMode !== "excluded") {
    throw new Error("Choose whether tax is included in prices or added at checkout.");
  }
  return {
    shippingRates: { standard, express },
    taxRatePercent: roundCurrency(taxRatePercent),
    taxPriceMode: value.taxPriceMode,
  };
}

export function calculateCheckoutTotals(
  subtotal: number,
  shippingMethod: ShippingMethod,
  settings: CheckoutSettings,
): CheckoutTotals {
  const roundedSubtotal = readAmount(subtotal, "Order subtotal");
  const shippingCost = settings.shippingRates[shippingMethod];
  const taxableAmount = roundCurrency(roundedSubtotal + shippingCost);
  if (taxableAmount > MAX_AMOUNT) throw new Error("Order subtotal and shipping exceed the supported maximum.");
  const taxAmount = settings.taxPriceMode === "included"
    ? roundCurrency(taxableAmount * settings.taxRatePercent / (100 + settings.taxRatePercent))
    : roundCurrency(taxableAmount * settings.taxRatePercent / 100);
  const total = settings.taxPriceMode === "included"
    ? taxableAmount
    : roundCurrency(taxableAmount + taxAmount);
  if (total > MAX_AMOUNT) throw new Error("Order total exceeds the supported maximum.");
  return {
    subtotal: roundedSubtotal,
    shippingMethod,
    shippingCost,
    taxRatePercent: settings.taxRatePercent,
    taxPriceMode: settings.taxPriceMode,
    taxAmount,
    total,
  };
}

export function isShippingMethod(value: unknown): value is ShippingMethod {
  return value === "standard" || value === "express";
}

export function isTaxPriceMode(value: unknown): value is TaxPriceMode {
  return value === "included" || value === "excluded";
}

export function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function readAmount(value: unknown, label: string) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > MAX_AMOUNT) {
    throw new Error(`${label} must be a valid non-negative amount.`);
  }
  return roundCurrency(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
