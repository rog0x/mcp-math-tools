/**
 * Statistics functions: mean, median, mode, std dev, variance, min, max, range, percentile, correlation.
 */

function validateNumbers(arr: number[], label: string): void {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error(`${label} must be a non-empty array of numbers`);
  }
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== "number" || !isFinite(arr[i])) {
      throw new Error(`${label}[${i}] is not a finite number`);
    }
  }
}

function mean(data: number[]): number {
  return data.reduce((s, v) => s + v, 0) / data.length;
}

function median(data: number[]): number {
  const sorted = [...data].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function mode(data: number[]): number[] {
  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of data) {
    const f = (freq.get(v) ?? 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  if (maxFreq === 1) return []; // no mode
  const modes: number[] = [];
  for (const [v, f] of freq) {
    if (f === maxFreq) modes.push(v);
  }
  return modes.sort((a, b) => a - b);
}

function variance(data: number[], population: boolean): number {
  const m = mean(data);
  const sumSq = data.reduce((s, v) => s + (v - m) ** 2, 0);
  return sumSq / (population ? data.length : data.length - 1);
}

function stddev(data: number[], population: boolean): number {
  return Math.sqrt(variance(data, population));
}

function percentile(data: number[], p: number): number {
  if (p < 0 || p > 100) throw new Error("Percentile must be between 0 and 100");
  const sorted = [...data].sort((a, b) => a - b);
  if (p === 0) return sorted[0];
  if (p === 100) return sorted[sorted.length - 1];
  const index = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const frac = index - lower;
  if (lower + 1 >= sorted.length) return sorted[lower];
  return sorted[lower] + frac * (sorted[lower + 1] - sorted[lower]);
}

function correlation(x: number[], y: number[]): number {
  if (x.length !== y.length) throw new Error("Arrays must have the same length for correlation");
  if (x.length < 2) throw new Error("Need at least 2 data points for correlation");
  const mx = mean(x);
  const my = mean(y);
  let sumXY = 0, sumX2 = 0, sumY2 = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sumXY += dx * dy;
    sumX2 += dx * dx;
    sumY2 += dy * dy;
  }
  const denom = Math.sqrt(sumX2 * sumY2);
  if (denom === 0) throw new Error("Standard deviation is zero; correlation undefined");
  return sumXY / denom;
}

export const statisticsToolDef = {
  name: "statistics",
  description:
    "Calculate statistics on a dataset. Operations: mean, median, mode, variance, stddev, min, max, range, percentile, correlation. For percentile provide the 'percentile' parameter (0-100). For correlation provide a second dataset 'dataY'.",
  inputSchema: {
    type: "object" as const,
    properties: {
      operation: {
        type: "string",
        enum: ["mean", "median", "mode", "variance", "stddev", "min", "max", "range", "percentile", "correlation", "summary"],
        description: "The statistical operation to perform. Use 'summary' for all basic stats at once.",
      },
      data: {
        type: "array",
        items: { type: "number" },
        description: "The dataset (array of numbers)",
      },
      population: {
        type: "boolean",
        description: "If true, use population variance/stddev (N). Default is sample (N-1).",
      },
      percentile: {
        type: "number",
        description: "The percentile to compute (0-100). Required when operation is 'percentile'.",
      },
      dataY: {
        type: "array",
        items: { type: "number" },
        description: "Second dataset for correlation. Must be same length as 'data'.",
      },
    },
    required: ["operation", "data"],
  },
};

export function handleStatistics(args: {
  operation: string;
  data: number[];
  population?: boolean;
  percentile?: number;
  dataY?: number[];
}) {
  try {
    validateNumbers(args.data, "data");
    const pop = args.population ?? false;
    let result: unknown;

    switch (args.operation) {
      case "mean":
        result = mean(args.data);
        break;
      case "median":
        result = median(args.data);
        break;
      case "mode":
        result = mode(args.data);
        break;
      case "variance":
        if (args.data.length < 2 && !pop) throw new Error("Need at least 2 data points for sample variance");
        result = variance(args.data, pop);
        break;
      case "stddev":
        if (args.data.length < 2 && !pop) throw new Error("Need at least 2 data points for sample stddev");
        result = stddev(args.data, pop);
        break;
      case "min":
        result = Math.min(...args.data);
        break;
      case "max":
        result = Math.max(...args.data);
        break;
      case "range":
        result = Math.max(...args.data) - Math.min(...args.data);
        break;
      case "percentile":
        if (args.percentile === undefined) throw new Error("'percentile' parameter is required");
        result = percentile(args.data, args.percentile);
        break;
      case "correlation":
        if (!args.dataY) throw new Error("'dataY' parameter is required for correlation");
        validateNumbers(args.dataY, "dataY");
        result = correlation(args.data, args.dataY);
        break;
      case "summary": {
        const sorted = [...args.data].sort((a, b) => a - b);
        const canSample = args.data.length >= 2;
        result = {
          count: args.data.length,
          mean: mean(args.data),
          median: median(args.data),
          mode: mode(args.data),
          min: sorted[0],
          max: sorted[sorted.length - 1],
          range: sorted[sorted.length - 1] - sorted[0],
          variance: canSample ? variance(args.data, pop) : null,
          stddev: canSample ? stddev(args.data, pop) : null,
          q1: percentile(args.data, 25),
          q3: percentile(args.data, 75),
        };
        break;
      }
      default:
        throw new Error(`Unknown operation: "${args.operation}". Supported: mean, median, mode, variance, stddev, min, max, range, percentile, correlation, summary.`);
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ operation: args.operation, result }, null, 2),
        },
      ],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
  }
}
