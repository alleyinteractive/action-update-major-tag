import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { TagClient } from '../src/github.ts'
import { promote } from '../src/main.ts'

class FakeTagClient implements TagClient {
  tags: Map<string, string>
  calls: string[] = []

  constructor(tags: Record<string, string>) {
    this.tags = new Map(Object.entries(tags))
  }

  async listTags(prefix: string) {
    return [...this.tags.keys()].filter((tag) => tag.startsWith(prefix))
  }

  async getTagCommit(tag: string) {
    return this.tags.get(tag) ?? null
  }

  async createTag(tag: string, sha: string) {
    this.calls.push(`create ${tag} ${sha}`)
    this.tags.set(tag, sha)
  }

  async updateTag(tag: string, sha: string) {
    this.calls.push(`update ${tag} ${sha}`)
    this.tags.set(tag, sha)
  }
}

describe('promote', () => {
  it('creates the major tag when it does not exist', async () => {
    const client = new FakeTagClient({ 'v1.0.0': 'aaa' })

    const result = await promote('v1.0.0', client)

    assert.equal(result.updated, true)
    assert.equal(result.majorTag, 'v1')
    assert.equal(result.sha, 'aaa')
    assert.deepEqual(client.calls, ['create v1 aaa'])
  })

  it('moves the major tag to a newer release', async () => {
    const client = new FakeTagClient({
      'v1.0.0': 'aaa',
      'v1.1.0': 'bbb',
      v1: 'aaa'
    })

    const result = await promote('v1.1.0', client)

    assert.equal(result.updated, true)
    assert.deepEqual(client.calls, ['update v1 bbb'])
  })

  it('leaves the major tag alone for an older release', async () => {
    const client = new FakeTagClient({
      'v1.10.0': 'ccc',
      'v1.9.1': 'ddd',
      v1: 'ccc'
    })

    const result = await promote('v1.9.1', client)

    assert.equal(result.updated, false)
    assert.deepEqual(client.calls, [])
    assert.equal(client.tags.get('v1'), 'ccc')
  })

  it('does not touch other major lines', async () => {
    const client = new FakeTagClient({
      'v1.5.0': 'aaa',
      'v2.0.0': 'bbb',
      v1: 'aaa',
      v2: 'bbb'
    })

    const result = await promote('v1.5.0', client)

    assert.equal(result.updated, false)
    assert.match(result.message, /already points/)
    assert.deepEqual(client.calls, [])
  })

  it('skips tags that are not vX.Y.Z', async () => {
    const client = new FakeTagClient({ 'v1.0.0-rc.1': 'aaa' })

    const result = await promote('v1.0.0-rc.1', client)

    assert.equal(result.updated, false)
    assert.equal(result.majorTag, null)
    assert.deepEqual(client.calls, [])
  })

  it('skips releases before v1', async () => {
    const client = new FakeTagClient({ 'v0.5.0': 'aaa' })

    const result = await promote('v0.5.0', client)

    assert.equal(result.updated, false)
    assert.equal(result.majorTag, null)
    assert.match(result.message, /before v1/)
    assert.deepEqual(client.calls, [])
    assert.equal(client.tags.has('v0'), false)
  })

  it('throws when the tag does not exist', async () => {
    const client = new FakeTagClient({})

    await assert.rejects(promote('v1.0.0', client), /does not exist/)
  })
})
