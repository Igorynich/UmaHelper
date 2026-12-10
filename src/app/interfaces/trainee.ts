import {EvolutionConditionData} from './evolution-conditions';

export interface TraineeSkillEvo {
  old: number; // Example: 200351
  new: number; // Example: 101502111
}

export interface TraineeItemData {
  // Example: ["A", "E", "G", "E", "A", "A", "C", "A", "A", "G"]
  aptitude: string[];
  // Example: [87, 102, 74, 88, 99]
  base_stats: number[];
  // Example: 101502
  card_id: number;
  // Char ID(means all Maruzensky variations start with 1004) Example: 1004
  char_id: number;
  // Example: 101510
  costume: number;
  // Example: [7]
  event_statuses: number[];
  // Example: [106, 124, 91, 107, 122]
  five_star_stats: number[];
  // Example: [96, 113, 83, 98, 110]
  four_star_stats: number[];
  // Example: "TM Opera O"
  name_en: string;
  // Example: "テイエムオペラオー"
  name_jp: string;
  // Example: "티엠 오페라 오"
  name_ko: string;
  // Example: "好歌劇"
  name_tw: string;
  // Example: "gacha"
  obtained: string;
  // Example: 30004
  preview_id: number;
  // Example: 3
  rarity: number;
  // Example: "2021-12-31"
  release: string;
  // Example: "2026-01-29"
  release_en?: string;
  // Example: "2023-04-21"
  release_ko?: string;
  // Example: "2023-05-05"
  release_zh_tw?: string;
  // Example: [200252, 200351, 200202, 202011]
  skills_awakening: number[];
  // Example: [200142, 200582, 201152]
  skills_event: number[];
  // Example: [{old: 200351, new: 101502111}, ...]
  skills_evo?: TraineeSkillEvo[];
  // Example: [201312, 202012, 200352]
  skills_innate: number[];
  // Example: [110151]
  skills_unique: number[];
  // Example: [14, 8, 0, 0, 8]
  stat_bonus: number[];
  // Example: 101502
  talent_group: number;
  // Example: "Z"
  tid: string;
  // Example: "Blue Dazzle"
  title: string;
  // Example: "[New Year, Same Radiance!]"
  title_en_gl: string;
  // Example: "[初晴・青き絢爛]"
  title_jp: string;
  // Example: "[새해 창천・푸르른 현란]"
  title_ko: string;
  // Example: "[初晴．湛藍絢爛]"
  title_tw: string;
  // Example: "101502-tm-opera-o"
  url_name: string;
  // Example: "new_year"
  version?: string;
}


export interface TraineeRace {
  // Example: 2000
  distance: number;
  // Example: 700
  fans_gained: number;
  // Example: 0
  fans_needed: number;
  // Example: 900
  grade: number;
  // Example: 7
  group: number;
  // Example: 9002
  icon_id: number;
  // Example: 9391
  id: number;
  // Example: "Junior Make Debut"
  name_en: string;
  // Example: "ジュニア級メイクデビュー"
  name_ja: string;
  // Example: "주니어급 데뷔전"
  name_ko: string;
  // Example: "新手級閃耀出道戰"
  name_zh_tw: string;
  // Example: 1
  terrain: number;
  // Example: 10008
  track: number;
  // Example: "satsuki-sho"
  url_name?: string;
}

export interface TraineeObjective {
  // Example: 1067
  cond_id: number;
  // Example: 1
  cond_type: number;
  // Example: 0
  cond_value: number;
  // Example: 0
  cond_value_2: number;
  // Example: 1
  order: number;
  // Example: 0
  race_choice: number;
  // Example: 0
  race_choice_details: number;
  // Example: 0
  race_type: number;
  // Example: [{id: 9391, ...}]
  races?: TraineeRace[];
  // Example: 1
  target_type: number;
  // Example: 12
  turn: number;
  // Example: 15
  turns_break?: number;
}

export interface TraineeCharData {
  active: boolean; // Example: "tm-opera-o"
  active_en: boolean; // Example: "e"
  active_ko: boolean; // Example: 1015
  active_zh_tw: boolean; // Example: "テイエムオペラオー"
  birth_day: number; // Example: "TM Opera O"
  birth_month: number; // Example: "티엠 오페라 오"
  birth_year: number; // Example: "好歌劇"
  char_id: number; // Example: true
  color_main: string; // Example: "F271C4"
  color_sub: string; // Example: "FBE415"
  height: number; // Example: 156
  name_en: string; // Example: "TM Opera O"
  name_ja: string; // Example: "テイエムオペラオー"
  name_ko: string; // Example: "티엠 오페라 오"
  name_zh_tw: string; // Example: "好歌劇"
  playable: boolean; // Example: true
  playable_en: boolean; // Example: true
  playable_ko: boolean; // Example: true
  playable_zh_tw: boolean; // Example: true
  race: string; // Example: "uma"
  rl: {
    active: string; // Example: "1998-2002"
    country: string;  // Example: "jp"
    death?: string | null;  // Example: "2018-05-17"
    earnings: number;   // Example: 1835189000
    races: number;    // Example: 26
    record: string;   // Example: "14-6-3-3"
    win_stats: number[]; // Example: [7, 1, 12, 8]
    wins: number;   // Example: 14
  }; // Example: "徳井青空"
  sex: number; // Example: 1
  three_sizes: { // Example: {b: 76, w: 55, h: 80}
    b: number;
    w: number;
    h: number;
  };
  tid: string; // Example: "e"
  url_name: string; // Example: "tm-opera-o"
  va_en: string; // Voice Actor: Example: "Sora Tokui"
  va_ja: string; // Example: "徳井青空"
  va_ko: string; // Example: "토쿠이 소라"
  va_link: string; // Example: "https://myanimelist.net/people/11361/Sora_Tokui"
  va_zh_tw: string; // Example: "徳井青空"
}

export interface TraineeProfileLocaleData {
  self_intro: string; // Example: "Muahahaha! Feast your eyes upon your beautiful and powerful Overlord, T.M. Opera O! My legend... begins now!"
  tagline: string; // Example: "The pompous star of the stage. Her laugh fills the room!"
  weight: string; // Example: "Perpetually perfect (according to herself)"
  shoes: string; // Example: "Left and right: 23.0cm"
  dorm: string; // Example: "Ritto Dormitory"
  class: string; // Example: "Junior Division"
  ears: string; // Example: "Hear everything as a compliment"
  tail: string; // Example: "Seems to glisten when light hits it"
  strong: string; // Example: "Impromptu opera performances"
  weak: string; // Example: "Boring tasks"
  family: string; // Example: "She's thankful to her parents for making a beautiful daughter like her"
  secrets: string[]; // Example: ["Did you know? She's made just one huge change to her ear decoration in the past."]
}

export interface TraineeProfileData {
  char_id: number; // Example: 1015
  ja: TraineeProfileLocaleData; // Japanese locale data
  ko: TraineeProfileLocaleData; // Korean locale data
  zh_tw: TraineeProfileLocaleData; // Traditional Chinese locale data
  en: TraineeProfileLocaleData; // English locale data
}

export interface TraineeEvoSkillLoc {
  ja: string[][]; // Example: [["育成イベント「激走・福ウマ娘レース！」で福ウマ娘になる", "基礎能力[スタミナ]が600以上になる"]]
  ko: string[][]; // Example: [["육성 이벤트 「폭주·복 우마무스메 레이스!」에서 복 우마무스메가 된다", "기초 능력 [스태미나]를 600 이상으로 만든다"]]
  zh_tw: string[][]; // Example: [["在培育事件「狂奔．福賽馬娘競賽！」中成為福賽馬娘", "基礎能力[持久力]達到600以上"]]
}

export type ServerCode = "ja" | "ko" | "zh_tw" | "en" | (string & {});

export interface EvolutionItem {
  conditions: (EvolutionConditionData | EvolutionConditionData[])[];
  /**evolved skillId**/
  new: number;
  /**old(pre-evo) skillId**/
  old: number;
  servers: ServerCode[];
  /**future servers**/
  future?: Partial<Record<ServerCode, number>>;
  /**approx start timeline**/
  start?: number;
}

export interface Trainee {
  evolutions: EvolutionItem[];
  isCharCard: boolean; // Example: true     keep?
  itemData: TraineeItemData;    // keep
  // exclude - can be decoded with event service - confirmed, but check for sus Unknown events
  /*eventData: { // Event data in different languages
    /!*ja: string; // Japanese event data stringified JSON
    ko: string; // Korean event data stringified JSON
    zh_tw: string; // Traditional Chinese event data stringified JSON*!/
    en: string; // English event data stringified JSON      // using only in admin
  };*/
  objectiveData: TraineeObjective[];    // keep
  charData: TraineeCharData;      // keep, but a lot of irl stuff - check later
  // profileData: TraineeProfileData;      // mb exclude - secrets, family and shit
  /*profileArtMeta: { // Metadata for profile art   exclude - uniforms
    url_name: string; // Example: "tm-opera-o"
    images: { // Image availability flags
      uniform: boolean; // Example: true
      racing: boolean; // Example: true
      concept: boolean; // Example: true
      'starting-future': boolean; // Example: true
    };
  };*/
  /*evoLocData: { // Evolution localization data        exculde
    card_id: number; // Example: 101502
    skills: { // Skills object with skillId as key
      [skillId: string]: TraineeEvoSkillLoc; // Example: {"101502111": {ja: [[...]], ko: [[...]], zh_tw: [[...]]}}
    };
  };*/
}

export interface TraineeData {
  pageProps: Trainee; // The main trainee data
  __N_SSG: boolean; // Example: true        exclude
}
