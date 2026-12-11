import { Component, inject, computed, input, ChangeDetectionStrategy, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Skill, Rarity } from '../../../interfaces/skill';
import { MatDialog } from '@angular/material/dialog';
import { SkillDialogComponent } from '../skill-dialog/skill-dialog';
import { MatIconButton } from '@angular/material/button';
import { SkillsService } from '../../../services/skills.service';
import {rxResource} from '@angular/core/rxjs-interop';
import {forkJoin, of} from 'rxjs';
import {map} from 'rxjs/operators';
import {SkillMap} from '../../../interfaces/skill-map';
import {MatTooltip} from '@angular/material/tooltip';
import {IKImageDirective} from '@imagekit/angular';
import {EntityDisplay} from '../entity-display/entity-display';
import {EvolutionConditionData, EvolutionConditionType} from '../../../interfaces/evolution-conditions';
import {EvolutionItem} from '../../../interfaces/trainee';
import {EvolutionConditionPipe} from '../../../pipes/evolution-condition.pipe';
import {NgTemplateOutlet} from '@angular/common';

export enum SkillDisplayMode {
  Full = 'full',
  Text = 'text',
  Icon = 'icon'
}

@Component({
  selector: 'app-skill-display',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatIconButton, MatTooltip, IKImageDirective, EntityDisplay, EvolutionConditionPipe, NgTemplateOutlet],
  templateUrl: './skill-display.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./skill-display.css']
})
export class SkillDisplay {
  skill = input<Skill | undefined>(undefined);
  skillId = input<number | undefined>(undefined);
  mode = input(SkillDisplayMode.Full);
  evoData = input<EvolutionItem[] | undefined>();

  protected SkillDisplayMode = SkillDisplayMode;
  protected readonly EvolutionConditionType = EvolutionConditionType;
  readonly isEvolutionExpanded = signal(false);

  private skillResource = rxResource({
    params: () => ({
      skillId: this.skillId(),
      skill: this.skill()
    }),
    stream: ({params}) => {
      const skillId = params.skillId || params.skill?.id;
      if (!skillId) return of(undefined);
      const skill$ = params.skill ? of(params.skill) : this.skillsService.getSkillsByIds([skillId]).pipe(map(skills => skills[0]));
      return forkJoin([skill$, this.skillsService.getSkillMapById(skillId)]).pipe(map(([skill, skillMap]: [Skill, SkillMap | null]) => ({skill, skillMap})));
    }
  });

  private skillsService = inject(SkillsService);
  private dialog = inject(MatDialog);

  readonly isLoading = this.skillResource.isLoading;

  readonly skillSignal = computed(() => {
    return this.skillResource.value()?.skill;
  });

  readonly availableEvolutions = computed(() => {
    const skillId = this.skillSignal()?.id || this.skillId();
    if (!skillId) return [];

    return (this.evoData() ?? []).filter(evolution => evolution.old === skillId && evolution.servers.includes('en'));
  });

  protected conditionAlternatives(group: EvolutionConditionData | EvolutionConditionData[]): EvolutionConditionData[] {
    if (!group.length) return [];
    return Array.isArray(group[0]) ? group as EvolutionConditionData[] : [group as EvolutionConditionData];
  }

  readonly skillMapSignal = computed(() => {
    return this.skillResource.value()?.skillMap;
  });

  readonly rarityClass = computed(() => {
    const skill = this.skillSignal();
    if (!skill) return '';

    const rarity = skill.rarity;
    const notFullMode = this.mode() !== SkillDisplayMode.Full;
    const baseClass = notFullMode ? 'simple-skill-view' : 'skill-card';
    const raritySuffix = notFullMode ? '-simple' : '';

    if (rarity === Rarity.Normal) {
      return `${baseClass} rarity${raritySuffix}-normal`;
    } else if (rarity === Rarity.Rare) {
      return `${baseClass} rarity${raritySuffix}-rare`;
    } else if (rarity === Rarity.Unique) {
      return `${baseClass} rarity${raritySuffix}-unique`;
    } else if (rarity === Rarity.Upgraded_Unique || rarity === Rarity.ThreeStar_Unique) {
      return `${baseClass} rarity${raritySuffix}-upgraded-unique`;
    } else if (rarity === Rarity.Evolved) {
      return `${baseClass} rarity${raritySuffix}-evolved`;
    }

    return baseClass;
  });


  openSkillDialog(skill: Skill, skillMap: SkillMap | null | undefined): void {
    this.dialog.open(SkillDialogComponent, {
      data: {
        skill,
        skillMap
        // props: Object.keys(skill),
        // displayedProps: ['desc_en', 'endesc', 'rarity', 'activation', 'cost'],
        // excludedProps: ['jpdesc', 'desc_ko', 'name_ko', 'name_tw', 'desc_tw', 'jpname']
      }
    });
  }
}
