import { Complex } from '../math/Complex.ts'
import {
  argument,
  cosine,
  exponential,
  hyperbolicCosine,
  hyperbolicSine,
  hyperbolicTangent,
  inverseCosine,
  inverseSine,
  inverseTangent,
  magnitude,
  naturalLogarithm,
  sine,
  squareRoot,
  tangent,
} from '../math/ComplexFunctions.ts'
import type { ComplexFunction } from '../math/ComplexSampler.ts'
import type { BinaryOperator, ExpressionNode, UnaryOperator } from './ast.ts'
import { ExpressionSyntaxError, tokenizeExpression, type Token } from './tokenizer.ts'

const FUNCTION_NAMES = new Set([
  'sin', 'cos', 'tan', 'sinh', 'cosh', 'tanh', 'asin', 'acos', 'atan',
  'exp', 'ln', 'log', 'sqrt', 'abs', 'arg', 'conj',
])

class RecursiveDescentParser {
  private index = 0
  private readonly tokens: Token[]

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  parse(): ExpressionNode {
    if (this.current().kind === 'end') throw new ExpressionSyntaxError('Expression cannot be empty.', 0)
    const expression = this.parseAdditive()
    if (this.current().kind !== 'end') {
      throw new ExpressionSyntaxError(`Unexpected token “${this.current().text}”.`, this.current().position)
    }
    return expression
  }

  private parseAdditive(): ExpressionNode {
    let expression = this.parseMultiplicative()
    while (this.matchesOperator('+') || this.matchesOperator('-')) {
      const operator = this.consume().text as '+' | '-'
      expression = { type: 'binary', operator, left: expression, right: this.parseMultiplicative() }
    }
    return expression
  }

  private parseMultiplicative(): ExpressionNode {
    let expression = this.parseUnary()
    while (true) {
      if (this.matchesOperator('*') || this.matchesOperator('/')) {
        const operator = this.consume().text as '*' | '/'
        expression = { type: 'binary', operator, left: expression, right: this.parseUnary() }
      } else if (this.startsImplicitProduct()) {
        expression = { type: 'binary', operator: '*', left: expression, right: this.parseUnary() }
      } else {
        return expression
      }
    }
  }

  private parseUnary(): ExpressionNode {
    if (this.matchesOperator('+') || this.matchesOperator('-')) {
      const operator = this.consume().text as UnaryOperator
      return { type: 'unary', operator, operand: this.parseUnary() }
    }
    return this.parsePower()
  }

  private parsePower(): ExpressionNode {
    const base = this.parsePrimary()
    if (!this.matchesOperator('^')) return base
    this.consume()
    return { type: 'binary', operator: '^', left: base, right: this.parseUnary() }
  }

  private parsePrimary(): ExpressionNode {
    const token = this.current()
    if (token.kind === 'number') {
      this.consume()
      return { type: 'constant', value: new Complex(token.value ?? 0, 0) }
    }

    if (token.kind === 'identifier') {
      this.consume()
      if (this.current().kind === 'left-paren') {
        if (!FUNCTION_NAMES.has(token.text)) {
          throw new ExpressionSyntaxError(`Unknown function “${token.text}”.`, token.position)
        }
        this.consume()
        const argument = this.parseAdditive()
        this.expect('right-paren', 'Expected “)” after the function argument.')
        return { type: 'call', name: token.text, argument }
      }

      if (token.text === 'z') return { type: 'variable' }
      if (token.text === 'i') return { type: 'constant', value: new Complex(0, 1) }
      if (token.text === 'pi') return { type: 'constant', value: new Complex(Math.PI, 0) }
      if (token.text === 'e') return { type: 'constant', value: new Complex(Math.E, 0) }
      throw new ExpressionSyntaxError(`Unknown name “${token.text}”.`, token.position)
    }

    if (token.kind === 'left-paren') {
      this.consume()
      const expression = this.parseAdditive()
      this.expect('right-paren', 'Expected “)” to close the expression.')
      return expression
    }

    throw new ExpressionSyntaxError('Expected a number, z, i, function call, or parenthesized expression.', token.position)
  }

  private startsImplicitProduct(): boolean {
    return this.current().kind === 'number'
      || this.current().kind === 'identifier'
      || this.current().kind === 'left-paren'
  }

  private matchesOperator(operator: string): boolean {
    return this.current().kind === 'operator' && this.current().text === operator
  }

  private expect(kind: Token['kind'], message: string): Token {
    if (this.current().kind !== kind) throw new ExpressionSyntaxError(message, this.current().position)
    return this.consume()
  }

  private current(): Token {
    return this.tokens[this.index]
  }

  private consume(): Token {
    const token = this.current()
    this.index += 1
    return token
  }
}

function applyBinary(operator: BinaryOperator, left: Complex, right: Complex): Complex {
  switch (operator) {
    case '+': return left.add(right)
    case '-': return left.subtract(right)
    case '*': return left.multiply(right)
    case '/': return left.divide(right)
    case '^': return complexPower(left, right)
  }
}

/** Uses integer exponentiation when possible, otherwise the principal complex power. */
function complexPower(base: Complex, exponent: Complex): Complex {
  if (exponent.imaginary === 0 && Number.isSafeInteger(exponent.real)) {
    return base.pow(exponent.real)
  }
  if (base.real === 0 && base.imaginary === 0) {
    if (exponent.imaginary === 0 && exponent.real > 0) return new Complex(0, 0)
    throw new RangeError('Zero cannot be raised to this complex power.')
  }
  return exponential(naturalLogarithm(base).multiply(exponent))
}

function evaluateNode(node: ExpressionNode, input: Complex): Complex {
  switch (node.type) {
    case 'constant': return node.value
    case 'variable': return input
    case 'unary': {
      const value = evaluateNode(node.operand, input)
      return node.operator === '+' ? value : new Complex(0, 0).subtract(value)
    }
    case 'binary':
      return applyBinary(node.operator, evaluateNode(node.left, input), evaluateNode(node.right, input))
    case 'call': {
      const value = evaluateNode(node.argument, input)
      switch (node.name) {
        case 'sin': return sine(value)
        case 'cos': return cosine(value)
        case 'tan': return tangent(value)
        case 'sinh': return hyperbolicSine(value)
        case 'cosh': return hyperbolicCosine(value)
        case 'tanh': return hyperbolicTangent(value)
        case 'asin': return inverseSine(value)
        case 'acos': return inverseCosine(value)
        case 'atan': return inverseTangent(value)
        case 'exp': return exponential(value)
        case 'ln':
        case 'log': return naturalLogarithm(value)
        case 'sqrt': return squareRoot(value)
        case 'abs': return magnitude(value)
        case 'arg': return argument(value)
        case 'conj': return value.conjugate()
        default: throw new RangeError(`Unsupported function “${node.name}”.`)
      }
    }
  }
}

export interface CompiledComplexExpression {
  readonly source: string
  readonly ast: ExpressionNode
  readonly evaluate: ComplexFunction
}

/** Parses and compiles a complex expression without using eval or generated code. */
export function compileComplexExpression(source: string): CompiledComplexExpression {
  const ast = new RecursiveDescentParser(tokenizeExpression(source)).parse()
  return {
    source,
    ast,
    evaluate: (input) => evaluateNode(ast, input),
  }
}

/** Parses an expression and returns only the ComplexFunction evaluator. */
export function parseComplexFunction(source: string): ComplexFunction {
  return compileComplexExpression(source).evaluate
}

export { ExpressionSyntaxError }
