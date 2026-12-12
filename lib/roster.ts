/* Roster text for Setup and Rooms (Dec 12). One child per line: number, then first name. A * at the end of a line marks
 * a child to assess; when no line has a *, every child is assessed. Children who are not assessed stay on the roster and
 * on the "Who is here?" list, but no assessment queue, score, recheck or result includes them (lib/runtime.tsx students()).
 * Real names are typed or pasted into the room on the day, never saved in this repository. */

export interface RosterRow { no: number; name: string; assess: boolean }

export function parseRoster(text: string): { rows: RosterRow[]; bad: number[] } {
  const rows: RosterRow[] = [], bad: number[] = [], seen: Record<string, 1> = {};
  text.split('\n').forEach((raw, i) => {
    let line = raw.trim(); if (!line) return;
    const star = /\*\s*$/.test(line); if (star) line = line.replace(/\s*\*\s*$/, '');
    const m = /^(\d+)\s*[,.\t ]\s*(.+)$/.exec(line);
    if (!m || seen[m[1]]) { bad.push(i + 1); return; }
    seen[m[1]] = 1; rows.push({ no: +m[1], name: m[2].trim(), assess: star });
  });
  if (!rows.some(r => r.assess)) rows.forEach(r => { r.assess = true; });   // no * anywhere: everyone is assessed
  return { rows, bad };
}

/** The roster as text; the * marks appear only when some children are switched off, so the text round-trips. */
export function rosterText(list: { no: number; name: string; assess?: boolean }[]): string {
  const some = list.some(s => s.assess === false);
  return list.map(s => `${s.no}, ${s.name}${some && s.assess !== false ? ' *' : ''}`).join('\n');
}
