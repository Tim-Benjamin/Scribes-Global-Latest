import { useId } from "react";
import "./formkit.css";

interface ChipGroupProps {
  legend: string;
  /** Helper line under the legend (the old <select> prompt). */
  prompt?: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}

/**
 * A radio group dressed as pills. Same values as the old <select>; an
 * optional group can be cleared by pressing the chosen chip again
 * (the old "" option). Native `required` still guards required groups.
 */
export default function ChipGroup({
  legend,
  prompt,
  options,
  value,
  onChange,
  required = false,
  className,
}: ChipGroupProps) {
  const name = useId();

  return (
    <fieldset className={`fk-chips ${className ?? ""}`}>
      <legend className="fk-chips-legend">
        <span>{legend}</span>
        {prompt ? <span className="fk-chips-prompt">{prompt}</span> : null}
      </legend>
      <div className="fk-chips-row">
        {options.map((item, i) => {
          const checked = value === item;
          return (
            <label key={item} className={`fk-chip ${checked ? "is-on" : ""}`} data-cursor="Pick">
              <input
                type="radio"
                name={name}
                value={item}
                checked={checked}
                required={required && i === 0}
                onChange={() => onChange(item)}
                onClick={() => {
                  if (checked && !required) onChange("");
                }}
              />
              <span className="fk-chip-dot" aria-hidden="true" />
              <span className="fk-chip-text">{item}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
