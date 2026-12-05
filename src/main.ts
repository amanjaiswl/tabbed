// Lead-owned entry point: the game state machine.
// LANDING → ASLEEP (tab visible) → AWAY (tab hidden) → INVESTIGATE → RESULT → next ASLEEP
import './styles/tokens.css';
import type { MischiefEvent, NightDef, NightOutcome, RoomState, SaveData } from './core/types';
import { loadSave, resetSave, writeSave, defaultSave } from './core/save';
import { newSeed } from './core/rng';
import { createRoom, simulateNight, diffRooms, scoreNight, nextTrust, describeEvent } from './sim';
import { watchVisibility, createTitleTicker, createFavicon, moteDataUrl } from './tab';
import { createUI } from './ui';
import { OBJECTS, getObject } from './content/objects';
import { NIGHTS, endlessNight } from './content/nights';
import { unlockAudio, setMuted, playSfx, playVerb } from './audio/sfx';

type Phase = 'landing' | 'asleep' | 'away' | 'investigate' | 'result';

const ALL_IDS = OBJECTS.map((o) => o.id);
const BASE_TITLE = 'Tabbed';
const SOUND_HOLD_MS = 4000; // how long an event's sound stays in the title

let save: SaveData = loadSave();
let phase: Phase = 'landing';
let night: NightDef;
let room: RoomState;
let fed = false;

const ui = createUI(document.getElementById('app')!, { getObject, moteDataUrl, sfx: playSfx });
const title = createTitleTicker(BASE_TITLE);
const favicon = createFavicon();

setMuted(!save.sound);
ui.setSound(save.sound, (on) => {
  save.sound = on;
  setMuted(!on);
  persist();
});

const nightFor = (i: number): NightDef => (i < NIGHTS.length ? NIGHTS[i] : endlessNight(i));
const persist = () => writeSave(save);

function setAsleepTab() {
  title.set(`zzz · ${BASE_TITLE}`);
  favicon.setBadge(null);
  favicon.setPose('sleep');
  favicon.animate(true);
}

function inputFor(awayMs: number) {
  const p = save.pending!;
  return {
    night: nightFor(p.nightId),
    room: p.before,
    seed: p.seed,
    awayMs,
    trust: save.trust,
    fed: p.fed,
  };
}

// ---------- phases ----------

async function showLanding() {
  phase = 'landing';
  title.restore();
  favicon.setPose('sleep');
  favicon.animate(true);
  const hasProgress = save.nightIndex > 0;
  const choice = await ui.showLanding({
    hasProgress,
    nightLabel: hasProgress ? nightFor(save.nightIndex).title : undefined,
  });
  unlockAudio();
  if (choice === 'reset') {
    resetSave();
    save = defaultSave();
    setMuted(!save.sound);
  }
  startNight();
}

function startNight(reuseRoom = false) {
  phase = 'asleep';
  night = nightFor(save.nightIndex);
  if (!reuseRoom || !room) room = createRoom(night, newSeed(), getObject);
  fed = false;
  save.room = room;
  persist();

  const tipKey = `night-${night.id}`;
  // The tutorial teaches through coach-marks instead of a tip.
  const tip = night.id > 0 && night.tip && !save.seenTips.includes(tipKey) ? night.tip : undefined;
  if (tip) {
    save.seenTips.push(tipKey);
    persist();
  }

  ui.showNight({
    night,
    room,
    tutorial: night.id === 0,
    canFeed: night.id > 0,
    onFeed: () => {
      fed = true;
      playSfx('tap');
    },
    tip,
    trust: save.trust,
  });
  setAsleepTab();
}

function onHidden(at: number) {
  if (phase !== 'asleep') return;
  phase = 'away';
  save.pending = { hiddenAt: at, seed: newSeed(), nightId: save.nightIndex, fed, before: room };
  persist();

  // Live "sound-only camera" in the tab title + favicon. Purely cosmetic: the real result is
  // recomputed from elapsed time on return, so background timer throttling can't break it.
  title.play((now) => {
    const awayMs = now - at;
    const { events } = simulateNight(inputFor(awayMs), getObject, ALL_IDS);
    const last: MischiefEvent | undefined = events[events.length - 1];
    favicon.setBadge(events.length || null);
    if (!last) {
      favicon.setPose(awayMs > 1500 ? 'wake' : 'sleep');
      return awayMs > 1500 ? `· · · · ${BASE_TITLE}` : `zzz · ${BASE_TITLE}`;
    }
    const fresh = awayMs - last.t < SOUND_HOLD_MS;
    favicon.setPose(fresh ? last.pose : 'sneak');
    return fresh ? `${last.sound} · ${BASE_TITLE}` : `(${events.length}) · · · ${BASE_TITLE}`;
  }, 1000);
}

async function onVisible(at: number) {
  if (phase !== 'away' || !save.pending) return;
  await resolveNight(at - save.pending.hiddenAt);
}

async function resolveNight(measuredMs: number) {
  const pending = save.pending!;
  // Once a night is resolved, its length is fixed: reloads reuse the frozen value.
  const awayMs = pending.awayMs ?? measuredMs;
  title.stop();
  night = nightFor(pending.nightId);
  const before = pending.before;
  const outcome: NightOutcome = simulateNight(inputFor(awayMs), getObject, ALL_IDS);

  if (outcome.events.length === 0) {
    // Came back too soon: the Mote barely stirred. Same room, try again.
    save.pending = null;
    persist();
    room = before;
    startNight(true);
    ui.showTooSoon({ awayMs, minAwayMs: night.minAwayMs });
    return;
  }

  phase = 'investigate';
  pending.awayMs = awayMs;
  room = outcome.after;
  save.room = room;
  persist();
  title.set(`👀 · ${BASE_TITLE}`);
  favicon.setBadge(null);
  favicon.setPose('peek');
  favicon.animate(false);
  playVerb(outcome.events[outcome.events.length - 1].verb);

  const guesses = await ui.investigate({
    night,
    before,
    after: outcome.after,
    hide: outcome.hide,
    gift: outcome.gift,
    awayMs,
    tutorial: night.id === 0,
    eventCount: outcome.events.length,
    sounds: outcome.events.map((e) => e.sound),
  });

  const result = scoreNight(before, outcome, guesses);
  const { changes, missing } = diffRooms(before, outcome.after, outcome.gift);
  // The tutorial can't be failed: first-timers always move on to night 1.
  const passed = result.stars >= 1 || night.id === 0;

  save.trust = nextTrust(save.trust, result, pending.fed);
  save.best[night.id] = Math.max(save.best[night.id] ?? 0, result.score);
  if (night.id === 0) save.tutorialDone = true;
  if (passed) save.nightIndex = pending.nightId + 1;
  save.pending = null;
  save.room = null;
  persist();

  phase = 'result';
  favicon.setPose(result.perfect ? 'happy' : 'wake');
  title.set(`${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} · ${BASE_TITLE}`);

  const choice = await ui.showResult({
    night,
    result,
    guesses,
    before,
    after: outcome.after,
    changes,
    missing,
    log: outcome.events.map((e) => describeEvent(e, getObject)),
    story: passed ? night.story : undefined,
    hasNext: passed,
  });

  if (choice === 'menu') return showLanding();
  startNight(); // 'next' advances (nightIndex already bumped); 'retry' replays the same night
}

// ---------- boot ----------

watchVisibility({ onHidden, onVisible });

if (save.pending) {
  // The tab was closed or reloaded mid-night: that counts as a long night.
  unlockAudio();
  phase = 'away';
  void resolveNight(Date.now() - save.pending.hiddenAt);
} else {
  void showLanding();
}
