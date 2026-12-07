import type { getOctokit } from '@actions/github'

type Octokit = ReturnType<typeof getOctokit>

export interface TagClient {
  listTags(prefix: string): Promise<string[]>
  getTagCommit(tag: string): Promise<string | null>
  createTag(tag: string, sha: string): Promise<void>
  updateTag(tag: string, sha: string): Promise<void>
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    error.status === 404
  )
}

export function createTagClient(
  octokit: Octokit,
  owner: string,
  repo: string
): TagClient {
  return {
    async listTags(prefix) {
      const refs = await octokit.paginate(octokit.rest.git.listMatchingRefs, {
        owner,
        repo,
        ref: `tags/${prefix}`
      })

      return refs.map((ref) => ref.ref.replace(/^refs\/tags\//, ''))
    },

    async getTagCommit(tag) {
      let object

      try {
        object = (
          await octokit.rest.git.getRef({ owner, repo, ref: `tags/${tag}` })
        ).data.object
      } catch (error) {
        if (isNotFound(error)) {
          return null
        }

        throw error
      }

      // Annotated tags point at a tag object, which can itself point at another tag.
      while (object.type === 'tag') {
        object = (
          await octokit.rest.git.getTag({ owner, repo, tag_sha: object.sha })
        ).data.object
      }

      return object.sha
    },

    async createTag(tag, sha) {
      await octokit.rest.git.createRef({
        owner,
        repo,
        ref: `refs/tags/${tag}`,
        sha
      })
    },

    async updateTag(tag, sha) {
      await octokit.rest.git.updateRef({
        owner,
        repo,
        ref: `tags/${tag}`,
        sha,
        force: true
      })
    }
  }
}
