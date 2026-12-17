# Card reel: a true story as photo cards

A 25 to 35 s vertical reel for a true story: eight to eleven cards, each its own real photo in the top 60 % with a slow push-in, the line under it, the spoken words three at a time, and the payoff on its own card. Free from end to end: the photos come from Wikimedia Commons with their licence checked, the cards are drawn in code, the score is written in code, and the sounds are CC0 from the skill's own sound pack. The voice comes from whichever voice tool the maker picks.

The rules come from a channel that made these reels for weeks; the ones that held up are now checks that refuse (`cardreel.mjs check`, exit 2):

| Rule | Checked |
|---|---|
| Card 1 is a face and a question | `"face": true` with where the face is (`fx`, `fy`), and the line ends with "?" |
| 25 to 35 s spoken | estimated at 2.6 words a second before the voice; measured on the voice at build |
| 3 to 4 s a card | the same, spoken time only (the payoff card's 2 s hold at the end does not count) |
| Every card its own real photo | a photo on two cards is refused; a card with no photo is refused |
| The payoff on its own card | exactly one card has `"payoff": true`, never card 1 |
| A licence row for every photo | `photos/<key>.jpg` must have a row in rights.md (the photos step writes it) |
| One look, locked once | no build before the maker's yes is locked into a template; a reel that drifts from its template is refused |
| At most two renders | a render counts the moment it starts; a third is refused; `--keep-picture` remakes the sound, cover and caption only, and only for a voice timed the same as the picture |

Routing: `node scripts/ways.mjs --ask "a card reel about ..."` names it.

## The steps

1. `node scripts/cardreel.mjs new <reel> --look journal --channel "Name"` makes the folder: reel.json (the cards), photos/, sound/, rights.md and project.json with `"format": "card-reel"`, so the send check runs in its card-reel mode. With a locked template, `--template <template.json>` instead of `--look`.
2. Fill reel.json. Each card: `say` (the spoken line, 8 to 10 words), `big` (the line on the card), `img` (a photo key), optional `small` (a second line). `photos` maps each key to its Commons file name ("File:....jpg"). Facts go through `facts.mjs` as on any video, and the words through `humanize.mjs check`.
3. `cardreel.mjs photos <reel>` fetches every photo from Commons, refuses any licence that is not CC0, public domain, CC BY or CC BY-SA, and writes the author and licence into rights.md and the caption.
4. `cardreel.mjs check <reel>`: every rule above, before anything is made.
5. `cardreel.mjs preview <reel>` writes preview.jpg, one still a card. It is free and not a render. Show it; on the maker's yes, `cardreel.mjs lock <reel> --to <template.json> --yes "<their words>"`. Every later reel starts from that template and keeps its look, mood, accent and channel name.
6. The voice: sound/script.txt is written by the build (or write the lines yourself); the maker's voice tool reads it into sound/voice.wav or voice.mp3.
7. `cardreel.mjs build <reel>` hears the voice (`transcript.mjs`, whisper.cpp; or `--words` with a whisperX or `{word, start, end}` list), starts each card just before its first words, checks every rule again on the real timing, renders the picture (render 1 of 2), mixes the voice over a ducked piano bed with room tone and a sound on each cut, and writes out/<reel>.mp4, out/cover.jpg (the first card: a face and a question) and out/caption.txt with every photo credited. qc.mjs runs on the result.
8. The send check (card-reel mode), the maker's eye, then the maker posts. Nothing here posts.

## The looks

journal (dark, Cormorant, hard cuts), newspaper (paper, halftone grey, a slide), scrapbook (warm paper, Caveat, a page lift), film (sepia, Oswald, a roll), letter (sepia paper, a dissolve), museum (dark wall, Bodoni, a pan), ledger (black and white with a red wipe). The layout is the same in all seven: the rules decide where things go, the look only changes paper, ink, type, the photo treatment, the cut and the grain.
