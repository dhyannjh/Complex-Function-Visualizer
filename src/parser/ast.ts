import type { Complex } from '../math/Complex.ts'

export type UnaryOperator = '+' | '-'
export type BinaryOperator = '+' | '-' | '*' | '/' | '^'

export type ExpressionNode =
  | { type: 'constant'; value: Complex }
  | { type: 'variable' }
  | { type: 'unary'; operator: UnaryOperator; operand: ExpressionNode }
  | { type: 'binary'; operator: BinaryOperator; left: ExpressionNode; right: ExpressionNode }
  | { type: 'call'; name: string; argument: ExpressionNode }
