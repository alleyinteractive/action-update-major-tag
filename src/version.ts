export interface Version {
  major: number
  minor: number
  patch: number
}

const VERSION_TAG = /^v(\d+)\.(\d+)\.(\d+)$/

export function parseVersionTag(tag: string): Version | null {
  const match = VERSION_TAG.exec(tag)

  if (!match) {
    return null
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3])
  }
}

export function compareVersions(a: Version, b: Version): number {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch
}

export function majorTagFor(tag: string): string | null {
  const version = parseVersionTag(tag)

  return version ? `v${version.major}` : null
}

/**
 * Whether `tag` is the highest vX.Y.Z tag in its major line among `tags`.
 */
export function isHighestInMajor(tag: string, tags: string[]): boolean {
  const version = parseVersionTag(tag)

  if (!version) {
    return false
  }

  return tags.every((other) => {
    const otherVersion = parseVersionTag(other)

    return (
      !otherVersion ||
      otherVersion.major !== version.major ||
      compareVersions(otherVersion, version) <= 0
    )
  })
}
