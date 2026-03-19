/**
 * Number formatting: currency, percentage, scientific, binary/octal/hex,
 * significant figures, thousands separator.
 */

type FormatType = "currency" | "percentage" | "scientific" | "binary" | "octal" | "hex" | "significant_figures" | "thousands" | "words";

function formatCurrency(value: number, symbol: string, decimals: number): string {
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const formatted = decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
  return value < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

function formatPercentage(value: number, decimals: number): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

function formatScientific(value: number, decimals: number): string {
  return value.toExponential(decimals);
}

function formatBinary(value: number): string {
  if (!Number.isInteger(value)) throw new Error("Binary format requires an integer");
  const abs = Math.abs(value);
  if (abs > Number.MAX_SAFE_INTEGER) throw new Error("Value too large for binary conversion");
  return (value < 0 ? "-" : "") + "0b" + abs.toString(2);
}

function formatOctal(value: number): string {
  if (!Number.isInteger(value)) throw new Error("Octal format requires an integer");
  const abs = Math.abs(value);
  return (value < 0 ? "-" : "") + "0o" + abs.toString(8);
}

function formatHex(value: number): string {
  if (!Number.isInteger(value)) throw new Error("Hex format requires an integer");
  const abs = Math.abs(value);
  return (value < 0 ? "-" : "") + "0x" + abs.toString(16).toUpperCase();
}

function formatSignificantFigures(value: number, sigFigs: number): string {
  if (sigFigs < 1 || sigFigs > 21) throw new Error("Significant figures must be between 1 and 21");
  return value.toPrecision(sigFigs);
}

function formatThousands(value: number, decimals: number, separator: string): string {
  const fixed = value.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  const sign = intPart.startsWith("-") ? "-" : "";
  const digits = intPart.replace("-", "");
  const withSep = digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return decPart !== undefined ? `${sign}${withSep}.${decPart}` : `${sign}${withSep}`;
}

export const numberFormatterToolDef = {
  name: "format_number",
  description:
    "Format a number in various ways: currency ($1,234.56), percentage (0.15 -> 15%), scientific notation, binary, octal, hexadecimal, significant figures, thousands separator.",
  inputSchema: {
    type: "object" as const,
    properties: {
      value: { type: "number", description: "The number to format" },
      format: {
        type: "string",
        enum: ["currency", "percentage", "scientific", "binary", "octal", "hex", "significant_figures", "thousands"],
        description: "The format type",
      },
      decimals: {
        type: "number",
        description: "Number of decimal places (default: 2 for currency/percentage/scientific/thousands)",
      },
      currency_symbol: {
        type: "string",
        description: 'Currency symbol (default: "$")',
      },
      significant_figures: {
        type: "number",
        description: "Number of significant figures (required for significant_figures format)",
      },
      separator: {
        type: "string",
        description: 'Thousands separator character (default: ",")',
      },
    },
    required: ["value", "format"],
  },
};

export function handleNumberFormatter(args: {
  value: number;
  format: FormatType;
  decimals?: number;
  currency_symbol?: string;
  significant_figures?: number;
  separator?: string;
}) {
  try {
    const decimals = args.decimals ?? 2;
    let formatted: string;

    switch (args.format) {
      case "currency":
        formatted = formatCurrency(args.value, args.currency_symbol ?? "$", decimals);
        break;
      case "percentage":
        formatted = formatPercentage(args.value, decimals);
        break;
      case "scientific":
        formatted = formatScientific(args.value, decimals);
        break;
      case "binary":
        formatted = formatBinary(args.value);
        break;
      case "octal":
        formatted = formatOctal(args.value);
        break;
      case "hex":
        formatted = formatHex(args.value);
        break;
      case "significant_figures": {
        const sf = args.significant_figures ?? 3;
        formatted = formatSignificantFigures(args.value, sf);
        break;
      }
      case "thousands":
        formatted = formatThousands(args.value, decimals, args.separator ?? ",");
        break;
      default:
        throw new Error(`Unknown format: "${args.format}"`);
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ value: args.value, format: args.format, formatted }, null, 2),
        },
      ],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
  }
}
