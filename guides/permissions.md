# Fewer "allow?" prompts

A full video runs hundreds of small steps: measuring, rendering, mixing, saving. The app asks the maker before each one unless the maker allows that kind of step once. Most of the prompts come from the app, not from this skill, so only the maker can turn them off. This page is what to tell them, in plain words.

## What the agent does to keep prompts down

- One simple command per call, always starting the same way (`node`, `ffmpeg`, `ffprobe`). "Always allow" then has a chance to cover later commands that start that way (the app decides; when it offers only the exact text, the settings lines below are the real fix). A command with `cd`, `;`, `&&` or a pipe is approved only for that exact text, so the maker is asked again next time.
- Multi-step work goes inside this skill's scripts, so it is one command.
- In a browser, put a whole sequence (open, click, type, download) in one batch call.
- The line the maker reads under each prompt is one plain sentence: what it does, to what, and "(reads only)", "(changes files)" or "(uploads)". For example "Put the Alia and Scytale pictures side by side to compare them (makes one new picture)", never the command itself.
- Never ask the maker about a step that only reads or only writes inside the project folder; take the default and say so in one line.

## What the maker can do once (their choice, never the agent's)

Tell the maker, once, near the start of their first video:

> Making a video runs a lot of small steps, and the app may ask you to allow each one. To stop that, you can allow the safe kinds once. Type `/fewer-permission-prompts` in the message box, or add the lines below to your settings. You can undo it any time by deleting them.

Lines for `.claude/settings.json` in the maker's video folder (only that folder):

```json
{
  "permissions": {
    "allow": [
      "Bash(node *)",
      "Bash(ffmpeg *)",
      "Bash(ffprobe *)",
      "Read",
      "Edit",
      "Write"
    ]
  }
}
```

Say plainly what this allows: the agent can then run Node scripts and ffmpeg and change files in that folder without asking. Node can run any code, so only add it in a folder the maker trusts. Spending credits, posting and sending messages still ask every time.

In OpenCode the same kinds are allowed in its own permission settings (`opencode.json`, see https://opencode.ai/docs/permissions): shell commands starting with `node`, `ffmpeg` and `ffprobe`, and edits in that folder. The same rule holds: the maker adds them, never the agent.

In a browser extension, "always allow on this site" for the one image or video site the maker uses removes most browser prompts.

The agent never adds these rules itself: the maker types or pastes them.

## The guard

The plugin ships one hook (`plugin/hooks/hooks.json`): before each shell command and each connector tool, `scripts/toolguard.mjs` checks three of Odysseus's rules, so they hold even when the agent forgets them. It never blocks on its own; when a rule would be broken, Claude Code asks the maker, with the reason.

- **Posting:** publishing, posting, uploading or replying in public through any connector. Odysseus never posts; the maker does.
- **Spending:** a tool that makes something and may cost money or credits, with no `spend.mjs <project> --check <amount>` passed in the last ten minutes in this chat, for the project this chat is working in (a check from another chat or for another project does not count). Say the price, run the check, then make the call. Quotes, estimates, prices and lists pass.
- **Deleting:** `rm -rf`, `Remove-Item -Recurse`, `rd /s`, a force push, `git reset --hard`, `git clean -f` and the like. Text in quotes (a commit message) is not read as a command.
- **Off:** set `ODYSSEUS_GUARD=off` for a session that needs it off. A guard that cannot read its input lets the tool run, so a fault never stops work.
- **Test it on your own history:** `node scripts/toolguard.mjs --replay commands.txt` (one command a line) lists what it would have asked about. A safe command on the list is a false alarm, a harmful one missing is a miss: both are worth reporting.
- The hook works in Claude Code. In other hosts the same rules stay in the stage briefs and in `spend.mjs`.

The plugin ships two more hooks, both read only and silent when they have nothing to say:

- **Harvest, at the end of each reply** (`scripts/harvest.mjs`): in a chat that worked on Odysseus, the maker's corrections and decisions ("no, slower", "use the Fish voice, not Kokoro") become proposed lessons. Nothing is used until the maker says yes (`brain.mjs status`). Only the new part of the chat log is read; nothing leaves the machine. `node scripts/harvest.mjs <session.jsonl>` lists them by hand. `ODYSSEUS_HARVEST=off` turns it off.
- **Recap, when a chat starts, and again after it is compacted** (`scripts/recap.mjs`): inside an Odysseus project folder, the stage and the next command come back into the chat from the project files. `ODYSSEUS_RECAP=off` turns it off.

**A status line, if the maker wants one:** `node scripts/hud.mjs setup` prints the line to add to Claude Code's settings (project, stage, render progress, tokens so far). It changes nothing: adding it is the maker's choice.

Built from: [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) (Apache-2.0) and [zhayujie/CowAgent](https://github.com/zhayujie/CowAgent) (MIT) for the harvest; [OthmanAdi/planning-with-files](https://github.com/OthmanAdi/planning-with-files) (MIT) for the recap; [jarrodwatts/claude-hud](https://github.com/jarrodwatts/claude-hud) (MIT) for the status line.

Built from: [garrytan/gstack](https://github.com/garrytan/gstack) (MIT), a hook that asks before destructive commands, measured on real past commands; [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official), hooks shipped inside a plugin.

## Vetting a tool before you trust it

A skill, plugin, hook or MCP server runs with the maker's files and keys. Before Odysseus recommends or installs one:

1. **The never-use list.** `node scripts/vet.mjs <owner/name or link>` refuses a repo on `scripts/never.json` and says why: leaked system prompts, proxies that share or disguise consumer logins, a relay that sees every prompt and key, attack playbooks, and tools that strip AI labels. `toolbox.mjs tip` checks the same list. `node scripts/vet.mjs --list` shows it. A repo goes on with its reason and comes off only with the owner's yes.
2. **The scan.** Download it (with the maker's yes) into its own empty folder, then `node scripts/vet.mjs <that folder>`. It reads every text file and runs nothing. High: a piped install (`curl … | sh`), reading SSH or cloud keys or browser cookies, code that rewrites agent settings, hidden code that is decoded and run, text aimed at AI agents, turning permission prompts off. Medium: sending data out, wide deletes, telemetry, no sandbox, long encoded blobs. Low: reading environment variables. A high finding means do not install until every line has a good reason; the maker hears what the tool can touch either way.
3. **What it cannot see.** A static scan misses what a program fetches later. Install from the official repo, pin a version, and watch the first run.

Built from: [NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector) (Apache-2.0), static checks for agent skills before install; [affaan-m/ECC](https://github.com/affaan-m/ECC) (MIT), checking what a skill, hook or server can touch. The never-use list comes from the 2026-12-10 review of the GitHub Ranking Top 100 Claude repos.
