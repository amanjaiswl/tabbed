import type { MischiefEvent } from '../core/types';
import type { GetObject } from './room';
import type { EventDetail } from './simulate';

/** Human-readable night-log line, e.g. "*clink clink* Swapped the Teacup and the Compass". */
export function describeEvent(e: MischiefEvent, getObject: GetObject): string {
  const d: EventDetail = (e as MischiefEvent & { detail?: EventDetail }).detail ?? {};
  const name = (id: string | null | undefined) => {
    if (!id) return 'something';
    try {
      return getObject(id).name;
    } catch {
      return id;
    }
  };
  const the = `the ${name(e.objectId)}`;
  let text: string;
  switch (e.verb) {
    case 'move': text = `Moved ${the} to another shelf`; break;
    case 'steal': text = `Stole ${the}`; break;
    case 'swap': text = d.otherId ? `Swapped ${the} and the ${name(d.otherId)}` : `Swapped ${the} with something`; break;
    case 'rotate':
      text = d.rotation === 180 ? `Turned ${the} upside down`
        : d.rotation === 0 ? `Turned ${the} the right way up`
        : `Tipped ${the} on its side`;
      break;
    case 'recolor': text = d.family ? `Painted ${the} ${d.family}` : `Repainted ${the}`; break;
    case 'relabel': text = d.label ? `Relabelled ${the} “${d.label}”` : `Scribbled on ${the}'s label`; break;
    case 'nibble': text = `Nibbled ${the}`; break;
    case 'mimic': text = `Made a fake ${name(e.objectId)}`; break;
  }
  return e.sound ? `${e.sound} ${text}` : text;
}
