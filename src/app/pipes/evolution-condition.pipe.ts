import { Pipe, PipeTransform } from '@angular/core';
import {EvolutionConditionData, EvolutionConditionType} from '../interfaces/evolution-conditions';
import {RACES} from '../interfaces/races';
import {SURFACE} from '../interfaces/surface';

@Pipe({
  name: 'evolutionCondition',
  standalone: true
})
export class EvolutionConditionPipe implements PipeTransform {
  private readonly STAT_NAMES: Record<number, string> = {
    1: 'Speed',
    2: 'Stamina',
    3: 'Power',
    4: 'Guts',
    5: 'Wit'
  };

  private readonly SKILL_TYPE_NAMES: Record<string, string> = {
    accel: 'Acceleration',
    green: 'Green'
  };

  private readonly APTITUDE_TYPE_NAMES: Record<string, Record<number, string>> = {
    strat: {
      1: 'Front Runner',
      2: 'Pace Chaser',
      3: 'Late Surger',
      4: 'End Closer'
    }
  };

  private readonly EVENT_NAMES: Record<number, string> = {
    501043525: '[The Academy Is Ours!]'
  };

  private readonly EVENT_OUTCOME_NAMES: Record<number, string> = {
    0: 'good outcome'
  };

  transform(condition: EvolutionConditionData): string {
    switch (condition[0]) {
      case EvolutionConditionType.win_all: {
        const raceIds = condition[1];
        const raceNames = raceIds.map(raceId => RACES.find(race => race.id === raceId)?.name_en ?? `Race ${raceId}`);
        return `Win all of these races: ${raceNames.join(', ')}`;
      }
      case EvolutionConditionType.e_skill: {
        const skillType = condition[1];
        const count = condition[2];
        const skillTypeName = this.SKILL_TYPE_NAMES[skillType] ?? skillType;
        return `Get at least ${count} ${skillTypeName} skills`;
      }
      case EvolutionConditionType.a_skill: {
        const aptitudeType = condition[1];
        const aptitudeId = condition[2];
        const count = condition[3];
        const aptitudeName = this.APTITUDE_TYPE_NAMES[aptitudeType]?.[aptitudeId] ?? `${aptitudeType}=${aptitudeId}`;
        return `Get at least ${count} skills for ${aptitudeName} aptitude`;
      }
      case EvolutionConditionType.fan:
        return `Have at least ${condition[1]} fans`;
      case EvolutionConditionType.stat: {
        const statId = condition[1];
        const statName = typeof statId === 'number' ? this.STAT_NAMES[statId] ?? `stat ${statId}` : `stat ${statId}`;
        return `Have at least ${condition[2]} ${statName}`;
      }
      case EvolutionConditionType.ev_cn_on: {
        console.warn('EvolutionConditionType.ev_cn_on:', condition);
        const eventId = condition[1];
        const outcomeId = condition[2];
        const eventName = this.EVENT_NAMES[eventId] ?? `Event ${eventId}`;
        const outcomeName = this.EVENT_OUTCOME_NAMES[outcomeId] ?? `outcome ${outcomeId}`;
        return `In the ${eventName} training event, get the ${outcomeName}`;
      }
      case EvolutionConditionType.dt_gn_race_w: {
        const surfaceId = condition[2];
        const numberOfWins = condition[4];
        const surfaceName = SURFACE[surfaceId] ?? `surface ${surfaceId}`;
        const winLabel = numberOfWins === 1 ? 'time' : 'times';
        return `Win any graded ${surfaceName} race ${numberOfWins} ${winLabel}`;
      }
      default:
        return `Unknown condition: ${condition[0]}`;
    }
  }
}
