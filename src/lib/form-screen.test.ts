import { describe, it, expect } from 'vitest'
import { screenPost } from './form-screen'

const T = 1_800_000_000_000

describe('screenPost', () => {
  it('clears a post a person took their time over', () => {
    expect(screenPost({ honeypot: '', openedAt: T, sentAt: T + 1500 }).verdict).toBe('clear')
    expect(screenPost({ openedAt: T, sentAt: T + 60_000 }).verdict).toBe('clear')
  })

  it('never reads the server clock, so a phone running fast or slow still clears', () => {
    const wrong = Date.now() + 86_400_000
    expect(screenPost({ openedAt: wrong, sentAt: wrong + 5000 }).verdict).toBe('clear')
  })

  it('asks a fast sender to try again, filled trap or not', () => {
    expect(screenPost({ openedAt: T, sentAt: T }).verdict).toBe('too-quick')
    expect(screenPost({ openedAt: T, sentAt: T + 1499 }).verdict).toBe('too-quick')
    expect(screenPost({ honeypot: 'x', openedAt: T, sentAt: T + 10 }).verdict).toBe('too-quick')
  })

  it('holds a filled trap when the times are there', () => {
    expect(screenPost({ honeypot: 'https://x.example', openedAt: T, sentAt: T + 9000 }).verdict).toBe('held')
  })

  it('holds a clock that ran backwards, and never refuses it', () => {
    expect(screenPost({ openedAt: T, sentAt: T - 1 }).verdict).toBe('held')
  })

  it('holds missing or malformed times', () => {
    expect(screenPost({}).verdict).toBe('held')
    expect(screenPost({ openedAt: T }).verdict).toBe('held')
    expect(screenPost({ sentAt: T }).verdict).toBe('held')
    expect(screenPost({ openedAt: String(T), sentAt: String(T + 9000) }).verdict).toBe('held')
  })

  it('drops only a filled trap with no times at all', () => {
    expect(screenPost({ honeypot: 'x' }).verdict).toBe('drop')
    expect(screenPost({ honeypot: 'x', openedAt: T }).verdict).toBe('held')
    expect(screenPost({ honeypot: '   ' }).verdict).toBe('held')
  })
})
