// MUSEUM OF LOST HOURS — screenshot scenes (?shot=start|hero|bloom|results).
// Each stages a real game state through the same state the player reaches,
// so screenshots are honest renders of the game's own code: the cover shows
// the painted lobby, Wren, a dialogue line and an inventory with two objects;
// the hero shows the Hall of Clocks mid-puzzle with hotspots revealed.

export function stageShot(s, ui, name) {
  ui.typeChars = 9999;
  if (name === 'start') {
    s.phase = 'title'; s.room = 'lobby'; s.wrenX = 176; s.facing = 1;
    s.inventory = ['brassKey', 'lantern'];
    s.flags.coatSearched = true; s.flags.deskSearched = true;
    ui.currentLine = { who: 'E. Vane, the portrait', text: '“Seven exhibits stole seven hours, Wren. Return them before dawn — or the museum keeps yours.”' };
  } else if (name === 'hero') {
    s.phase = 'play'; s.room = 'clocks'; s.wrenX = 585; s.facing = 1;
    s.hours = 2; s.hourSources = ['the cat statue, given its hunt', 'the grandfather clock, woken'];
    s.flags = { coatSearched: true, glassOpen: true, catDistracted: true, grandfatherWoke: true, mouseTaken: true, deskSearched: true };
    s.inventory = ['cylinder', 'waterCan', 'nameplate'];
    s.elapsed = 386;
    ui.showHotspots = true;
    ui.currentLine = { who: 'Wren', text: 'The grandfather clock woke and gave up a wax cylinder — a lullaby, recorded backwards. The moonflower is listening for it.' };
  } else if (name === 'bloom') {
    s.phase = 'play'; s.room = 'glasshouse'; s.wrenX = 452; s.facing = 1;
    s.hours = 3;
    s.hourSources = ['the cat statue, given its hunt', 'the grandfather clock, woken', 'the moonflower, sung open'];
    s.flags = { coatSearched: true, glassOpen: true, catDistracted: true, grandfatherWoke: true, flowerWatered: true, lullabyPlayed: true, flowerBloomed: true, canTaken: true };
    s.inventory = ['shears', 'waterCan', 'cylinder'];
    s.elapsed = 612;
    s.banner = 'HOUR RETURNED  3 / 7'; s.bannerAt = 11300;
    ui.currentLine = { who: '', text: 'The moonflower opens backwards, light spilling out like poured milk. Inside: silver shears, kept cold and bright.' };
  } else if (name === 'results') {
    s.phase = 'ending'; s.ending = 'dawn'; s.room = 'vault'; s.wrenX = 300; s.facing = 1;
    s.hours = 7;
    s.hourSources = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    s.flags = { coatSearched: true, glassOpen: true, catDistracted: true, grandfatherWoke: true, flowerBloomed: true, vineCut: true, telescopeAligned: true, beltFitted: true, crankFitted: true, innerOpen: true, crankTaken: true };
    s.dials = [4, 1, 7];
    s.inventory = ['brassKey', 'starChart'];
    s.elapsed = 754; s.hintsUsed = 2; s.clicks = 87;
    ui.currentLine = { who: '', text: 'The Great Clock breathes in — and time, all of it, breathes out. Dawn, on schedule at last.' };
  }
  return s;
}
