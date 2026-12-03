import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { Complex } from '../math/Complex.ts'
import { compileComplexExpression } from './Parser.ts'

const terminal = createInterface({ input: stdin, output: stdout })

function formatNumber(value: number): string {
  return (Object.is(value, -0) ? 0 : Number(value.toPrecision(8))).toString()
}

function formatComplex(value: Complex): string {
  const sign = value.imaginary < 0 ? '−' : '+'
  return `${formatNumber(value.real)} ${sign} ${formatNumber(Math.abs(value.imaginary))}i`
}

async function readFiniteNumber(prompt: string): Promise<number | null> {
  while (true) {
    const answer = (await terminal.question(prompt)).trim()
    if (answer.toLowerCase() === 'q') return null
    if (answer === '') {
      console.log('Enter a finite number, or q to quit.')
      continue
    }
    const value = Number(answer)
    if (Number.isFinite(value)) return value
    console.log('That is not a finite number. Try again, or enter q to quit.')
  }
}

async function run(): Promise<void> {
  console.log('Complex expression parser playground')
  console.log('Try: z^2 + 1, sin(z), or 2z + 3i')
  console.log('Enter q at any prompt to quit. Enter new at the Re z prompt to change expression.\n')

  expressionLoop: while (true) {
    const source = (await terminal.question('f(z) = ')).trim()
    if (source.toLowerCase() === 'q') break

    let compiled
    try {
      compiled = compileComplexExpression(source)
      console.log(`Parsed: ${compiled.source}`)
    } catch (error) {
      console.log(`Parse error: ${error instanceof Error ? error.message : String(error)}\n`)
      continue
    }

    while (true) {
      const realText = (await terminal.question('Re z (or new): ')).trim()
      if (realText.toLowerCase() === 'q') return
      if (realText.toLowerCase() === 'new') {
        console.log()
        continue expressionLoop
      }
      const real = Number(realText)
      if (realText === '' || !Number.isFinite(real)) {
        console.log('Enter a finite real number, new, or q.')
        continue
      }

      const imaginary = await readFiniteNumber('Im z: ')
      if (imaginary === null) return

      try {
        const input = new Complex(real, imaginary)
        const output = compiled.evaluate(input)
        console.log(`f(${formatComplex(input)}) = ${formatComplex(output)}\n`)
      } catch (error) {
        console.log(`Evaluation error: ${error instanceof Error ? error.message : String(error)}\n`)
      }
    }
  }
}

try {
  await run()
} finally {
  terminal.close()
}
