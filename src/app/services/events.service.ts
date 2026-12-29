import {inject, Injectable} from '@angular/core';
import {doc, Firestore, getDoc} from '@angular/fire/firestore';
import {combineLatest, defaultIfEmpty, filter, forkJoin, from, map, Observable, of, switchMap} from 'rxjs';
import {
  DecodedEvent,
  DecodedEventsContainer,
  EventChoice, EventConditionData, EventConditionType,
  EventReward, EventRewardDataType,
  EventRewardType,
  UmaEvent
} from '../interfaces/event';
import {Skill} from '../interfaces/skill';
import {SkillsService} from './skills.service';
import {TraineeService} from './trainee.service';
import {catchError} from 'rxjs/operators';
import {Trainee} from '../interfaces/trainee';
import {RACES} from '../interfaces/races';
import {YEAR} from '../interfaces/year';
import {DISTANCE} from '../interfaces/distance';
import {TRACK} from '../interfaces/track';
import {STRATEGY} from '../interfaces/strategy';
import {STATUS_EFFECTS} from '../interfaces/status-effects';
import {SURFACE} from '../interfaces/surface';
import {MOOD} from '../interfaces/mood';

export const eventTypes: Record<string, { name: string }> = {
  random: {
    name: 'Random Events'
  },
  arrows: {
    name: 'Chain Events'
  },
  dates: {
    name: 'Dates'
  },
  special: {
    name: 'Special Events'
  },
  dates_random: {
    name: 'Dates'
  },
  // trainee events
  wchoice: {
    name: 'Event With Choices'
  },
  nochoice: {
    name: 'Events Without Choices'
  },
  version: {
    name: 'Costume Events'
  },
  outings: {
    name: 'Date Events'
  },
  secret: {
    name: 'Secret Events'
  },
  race: {
    name: 'Race Events'
  }
};

// Reward Types: simpleString(value), data(dataType, data, value?), supportString(value, supportType, prefix?, suffix?)
/*export enum EventRewardTypes {
  skill,
  bond,
  newLine,
  switchCondition
}*/

// DecodedEventsContainer -> {name: string, events:[]}[]
export const evntTypeConvertFn = (container: DecodedEventsContainer | null) => Object.keys(container || {}).map(key => {
  const evName = eventTypes[key]?.name;
  if (!evName) {
    console.log('Unknown Event Group', key);
  }
  return {
    name: evName || 'Unknown Events',
    events: container?.[key] || []
  };
}).sort((a, b) => a.name.localeCompare(b.name));

@Injectable({
  providedIn: 'root'
})
export class EventsService {
  private firestore = inject(Firestore);
  private skillsService = inject(SkillsService);
  private traineeService = inject(TraineeService);

  getAndDecodeEvents(cardId: string): Observable<DecodedEventsContainer | null> {
    return this.getEventsByCardId(cardId).pipe(
      switchMap(rawEvents => {
        console.log('rawEvents', rawEvents);
        if (!rawEvents) return of(null);

        const eventData = rawEvents.en || rawEvents;
        const allEvents: UmaEvent[] = [...Object.values(eventData)?.flat() || []] as UmaEvent[];
        // const allEvents: UmaEvent[] = [...(eventData.random || []), ...(eventData.arrows || [])];

        const allEventRewards = allEvents.flatMap(event => event.c.flatMap(choice => choice.r));

        // let skillReqs$, traineeReqs$;

        const skillIds = allEventRewards.filter(reward => (reward.t === 'sk' || reward.t === 'sg' || reward.t === 'ps_h' || reward.t === 'ps_nh') && reward.d)
          .map(reward => reward.d!);
        const uniqueSkillIds = [...new Set(skillIds)];
        let skillReqs$ = this.skillsService.getSkillsByIds(uniqueSkillIds);
        if (uniqueSkillIds.length === 0) {
          skillReqs$ = of([]);
          // return of(this.decodeEvents(rawEvents, new Map()));
        }

        // bond id vs trainee id: MR CB - 1057 vs 105701(base variant), 105702(new year variant)
        const bondTraineeIds = allEventRewards.filter(reward => reward.t === 'bo' && reward.d)
          .map(reward => reward.d!);
        const uniqueBondIds = [...new Set(bondTraineeIds)];
        let traineeReqs$ = forkJoin(uniqueBondIds.map(bondId =>
          this.traineeService.getTraineeById(`${bondId}01`).pipe(
            filter(trainee => !!trainee)
          )
        )).pipe(
          defaultIfEmpty([])
        );
        if (uniqueBondIds.length === 0) {
          traineeReqs$ = of([]);
        }
        console.log('traineeReqs$', traineeReqs$);
        return forkJoin([skillReqs$, traineeReqs$]).pipe(        // TODO: think about moving fetching to events display component
          map(([skills, trainees]) => {
            const skillMap = new Map(skills.map(s => [s.id, s]));
            const traineesMap = new Map(trainees.map(t => [t.itemData.char_id, t]));
            const data = {skills: skillMap, trainees: traineesMap};
            console.log('data', data);
            return this.decodeEvents(rawEvents, data);
          })
        );
      })
    );
  }

  private getEventsByCardId(cardId: string): Observable<any | null> {
    const eventDocRef = doc(this.firestore, `events/${cardId}`);
    return from(getDoc(eventDocRef)).pipe(
      map(docSnap => {
        if (docSnap.exists()) {
          return docSnap.data();
        } else {
          return null;
        }
      })
    );
  }

  decodeEvents(events: any, data?: {
    skills: Map<number, Skill>,
    trainees: Map<number, Trainee>
  }): DecodedEventsContainer {
    const rewardMap: { [key: string]: string } = {
      sp: 'Speed',
      st: 'Stamina',
      gu: 'Guts',
      in: 'Wit',
      po: 'Power',
      en: 'Energy',
      pt: 'Skill Points',
      // bo: 'Bond',
      sk: 'Skill Hint',
      di: '--- OR ---',
      ee: 'Event Ended',
      mo: 'Mood',
      me: 'Maximum Energy',
      brf: 'Branching Result Future',
      // brp: 'Branching Result Past',
      ds: 'Can Start Dating',
      ha: 'Heal all negative status effects',
      he: 'Heal a negative status effect',
      hp: 'Heal Negative Skill',    // ?
      se: 'Get Status Effect',     // 'Get Charming ○ status',
      sg: 'Skill Gain',
      sr: 'Skill Random',    // TODO: make custom template
      '5s': 'All Stats',
      rs: 'Random Stat(s)',
      fe: 'Full Energy Recovery',
      no: 'Nothing Happens',
      ct: 'Chance of Practice Perfect ○ status',      // ??? 'condition trigger' mb
      nl: 'New Line',
      sc: 'Switch Condition',
      rc: 'Race Change',
      s_nore: 'Randomly Either',
      highest_facility: 'Highest Facility',
      fa: 'Fans',
      fd: 'Random Training Facilities Disabled',
      // rr: 'Race Rewards',      // ?
      expensive_races: 'Racing consumes more energy',
      result_good: 'Good Result',
      result_bad: 'Bad Result',
      ps_h: 'PS healed',
      ps_nh: 'PS not healed',
      brian_tryhard: 'Increased difficulty and rewards of future training goals',
      unspecified_stats: '2 Stats',      // smart falcon
      track_hint: 'Relevant Track Skill Hint',
      se_h: 'Status Effect Healed',
      se_nh: 'Status Effect Not Healed',
      rl: 'Racing Locked',
      ra: 'Race Abandoned',
      motivation_good: 'Mood Good or better',     // Agnes Tachyon
      motivation_not_good: 'Mood Normal or worse',    // Agnes Tachyon
      pl: 'Placement',
      se_has: 'Has Certain Status Effect',   // Heirs to the Throne
      mt: 'Performance tokens you have the least'
    };

    const conditionsMap: { [key: string]: string } = {
      [EventConditionType.autumn_triple_crown_senior]: 'Win the senior Autumn Triple Crown (Tenno Sho (Autumn) (Senior), Japan Cup (Senior), Arima Kinen (Senior))',
      [EventConditionType.autumn_triple_crown_same_year]: 'Win the Autumn Triple Crown (Tenno Sho (Autumn) (Senior), Japan Cup (Senior), Arima Kinen (Senior)) in the SAME year',
      [EventConditionType.spring_triple_crown]: 'Win the Spring Triple Crown (Osaka Hai, Tenno Sho (Spring), Takarazuka Kinen (Senior))',
      [EventConditionType.win]: 'Win',
      [EventConditionType.do_not_win]: 'Do Not Win',
      [EventConditionType.lose]: 'Lose',
      [EventConditionType.do_not_race]: 'Do Not Race',
      [EventConditionType.obj]: '(Objective Related, Event will Vary Based On Your Result)',
      [EventConditionType.triple_tiara]: 'Win the Triple Tiara (Oka Sho, Japanese Oaks, Shuka Sho)',
      [EventConditionType.triple_crown]: 'Win the Triple Crown (Satsuki Sho, Tokyo Yushun (Japanese Derby), Kikuka Sho)',
      [EventConditionType.lose_to_rival]: 'Lose to Rival',
      [EventConditionType.participate]: 'Participate',
      [EventConditionType.date]: 'Triggers',
      [EventConditionType.brian_five]: 'Or win at least 5 G1 races before Senior year',
      [EventConditionType.win_connect_live]: 'Finish your Fan Promise from the previous event',
    };

    const switchConditionMap: { [key: string]: (rewardData: any[]) => string } = {
      // 'G(n) Races Win streak with specific strategy',
      s_gn_race_wn_c: (rewardData: any[]) => {
        const raceType: number = rewardData[1];
        const winPercentage: number = rewardData[2];      // questionable - might be something else
        const racesAmount: number = rewardData[3];
        // Get a Win Streak of 7+ G1 races as Front Runner
        return `Get a Win Streak of ${racesAmount}+ G${raceType} Races as Front Runner`;
      },
      s_gn_race_w: (rewardData: any[]) => {
        const strategyName = STRATEGY[rewardData[1]];
        const winPercentage: number = rewardData[2];      // questionable - might be something else
        const racesToWin = typeof rewardData[3] === 'string' ? rewardData[3] : Number(rewardData[3]) * Number(winPercentage) / 100;
        // Get a Win Streak of 7+ G1 races as Front Runner
        return `Win ${racesToWin} G1 races as ${strategyName}`;
      },
      gn_race_w: (rewardData: any[]) => {
      const raceGrade = rewardData[1];   // 100 for G1?
      const racesToWin = rewardData[2];
      return `Win ${racesToWin} G1 races`;
    },
      race_w2: (rewardData: any[]) => {
        const raceId: number = rewardData[1];
        const raceName: string = RACES.find(race => Number(race.id) === Number(raceId))?.name_en || 'Unknown Race';
        return `Win the ${raceName} twice`;
      },
      lose: (rewardData: any[]) => {
        const raceId: number = rewardData[1];
        const raceName: string = RACES.find(race => Number(race.id) === Number(raceId))?.name_en || 'Unknown Race';
        return `Loose ${raceName}`;
      },
      use_strategy: (rewardData: any[]) => {
        const strategyId: number = rewardData[1];
        const strategyName: string = STRATEGY[strategyId];
        return `Use the ${strategyName} strategy`;
      },
      rival_strengthened: (rewardData: any[]) => {
        const rivalId: number = Number(rewardData[1]);
        const traineesMap: { [key: number]: string } = {
          1093: 'K.S.Miracle'
        };
        const rivalName: string = traineesMap[rivalId];
        return `${rivalName} is strengthened`;
      },
      win_by_lengths: (rewardData: any[]) => {
        const amount: number = rewardData[1];
        return `Win by at least ${amount} lengths`;
      },
    };

    const eventConditionsMapFn = (c: string): EventConditionData => {
      let decoded: string | string[] = c;
      try {
        decoded = JSON.parse(c) as string[];
      } catch (error) {
        // If it's a regular string, return it as is
        decoded = c;
      }
      const conditionEncryptedName = (Array.isArray(decoded) ? decoded[0] : decoded) as EventConditionType;
      const conditionName = conditionsMap[conditionEncryptedName];
      let resultString = conditionName || c;
      console.log('decoded', decoded);
      switch (conditionEncryptedName) {
        case EventConditionType.win:
        case EventConditionType.do_not_win:
        case EventConditionType.lose:
        case EventConditionType.win_on_streak:
        case EventConditionType.obj_win: {
          const [raceId, yearId] = decoded[1].toString().indexOf('|') > -1 ? decoded[1].split('|') : [decoded[1], ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId)}
        }
        case EventConditionType.race_w2: {
          const [conditionType, raceId] = decoded;
          return {conditionType: conditionEncryptedName, raceId: Number(raceId)}
        }
        case EventConditionType.do_not_race:
        case EventConditionType.date: {
          const [conditionType, year, month, half] = decoded;
          const yearName = YEAR[Number(year)];
          const monthName = new Date(2000, Number(month) - 1, 1).toLocaleString('en', { month: 'long' });
          const halfName = Number(half) === 1 ? 'Early' : 'Late';
          resultString = `${conditionName} in ${halfName} ${monthName}(${yearName} Year)`;
          break;
        }
        case EventConditionType.between_dates: {
          const [conditionType, date1, date2, eventCondition] = decoded;      // [2,6,1], [\"s_gn_race_w\",1,100,\"0+\"]

          const date1Arr = JSON.parse(date1);
          const yearName1 = YEAR[Number(date1Arr[0])];
          const monthName1 = new Date(2000, Number(date1Arr[1]) - 1, 1).toLocaleString('en', { month: 'long' });
          const halfName1 = Number(date1Arr[2]) === 1 ? 'Early' : 'Late';
          const date1Str = `${halfName1} ${monthName1}(${yearName1} Year)`;

          const date2Arr = JSON.parse(date2);
          const yearName2 = YEAR[Number(date2Arr[0])];
          const monthName2 = new Date(2000, Number(date2Arr[1]) - 1, 1).toLocaleString('en', { month: 'long' });
          const halfName2 = Number(date2Arr[2]) === 1 ? 'Early' : 'Late';
          const date2Str = `${halfName2} ${monthName2}(${yearName2} Year)`;

          const evCond = JSON.parse(eventCondition);
          const evCondStr = switchConditionMap[evCond[0]](evCond);
          resultString = `${evCondStr} between ${date1Str} and ${date2Str}`;
          break;
        }
        case EventConditionType.lose_to_rival:
        case EventConditionType.beat_rival:
        case EventConditionType.rival_wins:
        case EventConditionType.rival_draw: {
          const [conditionType, raceIdAndYearId, rivalTraineeShortId] = decoded;
          const [raceId, yearId] = raceIdAndYearId.toString().indexOf('|') > -1 ? raceIdAndYearId.split('|') : [raceIdAndYearId, ''];
          const race = RACES.find(r => r.id === Number(raceId));
          // const raceName = race?.name_en || `Race ${raceId}`;
          console.log('Data', data);
          return {
            conditionType: conditionEncryptedName,
            raceId: Number(raceId),
            yearId: Number(yearId),
            rivalId: Number(`${rivalTraineeShortId}01`)
          }
        }
        case EventConditionType.win_g1_year: {
          const [conditionType, yearId, racesAmount] = decoded;
          const yearName = YEAR[Number(yearId)];
          return `Win ${racesAmount}+ G1 Races in ${yearName} Year`;
        }
        case EventConditionType.participate:
        case EventConditionType.do_not_participate: {
          const [conditionType, eventOrRaceIdAndYearId] = decoded;
          const eventsMap: Record<string, string> = {
            debut: 'Make Debut',
          };
          if (eventsMap[eventOrRaceIdAndYearId]) {
            return `Participate in ${eventsMap[eventOrRaceIdAndYearId]}`;
          }
          const [raceId, yearId] = eventOrRaceIdAndYearId.toString().indexOf('|') > -1 ? eventOrRaceIdAndYearId.split('|') : [eventOrRaceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId)};
        }
        case EventConditionType.obj_participate: {
          const [conditionType, eventOrRaceIdAndYearId] = decoded;
          const eventsMap: Record<string, string> = {
            debut: 'Make Debut',
          };
          if (eventsMap[eventOrRaceIdAndYearId]) {
            return `Participate in ${eventsMap[eventOrRaceIdAndYearId]} objective race`;
          }
          const [raceId, yearId] = eventOrRaceIdAndYearId.toString().indexOf('|') > -1 ? eventOrRaceIdAndYearId.split('|') : [eventOrRaceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId)};
        }
        case EventConditionType.obj_race_place:
        case EventConditionType.race_place:{
          const [conditionType, eventOrRaceIdAndYearId, placementStr] = decoded;
          const placement = JSON.parse(placementStr);
          const [raceId, yearId] = eventOrRaceIdAndYearId.toString().indexOf('|') > -1 ? eventOrRaceIdAndYearId.split('|') : [eventOrRaceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId), placement};
        }
        case EventConditionType.win_as_strat:
        case EventConditionType.win_as_not_strat: {
          const [conditionType, raceIdAndYearId, strategyId] = decoded;
          const [raceId, yearId] = raceIdAndYearId.toString().indexOf('|') > -1 ? raceIdAndYearId.split('|') : [raceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId), strategyId: Number(strategyId)}
        }
        case EventConditionType.pick_and_win:
        case EventConditionType.dont_pick_and_win: {
          const [conditionType, raceIdAndYearId] = decoded;
          const [raceId, yearId] = raceIdAndYearId.toString().indexOf('|') > -1 ? raceIdAndYearId.split('|') : [raceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId)}
        }
        case EventConditionType.third_any_non_objective: {
          return 'Finish 3rd in Any Non-Objective Race';
        }
        case EventConditionType.win_or: {
          const [conditionType, race1IdAndYear1Id, race2IdAndYear2Id] = decoded;
          const [race1Id, year1Id] = race1IdAndYear1Id.toString().indexOf('|') > -1 ? race1IdAndYear1Id.split('|') : [race1IdAndYear1Id, ''];
          const [race2Id, year2Id] = race2IdAndYear2Id.toString().indexOf('|') > -1 ? race2IdAndYear2Id.split('|') : [race2IdAndYear2Id, ''];
          return {conditionType: conditionEncryptedName, race1Id: Number(race1Id), year1Id: Number(year1Id), race2Id: Number(race2Id), year2Id: Number(year2Id)}
        }
        case EventConditionType.rn_race_w: {
          const [conditionType, opponentsString, amountOfRaces] = decoded;
          const opponentIds: number[] = JSON.parse(opponentsString);
          return {conditionType: conditionEncryptedName, opponentIds: opponentIds.map(id => `${id.toString()}01`), amountOfRaces: Number(amountOfRaces)}
        }
        case EventConditionType['3_crown_route']: {
          return 'Select the Triple Crown route';
        }
        case EventConditionType.win_g1_cnt_class_distance: {
          const [conditionType, amountOfRaces, yearId, distanceIdsString] = decoded;
          console.log('distanceIdsString', distanceIdsString);
          const distanceIds: number[] = JSON.parse(distanceIdsString);
          console.log('Distance IDs', distanceIds);
          return {conditionType: conditionEncryptedName, amountOfRaces: Number(amountOfRaces), yearId: Number(yearId), distanceIds: distanceIds};
        }
        case EventConditionType.dist_wins_branch: {
          const [conditionType, distanceId] = decoded;
          return `Reward depends on amount of ${DISTANCE[Number(distanceId)]} wins`;
        }
        case EventConditionType.racetrack_wins_branch: {
          const [conditionType, trackId] = decoded;
          return `Reward depends on amount of wins at the ${TRACK[Number(trackId)]} track`;
        }
        case EventConditionType.win_g1_track: {
          const [conditionType, trackId, amountOfRaces] = decoded;
          return `Win ${amountOfRaces || 1} G1 race(s) at the ${TRACK[Number(trackId)]} track`;
        }
        case EventConditionType.win_g1_strat: {
          const [conditionType, strategyId, amountOfRaces] = decoded;
          return `Win ${amountOfRaces || 1} race(s) as ${STRATEGY[Number(strategyId)]}`;
        }
        case EventConditionType.win_g1: {
          const [conditionType, amountOfRaces] = decoded;
          let amount: number | number[];
          try {
            amount = JSON.parse(amountOfRaces) as number[];
          } catch (error) {
            // If it's a regular string, return it as is
            amount = Number(amountOfRaces);
          }
          const amountString = Array.isArray(amount) ? `${amount[0]} - ${amount[1]}` : amount.toString();
          return `Win ${amountString} G1 races`;
        }
        case EventConditionType.rt_race_w: {
          const [conditionType, trackId, amountOfRaces] = decoded;
          return `Win ${amountOfRaces} race at the ${TRACK[Number(trackId)]} track`;
        }
        case EventConditionType.race_pn: {
          const [conditionType, raceIdAndYearId, position] = decoded;
          const [raceId, yearId] = raceIdAndYearId.toString().indexOf('|') > -1 ? raceIdAndYearId.split('|') : [raceIdAndYearId, ''];
          return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId), position: Number(position)};
        }
        case EventConditionType.or: {
          const [conditionType, evCond1, evCond2] = decoded;
          console.warn('evCond1', evCond1);   // ["do_not_participate","102301|2"]
          console.warn('evCond2', evCond2);   // ["lose_to_rival","102301|2",1006]
          const evCond1Decoded = eventConditionsMapFn(evCond1);
          const evCond2Decoded = eventConditionsMapFn(evCond2);
          console.warn('evCond1Decoded', evCond1Decoded);
          console.warn('evCond2Decoded', evCond2Decoded);
          return {
            conditionType: conditionEncryptedName,
            eventConditions: [evCond1Decoded, evCond2Decoded]
          };
          // const [raceId, yearId] = raceIdAndYearId.toString().indexOf('|') > -1 ? raceIdAndYearId.split('|') : [raceIdAndYearId, ''];
          // return {conditionType: conditionEncryptedName, raceId: Number(raceId), yearId: Number(yearId), position: Number(position)}
          return 'OR LUL';
        }
        case EventConditionType.ev: {
          const [conditionType, eventId] = decoded;
          const eventsMap: {[key: number]: string} = {
            501023520: '[Battle With a Raging Dragon]',
            501043524: '[Let\'s Take over the Academy!]',
          };
          return `Trigger the ${eventsMap[Number(eventId)]} training event`;
        }
        case EventConditionType.fan: {
          const [conditionType, fanAmount] = decoded;
          return `Have at least ${fanAmount} fans`;
        }
        case EventConditionType.fans_before_finals: {
          const [conditionType, fanAmount] = decoded;
          return `Have at least ${fanAmount} fans before the finals`;
        }
        case EventConditionType.y_dt_gn_race_no_w: {
          console.warn('CHECK criteria event', decoded);
          const [conditionType, yearId, criteriaName, criteriaValue, criteriaBranch, numberOfRaces] = decoded;
          const criterias: {[key: string]:  Record<number, string>} = {
            dist: DISTANCE,
            track: TRACK,
            str: STRATEGY
          };
          return `Win ${numberOfRaces} non-objective ${criteriaBranch.toLocaleUpperCase()} ${criterias[criteriaName][Number(criteriaValue)]} race(s) in ${YEAR[Number(yearId)]} year`;
        }
        case EventConditionType.dt_gn_race_w: {
          const [conditionType, a, surfaceId, percentage, numberOfRaces] = decoded;   // a - unknown, surfaceId - possible, percentage - mb
          const surfaceName = SURFACE[Number(surfaceId)];
          const racesToWin = Number(numberOfRaces) * Number(percentage) / 100;
          return `Win ${racesToWin} G1 ${surfaceName} races`;
        }
        case EventConditionType.s_gn_race_w: {    // as of now not used anywhere - made for between_dates - duplicated in switchConditionMap
          const [conditionType, strategyId, percentage, numberOfRaces] = decoded;   // percentage - mb
          const strategyName = STRATEGY[Number(strategyId)];
          const racesToWin = typeof numberOfRaces === 'string' ? numberOfRaces : Number(numberOfRaces) * Number(percentage) / 100;
          return `Win ${racesToWin} G1 races as ${strategyName}`;
        }
        case EventConditionType.gn_race_w: {
          const [conditionType, percentage, numberOfRaces] = decoded;   // percentage - mb
          const racesToWin = Number(numberOfRaces) * Number(percentage) / 100;
          return `Win ${racesToWin} G1 races`;
        }
        case EventConditionType.gn_race_no_w: {
          const [conditionType, graded, numberOfRaces] = decoded;
          return `Win ${numberOfRaces} non-objective graded race(s)`;
        }
        case EventConditionType.ev_cn_on: {
          const [conditionType, eventId, choice] = decoded;
          const eventsMap: {[key: number]: string} = {
            501057524: '[A Little Love Story]'
          };
          const eventName = eventsMap[Number(eventId)] || 'Unknown Event';
          return `In the ${eventName} training event, select choice #${choice}`;
        }
        case EventConditionType.clear_objective: {
          const [conditionType, objNumber] = decoded;
          return `Clear objective #${objNumber}`;
        }
        case EventConditionType.win_streak_graded: {
          const [conditionType, numberOfRaces] = decoded;
          return `Get a win streak of ${numberOfRaces} G races(G1, G2 or G3)`;
        }
        case EventConditionType.ct: {
          const [conditionType, conditionString] = decoded;
          return `${conditionString}`;
        }
        case EventConditionType.win_g1_length: {
          const [conditionType, raceType, amountOfRaces] = decoded;
          const raceTypeMap: {[key: number]: string} = {
            4: 'Dirt',
          };
          const raceTypeString = raceTypeMap[Number(raceType)];
          if (!raceTypeString) {
            console.warn(`Unknown Race Type`, raceType);
            return `Win ${amountOfRaces} races`;
          }
          return `Win ${amountOfRaces} ${raceTypeString} races`;
        }
        case EventConditionType.win_n_of: {
          const [conditionType, amountOfRaces, racesArr] = decoded;
          console.log('racesArr', racesArr);
          const racesIdsWithYearId: (number | string)[] = JSON.parse(racesArr);
          console.log('racesIdsWithYearId', racesIdsWithYearId);
          const parsedRaces = racesIdsWithYearId.map(racesIdsWithYearId => {
            const [raceId, yearId] = racesIdsWithYearId.toString().indexOf('|') > -1 ? racesIdsWithYearId.toString().split('|') : [racesIdsWithYearId, ''];
            return {
              raceId: Number(raceId),
              yearId: yearId ? Number(yearId) : undefined
            };
          });
          return {conditionType: EventConditionType.win_n_of, amountOfRaces: Number(amountOfRaces), races: parsedRaces};
        }
        case EventConditionType.win_all: {
          const [conditionType, racesArr] = decoded;
          console.log('racesArr', racesArr);
          const racesIdsWithYearId: (number | string)[] = JSON.parse(racesArr);
          console.log('racesIdsWithYearId', racesIdsWithYearId);
          const parsedRaces = racesIdsWithYearId.map(racesIdsWithYearId => {
            const [raceId, yearId] = racesIdsWithYearId.toString().indexOf('|') > -1 ? racesIdsWithYearId.toString().split('|') : [racesIdsWithYearId, ''];
            return {
              raceId: Number(raceId),
              yearId: yearId ? Number(yearId) : undefined
            };
          });
          return {conditionType: EventConditionType.win_all, races: parsedRaces};
        }
      }
      return resultString;   // placeholder
    };

    const eventData = events.en || events;
    const conditionsSet = new Set();
    const mapEvent = (event: UmaEvent): DecodedEvent => {
      return {
        name: event.n,
        alt_placement: event.alt_placement?.map(altPlacement => {
          const [placement1, placement2] = altPlacement.placement;
          const altPlacementString = !placement2 ? `${placement1} place and below` : `${placement1} - ${placement2} place`;
          return {data: mapEvent(altPlacement.data), placementString: altPlacementString}}),
        conditions: event.conditions?.map(eventConditionsMapFn),
        choices: event.c.map((choice: EventChoice) => ({
          text: choice.o,
          rewards: choice.r.map((reward: EventReward) => {
            switch (reward.t) {
              case 'sk':
                // console.log(`Unknown Skill Reward`, reward, event.n);
                if (reward.d) {
                  const skill = data?.skills?.get(Number(reward.d));      // TODO: probly return id only
                  if (skill) {
                    return {
                      type: EventRewardType.data,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      value: ` Hint ${reward.v}`
                    };
                  }
                }
                console.log('DATA SKILLS', data?.skills);
                console.warn('Unknown Skill Hint Reward', reward, event.n);
               /* return {
                  type: EventRewardType.unknown,
                  dataType: EventRewardDataType.unknown,
                  data: { event, reward }
                };*/
                return null;
              case 'sg': {
                if (reward.d) {
                  const skill = data?.skills?.get(reward.d);
                  if (skill) {
                    return {
                      type: EventRewardType.data,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      prefix: 'Gain'
                    };
                  }
                }
                console.warn(`Unknown Skill Gain Reward`, reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: 'Unknown Skill Gain Reward'
                };
              }
              case 'sre': {
                if (reward.d) {
                  const skill = data?.skills?.get(reward.d);
                  if (skill) {
                    return {
                      type: EventRewardType.data,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      prefix: 'Remove'
                    };
                  }
                }
                console.warn(`Unknown Skill Remove Reward`, reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: 'Unknown Skill Gain Reward'
                };
              }
              case 'ps_h': {
                if (reward.d) {
                  const skill = data?.skills?.get(reward.d);
                  if (skill) {
                    return {
                      type: EventRewardType.supportStringWithData,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      prefix: '※',
                      suffix: 'Healed'
                    };
                  }
                }
                console.warn(`Unknown ps_h Reward`, reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: 'Unknown ps_h Reward'
                };
              }
              case 'ps_nh': {
                if (reward.d) {
                  const skill = data?.skills?.get(reward.d);
                  if (skill) {
                    return {
                      type: EventRewardType.supportStringWithData,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      prefix: '※',
                      suffix: 'Not Healed'
                    };
                  }
                }
                console.warn(`Unknown ps_nh Reward`, reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: 'Unknown ps_nh Reward'
                };
              }
              case 'bo':
                if (reward.d) {
                  const notableCharacters: {[key: number]: Trainee} = {
                    9001: {itemData: {name_en: 'Tazuna Hayakawa'}} as Trainee,
                    9002: {itemData: {name_en: 'Director Akikawa'}} as Trainee
                  };
                  const bondTrainee = data?.trainees?.get(reward.d) || notableCharacters[reward.d];
                  if (bondTrainee) {
                    return {
                      type: EventRewardType.data,
                      dataType: EventRewardDataType.bond,
                      data: bondTrainee,
                      value: ` Bond ${reward.v}`
                    }
                  }
                }
                // console.warn('Unresolved Bond Reward', reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: `Bond ${reward.v}`   // (ID: ${reward.d})
                };
              case 'bo_ch':
                return {
                  type: EventRewardType.data,
                  dataType: EventRewardDataType.bond,
                  data: {itemData: {name_en: 'Director Akikawa'}} as Trainee,
                  value: ` Bond ${reward.v}`
                }
              case 'nl':
                return {
                  type: EventRewardType.supportString
                };
              case 'mood_max': {
                const moodId = reward.d;
                const moodStr = moodId ? MOOD[moodId] : 'Unknown Mood';
                return {
                  type: EventRewardType.supportString,
                  value: `Mood is ${moodStr} or lower`,
                  prefix: '※'
                }
              }

              case 'mood_exact': {
                const moodId = reward.d;
                const moodStr = moodId ? MOOD[moodId] : 'Unknown Mood';
                return {
                  type: EventRewardType.supportString,
                  value: `Mood is ${moodStr}`,
                  prefix: '※'
                }
              }
              case 'mood_or': {
                const moodIds = reward.d as any as number[];
                const resMood = moodIds.reduce((prev, cur, curIndex) => {
                  const moodString = MOOD[cur];
                  return `${prev}${curIndex > 0 ? ' or ' : ' '}${moodString}`;
                }, '');
                return {
                  type: EventRewardType.supportString,
                  value: `Mood is ${resMood}`,
                  prefix: '※'
                }
              }

              case 'sc':
                if (Array.isArray(reward.d) && reward.d.length) {
                  const conditionType: string = reward.d[0];
                  const rewardString: string = switchConditionMap[conditionType]?.(reward.d);
                  if (rewardString) {
                    return {
                      type: EventRewardType.supportString,
                      value: rewardString,
                      prefix: 'Condition:'
                    }
                  }
                }
                console.warn('Unresolved Switch Condition Reward', reward, event.n);
                return {
                  type: EventRewardType.unknown,
                  dataType: EventRewardDataType.unknown,
                  data: {
                    event,
                    reward
                  }
                };
                /*return {
                  type: EventRewardType.simpleString,
                  value: `Unknown Switch Condition`
                };*/
              case 'rs': {
                const type = rewardMap[reward.t];
                const amount: number = reward.d!;
                const bonus: string = reward.v!;
                return {
                  type: EventRewardType.simpleString,
                  value: `${amount} ${type} ${bonus}`
                };
              }
              case 'se': {
                const effectId: number = reward.d!;
                const statusEffect = STATUS_EFFECTS[effectId];
                if (!statusEffect) {
                  console.warn(`Unknown status effect ID: ${effectId} in ${event.n}`);
                }
                const isRandom: boolean = !!reward.r;
                return {
                  type: EventRewardType.data,
                  dataType: EventRewardDataType.statusEffect,
                  data: Number(effectId),
                  prefix: `${isRandom ? '(random) ' : ''}`+'Get'
                };
              }
              case 'se_h': {
                // console.warn('CHECK Healed Status Effect Reward', reward, event.n);
                const effectId: number = reward.d!;
                const statusEffect = STATUS_EFFECTS[effectId];
                if (!statusEffect) {
                  console.warn(`Unknown status effect ID: ${effectId} in ${event.n}`);
                }
                return {
                  type: EventRewardType.supportStringWithData,
                  dataType: EventRewardDataType.statusEffect,
                  data: Number(effectId),
                  prefix: '※',
                  value: `was Healed`
                };
              }
              case 'se_nh': {
                // console.warn('CHECK Healed Status Effect Reward', reward, event.n);
                const effectId: number = reward.d!;
                const statusEffect = STATUS_EFFECTS[effectId];
                if (!statusEffect) {
                  console.warn(`Unknown status effect ID: ${effectId} in ${event.n}`);
                }
                return {
                  type: EventRewardType.supportStringWithData,
                  dataType: EventRewardDataType.statusEffect,
                  data: Number(effectId),
                  prefix: '※',
                  value: `was Not Healed`
                };
              }
              case 'he': {
                // console.warn('CHECK Healed Status Effect Reward', reward, event.n);
                const effectId = reward.d;
                if (!effectId) {
                  return {
                    type: EventRewardType.simpleString,
                    value: 'Heal negative status effect'
                  };
                }
                const statusEffect = STATUS_EFFECTS[effectId];
                if (!statusEffect) {
                  console.warn(`Unknown status effect ID: ${effectId} in ${event.n}`);
                }
                const isRandom: boolean = !!reward.r;
                return {
                  type: EventRewardType.data,
                  dataType: EventRewardDataType.statusEffect,
                  data: Number(effectId),
                  prefix: `${isRandom ? '(random) ' : ''}`+'Heal'
                };
              }
              case 'se_has': {
                console.warn('CHECK HAS Status Effect Reward', reward, event.n);
                const effectId = reward.d!;
                const statusEffect = STATUS_EFFECTS[effectId];
                if (!statusEffect) {
                  console.warn(`Unknown status effect ID: ${effectId} in ${event.n}`);
                }
                return {
                  type: EventRewardType.supportStringWithData,
                  dataType: EventRewardDataType.statusEffect,
                  data: Number(effectId),
                  prefix: '※ Has '
                };
              }
              case 'rc': {
                const raceId: number | undefined = reward.d;
                if (!raceId) {
                  console.warn(`Unknown Race Change Reward`, reward, event.n);
                }
                const raceName: string = RACES.find(r => r.id === raceId)?.name_en || 'Unknown Race';
                return {
                  type: EventRewardType.simpleString,
                  value: `Objective Race Changed to ${raceName}`
                };
              }
              case 'fd': {
                const amount = reward.d!;
                return {
                  type: EventRewardType.simpleString,
                  value: `${amount} Random Training Facilities Disabled for One Turn`
                };
              }
              case 'di': {
                const chances = reward.d;
                const chancesText = `${chances ? `(${chances}%)` : ''}`;
                const text = rewardMap[reward.t];
                return {
                  type: EventRewardType.supportString,
                  value: `${text}${chancesText}`
                };
              }
              case 'rr': {
                // console.warn(`Unknown Race Reward`, reward, event.n);
                if (!reward.d) {
                  return {
                    type: EventRewardType.simpleString,
                    value: `Standard Race Rewards`
                  };
                }
                // for Daitaku Helios initially
                const rewardD: number | string = reward.d as number | string;
                if (typeof rewardD === "string") {
                  return {
                    type: EventRewardType.simpleString,
                    value: `Standard Race Rewards`
                  };
                }
                const [energy, randomStat, skillPoints] = reward.d?.toString().split('_')!;
                return {
                  type: EventRewardType.simpleString,
                  value: `Energy ${energy}, 1 Random Stat ${Number(randomStat) > 0 ? '+' : ''}${randomStat}, Skill Points ${Number(skillPoints) > 0 ? '+' : ''}${skillPoints}`    // mb make a type for array of rewards?
                };
              }
              case 'rh': {    // harder race
                const raceId: number = reward.d as number;
                if (!raceId) {
                  console.warn(`Unknown Race Hardened Reward`, reward, event.n);
                }
                const raceName: string = RACES.find(r => r.id === raceId)?.name_en || 'Unknown Race';
                return {
                  type: EventRewardType.simpleString,
                  value: `Increased difficulty of ${raceName}`
                };
              }
              case 'hp': {
                if (reward.d) {
                  const skill = data?.skills?.get(reward.d);      // TODO: probly return id only
                  if (skill) {
                    return {
                      type: EventRewardType.data,
                      dataType: EventRewardDataType.skill,
                      data: skill,
                      prefix: `Heal`
                    };
                  }
                }
                console.warn('Unknown HP Reward', reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: 'Unknown Heal Reward'
                };
              }
              case 'ct':
              case 'w_e': {
                // console.warn('CHECK CT Reward', reward, event.n);
                const winsAmount: string | number | number[] = reward.d as any as string | number | number[];
                const resStr = Array.isArray(winsAmount) ? winsAmount.join('-') : winsAmount.toString();
                return {
                  type: EventRewardType.supportString,
                  value: `${resStr} wins`
                };
              }
              case 'result_good':
              case 'result_bad': {
                return {
                  type: EventRewardType.supportString,
                  value: `※ ${rewardMap[reward.t]}`
                };
              }
              case 'et': {
                const evtMap: Record<number, string> = {
                  501037525: 'The Outcome of Flash\'s Plan'
                };
                const evt = evtMap[Number(reward.d)];
                if (!evt) {
                  console.warn('Unknown Event Reward', reward, event.n);
                  return {
                    type: EventRewardType.simpleString,
                    value: 'Unknown Event Reward'
                  };
                }
                return {
                  type: EventRewardType.simpleString,
                  value: `Event [${evt}] will occur next turn`
                };
              }
              case 'event_unlock': {
                const evtMap: Record<number, string> = {
                  501057525: 'Wherever I Go'
                };
                const evt = evtMap[Number(reward.d)];
                if (!evt) {
                  console.warn('Unknown Event Unlock Reward', reward, event.n);
                  return {
                    type: EventRewardType.simpleString,
                    value: 'Unknown Event Reward'
                  };
                }
                return {
                  type: EventRewardType.simpleString,
                  value: `Unlocks event [${evt}]`
                };
              }
              case 'stat_not_disabled': {
                console.warn('CHECK stat_not_disabled Reward', reward, event.n);
                return {
                  type: EventRewardType.simpleString,
                  value: `Stat That was Not Disabled ${reward.v}`
                };
              }
              case 'unspecified_stats': {
                return {
                  type: EventRewardType.simpleString,
                  value: `${reward.d} Stat(s) ${reward.v}`
                };
              }
              case 'rl': {
                const amountOfTurns = reward.d;
                if (!amountOfTurns) {
                  console.warn('RL(racing locked) reward wo amountOfTurns', reward, event.n);
                }
                return {
                  type: EventRewardType.simpleString,
                  value: `Cannot race for ${amountOfTurns} turns`
                };
              }
              case 'ra': {
                const raceId = reward.d;
                const raceName = RACES.find(r => r.id === Number(raceId!))?.name_en;
                if (!raceId || !raceName) {
                  console.warn('RA(race abandoned) reward: race unknown error', reward, event.n);
                }
                return {
                  type: EventRewardType.simpleString,
                  value: `Objective race ${raceName || 'Unknown Race'} is cancelled`
                };
              }
              case 'motivation_good':
              case 'motivation_not_good': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: `${rewardMap[reward.t]}`
                };
              }
              case 'fans_minimum': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: `At least ${reward.d} fans`
                };
              }
              case 'fans_maximum': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: `Less than ${reward.d} fans`
                };
              }
              case 'bp2': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: `Picked option ${reward.v} in previous two chain events`
                };
              }
              case 'brp': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: `Picked option ${reward.v} in previous event`  // Might be event №${reward.d}
                };
              }
              case 'other_cases': {
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: ` In other cases`
                };
              }
              case 'pl': {
                const placement = reward.d!;
                if (!placement) {
                  console.warn('PL(placement) reward without placement', reward, event.n);
                }
                const [place1, place2] = placement as unknown as (number | null)[];
                const resStr = place2 ? `Place ${place1} - ${place2}` : `Place ${place1} and below`;
                return {
                  type: EventRewardType.supportString,
                  prefix: '※',
                  value: resStr
                };
              }
              case 'co': {
                return {
                  type: EventRewardType.supportString,
                  value: `In ${reward.d}`
                };
              }
              case 'di_s': {
                return {
                  type: EventRewardType.supportString,
                  value: `--- OR ---`
                };
              }
              case 'rf': {
                return {
                  type: EventRewardType.simpleString,
                  value: `Gain a red fragment`
                };
              }
              case 'bf': {
                return {
                  type: EventRewardType.simpleString,
                  value: `Gain a blue fragment`
                };
              }
              case 'yf': {
                return {
                  type: EventRewardType.simpleString,
                  value: `Gain a yellow fragment`
                };
              }
              default:
                const type = rewardMap[reward.t];
                if (!type) {
                  console.warn(`Unknown reward type encountered: ${reward.t} in ${event.n}`, event);
                  return {
                    type: EventRewardType.unknown,
                    dataType: EventRewardDataType.unknown,
                    data: {
                      event,
                      reward
                    }
                  };
                }
                let result = `${type || `Unknown (${reward.t})`}`;
                if (reward.v) result += ` ${reward.v}`;
                if (reward.d) result += ` (ID: ${reward.d})`;
                return {
                  type: EventRewardType.simpleString,
                  value: result
                };
            }
          })
        }))
      };
    };
    // console.warn('conditionsSet', conditionsSet);

    return Object.keys(eventData).reduce((acc, key) => {
      if (Array.isArray(eventData[key])) {
        return {
          ...acc,
          [key]: eventData[key].map(mapEvent)
        };
      }
      return acc;
    }, {});
  }

  filterParsedEventData(events: any): Record<string, UmaEvent[]> {
    const eventData = events.en || events;
    return Object.keys(eventData).reduce((acc: Record<string, UmaEvent[]>, eventGroupKey: string) => {
      const eventGroup = eventData[eventGroupKey as keyof typeof eventData];
      if (Array.isArray(eventGroup) && eventGroup.every((event: UmaEvent | any) => typeof event === 'object')) {
        acc[eventGroupKey] = eventGroup;
      }
      return acc;
    }, {} as Record<string, UmaEvent[]>);
  }
}
