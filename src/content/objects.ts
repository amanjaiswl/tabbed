// The cabinet's curiosities. Art: Microsoft Fluent Emoji, Flat style (MIT); see CREDITS.md.
// Each object's family is its default tile tint, chosen from the emoji's dominant colour.
import type { Family, ObjectDef } from '../core/types';

const def = (id: string, name: string, family: Family): ObjectDef => ({
  id,
  name,
  family,
  icon: `/objects/${id}.svg`,
});

export const OBJECTS: ObjectDef[] = [
  // coral: reds and warm oranges
  def('lantern', 'Lantern', 'coral'),
  def('mushroom', 'Mushroom', 'coral'),
  def('cherries', 'Cherries', 'coral'),
  def('ladybug', 'Ladybug', 'coral'),
  def('maple-leaf', 'Maple Leaf', 'coral'),
  def('teapot', 'Teapot', 'coral'),
  def('butterfly', 'Butterfly', 'coral'),
  def('crab', 'Crab', 'coral'),
  def('feather', 'Feather', 'coral'),

  // saffron: golds, ambers and honey browns
  def('key', 'Key', 'saffron'),
  def('old-key', 'Old Key', 'saffron'),
  def('bell', 'Bell', 'saffron'),
  def('candle', 'Candle', 'saffron'),
  def('hourglass', 'Hourglass', 'saffron'),
  def('compass', 'Compass', 'saffron'),
  def('clock', 'Clock', 'saffron'),
  def('crown', 'Crown', 'saffron'),
  def('lemon', 'Lemon', 'saffron'),
  def('scroll', 'Scroll', 'saffron'),
  def('snail', 'Snail', 'saffron'),

  // mint: greens and teals
  def('teacup', 'Teacup', 'mint'),
  def('test-tube', 'Potion', 'mint'),
  def('globe', 'Globe', 'mint'),
  def('clover', 'Clover', 'mint'),
  def('cactus', 'Cactus', 'mint'),
  def('frog', 'Frog', 'mint'),
  def('pear', 'Pear', 'mint'),
  def('seedling', 'Seedling', 'mint'),

  // iris: blues and violets
  def('gem', 'Gem', 'iris'),
  def('ring', 'Ring', 'iris'),
  def('crystal-ball', 'Crystal Ball', 'iris'),
  def('telescope', 'Telescope', 'iris'),
  def('magnifier', 'Magnifier', 'iris'),
  def('hyacinth', 'Hyacinth', 'iris'),
  def('yarn', 'Yarn', 'iris'),
  def('die', 'Die', 'iris'),
  def('mirror', 'Mirror', 'iris'),

  // pink: blossoms, ribbons and sweets
  def('blossom', 'Blossom', 'pink'),
  def('tulip', 'Tulip', 'pink'),
  def('lotus', 'Lotus', 'pink'),
  def('dolls', 'Dolls', 'pink'),
  def('ribbon', 'Ribbon', 'pink'),
  def('lollipop', 'Lollipop', 'pink'),
  def('shell', 'Shell', 'pink'),
  def('balloon', 'Balloon', 'pink'),
];

const BY_ID = new Map(OBJECTS.map((o) => [o.id, o]));

/** Look up an object by id. Throws on an unknown id (a content bug, never a player error). */
export function getObject(id: string): ObjectDef {
  const o = BY_ID.get(id);
  if (!o) throw new Error(`Unknown object id: ${id}`);
  return o;
}

export const ALL_OBJECT_IDS: string[] = OBJECTS.map((o) => o.id);
