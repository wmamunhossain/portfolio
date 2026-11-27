import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPLOYMENT, PROJECTS, findProject } from '../../data/cv';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss',
})
export class ProjectDetail {
  /** Bound from the :slug route parameter. */
  readonly slug = input.required<string>();

  protected readonly company = EMPLOYMENT.shortName;
  protected readonly project = computed(() => findProject(this.slug()));
  protected readonly next = computed(() => {
    const index = PROJECTS.findIndex((p) => p.slug === this.slug());
    return index === -1 || PROJECTS.length < 2
      ? undefined
      : PROJECTS[(index + 1) % PROJECTS.length];
  });
}
