# Repo Color

Every git repo gets its own window color, chosen from its name, so you can tell your VS Code windows apart at a glance, and everyone with a clone sees the same color.

It works with [Peacock](https://marketplace.visualstudio.com/items?itemName=johnpapa.vscode-peacock), which does the coloring: this extension only picks the color.

There's nothing to set up. Install it, and every repo you open gets its color. Peacock is installed along with it if you don't have it.

## What it does

- **The name decides.** It's the last part of `origin`'s URL, so clones over SSH and HTTPS, forks and worktrees all match, whatever their folders are called. A repo without an `origin` goes by its folder's name. Two repos with the same name get the same color.
- **It always wins.** It replaces any color the repo already had in Peacock, and puts its own back if you pick another. To choose colors yourself, disable this extension.
- **Your old color is kept.** The first color it replaces is saved in the workspace's settings as `repoColor.previousColor`. To go back to it, disable this extension and copy it into `peacock.color`.
- **Peacock does the painting.** Its settings for which parts of the window to color, and how, work as usual.
- **Folders outside a git repo are left alone.**

Like Peacock, it writes to the workspace's settings, which for a folder are in `.vscode/settings.json`.

In remote windows, such as over SSH or in a container, it sets `peacock.remoteColor` instead, and saves the old color as `repoColor.previousRemoteColor`.

This is an independent extension, not part of Peacock.
