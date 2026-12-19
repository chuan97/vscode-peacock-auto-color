import { createHash } from 'node:crypto';
import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { applyEdits, findNodeAtLocation, modify, parseTree } from 'jsonc-parser';

/** A settings file the extension wrote a color to, and all it takes to undo it. */
export interface Colored {
  file: string;
  /** The Peacock setting with the color. */
  setting: string;
  /** The setting with the color it had before, if it had one. */
  backup: string;
  color: string;
}

/**
 * The settings files with the extension's colors, kept in its own storage so
 * that one command can undo them all. Each has a file to itself, as several
 * windows may add theirs at once.
 */
export class ColoredFiles {
  private readonly records: string;
  private readonly retired: string;

  constructor(storage: string) {
    this.records = join(storage, 'colored');
    this.retired = join(storage, 'retired');
  }

  async add(colored: Colored): Promise<void> {
    await mkdir(this.records, { recursive: true });
    const id = createHash('sha256').update(`${colored.setting} ${colored.file}`).digest('hex');
    await writeFile(join(this.records, `${id}.json`), JSON.stringify(colored));
  }

  /**
   * Puts back the color each file had, or none if it had none. Returns how
   * many were, and the files that couldn't be changed.
   */
  async restoreAll(): Promise<{ restored: number; failed: string[] }> {
    // First, so that no open window puts its repo's color back.
    await mkdir(this.records, { recursive: true });
    await writeFile(this.retired, '');
    let restored = 0;
    const failed: string[] = [];
    for (const name of await readdir(this.records)) {
      const record = join(this.records, name);
      let file = name;
      try {
        const colored: Colored = JSON.parse(await readFile(record, 'utf8'));
        file = colored.file;
        if (await restore(colored)) {
          restored++;
        }
        await rm(record);
      } catch {
        failed.push(file);
      }
    }
    return { restored, failed };
  }

  /** Whether the colors were restored, so none should be set again. */
  async isRetired(): Promise<boolean> {
    return access(this.retired).then(
      () => true,
      () => false,
    );
  }

  /** Starts setting colors again, as when the extension is back after that. */
  async unretire(): Promise<void> {
    await rm(this.retired, { force: true });
  }
}

/** Whether there was a color to undo: not if the repo or the color is gone. */
async function restore({ file, setting, backup, color }: Colored): Promise<boolean> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false;
    }
    throw error;
  }
  const section = file.endsWith('.code-workspace') ? ['settings'] : [];
  const tree = parseTree(text);
  const value = (key: string) => tree && findNodeAtLocation(tree, [...section, key])?.value;
  if (String(value(setting)).toLowerCase() !== color) {
    return false;
  }
  const previous = value(backup) || undefined;
  for (const [key, to] of [
    [setting, previous],
    [backup, undefined],
  ]) {
    text = applyEdits(text, modify(text, [...section, key], to, {}));
  }
  await writeFile(file, text);
  return true;
}
