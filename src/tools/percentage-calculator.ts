/**
 * Percentage calculations: X% of Y, what % is X of Y, percentage change,
 * tip calculator, discount calculator, markup calculator.
 */

type PercentageOp =
  | "percent_of"
  | "what_percent"
  | "percentage_change"
  | "tip"
  | "discount"
  | "markup";

function percentOf(percent: number, value: number): { result: number } {
  return { result: (percent / 100) * value };
}

function whatPercent(part: number, whole: number): { percentage: number } {
  if (whole === 0) throw new Error("Cannot compute percentage of zero");
  return { percentage: (part / whole) * 100 };
}

function percentageChange(oldVal: number, newVal: number): { change: number; direction: string } {
  if (oldVal === 0) throw new Error("Cannot compute percentage change from zero");
  const change = ((newVal - oldVal) / Math.abs(oldVal)) * 100;
  return { change, direction: change >= 0 ? "increase" : "decrease" };
}

function tip(billAmount: number, tipPercent: number, splitWays: number): {
  tipAmount: number;
  totalAmount: number;
  perPerson: number | null;
} {
  if (billAmount < 0) throw new Error("Bill amount cannot be negative");
  if (splitWays < 1) throw new Error("Split ways must be at least 1");
  const tipAmount = (tipPercent / 100) * billAmount;
  const totalAmount = billAmount + tipAmount;
  return {
    tipAmount,
    totalAmount,
    perPerson: splitWays > 1 ? totalAmount / splitWays : null,
  };
}

function discount(originalPrice: number, discountPercent: number): {
  discountAmount: number;
  finalPrice: number;
  savings: number;
} {
  if (originalPrice < 0) throw new Error("Price cannot be negative");
  const discountAmount = (discountPercent / 100) * originalPrice;
  const finalPrice = originalPrice - discountAmount;
  return { discountAmount, finalPrice, savings: discountAmount };
}

function markup(cost: number, markupPercent: number): {
  markupAmount: number;
  sellingPrice: number;
  profitMargin: number;
} {
  if (cost < 0) throw new Error("Cost cannot be negative");
  const markupAmount = (markupPercent / 100) * cost;
  const sellingPrice = cost + markupAmount;
  const profitMargin = sellingPrice > 0 ? (markupAmount / sellingPrice) * 100 : 0;
  return { markupAmount, sellingPrice, profitMargin };
}

export const percentageCalculatorToolDef = {
  name: "percentage_calc",
  description:
    "Common percentage calculations. Operations: percent_of (X% of Y), what_percent (X is what % of Y), percentage_change (old to new), tip (bill + tip% + optional split), discount (price - discount%), markup (cost + markup%).",
  inputSchema: {
    type: "object" as const,
    properties: {
      operation: {
        type: "string",
        enum: ["percent_of", "what_percent", "percentage_change", "tip", "discount", "markup"],
        description: "The percentage operation to perform",
      },
      percent: {
        type: "number",
        description: "The percentage value (for percent_of, tip, discount, markup)",
      },
      value: {
        type: "number",
        description: "The base value (for percent_of: Y, for what_percent: the whole, for tip: bill amount, for discount: original price, for markup: cost)",
      },
      part: {
        type: "number",
        description: "The part value (for what_percent: X is what % of value)",
      },
      old_value: {
        type: "number",
        description: "Old value (for percentage_change)",
      },
      new_value: {
        type: "number",
        description: "New value (for percentage_change)",
      },
      split_ways: {
        type: "number",
        description: "Number of people to split the bill (for tip, default: 1)",
      },
    },
    required: ["operation"],
  },
};

export function handlePercentageCalculator(args: {
  operation: PercentageOp;
  percent?: number;
  value?: number;
  part?: number;
  old_value?: number;
  new_value?: number;
  split_ways?: number;
}) {
  try {
    let result: unknown;

    switch (args.operation) {
      case "percent_of":
        if (args.percent === undefined || args.value === undefined)
          throw new Error("percent_of requires 'percent' and 'value'");
        result = percentOf(args.percent, args.value);
        break;

      case "what_percent":
        if (args.part === undefined || args.value === undefined)
          throw new Error("what_percent requires 'part' and 'value'");
        result = whatPercent(args.part, args.value);
        break;

      case "percentage_change":
        if (args.old_value === undefined || args.new_value === undefined)
          throw new Error("percentage_change requires 'old_value' and 'new_value'");
        result = percentageChange(args.old_value, args.new_value);
        break;

      case "tip":
        if (args.value === undefined || args.percent === undefined)
          throw new Error("tip requires 'value' (bill amount) and 'percent' (tip %)");
        result = tip(args.value, args.percent, args.split_ways ?? 1);
        break;

      case "discount":
        if (args.value === undefined || args.percent === undefined)
          throw new Error("discount requires 'value' (original price) and 'percent' (discount %)");
        result = discount(args.value, args.percent);
        break;

      case "markup":
        if (args.value === undefined || args.percent === undefined)
          throw new Error("markup requires 'value' (cost) and 'percent' (markup %)");
        result = markup(args.value, args.percent);
        break;

      default:
        throw new Error(`Unknown operation: "${args.operation}"`);
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ operation: args.operation, ...result as Record<string, unknown> }, null, 2),
        },
      ],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
  }
}
