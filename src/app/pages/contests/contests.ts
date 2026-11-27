import { Component } from '@angular/core';
import { ACTIVITIES, CONTESTS, EDUCATION, JUDGES, PROFILE, ordinalSuffix } from '../../data/cv';

@Component({
  selector: 'app-contests',
  templateUrl: './contests.html',
  styleUrl: './contests.scss',
})
export class Contests {
  protected readonly contests = CONTESTS.map((c) => ({ ...c, suffix: ordinalSuffix(c.rank) }));
  protected readonly judges = JUDGES;
  protected readonly activities = ACTIVITIES;
  protected readonly handle = PROFILE.handle;
  protected readonly school = EDUCATION.shortName;
  protected readonly years = [...new Set(CONTESTS.map((c) => c.year))].sort().join(' and ');
}
