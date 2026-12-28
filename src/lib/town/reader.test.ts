import { beforeEach, describe, expect, it, vi } from 'vitest'
import { checkReading, needsCare } from './label'
import { createReader } from './reader'

const create = vi.hoisted(() => vi.fn())
vi.mock('@anthropic-ai/sdk', () => ({ default: class { messages = { create } } }))

const usage = { input_tokens: 1, output_tokens: 1 }
const reply = (stop_reason: string, ...texts: string[]) =>
  create.mockResolvedValue({ stop_reason, usage, content: texts.map((text) => ({ type: 'text', text })) })
const read = createReader('test-key')

describe('the reader', () => {
  beforeEach(() => create.mockReset())

  it('hands back what the model chose', async () => {
    reply('end_turn', '{"kind":"bakery","noun":"bakery","word":null,"sure":true,"care":false}')
    const reading = await read('bread')
    expect(checkReading(reading)).toEqual({ kind: 'bakery', label: 'bakery' })
    expect(needsCare(reading)).toBe(false)
  })

  it.each([[[]], [['{"kind":"bak']]])('a refusal brings the care note and a cottage: %j', async (texts) => {
    reply('refusal', ...texts)
    const reading = await read('x')
    expect(checkReading(reading).kind).toBe('cottage')
    expect(needsCare(reading)).toBe(true)
  })

  it('a reply with no text is a cottage, and broken text is an error the town catches', async () => {
    reply('end_turn')
    expect(await read('x')).toBeNull()
    reply('end_turn', 'not json')
    await expect(read('x')).rejects.toThrow(SyntaxError)
  })

  it('a cut-off answer is a cottage and nothing more', async () => {
    reply('max_tokens', '{"kind":"bak')
    expect(await read('x')).toBeNull()
  })
})
