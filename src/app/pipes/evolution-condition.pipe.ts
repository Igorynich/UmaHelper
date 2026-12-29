import { Pipe, PipeTransform } from '@angular/core';
import {EvolutionConditionData, EvolutionConditionType} from '../interfaces/evolution-conditions';
import {RACES} from '../interfaces/races';
import {SURFACE} from '../interfaces/surface';
import {DISTANCE} from '../interfaces/distance';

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
    green: 'Green',
    reco: 'Recovery',
    speed: 'Speed',
  };

  private readonly APTITUDE_TYPE_NAMES: Record<string, Record<number, string>> = {
    strat: {
      1: 'Front Runner',
      2: 'Pace Chaser',
      3: 'Late Surger',
      4: 'End Closer'
    },
    dist: DISTANCE,
    trn: SURFACE
  };

  private readonly EVENT_NAMES: Record<number, string> = {
    501043525: '[The Academy Is Ours!]',
    501066524: '[Turbo Engines Know No Limits!]',
    501027801: '[White Day Tingles]',
    501031801: '[Thanks for Dinner]',
    501085524: '[Leave No Flaw Exposed]',
    501065528: '[Fruit Sandwich Party Day ★]',
    501099524: '[Tarumae\'s Tour Rehearsal]',
    501067800: '[Year-End Cleaning Detail]',
    501068800: '[Our Differences Bring Us Closer]',
    501083524: '[Charge! Battle of the Bargain Hunters]'
  };

  private readonly EVENT_OUTCOME_NAMES: Record<number, Record<number, string>> = {
    0: {
      // just choice #
    },
    2: {
      0: 'good outcome',
      1: 'good outcome after selecting choice #1',
      2: 'good outcome after selecting choice #2'
    },
    3: {
      0: 'best outcome'
    },
  };

  transform(condition: EvolutionConditionData): string {
    console.log('EvoCondition', condition);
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
        const choiceId = condition[2];
        const outcomeId = condition[3];
        const eventName = this.EVENT_NAMES[eventId] ?? `Event ${eventId}`;
        const outcomeString = outcomeId === 0 ? `select choice #${choiceId}` : `get the ${this.EVENT_OUTCOME_NAMES[outcomeId][choiceId] ?? choiceId}`;
        return `In the ${eventName} training event, ${outcomeString}`;
      }
      case EvolutionConditionType.dt_gn_race_w: {
        const conditionTypeId = condition[1];
        const conditionId = condition[2];
        const grade = condition[3];
        const numberOfWins = condition[4];
        let conditionName = '';
        switch (conditionTypeId) {
          case 'trn':
            conditionName = SURFACE[conditionId] ?? `surface ${conditionId}`;
            break;
          case 'dist':
            conditionName = DISTANCE[conditionId] ?? `distance ${conditionId}`;
            break;
          default:
            console.warn('Unknown EvolutionConditionType.dt_gn_race_w:', condition);
        }
        let gradeName = '';
        switch (grade) {
          case 'g':
            gradeName = 'graded';
            break;
          case 100:
            gradeName = 'G1';
            break;
        }
        const winLabel = numberOfWins === 1 ? 'time' : 'times';
        return `Win any ${gradeName} ${conditionName} race ${numberOfWins} ${winLabel}`;
      }
      case EvolutionConditionType.s_gn_race_w: {
        const strategyId: number = condition[1] as number;
        const grade = condition[2];
        const numberOfWins = condition[3];
        const strategyName = this.APTITUDE_TYPE_NAMES['strat'][strategyId] ?? `strategy ${strategyId}`;
        let gradeName = '';
        switch (grade) {
          case 'g':
            gradeName = 'graded';
            break;
          case 100:
            gradeName = 'G1';
            break;
        }
        const winLabel = numberOfWins === 1 ? 'time' : 'times';
        return `Win any ${gradeName} race as ${strategyName} ${numberOfWins} ${winLabel}`;
      }
      case EvolutionConditionType.gn_race_w: {
        const grade = condition[1];
        const numberOfWins = condition[2];
        let gradeName = '';
        switch (grade) {
          case 'g':
            gradeName = 'graded';
            break;
          case 100:
            gradeName = 'G1';
            break;
        }
        const winLabel = numberOfWins === 1 ? 'time' : 'times';
        return `Win any ${gradeName} race ${numberOfWins} ${winLabel}`;
      }
      case EvolutionConditionType.ev: {
        const eventId = condition[1];
        const eventName = this.EVENT_NAMES[eventId] ?? `event ${eventId}`;
        return `Trigger the ${eventName} training event`;
      }
      default:
        console.warn('Unknown evo condition:', condition);
        return `Unknown condition: ${condition[0]}`;
    }
  }
}
