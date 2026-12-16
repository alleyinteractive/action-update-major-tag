# action-update-major-tag

Keep a floating major version tag (`v1`, `v2`, ...) pointed at the latest
release in that major line, so a project can use `your-org/your-action@v1` and
pick up every 1.x release automatically.

When a `vX.Y.Z` release is published, the action creates or moves `vX` to the
same commit. It leaves the major tag alone when:

- The tag is not exactly `vX.Y.Z` (for example `v1.2.0-beta.1` or `1.2.0`).
- The release is marked as a pre-release.
- The release is before `v1` (for example `v0.5.0`). Under semver, 0.x minor
  releases can break, so there is no floating `v0` tag.
- A higher version already exists in the same major line, so publishing `v1.3.1`
  after `v1.10.0` doesn't move `v1` backward.

The tag is moved with the GitHub API, so the repository does not need to be
checked out.

## Usage

```yaml
name: Update Major Version Tag

on:
  release:
    types: [published]

permissions:
  contents: write

jobs:
  update-major-tag:
    runs-on: ubuntu-latest
    steps:
      - uses: alleyinteractive/action-update-major-tag@v1
```

Releases created with the workflow's own `GITHUB_TOKEN` do not trigger other
workflows. Publish releases yourself, or with a personal access token or GitHub
App token, for this workflow to run.

## Inputs

> Specify using `with` keyword.

### `tag`

- The `vX.Y.Z` tag that was released.
- Accepts a string.
- Defaults to the release tag of the triggering event
  (`github.event.release.tag_name`), falling back to `github.ref_name` for tag
  pushes.

### `github-token`

- The token used to create and move the major tag. It needs `contents: write`.
- Accepts a string.
- Defaults to `${{ github.token }}`.

## Outputs

### `major-tag`

The major tag for the release, such as `v1`. Empty when the tag was not `vX.Y.Z`
or was before `v1`.

### `sha`

The commit the release tag points at.

### `updated`

`'true'` when the major tag was created or moved, otherwise `'false'`.

## Development

```bash
npm ci
npm test          # unit tests (node:test)
npm run build     # prettier, typecheck, and bundle to dist/
```

`dist/index.js` is committed because GitHub runs it directly. Run
`npm run package` and commit the result after changing anything in `src/`; CI
fails when `dist/` is out of date.

## License

This software is released under the terms of the GNU General Public License
version 3 or any later version.
