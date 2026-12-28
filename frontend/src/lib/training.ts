import type { advancementTrainingOptions } from "../../../backend/src/modules/rules/domain/engine";

export type TrainingOptions = ReturnType<typeof advancementTrainingOptions>;
export type TrainingValue = {
  expertise?: string[] | undefined;
  fightingStyle?: string | undefined;
  cantrips?: string[] | undefined;
};

/** Whether every pick that `options` requires has been made. */
export function trainingComplete(
  options: TrainingOptions,
  value: TrainingValue,
) {
  const alternative = options.styleAlternative;
  return (
    (value.expertise ?? []).length === options.expertise &&
    (!options.fightingStyles.length || !!value.fightingStyle) &&
    (!alternative ||
      value.fightingStyle !== alternative.id ||
      (value.cantrips ?? []).length === alternative.cantrips)
  );
}
