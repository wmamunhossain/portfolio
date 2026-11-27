import { Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { formatDuration, formatMonth, monthsBetween } from '../../core/dates';
import { CONTESTS, EDUCATION, EMPLOYMENT, PROFILE, ordinalSuffix } from '../../data/cv';

interface LogRow {
  when: string;
  datetime: string;
  title: string;
  detail: string;
}

type Verdict = 'idle' | 'running' | 'done';

/** The judge animation plays once per visit, not every time someone returns to the home page. */
let alreadyPlayed = false;

function buildRows(): LogRow[] {
  const roles: LogRow[] = EMPLOYMENT.roles.map((role) => ({
    when: formatMonth(role.start),
    datetime: role.start,
    title: role.title,
    detail: [
      EMPLOYMENT.shortName,
      formatDuration(monthsBetween(role.start, role.end)),
      role.end ? '' : 'current',
    ]
      .filter(Boolean)
      .join(' · '),
  }));

  const icpc = CONTESTS.find((c) => c.name.startsWith('ACM-ICPC'));
  const contest: LogRow[] = icpc
    ? [
        {
          when: String(icpc.year),
          datetime: String(icpc.year),
          title: 'ACM-ICPC Bangladesh NCPC',
          detail: `Rank ${icpc.rank} · Team ${icpc.team}`,
        },
      ]
    : [];

  const degree: LogRow = {
    when: EDUCATION.shortYears,
    datetime: '2016',
    title: `${EDUCATION.shortDegree}, ${EDUCATION.shortName}`,
    detail: `CGPA ${EDUCATION.cgpa} / ${EDUCATION.scale} · Merit position ${EDUCATION.merit}${ordinalSuffix(EDUCATION.merit)}`,
  };

  return [...roles, ...contest, degree];
}

@Component({
  selector: 'app-career-log',
  templateUrl: './career-log.html',
  styleUrl: './career-log.scss',
})
export class CareerLog {
  protected readonly handle = PROFILE.handle;
  protected readonly rows = buildRows();
  protected readonly verdicts = signal<Verdict[]>(this.rows.map(() => 'idle'));
  protected readonly accepted = computed(
    () => this.verdicts().filter((v) => v !== 'running').length,
  );

  constructor() {
    const timers: ReturnType<typeof setTimeout>[] = [];
    inject(DestroyRef).onDestroy(() => timers.forEach(clearTimeout));

    // Judge each entry oldest first, like a submission running through test cases.
    afterNextRender(() => {
      const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (alreadyPlayed || reduce) return;
      alreadyPlayed = true;

      const count = this.rows.length;
      this.verdicts.set(this.rows.map(() => 'running'));
      for (let step = 0; step < count; step++) {
        const index = count - 1 - step;
        timers.push(
          setTimeout(
            () => this.verdicts.update((all) => all.map((v, i) => (i === index ? 'done' : v))),
            450 + step * 280,
          ),
        );
      }
    });
  }
}
