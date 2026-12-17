// Review sheets label their frames with ffmpeg's drawtext filter. Some ffmpeg builds leave it out (Homebrew's on a Mac):
// then label() gives nothing, so the sheet is still made, only without its labels.
import { spawnSync } from 'node:child_process';
let has;
export const hasDrawtext = () => {
  if (has === undefined) {
    has = process.env.ODYSSEUS_NO_DRAWTEXT !== '1' && /\bdrawtext\b/.test(String(spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8' }).stdout || ''));
    if (!has) console.error('Note: this ffmpeg has no drawtext filter, so the sheets come out without their labels. An ffmpeg built with libfreetype adds them (on a Mac: brew install ffmpeg-full).');
  }
  return has;
};
export const label = f => hasDrawtext() ? ',' + f : ''; // ",drawtext=..." to append to a filter chain, or nothing
