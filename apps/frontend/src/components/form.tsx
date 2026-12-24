import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { ApiError } from '../services/api-client';
import { Button } from './Button';
import { ErrorNotice } from './feedback';

type FieldName = 'email' | 'password' | 'newPassword' | 'code' | 'recoveryCode' | 'displayName';

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: FieldName;
  label: string;
  hint?: ReactNode;
  invalid?: boolean;
}

export function Field({ name, label, hint, invalid, ...props }: FieldProps) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-bold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={invalid}
        aria-describedby={`${id}-error ${id}-hint`}
        className="block min-h-11 w-full border-2 border-navy-500 bg-white px-3 py-2 aria-invalid:border-red-700"
        {...props}
      />
      <p id={`${id}-error`} className="font-bold text-red-700">
        {invalid && t(`fieldErrors.${name}`)}
      </p>
      <div id={`${id}-hint`} className="text-sm text-navy-700">
        {hint}
      </div>
    </div>
  );
}

/** Six digits: numeric keyboard, and phones offer the code from the authenticator. */
export function CodeField({ invalid }: { invalid: boolean }) {
  const { t } = useTranslation();
  return (
    <Field
      name="code"
      label={t('auth.code')}
      hint={t('auth.codeHint')}
      invalid={invalid}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      required
    />
  );
}

export interface FormProps<T extends z.ZodType> {
  schema: T;
  /** Values that are not typed by the student, such as the token of a link. */
  extra?: Record<string, string>;
  submitLabel: string;
  submitVariant?: 'primary' | 'danger';
  mutation: { mutate: (input: z.output<T>) => void; isPending: boolean; error: Error | null };
  children: (invalid: (name: FieldName) => boolean) => ReactNode;
}

/** Validates with the same schema as the server, then shows errors next to the fields. */
export function Form<T extends z.ZodType>({
  schema,
  extra,
  submitLabel,
  submitVariant = 'primary',
  mutation,
  children,
}: FormProps<T>) {
  const { t } = useTranslation();
  const [localErrors, setLocalErrors] = useState<string[]>([]);
  const { error } = mutation;
  const serverErrors = error instanceof ApiError ? Object.keys(error.fields ?? {}) : [];
  const isInvalid = (name: string) => localErrors.includes(name) || serverErrors.includes(name);

  return (
    <form
      noValidate
      className="max-w-md space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const parsed = schema.safeParse({ ...Object.fromEntries(new FormData(form)), ...extra });
        const names = parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0]));
        setLocalErrors(names);
        if (parsed.success) mutation.mutate(parsed.data);
        else form.querySelector<HTMLInputElement>(`[name="${names[0]}"]`)?.focus();
      }}
    >
      {children(isInvalid)}
      {error && serverErrors.length === 0 && <ErrorNotice error={error} />}
      <Button type="submit" variant={submitVariant} disabled={mutation.isPending}>
        {mutation.isPending ? t('common.sending') : submitLabel}
      </Button>
    </form>
  );
}
