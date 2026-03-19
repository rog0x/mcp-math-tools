/**
 * Unit converter supporting length, weight, temperature, data, time, speed.
 */

// Each category maps unit names to a base-unit factor.
// Temperature and some conversions are handled specially.

interface LinearUnit {
  factor: number; // multiply by this to convert TO the base unit
  aliases: string[];
}

type UnitTable = Record<string, LinearUnit>;

const lengthUnits: UnitTable = {
  meter:      { factor: 1,        aliases: ["m", "meter", "meters", "metre", "metres"] },
  kilometer:  { factor: 1000,     aliases: ["km", "kilometer", "kilometers"] },
  centimeter: { factor: 0.01,     aliases: ["cm", "centimeter", "centimeters"] },
  millimeter: { factor: 0.001,    aliases: ["mm", "millimeter", "millimeters"] },
  mile:       { factor: 1609.344, aliases: ["mi", "mile", "miles"] },
  yard:       { factor: 0.9144,   aliases: ["yd", "yard", "yards"] },
  foot:       { factor: 0.3048,   aliases: ["ft", "foot", "feet"] },
  inch:       { factor: 0.0254,   aliases: ["in", "inch", "inches"] },
};

const weightUnits: UnitTable = {
  kilogram:  { factor: 1,        aliases: ["kg", "kilogram", "kilograms"] },
  gram:      { factor: 0.001,    aliases: ["g", "gram", "grams"] },
  milligram: { factor: 0.000001, aliases: ["mg", "milligram", "milligrams"] },
  pound:     { factor: 0.453592, aliases: ["lb", "lbs", "pound", "pounds"] },
  ounce:     { factor: 0.0283495,aliases: ["oz", "ounce", "ounces"] },
  ton:       { factor: 1000,     aliases: ["t", "ton", "tons", "tonne", "tonnes"] },
};

const dataUnits: UnitTable = {
  byte:     { factor: 1,               aliases: ["b", "byte", "bytes"] },
  kilobyte: { factor: 1024,            aliases: ["kb", "kilobyte", "kilobytes"] },
  megabyte: { factor: 1048576,         aliases: ["mb", "megabyte", "megabytes"] },
  gigabyte: { factor: 1073741824,      aliases: ["gb", "gigabyte", "gigabytes"] },
  terabyte: { factor: 1099511627776,   aliases: ["tb", "terabyte", "terabytes"] },
};

const timeUnits: UnitTable = {
  second: { factor: 1,       aliases: ["s", "sec", "second", "seconds"] },
  minute: { factor: 60,      aliases: ["min", "minute", "minutes"] },
  hour:   { factor: 3600,    aliases: ["h", "hr", "hour", "hours"] },
  day:    { factor: 86400,   aliases: ["d", "day", "days"] },
  week:   { factor: 604800,  aliases: ["w", "week", "weeks"] },
};

const speedUnits: UnitTable = {
  "m/s":  { factor: 1,            aliases: ["m/s", "mps"] },
  "km/h": { factor: 0.277778,     aliases: ["km/h", "kmh", "kph"] },
  "mph":  { factor: 0.44704,      aliases: ["mph", "mi/h"] },
  "knot": { factor: 0.514444,     aliases: ["knot", "knots", "kn", "kt"] },
};

type Category = "length" | "weight" | "temperature" | "data" | "time" | "speed";

const categoryTables: Record<Exclude<Category, "temperature">, UnitTable> = {
  length: lengthUnits,
  weight: weightUnits,
  data: dataUnits,
  time: timeUnits,
  speed: speedUnits,
};

function findUnit(alias: string, table: UnitTable): { name: string; factor: number } | null {
  const lower = alias.toLowerCase().trim();
  for (const [name, info] of Object.entries(table)) {
    if (info.aliases.includes(lower)) {
      return { name, factor: info.factor };
    }
  }
  return null;
}

function detectCategory(from: string, to: string): { category: Category; fromUnit: string; toUnit: string } | null {
  const fl = from.toLowerCase().trim();
  const tl = to.toLowerCase().trim();

  // Temperature
  const tempAliases: Record<string, string> = {
    c: "celsius", celsius: "celsius", "°c": "celsius",
    f: "fahrenheit", fahrenheit: "fahrenheit", "°f": "fahrenheit",
    k: "kelvin", kelvin: "kelvin",
  };
  if (fl in tempAliases && tl in tempAliases) {
    return { category: "temperature", fromUnit: tempAliases[fl], toUnit: tempAliases[tl] };
  }

  for (const [cat, table] of Object.entries(categoryTables) as [Exclude<Category, "temperature">, UnitTable][]) {
    const fu = findUnit(fl, table);
    const tu = findUnit(tl, table);
    if (fu && tu) {
      return { category: cat, fromUnit: fu.name, toUnit: tu.name };
    }
  }
  return null;
}

function convertTemperature(value: number, from: string, to: string): number {
  // Convert to Celsius first
  let celsius: number;
  switch (from) {
    case "celsius": celsius = value; break;
    case "fahrenheit": celsius = (value - 32) * 5 / 9; break;
    case "kelvin": celsius = value - 273.15; break;
    default: throw new Error(`Unknown temperature unit: ${from}`);
  }
  // Convert from Celsius to target
  switch (to) {
    case "celsius": return celsius;
    case "fahrenheit": return celsius * 9 / 5 + 32;
    case "kelvin": return celsius + 273.15;
    default: throw new Error(`Unknown temperature unit: ${to}`);
  }
}

function convertLinear(value: number, fromName: string, toName: string, table: UnitTable): number {
  const fromInfo = table[fromName];
  const toInfo = table[toName];
  if (!fromInfo || !toInfo) throw new Error("Unit not found in table");
  const baseValue = value * fromInfo.factor;
  return baseValue / toInfo.factor;
}

export function convert(value: number, from: string, to: string): { result: number; fromUnit: string; toUnit: string; category: string } {
  const detected = detectCategory(from, to);
  if (!detected) {
    throw new Error(`Cannot convert between "${from}" and "${to}". Units not recognized or not in the same category. Supported categories: length, weight, temperature, data, time, speed.`);
  }

  let result: number;
  if (detected.category === "temperature") {
    result = convertTemperature(value, detected.fromUnit, detected.toUnit);
  } else {
    result = convertLinear(value, detected.fromUnit, detected.toUnit, categoryTables[detected.category]);
  }

  return { result, fromUnit: detected.fromUnit, toUnit: detected.toUnit, category: detected.category };
}

export const unitConverterToolDef = {
  name: "convert_units",
  description:
    "Convert a value between units. Supported categories: length (m, ft, in, km, mi, cm, mm, yd), weight (kg, lb, oz, g, mg, ton), temperature (C, F, K), data (B, KB, MB, GB, TB), time (s, min, h, d, week), speed (m/s, km/h, mph, knots).",
  inputSchema: {
    type: "object" as const,
    properties: {
      value: { type: "number", description: "The numeric value to convert" },
      from: { type: "string", description: 'Source unit, e.g. "km", "lb", "C"' },
      to: { type: "string", description: 'Target unit, e.g. "mi", "kg", "F"' },
    },
    required: ["value", "from", "to"],
  },
};

export function handleUnitConverter(args: { value: number; from: string; to: string }) {
  try {
    const { result, fromUnit, toUnit, category } = convert(args.value, args.from, args.to);
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ value: args.value, from: fromUnit, to: toUnit, category, result }, null, 2),
        },
      ],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
  }
}
