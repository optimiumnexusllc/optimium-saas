import { ReactNode } from 'react';

export type CheckboxGroupProps = {
  legend: ReactNode;
  options: { value: string; label: ReactNode }[];
  selected: string[];
  onChange: (selected: string[]) => void;
};

export const CheckboxGroup = ({ legend, options, selected, onChange }: CheckboxGroupProps) => (
  <fieldset className="space-y-2">
    <legend className="text-sm font-medium">{legend}</legend>
    {options.map(({ value, label }) => (
      <label key={value} className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 accent-primary"
          checked={selected.includes(value)}
          onChange={(event) =>
            onChange(event.target.checked ? [...selected, value] : selected.filter((item) => item !== value))
          }
        />
        {label}
        <code className="text-xs text-muted-foreground">{value}</code>
      </label>
    ))}
  </fieldset>
);
