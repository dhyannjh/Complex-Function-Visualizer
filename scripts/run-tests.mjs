import { spawnSync } from 'node:child_process'

const groups = [
  {
    label: 'Existing math tests',
    color: '\u001b[34m',
    files: [
      'src/math/Complex.test.ts',
      'src/math/ComplexFunctions.test.ts',
      'src/math/ComplexFunctions.identities.test.ts',
      'src/math/ComplexSampler.test.ts',
    ],
  },
  {
    label: 'New advanced function tests',
    color: '\u001b[35m',
    files: ['src/math/ComplexFunctions.advanced.test.ts'],
  },
  {
    label: 'Expression parser tests',
    color: '\u001b[36m',
    files: ['src/parser/Parser.test.ts'],
  },
  {
    label: 'Slice visualization tests',
    color: '\u001b[33m',
    files: ['src/4D Slice Visualization/sliceGeometry.test.ts'],
  },
]

const reset = '\u001b[0m'
let exitCode = 0

for (const group of groups) {
  process.stdout.write(`\n${group.color}=== ${group.label} ===${reset}\n`)

  const result = spawnSync(
    process.execPath,
    ['--experimental-strip-types', '--test', ...group.files],
    { encoding: 'utf8' },
  )

  if (result.stdout) process.stdout.write(`${group.color}${result.stdout}${reset}`)
  if (result.stderr) process.stderr.write(`${group.color}${result.stderr}${reset}`)

  if (result.error) {
    process.stderr.write(`${group.color}${result.error.message}${reset}\n`)
    exitCode = 1
  } else if (result.status !== 0) {
    exitCode = result.status ?? 1
  }
}

process.exitCode = exitCode
