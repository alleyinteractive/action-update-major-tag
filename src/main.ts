import * as core from '@actions/core'
import { context, getOctokit } from '@actions/github'

import { createTagClient, type TagClient } from './github.ts'
import { isHighestInMajor, majorTagFor } from './version.ts'

export interface PromoteResult {
  majorTag: string | null
  sha: string | null
  updated: boolean
  message: string
}

export async function promote(
  tag: string,
  client: TagClient
): Promise<PromoteResult> {
  const majorTag = majorTagFor(tag)

  if (!majorTag) {
    return {
      majorTag: null,
      sha: null,
      updated: false,
      message: `${tag} is not a vX.Y.Z tag, skipping.`
    }
  }

  if (majorTag === 'v0') {
    return {
      majorTag: null,
      sha: null,
      updated: false,
      message: `${tag} is before v1, skipping.`
    }
  }

  const sha = await client.getTagCommit(tag)

  if (!sha) {
    throw new Error(`Tag ${tag} does not exist in this repository.`)
  }

  const tags = await client.listTags(`${majorTag}.`)

  if (!isHighestInMajor(tag, tags)) {
    return {
      majorTag,
      sha,
      updated: false,
      message: `${tag} is not the highest ${majorTag} release, leaving ${majorTag} alone.`
    }
  }

  const currentSha = await client.getTagCommit(majorTag)

  if (currentSha === sha) {
    return {
      majorTag,
      sha,
      updated: false,
      message: `${majorTag} already points at ${tag}.`
    }
  }

  if (currentSha) {
    await client.updateTag(majorTag, sha)
  } else {
    await client.createTag(majorTag, sha)
  }

  return {
    majorTag,
    sha,
    updated: true,
    message: `Moved ${majorTag} to ${tag} (${sha}).`
  }
}

export async function run(): Promise<void> {
  try {
    const tag = core.getInput('tag', { required: true })

    if (context.payload.release?.prerelease) {
      core.info(`${tag} is a pre-release, skipping.`)
      core.setOutput('updated', 'false')
      return
    }

    const client = createTagClient(
      getOctokit(core.getInput('github-token', { required: true })),
      context.repo.owner,
      context.repo.repo
    )

    const result = await promote(tag, client)

    core.info(result.message)
    core.setOutput('major-tag', result.majorTag ?? '')
    core.setOutput('sha', result.sha ?? '')
    core.setOutput('updated', String(result.updated))
  } catch (error) {
    core.setFailed(error instanceof Error ? error.message : String(error))
  }
}
