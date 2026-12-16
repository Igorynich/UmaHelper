export enum EvolutionConditionType {
  'win_all' = 'win_all',
  'e_skill' = 'e_skill',
  'fan' = 'fan',
  'a_skill' = 'a_skill',
  'stat' = 'stat',
  'ev_cn_on' = 'ev_cn_on',
  'dt_gn_race_w' = 'dt_gn_race_w',
  'skill' = 'skill',
  's_gn_race_w' = 's_gn_race_w',
  'ev' = 'ev',
  'race_w2' = 'race_w2',
  'gn_race_w' = 'gn_race_w',
}

export interface EvolutionConditionDataType {
  /**Win all of those races**/
  [EvolutionConditionType.win_all]: [EvolutionConditionType.win_all, number[]],     // raceIds array = ["win_all", [100501, 101001, 101501]]
  /**Get a number of skills by type - ex.: Get at least 2 Acceleration-type skills**/
  [EvolutionConditionType.e_skill]: [EvolutionConditionType.e_skill, string, number],     // skill type, number of skills = ["e_skill", "accel", 2]
  /**Get a number of skills based on aptitude - ex.: Get at least 4 skills for End aptitude**/
  [EvolutionConditionType.a_skill]: [EvolutionConditionType.a_skill, string, number, number],     // aptitude type, aptitudeId, number of skills = ["a_skill", "strat", 4, 4]
  /**Have an amount of fans - ex.: Have at least 150000 fans**/
  [EvolutionConditionType.fan]: [EvolutionConditionType.fan, number],     // fan amount = [["fan", 150000]]
  /**Have an amount of stat - ex.: Have at least 800 Wit**/
  [EvolutionConditionType.stat]: [EvolutionConditionType.stat, number, number],     // stat id, stat amount = ["stat", 5, 800]
  /**Get the specified outcome from a training event - ex.: In the [The Academy Is Ours!] training event, get the good outcome**/
  [EvolutionConditionType.ev_cn_on]: [EvolutionConditionType.ev_cn_on, number, number, number], // event id, choice id, outcome id = ["ev_cn_on", 501043525, 0, 2]
  /**Win a number of graded races by condition - ex.: Win any graded Dirt race 3 times**/
  [EvolutionConditionType.dt_gn_race_w]: [EvolutionConditionType.dt_gn_race_w, string, number, string | number, number], // condition type id, surface id, grade type, number of wins = ["dt_gn_race_w", "trn", 2, "g", 3] or ['dt_gn_race_w', 'dist', 2, 100, 3]
  /**Win a number of graded races using a strategy - ex.: Win any graded race as Front Runner 3 times**/
  [EvolutionConditionType.s_gn_race_w]: [EvolutionConditionType.s_gn_race_w, number, string | number, number], // strategyId, grade type, number of wins = ['s_gn_race_w', 1, 'g', 3]
  /**Win a number of graded races - ex.: Win any G1 race 2 times**/
  [EvolutionConditionType.gn_race_w]: [EvolutionConditionType.gn_race_w, string | number, number], // grade type, number of wins = ['gn_race_w', 100, 2]
  /**Have a skill - ex.: Have the Runaway skill**/
  [EvolutionConditionType.skill]: [EvolutionConditionType.skill, number],     // skill id = ['skill', 202051]
  /**Trigger an event - ex.: Trigger the 「Tarumae's Tour Rehearsal」 training event**/
  [EvolutionConditionType.ev]: [EvolutionConditionType.ev, number],     // event id = ['ev', 501099524]
  /**Win a race twice - ex.: Win the Arima Kinen twice**/
  [EvolutionConditionType.race_w2]: [EvolutionConditionType.race_w2, number],     // race id = ['race_w2', 102301]
}

export type EvolutionConditionData<T extends EvolutionConditionType = EvolutionConditionType> = {
  [K in T]: K extends keyof EvolutionConditionDataType
    ? EvolutionConditionDataType[K]
    : [string, ...unknown[]];
}[T];
