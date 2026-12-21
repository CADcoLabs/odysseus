# Where the Blender kit comes from

`MifBlender/` is the Blender add-on of MifBlender 1.5.4 (https://github.com/mifsopo1/MifBlender, commit 5f8bac9d988e,
taken 2026-12-09), copied unchanged. It is MIT licensed, copyright (c) 2026 Mifsopo ("Mif") and the MifBridge
contributors; its licence, with the blender-mcp notice it carries, is `MifBlender/LICENSE` and travels with the code.

What Odysseus adds is outside that folder: `bkit.py` (runs the tools inside Blender), `bkit.json` (the 137 tools Odysseus
uses, by group) and `../bkit.mjs` (the command). Odysseus calls only the tools in `bkit.json`; the rest of the add-on is
present only because those tools import it.

Left out on purpose:
- The MifBlender book (CC BY-NC-ND: no edited copies). Read it free from its own repository.
- The MifBlender MCP server and the Claude Code plugin files: they are under a different, source-available licence.
- The add-on is not installed or registered in Blender: no socket, no panel, nothing listening. `bkit.py` imports its
  modules and calls its router (`server._dispatch`) directly.

To update: replace `MifBlender/` with a newer release's add-on folder (never the book), then
`node scripts/bkit.mjs test`, which fails on any tool `bkit.json` names that is gone.
