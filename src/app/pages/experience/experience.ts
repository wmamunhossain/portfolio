import { Component } from '@angular/core';
import { DurationPipe, MonthPipe, RangePipe } from '../../core/date-pipes';
import { countWord } from '../../core/words';
import { EDUCATION, EMPLOYMENT, ordinalSuffix } from '../../data/cv';

@Component({
  selector: 'app-experience',
  imports: [DurationPipe, MonthPipe, RangePipe],
  templateUrl: './experience.html',
  styleUrl: './experience.scss',
})
export class Experience {
  protected readonly employment = EMPLOYMENT;
  protected readonly roleCount = countWord(EMPLOYMENT.roles.length);
  protected readonly first = EMPLOYMENT.roles[EMPLOYMENT.roles.length - 1];
  protected readonly current = EMPLOYMENT.roles[0];
  protected readonly education = EDUCATION;
  protected readonly meritSuffix = ordinalSuffix(EDUCATION.merit);
}
