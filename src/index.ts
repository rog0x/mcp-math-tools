#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { calculatorToolDef, handleCalculator } from "./tools/calculator.js";
import { unitConverterToolDef, handleUnitConverter } from "./tools/unit-converter.js";
import { statisticsToolDef, handleStatistics } from "./tools/statistics.js";
import { numberFormatterToolDef, handleNumberFormatter } from "./tools/number-formatter.js";
import { percentageCalculatorToolDef, handlePercentageCalculator } from "./tools/percentage-calculator.js";

const server = new Server(
  {
    name: "mcp-math-tools",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    calculatorToolDef,
    unitConverterToolDef,
    statisticsToolDef,
    numberFormatterToolDef,
    percentageCalculatorToolDef,
  ],
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "calculate":
      return handleCalculator(args as Parameters<typeof handleCalculator>[0]);

    case "convert_units":
      return handleUnitConverter(args as Parameters<typeof handleUnitConverter>[0]);

    case "statistics":
      return handleStatistics(args as Parameters<typeof handleStatistics>[0]);

    case "format_number":
      return handleNumberFormatter(args as Parameters<typeof handleNumberFormatter>[0]);

    case "percentage_calc":
      return handlePercentageCalculator(args as Parameters<typeof handlePercentageCalculator>[0]);

    default:
      return {
        content: [{ type: "text" as const, text: `Unknown tool: ${name}` }],
        isError: true,
      };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP Math Tools server running on stdio");
}

main().catch(console.error);
