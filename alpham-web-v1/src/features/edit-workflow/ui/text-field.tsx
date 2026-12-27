import { useId } from 'react';

interface Props {
  label: string;
  value: string;
  placeholder?: string | undefined;
  required?: boolean;
  error?: string | undefined;
  onChange(value: string): void;
}

export function TextField({ label, value, placeholder, required = false, error, onChange }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={value}
        placeholder={placeholder}
        required={required}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : `${id}-error`}
        onChange={(event) => onChange(event.target.value)}
      />
      {error !== undefined && <p id={`${id}-error`} className="error">{error}</p>}
    </div>
  );
}
