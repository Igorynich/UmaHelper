export enum Rarity {
  Normal = 1,
  Rare = 2,
  Unique = 3,
  Upgraded_Unique = 4,
  ThreeStar_Unique = 5,
  Evolved = 6
}

export enum SkillType {
  Speed = 1,
  Acceleration = 2,
  Recovery = 3
}

export const SkillTypeMap = {
  [SkillType.Speed]: {long: 'Speed', short: 'SPD'},
  [SkillType.Acceleration]: {long: 'Acceleration', short: 'ACC'},
  [SkillType.Recovery]: {long: 'Recovery', short: 'REC'}
}

export enum SkillEffect {
  SpeedStat = 1,
  StaminaStat = 2,
  PowerStat = 3,
  GutsStat = 4,
  WitsStat = 5,
  ChangeStrategy = 6,
  FieldOfView = 8,
  Stamina = 9,
  StartReactionTime = 10,
  RushTime = 13,
  StartDelay = 14,
  CurrentSpeedDecrease = 21,
  CurrentSpeedIncrease = 22,
  TargetSpeed = 27,
  LaneMovementSpeed = 28,
  RushChance = 29,
  SkillPoints = 30,
  Acceleration = 31,
  ChangeLane = 35,
  CarnivalPointGain = 501,
  AllStatsIncreasedDuringCarnival = 502,
  MoodMaxedDuringCarnival = 503,
}

export enum Activation {
  Guaranteed = 0,
  WitCheck = 1,
}

/*export enum SkillType {
  FinalCorner = 'f_c',
  FinalStraight = 'f_s',
  Corner = 'cor',
  Straight = 'str',
  MiddleLeg1 = 'l_1',
  MiddleLeg2 = 'l_2',
  MiddleLeg3 = 'l_3',
  None = 'nac',
}*/

export interface Effect {
  type: SkillEffect;
  value: number;
  value_scale?: number; // TODO: This is likely an enum, but its values are unknown.
}

export interface ConditionGroup {
  base_time: number;
  condition: string;
  cd?: number;
  effects: Effect[];
  precondition?: string;
}

export interface Evo {
  /** Trainee id: "card_id": 104001**/
  card_id?: number,
  /** Skill Ids: "evos": [
   104001211,
   104001221
   ]**/
  evos?: number[]
}

export interface PreEvo {
  /**TraineeId of the initial skill owner "card_id": 101101,**/
  card_id?: number;
  /** pre evo SKillId: "old": 201351**/
  old?: number;
}

export interface Skill {
  activation: Activation;
  char?: number[];
  condition_groups: ConditionGroup[];
  cost?: number;
  desc_en?: string;
  desc_ko?: string;
  desc_tw?: string;
  endesc: string;
  enname: string;
  evo?: Evo[];
  iconid: number;
  id: number;
  jpdesc: string;
  jpname: string;
  name_en?: string;
  name_ko?: string;
  name_tw?: string;
  pre_evo?: PreEvo;
  rarity: Rarity;
  type: string[];
  unreleased?: string[];
  versions?: number[];
}
