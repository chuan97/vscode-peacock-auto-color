import * as vscode from 'vscode';
import { colorFromName, formerColorFromName } from './color';
import { repoName } from './repo';

/**
 * How long Peacock's settings must stay still before its color is put back.
 * Peacock writes its color again after applying it, so answering at once
 * could leave the two overwriting each other.
 */
const SETTLE_MS = 500;

export async function activate(context: vscode.ExtensionContext) {
  const log = vscode.window.createOutputChannel('Peacock Auto Color', { log: true });
  // Peacock reads one setting in local windows and another in remote ones.
  const [setting, backup] = vscode.env.remoteName
    ? ['peacock.remoteColor', 'peacockAuto.previousRemoteColor']
    : ['peacock.color', 'peacockAuto.previousColor'];

  let timer: NodeJS.Timeout | undefined;
  const applySoon = () => {
    clearTimeout(timer);
    timer = setTimeout(apply, SETTLE_MS);
  };

  /** Gives Peacock the repo's color, unless it has it already. */
  async function apply() {
    try {
      const name = await firstRepoName();
      if (name === undefined) {
        log.info('No git repo here, so the color is left alone');
        return;
      }
      const color = colorFromName(name);
      const config = vscode.workspace.getConfiguration();
      const current = config.inspect<string>(setting)?.workspaceValue;
      if (current?.toLowerCase() === color) {
        return;
      }
      // Only the first color replaced is kept: it's the one from before the
      // extension, which later attempts to change the color mustn't overwrite.
      // Nor is it one the extension itself gave the repo, before 0.3.0.
      const chosen = current && current.toLowerCase() !== formerColorFromName(name);
      if (chosen && !config.inspect<string>(backup)?.workspaceValue) {
        await config.update(backup, current, vscode.ConfigurationTarget.Workspace);
      }
      await config.update(setting, color, vscode.ConfigurationTarget.Workspace);
      log.info(`${name} is ${color}${current ? `, replacing ${current}` : ''}`);
    } catch (error) {
      // Such as settings.json being open with unsaved changes.
      log.error(`Couldn't set the color: ${error}`);
    }
  }

  context.subscriptions.push(
    log,
    { dispose: () => clearTimeout(timer) },
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(setting)) {
        applySoon();
      }
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(applySoon),
  );
  await apply();
}

/** The name of the repo of the first of the window's folders to be in one. */
async function firstRepoName(): Promise<string | undefined> {
  for (const folder of vscode.workspace.workspaceFolders ?? []) {
    const name = folder.uri.scheme === 'file' && (await repoName(folder.uri.fsPath));
    if (name) {
      return name;
    }
  }
  return undefined;
}
