import { execFile } from 'node:child_process';
import { basename } from 'node:path';

/**
 * The name of the repo a folder is in, as everyone with a clone would know
 * it: the last part of origin's URL, or failing that the name of the repo's
 * folder. Undefined outside a repo.
 */
export async function repoName(folder: string): Promise<string | undefined> {
  const root = await git(folder, 'rev-parse', '--show-toplevel');
  if (!root) {
    return undefined;
  }
  const url = await git(folder, 'config', '--local', '--get', 'remote.origin.url');
  return (url && nameFromUrl(url)) || basename(root);
}

/**
 * `git@github.com:me/dotfiles.git`, `https://github.com/me/dotfiles/` and
 * `/srv/git/dotfiles.git` all give `dotfiles`.
 */
export function nameFromUrl(url: string): string | undefined {
  const last = url.trim().replace(/\/+$/, '').split(/[/:\\]/).pop() ?? '';
  return last.replace(/(.)\.git$/, '$1') || undefined;
}

/** What git prints, or undefined if it fails or isn't installed. */
function git(folder: string, ...args: string[]): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile('git', ['-C', folder, ...args], { timeout: 10_000 }, (error, stdout) =>
      resolve(error ? undefined : stdout.trim() || undefined),
    );
  });
}
