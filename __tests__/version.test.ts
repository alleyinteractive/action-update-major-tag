import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  compareVersions,
  isHighestInMajor,
  majorTagFor,
  parseVersionTag
} from '../src/version.ts'

describe('parseVersionTag', () => {
  it('parses vX.Y.Z tags', () => {
    assert.deepEqual(parseVersionTag('v1.10.3'), {
      major: 1,
      minor: 10,
      patch: 3
    })
  })

  for (const tag of [
    '1.0.0',
    'v1',
    'v1.0',
    'v1.0.0-beta.1',
    'v1.0.0.1',
    'release'
  ]) {
    it(`rejects ${tag}`, () => {
      assert.equal(parseVersionTag(tag), null)
    })
  }
})

describe('compareVersions', () => {
  it('compares numerically rather than as strings', () => {
    const a = parseVersionTag('v1.10.0')!
    const b = parseVersionTag('v1.9.0')!

    assert.ok(compareVersions(a, b) > 0)
    assert.ok(compareVersions(b, a) < 0)
    assert.equal(compareVersions(a, a), 0)
  })
})

describe('majorTagFor', () => {
  it('returns the major tag', () => {
    assert.equal(majorTagFor('v2.3.4'), 'v2')
    assert.equal(majorTagFor('v0.8.0'), 'v0')
  })

  it('returns null for other tags', () => {
    assert.equal(majorTagFor('v2.3.4-rc.1'), null)
  })
})

describe('isHighestInMajor', () => {
  const tags = [
    'v1.0.0',
    'v1.2.0',
    'v1.10.0',
    'v1.3.1',
    'v2.0.0',
    'v1.11.0-beta'
  ]

  it('is true for the highest tag in the major line', () => {
    assert.equal(isHighestInMajor('v1.10.0', tags), true)
  })

  it('is false for an older tag in the major line', () => {
    assert.equal(isHighestInMajor('v1.3.1', tags), false)
  })

  it('ignores other major lines and pre-release tags', () => {
    assert.equal(isHighestInMajor('v2.0.0', tags), true)
  })

  it('is false for a tag that is not vX.Y.Z', () => {
    assert.equal(isHighestInMajor('v1.11.0-beta', tags), false)
  })
})
