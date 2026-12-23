import type { Catalog } from "../lib/types";
import { advancementTrainingOptions } from "../../../backend/src/modules/rules/domain/engine";

export type TrainingOptions = ReturnType<typeof advancementTrainingOptions>;
export type TrainingValue = {
  expertise?: string[] | undefined;
  fightingStyle?: string | undefined;
};

/** Expertise and Fighting Style picks granted when reaching a level. */
export function TrainingChoice({
  options,
  value,
  onChange,
  feats,
}: {
  options: TrainingOptions;
  value: TrainingValue;
  onChange: (next: TrainingValue) => void;
  feats: Catalog["feats"];
}) {
  const expertise = value.expertise ?? [];
  const style = feats.find((feat) => feat.id === value.fightingStyle);
  return (
    <>
      {options.fightingStyles.length > 0 && (
        <div className="training-choice">
          <label>
            Fighting Style
            <select
              aria-label="Fighting Style"
              value={value.fightingStyle ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  fightingStyle: e.target.value || undefined,
                })
              }
            >
              <option value="">Choose a Fighting Style…</option>
              {options.fightingStyles.map((id) => (
                <option key={id} value={id}>
                  {feats.find((feat) => feat.id === id)?.name ?? id}
                </option>
              ))}
            </select>
          </label>
          {style && <small>{style.text}</small>}
        </div>
      )}
      {options.expertise > 0 && (
        <div className="training-choice">
          <strong>Expertise</strong>
          <p className="muted">
            Choose {options.expertise} trained{" "}
            {options.expertise === 1 ? "skill" : "skills"} without Expertise.
            Your proficiency bonus is doubled for them.
          </p>
          <div className="choice-grid">
            {options.expertiseSkills.map((skill) => (
              <label className="check-choice" key={skill}>
                <input
                  type="checkbox"
                  checked={expertise.includes(skill)}
                  disabled={
                    !expertise.includes(skill) &&
                    expertise.length >= options.expertise
                  }
                  onChange={(e) =>
                    onChange({
                      ...value,
                      expertise: e.target.checked
                        ? [...expertise, skill]
                        : expertise.filter((entry) => entry !== skill),
                    })
                  }
                />
                {skill}
              </label>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
