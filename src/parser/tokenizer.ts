export type TokenKind = 'number' | 'identifier' | 'operator' | 'left-paren' | 'right-paren' | 'end'

export interface Token {
  kind: TokenKind
  text: string
  position: number
  value?: number
}

export class ExpressionSyntaxError extends SyntaxError {
  readonly position: number

  constructor(message: string, position: number) {
    super(`${message} (at character ${position + 1})`)
    this.name = 'ExpressionSyntaxError'
    this.position = position
  }
}

const NUMBER_PATTERN = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/
const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*/

/** Converts source text into positioned tokens without evaluating user input. */
export function tokenizeExpression(source: string): Token[] {
  const tokens: Token[] = []
  let position = 0

  while (position < source.length) {
    const character = source[position]
    if (/\s/.test(character)) {
      position += 1
      continue
    }

    const remaining = source.slice(position)
    const numberMatch = NUMBER_PATTERN.exec(remaining)
    if (numberMatch) {
      const text = numberMatch[0]
      const value = Number(text)
      if (!Number.isFinite(value)) throw new ExpressionSyntaxError('Number must be finite.', position)
      tokens.push({ kind: 'number', text, value, position })
      position += text.length
      continue
    }

    const identifierMatch = IDENTIFIER_PATTERN.exec(remaining)
    if (identifierMatch) {
      const text = identifierMatch[0]
      tokens.push({ kind: 'identifier', text: text.toLowerCase(), position })
      position += text.length
      continue
    }

    if ('+-*/^'.includes(character)) {
      tokens.push({ kind: 'operator', text: character, position })
      position += 1
      continue
    }
    if (character === '(') {
      tokens.push({ kind: 'left-paren', text: character, position })
      position += 1
      continue
    }
    if (character === ')') {
      tokens.push({ kind: 'right-paren', text: character, position })
      position += 1
      continue
    }

    throw new ExpressionSyntaxError(`Unexpected character “${character}”.`, position)
  }

  tokens.push({ kind: 'end', text: '', position: source.length })
  return tokens
}
