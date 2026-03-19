/**
 * Safe math expression evaluator — no eval().
 * Supports: +, -, *, /, ^ (power), % (modulo), sqrt(), parentheses, variables.
 */

type Variables = Record<string, number>;

// Token types
type Token =
  | { type: "number"; value: number }
  | { type: "op"; value: string }
  | { type: "lparen" }
  | { type: "rparen" }
  | { type: "func"; value: string }
  | { type: "comma" };

function tokenize(expr: string, vars: Variables): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, "");

  while (i < s.length) {
    const ch = s[i];

    // Number literal (including decimals)
    if (ch >= "0" && ch <= "9" || ch === ".") {
      let num = "";
      while (i < s.length && ((s[i] >= "0" && s[i] <= "9") || s[i] === ".")) {
        num += s[i++];
      }
      tokens.push({ type: "number", value: parseFloat(num) });
      continue;
    }

    // Identifier: variable name or function name
    if ((ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_") {
      let name = "";
      while (
        i < s.length &&
        ((s[i] >= "a" && s[i] <= "z") ||
          (s[i] >= "A" && s[i] <= "Z") ||
          (s[i] >= "0" && s[i] <= "9") ||
          s[i] === "_")
      ) {
        name += s[i++];
      }

      const lower = name.toLowerCase();

      // Built-in constants
      if (lower === "pi") {
        tokens.push({ type: "number", value: Math.PI });
        continue;
      }
      if (lower === "e" && (i >= s.length || s[i] !== "(")) {
        tokens.push({ type: "number", value: Math.E });
        continue;
      }

      // Functions
      const funcs = ["sqrt", "abs", "floor", "ceil", "round", "log", "ln", "sin", "cos", "tan", "min", "max", "pow"];
      if (funcs.includes(lower)) {
        tokens.push({ type: "func", value: lower });
        continue;
      }

      // Variable
      if (name in vars) {
        tokens.push({ type: "number", value: vars[name] });
        continue;
      }

      throw new Error(`Unknown identifier: "${name}"`);
    }

    if (ch === "(") { tokens.push({ type: "lparen" }); i++; continue; }
    if (ch === ")") { tokens.push({ type: "rparen" }); i++; continue; }
    if (ch === ",") { tokens.push({ type: "comma" }); i++; continue; }

    if ("+-*/%^".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: "${ch}"`);
  }

  return tokens;
}

// Recursive descent parser
class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  parse(): number {
    const result = this.expr();
    if (this.pos < this.tokens.length) {
      throw new Error("Unexpected token after end of expression");
    }
    return result;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  private peekOp(): string | null {
    const t = this.tokens[this.pos];
    return t && t.type === "op" ? t.value : null;
  }

  // expr = term (('+' | '-') term)*
  private expr(): number {
    let left = this.term();
    let op = this.peekOp();
    while (op === "+" || op === "-") {
      this.consume();
      const right = this.term();
      left = op === "+" ? left + right : left - right;
      op = this.peekOp();
    }
    return left;
  }

  // term = power (('*' | '/' | '%') power)*
  private term(): number {
    let left = this.power();
    let op = this.peekOp();
    while (op === "*" || op === "/" || op === "%") {
      this.consume();
      const right = this.power();
      if (op === "*") left = left * right;
      else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left = left / right;
      } else {
        if (right === 0) throw new Error("Modulo by zero");
        left = left % right;
      }
      op = this.peekOp();
    }
    return left;
  }

  // power = unary ('^' power)?   (right-associative)
  private power(): number {
    let base = this.unary();
    if (this.peekOp() === "^") {
      this.consume();
      const exp = this.power(); // right-associative
      base = Math.pow(base, exp);
    }
    return base;
  }

  // unary = ('+' | '-') unary | atom
  private unary(): number {
    const op = this.peekOp();
    if (op === "+" || op === "-") {
      this.consume();
      const val = this.unary();
      return op === "-" ? -val : val;
    }
    return this.atom();
  }

  // atom = number | func '(' args ')' | '(' expr ')'
  private atom(): number {
    const t = this.peek();
    if (!t) throw new Error("Unexpected end of expression");

    if (t.type === "number") {
      this.consume();
      return t.value;
    }

    if (t.type === "func") {
      const fname = t.value;
      this.consume(); // func name
      if (this.peek()?.type !== "lparen") throw new Error(`Expected '(' after function ${fname}`);
      this.consume(); // (

      const args: number[] = [this.expr()];
      while (this.peek()?.type === "comma") {
        this.consume();
        args.push(this.expr());
      }

      if (this.peek()?.type !== "rparen") throw new Error(`Expected ')' after function arguments`);
      this.consume(); // )

      return this.callFunc(fname, args);
    }

    if (t.type === "lparen") {
      this.consume();
      const val = this.expr();
      if (this.peek()?.type !== "rparen") throw new Error("Missing closing parenthesis");
      this.consume();
      return val;
    }

    throw new Error(`Unexpected token: ${JSON.stringify(t)}`);
  }

  private callFunc(name: string, args: number[]): number {
    switch (name) {
      case "sqrt":
        this.assertArity(name, args, 1);
        if (args[0] < 0) throw new Error("Cannot take square root of negative number");
        return Math.sqrt(args[0]);
      case "abs":
        this.assertArity(name, args, 1);
        return Math.abs(args[0]);
      case "floor":
        this.assertArity(name, args, 1);
        return Math.floor(args[0]);
      case "ceil":
        this.assertArity(name, args, 1);
        return Math.ceil(args[0]);
      case "round":
        this.assertArity(name, args, 1);
        return Math.round(args[0]);
      case "log":
        this.assertArity(name, args, 1);
        if (args[0] <= 0) throw new Error("Logarithm of non-positive number");
        return Math.log10(args[0]);
      case "ln":
        this.assertArity(name, args, 1);
        if (args[0] <= 0) throw new Error("Logarithm of non-positive number");
        return Math.log(args[0]);
      case "sin":
        this.assertArity(name, args, 1);
        return Math.sin(args[0]);
      case "cos":
        this.assertArity(name, args, 1);
        return Math.cos(args[0]);
      case "tan":
        this.assertArity(name, args, 1);
        return Math.tan(args[0]);
      case "min":
        if (args.length < 2) throw new Error("min() requires at least 2 arguments");
        return Math.min(...args);
      case "max":
        if (args.length < 2) throw new Error("max() requires at least 2 arguments");
        return Math.max(...args);
      case "pow":
        this.assertArity(name, args, 2);
        return Math.pow(args[0], args[1]);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  private assertArity(name: string, args: number[], expected: number): void {
    if (args.length !== expected) {
      throw new Error(`${name}() expects ${expected} argument(s), got ${args.length}`);
    }
  }
}

export function evaluate(expression: string, variables?: Variables): number {
  const vars = variables ?? {};
  const tokens = tokenize(expression, vars);
  if (tokens.length === 0) throw new Error("Empty expression");
  const parser = new Parser(tokens);
  const result = parser.parse();
  if (!isFinite(result)) throw new Error("Result is not a finite number");
  return result;
}

export const calculatorToolDef = {
  name: "calculate",
  description:
    "Evaluate a mathematical expression safely. Supports: +, -, *, /, ^ (power), % (modulo), sqrt(), abs(), floor(), ceil(), round(), log() (base 10), ln() (natural), sin(), cos(), tan(), min(), max(), pow(), pi, e. Supports named variables.",
  inputSchema: {
    type: "object" as const,
    properties: {
      expression: {
        type: "string",
        description: 'The math expression to evaluate, e.g. "2 * (3 + 4) ^ 2"',
      },
      variables: {
        type: "object",
        description: 'Optional named variables, e.g. {"x": 5, "y": 10}',
        additionalProperties: { type: "number" },
      },
    },
    required: ["expression"],
  },
};

export function handleCalculator(args: { expression: string; variables?: Variables }) {
  try {
    const result = evaluate(args.expression, args.variables);
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify({ expression: args.expression, variables: args.variables ?? {}, result }, null, 2),
        },
      ],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: "text" as const, text: `Error: ${message}` }],
      isError: true,
    };
  }
}
