import { z } from 'zod';

export const SignalTypeSchema = z.enum([
  '5v',
  '3v3',
  'gnd',
  'gpio',
  'pwm',
  'touch',
  'i2c',
  'spi',
  'uart',
]);

export type SignalType = z.infer<typeof SignalTypeSchema>;

export const POWER_SIGNAL_TYPES = new Set<SignalType>(['5v', '3v3', 'gnd']);

export const WIRE_COLORS: Record<SignalType, string> = {
  '5v': '#EF4444',
  '3v3': '#F97316',
  gnd: '#1E293B',
  gpio: '#10B981',
  pwm: '#EAB308',
  touch: '#8B5CF6',
  i2c: '#06B6D4',
  spi: '#3B82F6',
  uart: '#EC4899',
};

export const SIGNAL_LABELS: Record<SignalType, string> = {
  '5v': '5V Power',
  '3v3': '3.3V Power',
  gnd: 'GND',
  gpio: 'GPIO',
  pwm: 'PWM',
  touch: 'Touch Sense',
  i2c: 'I2C',
  spi: 'SPI',
  uart: 'UART',
};

export const CodeRefMatchSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('symbol'),
    value: z.string().min(1),
    contextLines: z.number().int().min(0).max(5).optional(),
  }),
  z.object({
    type: z.literal('regex'),
    pattern: z.string().min(1),
    contextLines: z.number().int().min(0).max(5).optional(),
  }),
  z.object({
    type: z.literal('range'),
    start: z.string().min(1),
    end: z.string().min(1),
  }),
  z.object({
    type: z.literal('anchor'),
    tag: z.string().min(1),
  }),
]);

export type CodeRefMatch = z.infer<typeof CodeRefMatchSchema>;

export const CodeRefSchema = z.object({
  file: z.string().min(1),
  match: CodeRefMatchSchema,
});

export type CodeRef = z.infer<typeof CodeRefSchema>;

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const PartPlacementSchema = z.object({
  instanceId: z.string().min(1),
  partId: z.string().min(1),
  label: z.string().min(1),
  positionMm: Vec3Schema,
  rotationDeg: Vec3Schema.optional(),
});

export type PartPlacement = z.infer<typeof PartPlacementSchema>;

export const WireEndpointSchema = z.object({
  part: z.string().min(1),
  pin: z.string().min(1),
});

export const WireSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    from: WireEndpointSchema,
    to: WireEndpointSchema,
    signalType: SignalTypeSchema,
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    tooltip: z.string().min(1),
    powerNote: z.string().optional(),
    route: z
      .object({
        clearanceMm: z.number().min(4).max(120).optional(),
        waypointsMm: z.array(Vec3Schema).optional(),
      })
      .optional(),
    codeRefs: z.array(CodeRefSchema).optional(),
  })
  .superRefine((wire, ctx) => {
    const isPower = POWER_SIGNAL_TYPES.has(wire.signalType);
    const hasRefs = (wire.codeRefs?.length ?? 0) > 0;
    if (!isPower && !hasRefs) {
      ctx.addIssue({
        code: 'custom',
        path: ['codeRefs'],
        message: `Signal wire "${wire.id}" (${wire.signalType}) must include at least one codeRef.`,
      });
    }
    if (isPower && !hasRefs && (!wire.powerNote || wire.powerNote.trim().length < 5)) {
      ctx.addIssue({
        code: 'custom',
        path: ['powerNote'],
        message: `Power wire "${wire.id}" without codeRefs must specify a descriptive powerNote.`,
      });
    }
  });

export type WireDefinition = z.infer<typeof WireSchema>;

export const InteractionSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string().min(1),
    kind: z.literal('toggle'),
    label: z.string().min(1),
    target: z.object({
      part: z.string().min(1),
      prop: z.string().min(1),
    }),
    alsoTargets: z
      .array(
        z.object({
          part: z.string().min(1),
          prop: z.string().min(1),
        })
      )
      .optional(),
    triggerPart: z.string().min(1).optional(),
    activeLabel: z.string().optional(),
    inactiveLabel: z.string().optional(),
    badgeSync: z.string().optional(),
  }),
  z.object({
    id: z.string().min(1),
    kind: z.literal('slider'),
    label: z.string().min(1),
    min: z.number(),
    max: z.number(),
    step: z.number().positive().optional(),
    default: z.number(),
    unit: z.string().optional(),
    presets: z.array(z.number()).optional(),
    target: z.object({
      part: z.string().min(1),
      prop: z.string().min(1),
    }),
  }),
]);

export type InteractionDefinition = z.infer<typeof InteractionSchema>;

export const ProjectEnglishTranslationSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  parts: z.record(z.string(), z.string()).optional(),
  wires: z
    .record(
      z.string(),
      z.object({
        label: z.string().min(1),
        tooltip: z.string().min(1),
        powerNote: z.string().optional(),
      })
    )
    .optional(),
  interactions: z.record(z.string(), z.string()).optional(),
});

export const ProjectProfileSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  summary: z.string().min(1),
  chip: z.string().min(1),
  framework: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  status: z.enum(['ready', 'prototype']).optional(),
  parts: z.array(PartPlacementSchema).min(1),
  wires: z.array(WireSchema).min(1),
  interactions: z.array(InteractionSchema).optional(),
  en: ProjectEnglishTranslationSchema.optional(),
});

export type ProjectProfile = z.infer<typeof ProjectProfileSchema>;

export interface ResolvedLocation {
  file: string;
  lines: number[];
}

export interface FirmwareFileEntry {
  path: string;
  content: string;
  lang: string;
}
