import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatMonth } from '../../core/dates';
import { countWord } from '../../core/words';
import { CareerLog } from '../../shared/career-log/career-log';
import {
  CONTESTS,
  EMPLOYMENT,
  JUDGES,
  PROFILE,
  PROJECTS,
  SKILLS,
  ordinalSuffix,
} from '../../data/cv';

interface ExploreCard {
  path: string;
  label: string;
  title: string;
  text: string;
  cta: string;
}

const best = [...CONTESTS].sort((a, b) => a.rank - b.rank)[0];
const current = EMPLOYMENT.roles[0];
const expert = SKILLS.find((s) => s.level === 'Expert');
const advanced = SKILLS.find((s) => s.level === 'Advanced');
const codeforces = JUDGES.find((j) => j.site === 'Codeforces');

@Component({
  selector: 'app-home',
  imports: [RouterLink, CareerLog],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly profile = PROFILE;

  protected readonly cards: ExploreCard[] = [
    {
      path: '/experience',
      label: 'Experience',
      title: `${countWord(EMPLOYMENT.roles.length)} roles at ${EMPLOYMENT.shortName}`,
      text: `${current.title} since ${formatMonth(current.start)}, leading a team of five on ETL and an API gateway.`,
      cta: 'Read my experience',
    },
    {
      path: '/projects',
      label: 'Projects',
      title: PROJECTS.map((p) => p.name).join(' and '),
      text: 'What each product does, my role, the stack, and a product video.',
      cta: 'View projects',
    },
    {
      path: '/skills',
      label: 'Skills',
      title: `${expert?.items.join(' and ')} at expert level`,
      text: `Advanced in ${advanced?.items.join(', ')}.`,
      cta: 'See all skills',
    },
    {
      path: '/contests',
      label: 'Contests',
      title: `${best.rank}${ordinalSuffix(best.rank)} at ${best.name.replace(' Inter-University Programming Contest', ' IUPC')} ${best.year}`,
      text: `${countWord(CONTESTS.length)} national contest placings and a Codeforces max rating of ${codeforces?.value}.`,
      cta: 'See contest record',
    },
  ];
}
