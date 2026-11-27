import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ALSO_USED, SKILLS } from '../../data/cv';

@Component({
  selector: 'app-skills',
  imports: [RouterLink],
  templateUrl: './skills.html',
  styleUrl: './skills.scss',
})
export class Skills {
  protected readonly tiers = SKILLS;
  protected readonly alsoUsed = ALSO_USED;
  protected readonly segments = [1, 2, 3];
}
