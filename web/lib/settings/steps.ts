export const SETUP_STEP_IDS = ["name", "allergy", "religion", "diet", "nutrition", "notes"] as const;
export type SetupStep = (typeof SETUP_STEP_IDS)[number];

export function isSetupStep(value: unknown): value is SetupStep {
  return (SETUP_STEP_IDS as readonly unknown[]).includes(value);
}
