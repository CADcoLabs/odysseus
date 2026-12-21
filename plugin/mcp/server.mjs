#!/usr/bin/env node
// Odysseus as an optional MCP server over stdio: a handful of the skill's scripts as tools, for any host that speaks MCP.
// Nothing loads it by default; add it by hand (claude mcp add, or a host's MCP config). See guides/mcp.md.
// Each tool spawns the script it names and returns what it printed. Nothing here spends credits.
//   node plugin/mcp/server.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), scripts = path.resolve(here, '../skills/odysseus/scripts');
if (!fs.existsSync(path.join(here, 'node_modules/@modelcontextprotocol/sdk'))) {
  console.error(`The MCP SDK is missing: run npm install in plugin/mcp first (${here}).`);
  process.exit(1);
}
const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
const { ListToolsRequestSchema, CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');

const str = (description) => ({ type: 'string', description });
const folder = str('The project folder (a folder with project.json). Defaults to the current folder.');
// [name, description (one sentence, says reads only or changes files), input schema, args builder]
const TOOLS = [
  ['find_style', 'Finds styles by plain words, or writes the image prompt (prompt) or the video plan (video) for one style slug and a subject; reads only.',
    { words: str('Words to search with; misspelled is fine. Leave empty when giving prompt or video.'), prompt: str('A style slug: write its detailed image prompt and negative for the subject.'), video: str('A style slug: write its video plan for the subject.'), subject: str('What the picture or film is about. Needed with prompt or video.'), shape: str('16:9, 9:16, 1:1 and so on.'), seconds: str('Length of the film, with video.'), limit: str('How many styles to list, with words.') },
    (a) => a.prompt ? ['find.mjs', '--prompt', a.prompt, ...flag('--subject', a.subject), ...flag('--shape', a.shape)]
      : a.video ? ['find.mjs', '--video', a.video, ...flag('--subject', a.subject), ...flag('--seconds', a.seconds), ...flag('--shape', a.shape)]
        : ['find.mjs', a.words || '', ...flag('--limit', a.limit)]],
  ['wake', 'Looks around a folder the way a first reply does (brain, projects, channels, doctor, update check) and says what is due; reads only.',
    { folder: str('The folder to look around in. Defaults to the current folder.') },
    (a) => ['wake.mjs', ...(a.folder ? [a.folder] : [])]],
  ['project_status', 'Shows every stage of a project as done, started or to do, or with next the one stage to do now with its commands; reads only.',
    { folder, next: { type: 'boolean', description: 'true: only the next stage and its commands.' } },
    (a) => ['project.mjs', a.next ? 'next' : 'status', ...(a.folder ? [a.folder] : [])]],
  ['agents_go', 'Moves every checked stage of a project on by one agent each and stops at the gates that wait for the maker; changes files in the project folder.',
    { folder, every: { type: 'boolean', description: 'true: the maker approves every stage, not only the two main gates.' } },
    (a) => ['agents.mjs', 'go', ...(a.folder ? [a.folder] : []), ...(a.every ? ['--every'] : [])]],
  ['brain_note', 'Writes one note into the brain (loved, rejected, lesson-seen, fact, decision or gap); changes the brain database.',
    { type: str('loved, rejected, lesson-seen, fact, decision or gap.'), text: str('The note itself.'), about: str('A style slug or a pick the note is about.'), source: str('Where it came from.') },
    (a) => ['brain.mjs', 'note', a.type || '', a.text || '', ...flag('--about', a.about), ...flag('--source', a.source)]],
  ['check_film', 'Checks a finished film three ways (facts and a contact sheet, frame-by-frame flags, flashing and colour-blind safety); writes the sheets next to the film, changes nothing else.',
    { file: str('The film file (mp4).') },
    (a) => [['review.mjs', a.file || ''], ['frames.mjs', a.file || ''], ['qc.mjs', a.file || '']]],
];
const flag = (name, value) => value === undefined || value === null || value === '' ? [] : [name, String(value)];

const run = (args) => {
  const r = spawnSync(process.execPath, [path.join(scripts, args[0]), ...args.slice(1)], { encoding: 'utf8', env: process.env, timeout: 15 * 60 * 1000 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim();
  return { ok: r.status === 0, text: `$ node scripts/${args.join(' ')}\n${out || '(nothing printed)'}` };
};

const server = new Server({ name: 'odysseus', version: fs.readFileSync(path.resolve(scripts, '../VERSION'), 'utf8').trim() }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: TOOLS.map(([name, description, properties]) => ({ name, description, inputSchema: { type: 'object', properties } })),
}));
server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const tool = TOOLS.find(t => t[0] === params.name);
  if (!tool) return { isError: true, content: [{ type: 'text', text: `No tool named ${params.name}. The tools: ${TOOLS.map(t => t[0]).join(', ')}.` }] };
  const built = tool[3](params.arguments || {}), jobs = Array.isArray(built[0]) ? built : [built];
  const results = jobs.map(run);
  return { isError: results.some(r => !r.ok), content: [{ type: 'text', text: results.map(r => r.text).join('\n\n') }] };
});
await server.connect(new StdioServerTransport());
