"use client";

import { inputClass } from "./editor-styles";

type SelectFieldProps = {
  label: string;
  value: string;
  options: [value: string, text: string][];
  onChange: (value: string) => void;
};

export function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-muted">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
