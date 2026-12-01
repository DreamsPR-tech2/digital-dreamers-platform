'use client';
/* Tomorrow's plan from the live data (lib/tomorrow.ts), shared by the Tomorrow page, the observer view and each child's page. */
import { useMemo } from 'react';
import { C, St, students, summary, useRuntime } from '@/lib/runtime';
import { buildTomorrow, type TPlan } from '@/lib/tomorrow';
import { useSettings } from '@/lib/settings';

export function useTomorrow(): TPlan | null {
  const rt = useRuntime(), byPart = useSettings().byPart;
  return useMemo(() => {
    if (!rt.ready) return null;
    const list = students(), sm = summary(), c = C(), d = St().get();
    return buildTomorrow({ students: list as never, results: sm.students, summary: sm, brainBreaksUsed: d.activity.brainBreaks.map(b => b.id),
      content: { boxes: c.boxes, words: c.words, letters: c.letters, brainBreaks: c.brainBreaks }, date: d.session.date, byPart });
  }, [rt.v, byPart]); // eslint-disable-line react-hooks/exhaustive-deps
}

