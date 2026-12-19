# Peacock Auto Color

<img src="icon.png" width="72" alt="">

_The deterministic, uncompromising Peacock color picker._

Every git repo gets its own window color, chosen from its name, so you can tell your VS Code windows apart at a glance, and everyone with a clone sees the same color.

It works with [Peacock](https://marketplace.visualstudio.com/items?itemName=johnpapa.vscode-peacock), which does the coloring: this extension only picks the color, and it isn't part of Peacock.

There's nothing to set up. Install it, and every repo you open gets its color. Peacock is installed along with it if you don't have it.

> ⚠️ **Don't uninstall it from the Extensions view**, or your repos keep its colors. Run **Peacock Auto Color: Restore Previous Colors and Uninstall** from the command palette instead. [More on uninstalling](#uninstalling)

## What it does

- **The name decides.** It's the last part of `origin`'s URL, so clones over SSH and HTTPS, forks and worktrees all match, whatever their folders are called. A repo without an `origin` goes by its folder's name. Two repos with the same name get the same color.
- **It always wins.** It replaces any color the repo already had in Peacock, and puts its own back if you pick another. To choose colors yourself, disable this extension.
- **Your old color is kept.** The first color it replaces is saved in the workspace's settings as `peacockAuto.previousColor`. The command below brings it back.
- **Peacock does the painting.** Its settings for which parts of the window to color, and how, work as usual.
- **Folders outside a git repo are left alone.**

## Uninstalling

Run **Peacock Auto Color: Restore Previous Colors and Uninstall** from the command palette. Every repo gets back the color it had before this extension, or none if it had none, and the extension uninstalls itself. Peacock stays. Repos that aren't open change the next time you open them.

It covers the repos you've opened since version 0.3.0, and leaves alone any whose color has changed since. In remote windows, it covers the repos on that machine.

If you've already uninstalled it from the Extensions view, install it again, open each of those repos once, and run the command.

The list of repos to restore is kept on your machine, in VS Code's storage for the extension, and isn't synced or sent anywhere.

## How the color is chosen

The repo's name, in lowercase, is hashed into a number (64-bit [FNV-1a](https://en.wikipedia.org/wiki/Fowler%E2%80%93Noll%E2%80%93Vo_hash_function), mixed so that similar names like `api` and `app` land far apart). That number picks a hue, from 0 to 359 degrees around the color wheel.

The hue is the only thing that changes. Lightness and chroma, how vivid it is, are the same for every repo, set in [OKLCH](https://oklch.com), a color space in which equal numbers look equally bright to the eye. So no repo's color is louder or harder to read than another's. A hue the screen can't show at that chroma is made a little less vivid until it fits.

Nothing is random or stored: the same name gives the same color on every machine, every time.

Like Peacock, it writes to the workspace's settings, which for a folder are in `.vscode/settings.json`.

In remote windows, such as over SSH or in a container, it sets `peacock.remoteColor` instead, and saves the old color as `peacockAuto.previousRemoteColor`.
