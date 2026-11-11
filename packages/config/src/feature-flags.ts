import { z } from 'zod';

export const featureFlagsSchema = z.object({
  /** Claude-powered SVG stitch pattern designer. Built, but off at launch. */
  aiPatternDesigner: z.boolean(),
  /** Optional customer accounts (guest checkout always works). */
  accounts: z.boolean(),
});
export type FeatureFlags = z.infer<typeof featureFlagsSchema>;

export const featureFlags: FeatureFlags = featureFlagsSchema.parse({
  aiPatternDesigner: false,
  accounts: false,
});
