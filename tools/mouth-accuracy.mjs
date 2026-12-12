// How right the built-in mouth shapes and sound times of scripts/mouth.mjs are, measured on this PC's own Windows voices.
//   node tools/mouth-accuracy.mjs [--off 30] [--misses yes] [--say "your own English text"]
// Windows' built-in voices (System.Speech) say the texts below and report when each mouth position and each sound starts.
// mouth.mjs gets the same recording three ways (word times, the script only, the sound alone) and is compared with them.
//   --off: how many milliseconds the word times are put wrong, by turns late and early (30, as a transcript tool's may be)
//   --say: measure this text instead of the four, to see how the rules do on words nobody looked at
//   --misses yes: also list every M, B, P, F, V, OO and W that was missed
// Texts 1 and 2 were used to tune the rules; 3 and 4 were not used to tune the fit. Languages other than English are measured
// when Windows has a voice for them, and named as not measured when it has none. Needs Windows and ffmpeg. Writes only to a
// temporary folder, and never uses Rhubarb. The figures in guides/talking-characters.md come from this table.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build, checkMouth, decode, ipa, shapeAt } from '../plugin/skills/odysseus/scripts/mouth.mjs';

const TEXTS = {
  en: ['My baby brother bought a blue boat. Who moved the moon to the pool? Five famous foxes laughed at Bob.',
    'People hope the problem will stop. You choose the food, and we will play music for a woman in a lamp room.',
    'In 1912 the biggest ship ever built hit an iceberg. Nobody believed it could sink, but two hours later it was gone.',
    'Every film begins with a simple question. What would you give up to save the person you love most?'],
  es: ['Mi hermano compró un barco azul para su familia. El perro bebe mucha agua fría en el patio.', 'La luna se movió sobre el puente y los vecinos hablaban muy bajo.'],
  de: ['Mein Bruder baut ein blaues Boot. Der Hund und die Katze sind im Haus.', 'Vor dem Fenster fällt der Schnee, und wir bleiben bis zum Abend.'],
  it: ['Mia mamma compra una barca blu per il fiume. Il cane beve molta acqua fresca.', 'La luna si muove sopra il ponte e gli amici parlano piano.'],
  fr: ['Mon frère a un beau bateau bleu. Le chat boit beaucoup d’eau dans la maison.', 'La lune bouge sur le pont et les voisins parlent tout bas.'],
  ru: ['Мой брат купил белую лодку. Мама пьёт воду в доме.'],
  ja: ['かのじょは まいにち ぱんを たべます。'], ko: ['엄마가 밥을 만들었어요. 바다가 아주 파래요.'],
};
const stop = m => { console.error('mouth-accuracy: ' + m); process.exit(1) };
const args = process.argv.slice(2), o = {}; for (let i = 0; i < args.length; i += 2) { if (!['--off', '--misses', '--say'].includes(args[i])) stop(`unknown flag ${args[i]}; use --off 30, --misses yes or --say "text"`); if (args[i + 1] === undefined) stop(`${args[i]} needs a value`); o[args[i].slice(2)] = args[i + 1] }
const off = o.off === undefined ? 30 : +o.off; if (!(off >= 0 && off <= 500)) stop(`--off must be a number from 0 to 500, not "${o.off}"`);
if (process.platform !== 'win32') stop("this needs Windows: it measures against Windows' own voices, which say when each sound starts. Other systems have no voice that does, so there is nothing to compare with here");

// the voices: each text to a 16 kHz WAV (at that rate the reported times are true), with its words, mouth positions and sounds
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mouth accuracy '));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
if (o.say !== undefined) { if (!/[a-z]/i.test(o.say)) stop('--say needs some words'); for (const k in TEXTS) delete TEXTS[k]; TEXTS.en = [o.say] }
fs.writeFileSync(path.join(dir, 'texts.json'), JSON.stringify(TEXTS));
const PS = `$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; Add-Type -AssemblyName System.Speech
$d=$env:MOUTH_DIR; $all=[IO.File]::ReadAllText("$d\\texts.json") | ConvertFrom-Json; $names=@()
$probe=New-Object System.Speech.Synthesis.SpeechSynthesizer; $voices=@($probe.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object { $_.VoiceInfo }); $probe.Dispose()
foreach($v in $voices){ $lang=$v.Culture.TwoLetterISOLanguageName; $list=$all.$lang; $n=0
 foreach($text in $list){ if(-not $text){continue}; $n++; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SelectVoice($v.Name); $f="$d\\$($names.Count)"
  $s.SetOutputToWaveFile("$f.wav",(New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,'Sixteen','Mono')))
  Register-ObjectEvent $s SpeakProgress -SourceIdentifier w | Out-Null; Register-ObjectEvent $s VisemeReached -SourceIdentifier v | Out-Null; Register-ObjectEvent $s PhonemeReached -SourceIdentifier p | Out-Null
  $s.Speak($text); $s.SetOutputToNull(); Start-Sleep -Milliseconds 400
  $w=@(Get-Event -SourceIdentifier w -ErrorAction SilentlyContinue | ForEach-Object { $e=$_.SourceEventArgs; @{word=$e.Text; at=$e.CharacterPosition; start=$e.AudioPosition.TotalSeconds} })
  $m=@(Get-Event -SourceIdentifier v -ErrorAction SilentlyContinue | ForEach-Object { $e=$_.SourceEventArgs; @{v=$e.Viseme; start=$e.AudioPosition.TotalSeconds} })
  $p=@(Get-Event -SourceIdentifier p -ErrorAction SilentlyContinue | ForEach-Object { $e=$_.SourceEventArgs; @{p=@($e.Phoneme.ToCharArray() | ForEach-Object { [int]$_ }); start=$e.AudioPosition.TotalSeconds} })
  Get-Event | Remove-Event; Get-EventSubscriber | Unregister-Event; $s.Dispose()
  [IO.File]::WriteAllText("$f.json",(@{voice=$v.Name; lang=$lang; n=$n; words=$w; vis=$m; phones=$p} | ConvertTo-Json -Depth 5)); $names+=$f } }
"takes $($names.Count)"`;
const r = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(PS, 'utf16le').toString('base64')], { encoding: 'utf8', timeout: 600000, env: { ...process.env, MOUTH_DIR: dir } });
const count = +((r.stdout || '').match(/takes (\d+)/) || [])[1]; if (!count) stop("Windows' built-in voices gave nothing to measure" + (r.stderr ? `: ${r.stderr.replace(/#< CLIXML[\s\S]*/, '').trim().split(/\r?\n/)[0]}` : ''));

// SAPI's 22 mouth positions and the shapes that fit each; 12 (h) has no shape of its own
const FIT = { 0: 'XA', 1: 'CDB', 2: 'DC', 3: 'ED', 4: 'CBE', 5: 'EF', 6: 'B', 7: 'F', 8: 'EF', 9: 'DFCE', 10: 'EBF', 11: 'DBC', 13: 'EFB', 14: 'H', 15: 'B', 16: 'B', 17: 'B', 18: 'G', 19: 'B', 20: 'B', 21: 'A' };
// SAPI's English sounds, 10 to 49, in mouth.mjs's IPA (an unstressed vowel may be named either way)
const SAPI = 'a & A o aU x aI b c d D e R eI f g h y i J k l m n N oU oI p r s S t T Y u v w j z Z'.split(' ').map(x => ipa(x, 'en'));
const near = { 'ə': 'ʌɪɛ', 'ʌ': 'ə', 'ɪ': 'əi', i: 'ɪ', 'ɑ': 'ɔ', 'ɔ': 'ɑ', 'ɚ': 'ɹ' };
const pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-', mid = L => L.length ? Math.round(L.sort((a, b) => a - b)[L.length >> 1]) : '-';
const T = {}, snd = {}, misses = []; let poor = 0;
for (let k = 0; k < count; k++) {
  const J = JSON.parse(fs.readFileSync(path.join(dir, k + '.json'), 'utf8')), pcm = decode(path.join(dir, k + '.wav')), sec = pcm.length / 16000, by = (a, b) => a.start - b.start;
  J.words.sort(by); J.vis.sort(by); J.phones.sort(by); const ws = J.words.filter((w, i) => !i || w.at !== J.words[i - 1].at); // a number is reported once a spoken word
  const W = ws.map((w, i) => ({ word: w.word, start: Math.max(0, +(w.start + (i % 2 ? off : -off) / 1000).toFixed(3)), end: ws[i + 1]?.start ?? sec })); W.forEach((w, i) => { if (w.end <= w.start) w.end = w.start + 0.05 });
  const V = J.vis.map((x, i) => ({ v: x.v, a: x.start, b: J.vis[i + 1]?.start ?? sec })), set = o.say !== undefined ? 'yours' : J.lang !== 'en' ? J.lang : J.n <= 2 ? 'texts 1-2' : 'texts 3-4';
  for (const [mode, opt] of [['word times', { words: W }], ['script only', { text: TEXTS[J.lang][J.n - 1] }], ['sound alone', {}]]) {
    const M = build(pcm, opt).mouth; if (checkMouth(M).length) poor++;
    const t = ((T[mode] ||= {})[set] ||= { ok: 0, n: 0, A: 0, An: 0, G: 0, Gn: 0, F: 0, Fn: 0, real: 0, shut: 0, late: [] });
    for (const x of V) {
      if (x.b - x.a < 0.02) continue;
      if (x.v !== 12) for (let s = x.a; s < x.b; s += 0.01) { t.n++; if (FIT[x.v].includes(shapeAt(M, s))) t.ok++ }
      const want = { 21: 'A', 18: 'G', 7: 'F' }[x.v]; if (!want) continue;
      const hit = M.cues.filter(c => c.shape === want && c.start < x.b && c.end > x.a); t[want + 'n']++; if (hit.length) t[want]++; else misses.push(`${mode}: ${J.voice}, ${J.lang} text ${J.n}, ${{ A: 'M/B/P', G: 'F/V', F: 'OO/W' }[want]} at ${x.a.toFixed(2)} s`);
      if (want === 'A' && hit.length) t.late.push(Math.min(...hit.map(c => Math.abs(c.start - x.a))) * 1000);
    }
    for (const c of M.cues) if (c.shape === 'A') { t.shut++; if (V.some(x => (x.v === 21 || x.v === 0) && x.a < c.end && x.b > c.start)) t.real++ }
    if (J.lang !== 'en' || !M.sounds) continue;
    // the sounds: the longest run of the same names, in order, then how far apart they start
    const A = J.phones.map(x => ({ s: SAPI[x.p[0] - 10], t: x.start })).filter(x => x.s), B = M.sounds, same = (a, b) => a === b ? 2 : near[a]?.includes(b) ? 1 : 0, D = Array.from({ length: A.length + 1 }, () => new Float64Array(B.length + 1));
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) { const q = same(A[i].s, B[j].sound); D[i][j] = Math.max(D[i + 1][j], D[i][j + 1], q ? q + D[i + 1][j + 1] : 0) }
    const u = (snd[mode] ||= {})[set] ||= { n: 0, same: 0, near: 0, extra: 0, off: [] }; u.n += A.length; let i = 0, j = 0, hit = 0;
    while (i < A.length && j < B.length) { const q = same(A[i].s, B[j].sound); if (q && D[i][j] === q + D[i + 1][j + 1]) { if (q === 2) u.same++; else u.near++; hit++; u.off.push(Math.abs(A[i].t - B[j].start) * 1000); i++; j++ } else if (D[i][j] === D[i + 1][j]) i++; else j++ } u.extra += B.length - hit;
  }
}
const add = L => L.reduce((a, b) => { for (const k in b) a[k] = Array.isArray(b[k]) ? [...(a[k] || []), ...b[k]] : (a[k] || 0) + b[k]; return a }, {}), table = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length))); rows.splice(1, 0, w.map(n => '-'.repeat(n))); return rows.map(r => '| ' + r.map((c, i) => String(c).padEnd(w[i])).join(' | ') + ' |').join('\n') };
const langs = [...new Set(Object.values(T).flatMap(Object.keys))].filter(x => !/^texts|^yours/.test(x)), voices = [...new Set(Array.from({ length: count }, (_, k) => JSON.parse(fs.readFileSync(path.join(dir, k + '.json'), 'utf8')).voice))];
const sets = mode => [...['texts 1-2', 'texts 3-4'].filter(s => T[mode][s]).map(s => [s, T[mode][s]]), ...(T[mode]['texts 1-2'] ? [['all four', add([T[mode]['texts 1-2'], T[mode]['texts 3-4']])]] : []), ...(T[mode].yours ? [['yours', T[mode].yours]] : []), ...langs.map(l => [l, T[mode][l]])];
console.log(`Voices: ${voices.join(', ')}. Word times ${off} ms wrong. Built-in way, no Rhubarb.\n`);
console.log(table([['Given', 'Texts', 'Time in a fitting shape', 'M B P shut', 'F V', 'OO W', 'Closures that are real', 'M B P start off by (median)'], ...Object.keys(T).flatMap(m => sets(m).map(([s, t]) => [m, s, pc(t.ok, t.n), `${t.A} of ${t.An}`, `${t.G} of ${t.Gn}`, `${t.F} of ${t.Fn}`, `${t.real} of ${t.shut}`, mid(t.late) + ' ms']))]));
if (Object.keys(snd).length) console.log('\nSound times, English:\n\n' + table([['Given', 'Texts', 'Same sound', 'Same or a near vowel', 'Extra sounds', 'Start off by (median)', 'Within 40 ms'], ...Object.keys(snd).flatMap(m => (snd[m].yours ? [['yours', snd[m].yours]] : [['texts 1-2', snd[m]['texts 1-2']], ['texts 3-4', snd[m]['texts 3-4']], ['all four', add(Object.values(snd[m]))]]).map(([s, u]) => [m, s, pc(u.same, u.n), pc(u.same + u.near, u.n), u.extra, mid(u.off) + ' ms', pc(u.off.filter(x => x <= 40).length, u.off.length)]))]));
const none = Object.keys(TEXTS).filter(l => l !== 'en' && !langs.includes(l)), names = { es: 'Spanish', de: 'German', it: 'Italian', fr: 'French', ru: 'Russian', ja: 'Japanese', ko: 'Korean' };
if (none.length) console.log(`\nNot measured, because Windows has no voice for it here: ${none.map(l => names[l]).join(', ')}.`);
console.log(poor ? `\n${poor} of ${count * 3} results fail mouth.mjs check.` : `\nAll ${count * 3} results pass mouth.mjs check.`);
if (o.misses === 'yes') console.log('\nMissed:\n' + misses.join('\n'));
