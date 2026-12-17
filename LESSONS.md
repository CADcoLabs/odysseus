# Lessons from red checks

Every check that failed only on another system, or only in CI, gets one line here and a rule that now catches it before the push. The goal: a pull request goes green on its first CI run. `node tools/ready.mjs` runs `tools/portable.mjs` (the rules) every time; `--full` also runs the harness and the Mac-mode self-tests.

| Date | What went red | Why we missed it | What catches it now |
|---|---|---|---|
| 2026-12-16 | wiki: "a reference keeps only the PDF file name", Ubuntu only | `path.basename` splits only on this computer's separator; a Zotero path from Windows kept its folders on Linux | `portable.mjs` rules `foreign-basename` and `one-separator`: a path from a file or another computer is split on both `/` and `\` |
| 2026-12-16 | carousel: "No such filter: 'drawtext'", Mac only | Homebrew's ffmpeg has no drawtext, libass or zscale; nobody tests on a Mac before pushing | `portable.mjs` rule `optional-filter` (every use asks `ffmpegHas()` first and has a way without it); `ODYSSEUS_FFMPEG_AS=mac` runs the Mac road anywhere: in `ready.mjs --full`, and in CI on one Linux job every time |
| 2026-12-16 | the Mac job showed red, cancelled for want of a runner | a cancelled job looks like a failure and was chased | `rerun-mac.yml` runs a Mac job cancelled alone once more; the Mac road is checked on Linux anyway |
| 2026-12-16 | "ocean: self-check passes" red on every local run, called a "known flake" for days | a headless browser screenshot waited forever for a frame on a busy Windows machine, and the 240 s limit killed it with a bare FAIL; everyone learned to ignore one red line, which hides real ones | browser calls have a time limit and say which call ran out; Chrome no longer throttles hidden pages; the harness says TIMEOUT with the seconds, retries once, and a test that passes the second time is FLAKY and still red unless `tools/flaky.json` lists it with a reason and an expiry (7 days at most). There are no "known flakes" |
| 2026-12-16 | old tests broke when a new rule landed (a rights policy, the maker's date), found only by the 15-minute full run | the full harness was the only way to see it, so every fix cost a full run | `ready.mjs --changed` runs the self-tests of the changed scripts (and in Mac mode) in seconds; the full run is once, before the push |
| 2026-12-16 | watch.mjs gave up on `powershell -File "E:\YouTube Channel\...\build_world.ps1"` (found by the What If YOU chat) | on Windows, `shell: true` joins the arguments with spaces, so the path arrived as `E:\YouTube`; makers keep work in folders with spaces | `spawnargs.mjs` quotes each argument when Windows needs its shell (a .cmd or .bat) and uses no shell otherwise; `portable.mjs` rule `shell-splits-paths`; fixed in watch, rebuild, light and ready; harness runs a script whose path has a space |
| 2026-12-16 | footage, cutjoin and play said "ffmpeg was not found" in Mac mode | the new switch reused `ODYSSEUS_FFMPEG`, which already names the ffmpeg program | the switch is `ODYSSEUS_FFMPEG_AS=mac`; before naming a new setting, `git grep` the name |
| 2026-12-16 | watch's own self-test failed on a real machine and could write to the maker's real job list | the job list path was fixed when the script loaded, before the test pointed it at a temporary folder | the path is read when used; the test has its own folder |
| 2026-12-17 | PR 99: the portable self-test hung 30 min on every CI system, fine on this PC | `git ls-files --eol` reads file contents; CI checks out part of the repo without them, so git fetched every missing file one by one | portable limits git to checked-out folders with GIT_NO_LAZY_FETCH=1 and a timeout; the portable rule lazy-fetch flags such calls |

## The routine

1. While fixing: `node tools/ready.mjs --changed` (seconds to a few minutes).
2. Before every push: `node tools/ready.mjs --full`. Every line green. A red is never "known": fix it, or list it in `tools/flaky.json` with a reason and a date.
3. When CI finds something `--full` did not: add a line above and a rule to `tools/portable.mjs` (or a switch like `ODYSSEUS_FFMPEG_AS=mac`) in the same pull request as the fix.
