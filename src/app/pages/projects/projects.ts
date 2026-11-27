import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EMPLOYMENT, PROJECTS } from '../../data/cv';

@Component({
  selector: 'app-projects',
  imports: [RouterLink],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects {
  protected readonly projects = PROJECTS;
  protected readonly company = EMPLOYMENT.shortName;
}
