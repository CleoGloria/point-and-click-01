// MUSEUM OF LOST HOURS — game state and every puzzle rule. Pure logic, no
// DOM: the browser (main.js) and the headless playthrough test both drive
// the game through interact() / choose(), so what is tested is what ships.
//
// interact(state, hotspotId) -> result { lines:[{who,text}], banner?,
//   dialogue? {id, choices:[{id,label}]}, ending? }
// The selected inventory item (state.selected) is the "use X on Y" verb:
// clicking a hotspot with an item selected tries that pairing first.

import { HOTSPOTS, ITEMS, OBJECTIVES } from './data.js';

export function newState() {
  return {
    phase: 'title',            // title | play | ending
    room: 'lobby',
    wrenX: 640, facing: 1, walkTarget: null, pending: null,
    inventory: [], selected: null,
    flags: {},                 // story flags, see interact()
    hours: 0, hourSources: [], // Hours Returned n/7
    dials: [0, 0, 0],
    hintsUsed: 0, hintTier: {}, clicks: 0, startedAt: null, elapsed: 0,
    journal: ['Midnight. The Great Clock stopped. Seven exhibits hold seven stolen hours. Return them before dawn — or the museum keeps mine.'],
    dialogue: null, ending: null, banner: null, bannerAt: 0,
    message: null, messageQueue: [],
  };
}

const has = (s, item) => s.inventory.includes(item);
function give(s, item) { if (!has(s, item)) s.inventory.push(item); }
function take(s, item) {
  s.inventory = s.inventory.filter((i) => i !== item);
  if (s.selected === item) s.selected = null;
}
function note(s, text) { if (!s.journal.includes(text)) s.journal.push(text); }
function returnHour(s, source, lines) {
  if (s.hourSources.includes(source)) return;
  s.hourSources.push(source);
  s.hours = s.hourSources.length;
  s.banner = `HOUR RETURNED  ${s.hours} / 7`;
  lines.push({ who: '✦', text: `Somewhere, a stranger gets their hour back. (${s.hours} of 7 returned.)` });
  note(s, `Hour returned (${s.hours}/7): ${source}.`);
}

export function objectiveIndex(s) {
  const f = s.flags;
  if (!f.glassOpen) return 0;
  if (!f.catDistracted) return 1;
  if (!f.grandfatherWoke) return 2;
  if (!f.flowerBloomed) return 3;
  if (!f.vineCut) return 4;
  if (!f.telescopeAligned) return 5;
  if (!f.innerOpen) return 6;
  return 7;
}
export const objectiveText = (s) => OBJECTIVES[objectiveIndex(s)];

const say = (text) => [{ who: 'Wren', text }];
const narr = (text) => [{ who: '', text }];

function moveTo(s, room, x, lines) {
  s.room = room; s.wrenX = x; s.walkTarget = null; s.pending = null;
  return { lines };
}

// Dialogue definitions: portrait (NPC 1) and moth librarian (NPC 2), plus
// the Curator's recorded voice and the final winding choice.
export function dialogueFor(s, id) {
  const f = s.flags;
  if (id === 'portrait') {
    return {
      id, who: 'E. Vane, the portrait',
      lines: f.portraitNamed
        ? [{ who: 'E. Vane', text: 'E. Vane. Founder. Still listening. Bring the seven home, Wren — dawn is a door, and it is closing.' }]
        : [{ who: 'E. Vane', text: 'New guard. I founded this place to keep hours safe. The exhibits disagreed. They stole seven — one each — and at midnight the Great Clock stopped to hold them.' },
           { who: 'Wren', text: 'And if I don’t return them by dawn?' },
           { who: 'E. Vane', text: 'Then the museum takes your last hour instead, and hangs it in a frame. Search my Curator’s coat. And… my nameplate fell somewhere green. I should like my name back.' }],
      choices: [
        { id: 'portrait-ask', label: '“How do I return an hour?”' },
        { id: 'portrait-cat', label: '“Is the cat really a statue?”' },
        { id: 'bye', label: 'Step away' },
      ],
    };
  }
  if (id === 'moth') {
    return {
      id, who: 'Madame Moth, librarian',
      lines: f.mothTraded
        ? [{ who: 'Madame Moth', text: 'The Hourglass, dear. Seven stars, falling sand. Count it through the telescope: four, one, seven. The vault dials remember.' }]
        : [{ who: 'Madame Moth', text: 'Shhh. I shelve the moonlight here. You want the star chart, I can tell — guards always do, on the night the clock stops.' },
           { who: 'Wren', text: 'What does it cost?' },
           { who: 'Madame Moth', text: 'Light, dear. A soft blue light to read by. There is a lantern on your desk that the museum has forgotten. Bring it, and the chart is yours.' }],
      choices: [
        { id: 'moth-ask', label: '“What stole the hours?”' },
        { id: 'bye', label: 'Step away' },
      ],
    };
  }
  if (id === 'curator') {
    return {
      id, who: 'The Curator (recorded)',
      lines: [{ who: 'Curator', text: '—if you are hearing this, the clock has stopped and I am… elsewhere. Belt, crank, seven hours, wind. In that order. Do not wind early. Or do. I am a recording, not your mother. —' }],
      choices: [{ id: 'bye', label: 'Step away' }],
    };
  }
  if (id === 'wind') {
    return {
      id, who: 'The Great Clock',
      lines: [{ who: '', text: s.hours >= 7
        ? 'Seven candles burn. Seven hours are home. The crank turns like it remembers you.'
        : `Only ${s.hours} of 7 hours are home. Wind now, and dawn comes — but the missing hours stay stolen, and the museum keeps a receipt with your name on it.` }],
      choices: [
        { id: 'wind-yes', label: s.hours >= 7 ? 'Wind the Great Clock — bring the dawn' : 'Wind it anyway (rush ending)' },
        { id: 'bye', label: 'Not yet — keep searching' },
      ],
    };
  }
  return null;
}

export function choose(s, choiceId) {
  const lines = [];
  if (choiceId === 'portrait-ask') {
    lines.push({ who: 'E. Vane', text: 'Undo what each exhibit did. Feed the cat its hunt, oil the clock that forgot, sing the flower open. An hour returns when its exhibit lets go.' });
    note(s, 'E. Vane: “An hour returns when its exhibit lets go.”');
  } else if (choiceId === 'portrait-cat') {
    lines.push({ who: 'E. Vane', text: 'The cat is a statue the way the sea is a puddle. Wind something small and squeaky near it, and mind your ankles.' });
    note(s, 'The cat statue hunts small squeaky clockwork.');
  } else if (choiceId === 'moth-ask') {
    lines.push({ who: 'Madame Moth', text: 'Loneliness, dear. An exhibit nobody visits steals an hour to keep it company. Visit them properly — solve them — and they let go.' });
  } else if (choiceId === 'wind-yes') {
    s.ending = s.hours >= 7 ? 'dawn' : 'rush';
    s.phase = 'ending';
    lines.push({ who: '', text: s.ending === 'dawn'
      ? 'The Great Clock breathes in — and time, all of it, breathes out.'
      : 'The Great Clock lurches. Dawn arrives early, thin and grey, and something in the walls writes your name down.' });
  }
  s.dialogue = null;
  return { lines, ending: s.ending };
}

// Item-on-hotspot pairings that solve puzzles. Returns lines or null.
function useItem(s, item, id) {
  const f = s.flags, lines = [];
  const pair = `${item}@${id}`;
  switch (pair) {
    case 'brassKey@doorGlass':
      f.glassOpen = true; s.selected = null;
      lines.push(...narr('The brass key turns like a clock hand finding midnight. Green light spills out.'));
      note(s, 'Glasshouse unlocked with the brass key.');
      return lines;
    case 'windMouse@cat': {
      f.catDistracted = true; take(s, 'windMouse');
      give(s, 'oilCan');
      lines.push(...narr('You wind the mouse. It squeaks in B-flat — and the marble cat POUNCES, chasing it around the fountain in a blur of stone.'),
        { who: 'Wren', text: 'Behind where it sat: an oil can. “For clocks that remember.”' });
      returnHour(s, 'the cat statue, given its hunt', lines);
      return lines;
    }
    case 'oilCan@grandfather': {
      f.grandfatherWoke = true; take(s, 'oilCan'); give(s, 'cylinder');
      lines.push(...narr('Oil in the joints, a push on the pendulum — TOCK. Tick. TOCK. The grandfather clock wakes, and its chest compartment sighs open.'),
        { who: 'Wren', text: 'A wax cylinder. A lullaby, recorded backwards.' });
      returnHour(s, 'the grandfather clock, woken', lines);
      return lines;
    }
    case 'waterCan@fountain':
      take(s, 'waterCan'); give(s, 'moonCan'); s.selected = 'moonCan';
      lines.push(...narr('You fill the can where the fountain reflects only the moon. The water hums a low, silver note.'));
      return lines;
    case 'moonCan@moonflower': {
      f.flowerWatered = true; take(s, 'moonCan'); give(s, 'waterCan');
      lines.push(...narr('Moonwater on moonflower roots. The great bud shivers — but stays shut. It is listening for something.'));
      if (f.lullabyPlayed && !f.flowerBloomed) bloom(s, lines);
      return lines;
    }
    case 'cylinder@phonograph': {
      f.lullabyPlayed = true;
      lines.push(...narr('The phonograph plays the lullaby backwards. Notes unspool upward like smoke returning to a candle. Somewhere green, petals stir.'));
      if (f.flowerWatered && !f.flowerBloomed) {
        lines.push({ who: 'Wren', text: 'The Glasshouse — something just opened.' });
        bloom(s, lines);
      } else if (!f.flowerBloomed) {
        note(s, 'The reversed lullaby stirs the Glasshouse. The moonflower also wants moonwater.');
      }
      return lines;
    }
    case 'shears@vineWall': {
      if (f.vineCut) return say('Already cut. The vine waves a tendril at you, forgivingly.');
      f.vineCut = true; give(s, 'vineRope');
      lines.push(...narr('Silver shears, one clean snip — the great vine sighs and lets go of the clock-hall door. You coil a length of it: strong as cable.'));
      returnHour(s, 'the great vine, cut free', lines);
      return lines;
    }
    case 'nameplate@portrait': {
      f.portraitNamed = true; take(s, 'nameplate');
      lines.push({ who: 'E. Vane', text: 'E. Vane. Founder. Still listening. Thank you, Wren. That was my hour they kept — the one where I chose this place. Take it home for me.' });
      returnHour(s, 'E. Vane’s name, restored', lines);
      return lines;
    }
    case 'lantern@moth': {
      f.mothTraded = true; take(s, 'lantern'); give(s, 'starChart');
      lines.push({ who: 'Madame Moth', text: 'Oh, lovely. Blue as deep water. Here — the Hourglass chart, dear. Seven stars. Count the falling sand through the telescope.' });
      returnHour(s, 'Madame Moth, given light to read by', lines);
      return lines;
    }
    case 'vineRope@beltWheel':
      f.beltFitted = true; take(s, 'vineRope');
      lines.push(...narr('The vine rope fits the drive wheel like it grew there. It probably did, in a sense.'));
      return lines;
    case 'crank@greatClock':
      f.crankFitted = true; take(s, 'crank');
      lines.push(...narr('The brass crank seats into the Great Clock with a sound like a held breath released.'));
      return lines;
    default:
      return null;
  }
}

function bloom(s, lines) {
  s.flags.flowerBloomed = true;
  give(s, 'shears');
  lines.push(...narr('In the Glasshouse, the moonflower opens backwards — petals unfolding in reverse, light spilling out like poured milk. Inside: silver shears, kept cold and bright.'));
  returnHour(s, 'the moonflower, sung open', lines);
}

// Plain clicks (no item, or item pairing fell through).
function clickHotspot(s, id) {
  const f = s.flags, lines = [];
  switch (id) {
    case 'coat':
      if (!f.coatSearched) {
        f.coatSearched = true; give(s, 'brassKey');
        lines.push(...narr('In the coat pocket: a brass key, warm as a held hand, and a note — “Glasshouse. Mind the flower. — E.V.”'));
      } else lines.push(...say('Lint, three loose minutes, and a button shaped like a moon.'));
      return { lines };
    case 'portrait': return { lines: [], dialogue: dialogueFor(s, 'portrait') };
    case 'moth': return { lines: [], dialogue: dialogueFor(s, 'moth') };
    case 'curatorVoice': return { lines: [], dialogue: dialogueFor(s, 'curator') };
    case 'phonograph':
      return { lines: say(has(s, 'cylinder')
        ? 'Select the wax cylinder, then click the phonograph to play it backwards.'
        : 'It needs a cylinder. Something in the Hall of Clocks keeps one, I’d bet.') };
    case 'cat':
      return { lines: say(f.catDistracted
        ? 'The cat statue is mid-chase, frozen again — happier, somehow.'
        : 'It is watching my ankles. It wants a hunt: something small, clockwork, squeaky.') };
    case 'fountain':
      return { lines: say(has(s, 'waterCan')
        ? 'Select the watering can, then click the fountain to fill it with moonwater.'
        : 'Moonwater. The glasshouse flower would love this — in a can, ideally.') };
    case 'desk':
      if (!f.deskSearched) {
        f.deskSearched = true; give(s, 'lantern');
        lines.push(...narr('In the desk drawer: a moth lantern, blue flame already lit, and your logbook. Someone has written in it, in your handwriting: “Trust the moth.”'));
      } else lines.push(...say('Cold tea. The logbook now reads: “You’re doing fine.” I did not write that.'));
      return { lines };
    case 'toybox':
      if (!f.mouseTaken) {
        f.mouseTaken = true; give(s, 'windMouse');
        lines.push(...narr('You take the wind-up mouse. It squeaks in B-flat, smugly.'));
      } else lines.push(...say('Clockwork sparrows asleep. The tin dancers bow to no one.'));
      return { lines };
    case 'grandfather':
      return { lines: say(f.grandfatherWoke
        ? 'Tick. Tock. It sounds like a heartbeat that forgave somebody.'
        : 'Dry joints, still pendulum. It needs oil — “for clocks that remember”.') };
    case 'metronome':
      f.metronomeOn = !f.metronomeOn;
      return { lines: say(f.metronomeOn ? 'Tick-tick-TOCK. The waltz somewhere finds its third beat.' : 'Silence, in 3/4 time.') };
    case 'bell':
      return { lines: narr('You ring the bell. From deep in the museum, something rings back — once, politely.') };
    case 'waterCanSpot':
      if (!f.canTaken) {
        f.canTaken = true; give(s, 'waterCan');
        lines.push(...narr('You take the green watering can. It feels expectant.'));
      } else lines.push(...say('A ring of damp soil where the can sat, shaped like a crescent.'));
      return { lines };
    case 'moonflower':
      return { lines: say(f.flowerBloomed
        ? 'Open, glowing, humming the lullaby forwards now. The shears were inside it.'
        : f.flowerWatered
          ? 'Watered and listening. It wants the reversed lullaby — the phonograph, in the lobby.'
          : 'Shut tight. It wants moonwater first, then a song sung backwards.') };
    case 'seedCabinet':
      if (!f.plateTaken) {
        f.plateTaken = true; give(s, 'nameplate');
        lines.push(...narr('Behind “Her Laugh” seeds: a brass nameplate. E. VANE, FOUNDER. SHE STILL LISTENS.'));
      } else lines.push(...say('“First Snow”, “The Long Way Home”, “That Summer”. Do not plant indoors.'));
      return { lines };
    case 'pots':
      return { lines: say('1889 is sprouting. Last Tuesday needs watering. You leave them to it.') };
    case 'snail':
      return { lines: say('“Nearly there,” the snail does not say. But you feel it.') };
    case 'vineWall':
      return { lines: say(f.vineCut
        ? 'Cut clean. New growth already curls toward the light, unbothered.'
        : 'Thick as a wrist, strangling the clock-hall door. Silver shears could cut this.') };
    case 'vineDoor':
      if (!f.vineCut) return { lines: say('Strangled shut by the great vine. Cut the vine in the Glasshouse first — silver shears.') };
      return moveTo(s, 'vault', 150, narr('Through the vine-cut door: gears, candles, and held breath. The Vault of Hours.'));
    case 'telescope': {
      if (f.telescopeAligned) return { lines: say('The Hourglass: four stars, then one, then seven. The vault dials remember 4–1–7.') };
      if (!has(s, 'starChart')) return { lines: say('Without a chart it is just very expensive brass. The moth librarian shelves the stars here.') };
      f.telescopeAligned = true;
      lines.push(...narr('Chart in hand, you swing the telescope. Seven stars lock into an hourglass — and one falls, slowly, like sand: four, then one, then seven.'));
      note(s, 'Telescope aligned: the falling sand counts 4 – 1 – 7.');
      returnHour(s, 'the Hourglass constellation, witnessed', lines);
      return { lines };
    }
    case 'dialDoor': {
      if (f.innerOpen) {
        if (!f.crankTaken) {
          f.crankTaken = true; give(s, 'crank');
          return { lines: narr('Inside the inner vault, on a velvet cushion: the brass crank of the Great Clock.') };
        }
        return { lines: say('Empty velvet. The crank is with me now.') };
      }
      return { lines: say(`Three dials read ${s.dials.join(' – ')}. Click a dial number below to turn it. “Count the falling sand.”`) , dials: true };
    }
    case 'hourOrbs':
      return { lines: say(`${s.hours} orb${s.hours === 1 ? '' : 's'} glow${s.hours === 1 ? 's' : ''} gold and home. ${7 - s.hours} still tick in the dark, waiting.`) };
    case 'beltWheel':
      return { lines: say(f.beltFitted
        ? 'The vine belt hums with readiness.'
        : 'The belt snapped long ago. Something strong and flexible could replace it — a vine, say.') };
    case 'greatClock': {
      if (!f.beltFitted || !f.crankFitted) {
        const missing = [!f.beltFitted && 'a belt (vine rope, on the belt wheel)', !f.crankFitted && 'its crank (behind the three-dial door)'].filter(Boolean).join(' and ');
        return { lines: say(`It needs ${missing} before it can be wound.`) };
      }
      return { lines: [], dialogue: dialogueFor(s, 'wind') };
    }
    case 'goClocks': case 'doorClocks': case 'doorClocksV': return moveTo(s, 'clocks', 140, narr('The Hall of Clocks. Forty stolen minutes tick at you, all at once.'));
    case 'goLobby': case 'doorLobby': case 'doorLobbyG': case 'stairsDown': return moveTo(s, 'lobby', s.room === 'glasshouse' ? 1130 : s.room === 'observatory' ? 1140 : 150, narr('The Entrance Lobby. The portrait pretends not to watch.'));
    case 'goObservatory': case 'stairs': return moveTo(s, 'observatory', 1120, narr('The Observatory. Starlight, brass, and a librarian with wings.'));
    case 'goGlasshouse': case 'doorGlass':
      if (!f.glassOpen) return { lines: say('Locked. Green light breathes through the keyhole. A brass key would fit — coats have pockets.') };
      return moveTo(s, 'glasshouse', 1130, narr('The Glasshouse. Everything here blooms backwards, including, briefly, you.'));
    default: {
      const hs = (HOTSPOTS[s.room] || []).find((h) => h.id === id);
      return { lines: narr(hs ? hs.look : 'Nothing happens, beautifully.') };
    }
  }
}

export function turnDial(s, i) {
  if (s.flags.innerOpen) return { lines: say('Already open. The dials rest at 4–1–7.') };
  s.dials[i] = (s.dials[i] + 1) % 10;
  if (s.dials.join('-') === '4-1-7') {
    s.flags.innerOpen = true;
    note(s, 'Inner vault opened: 4 – 1 – 7.');
    return { lines: narr('Four… one… seven. The dials sigh in unison and the inner vault door swings open. Click it to look inside.') };
  }
  return { lines: say(`Dials: ${s.dials.join(' – ')}. ${s.flags.telescopeAligned ? 'The falling sand counted 4–1–7.' : 'I need the count first — the telescope, the chart, the moth.'}`), dials: true };
}

export function interact(s, hotspotId) {
  s.clicks++;
  let result = null;
  if (s.selected) {
    const lines = useItem(s, s.selected, hotspotId);
    if (lines) result = { lines };
    else {
      const itemName = ITEMS[s.selected]?.name || s.selected;
      const hs = (HOTSPOTS[s.room] || []).find((h) => h.id === hotspotId);
      result = { lines: say(`The ${itemName} doesn’t belong with the ${hs ? hs.label.toLowerCase() : 'that'}. (Click the item again to put it away.)`) };
      // Exits still work while holding an item.
      if (['vineDoor','stairs','stairsDown','doorClocks','doorClocksV','doorLobby','doorLobbyG','doorGlass'].includes(hotspotId)) result = clickHotspot(s, hotspotId);
    }
  } else {
    result = clickHotspot(s, hotspotId);
  }
  if (result.dialogue) s.dialogue = result.dialogue;
  return result;
}

export function rankTitle(s) {
  if (s.ending === 'dawn') return s.hintsUsed === 0 ? 'Keeper of the Seventh Hour' : 'Night Guard, First Class';
  if (s.hours >= 6) return 'Almost Dawn';
  return 'The Museum Keeps a Receipt';
}

export function serialize(s) {
  const { phase, room, wrenX, inventory, flags, hours, hourSources, dials, hintsUsed, hintTier, clicks, elapsed, journal } = s;
  return JSON.stringify({ phase: phase === 'ending' ? 'play' : phase, room, wrenX, inventory, flags, hours, hourSources, dials, hintsUsed, hintTier, clicks, elapsed, journal });
}
export function deserialize(json) {
  try {
    const data = JSON.parse(json);
    if (!data || !HOTSPOTS[data.room]) return null;
    return Object.assign(newState(), data, { phase: 'play', selected: null, dialogue: null, ending: null, banner: null });
  } catch { return null; }
}
