import { z } from 'zod';
import { Activation, Rarity, SkillEffect } from './skill';

const EffectSchema = z.object({
  type: z.number(), // Likely an enum (SkillEffect), but allows any number for flexibility.
  value: z.number(),
  value_scale: z.number().optional(),
});

const ConditionGroupSchema = z.object({
  base_time: z.number(),
  condition: z.string(),
  cd: z.number().optional(),
  effects: z.array(EffectSchema),
  precondition: z.string().optional(),
});

const EvoSchema = z.object({
  card_id: z.number().optional(),
  evos: z.array(z.number()).optional()
});

const PreEvoSchema = z.object({
  card_id: z.number().optional(),
  old: z.number().optional()
});

export const SkillSchema = z.object({
  activation: z.enum(Activation),
  char: z.array(z.number()).optional(),
  condition_groups: z.array(ConditionGroupSchema),
  cost: z.number().optional(),
  desc_en: z.string().optional(),
  desc_ko: z.string().optional(),
  desc_tw: z.string().optional(),
  endesc: z.string(),
  enname: z.string(),
  evo: z.array(EvoSchema).optional(),
  iconid: z.number(),
  id: z.number(),
  jpdesc: z.string(),
  jpname: z.string(),
  name_en: z.string().optional(),
  name_ko: z.string().optional(),
  name_tw: z.string().optional(),
  pre_evo: PreEvoSchema.optional(),
  rarity: z.enum(Rarity),
  type: z.array(z.string()),
  unreleased: z.array(z.string()).optional(),
  versions: z.array(z.number()).optional(),
});
