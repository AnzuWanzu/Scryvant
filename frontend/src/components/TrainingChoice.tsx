import type { Catalog } from "../lib/types";
import type { TrainingOptions, TrainingValue } from "../lib/training";

/** Expertise and Fighting Style picks granted when reaching a level. */
export function TrainingChoice({
  options,
  value,
  onChange,
  feats,
  spells,
}: {
  options: TrainingOptions;
  value: TrainingValue;
  onChange: (next: TrainingValue) => void;
  feats: Catalog["feats"];
  spells: Catalog["spells"];
}) {
  const expertise = value.expertise ?? [];
  const cantrips = value.cantrips ?? [];
  const alternative = options.styleAlternative;
  const usingAlternative =
    !!alternative && value.fightingStyle === alternative.id;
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
                  cantrips: undefined,
                })
              }
            >
              <option value="">Choose a Fighting Style…</option>
              {options.fightingStyles.map((id) => (
                <option key={id} value={id}>
                  {feats.find((feat) => feat.id === id)?.name ?? id}
                </option>
              ))}
              {alternative && (
                <option value={alternative.id}>
                  {alternative.name} (instead of a feat)
                </option>
              )}
            </select>
          </label>
          {style && <small>{style.text}</small>}
          {usingAlternative && (
            <>
              <p className="muted">
                Learn {alternative.cantrips}{" "}
                {alternative.spellList[0]!.toUpperCase() +
                  alternative.spellList.slice(1)}{" "}
                cantrips. They count as your class spells.
              </p>
              <div className="choice-grid">
                {alternative.cantripOptions.map((id) => (
                  <label className="check-choice" key={id}>
                    <input
                      type="checkbox"
                      checked={cantrips.includes(id)}
                      disabled={
                        !cantrips.includes(id) &&
                        cantrips.length >= alternative.cantrips
                      }
                      onChange={(e) =>
                        onChange({
                          ...value,
                          cantrips: e.target.checked
                            ? [...cantrips, id]
                            : cantrips.filter((entry) => entry !== id),
                        })
                      }
                    />
                    {spells.find((spell) => spell.id === id)?.name ?? id}
                  </label>
                ))}
              </div>
            </>
          )}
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
