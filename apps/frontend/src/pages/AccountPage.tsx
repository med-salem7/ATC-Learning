import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  changePasswordSchema,
  reauthenticationSchema,
  recoveryCodesResponseSchema,
  sessionResponseSchema,
  updateUserSchema,
  type UserResponse,
  userResponseSchema,
} from '@atc/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button } from '../components/Button';
import { ErrorNotice, Notice, QueryView } from '../components/feedback';
import { CodeField, Field, Form } from '../components/form';
import { PageHeading } from '../components/PageHeading';
import { NewPasswordField } from '../features/auth/NewPasswordField';
import { RecoveryCodes } from '../features/auth/RecoveryCodes';
import { useProfile } from '../features/learning/queries';
import { api, ApiError, noContent, setCsrfToken } from '../services/api-client';
import { SESSION_KEY } from '../services/query-client';

export function AccountPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeading title={t('account.title')} />
      <QueryView query={useProfile()}>
        {(user) => (
          <div className="space-y-12">
            <Profile user={user} />
            <Picture user={user} />
            <ChangePassword />
            <RenewRecoveryCodes />
            <DeleteAccount />
          </div>
        )}
      </QueryView>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="grid gap-4 border-t border-mist-200 pt-8 md:grid-cols-[16rem_1fr] md:gap-10"
    >
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function useStoreProfile() {
  const client = useQueryClient();
  return (user: UserResponse) => client.setQueryData(['student', '/users/me'], user);
}

/** An emptied field removes the name. */
const profileSchema = z.preprocess(
  (input: { displayName: string }) => ({ displayName: input.displayName.trim() || null }),
  updateUserSchema,
);

function Profile({ user }: { user: UserResponse }) {
  const { t } = useTranslation();
  const store = useStoreProfile();
  const update = useMutation({
    mutationFn: (body: { displayName: string | null }) =>
      api('/users/me', userResponseSchema, { method: 'PATCH', body }),
    onSuccess: store,
  });
  return (
    <Section title={t('account.profile')}>
      <p>{user.email}</p>
      <Form schema={profileSchema} submitLabel={t('account.saveName')} mutation={update}>
        {(invalid) => (
          <Field
            name="displayName"
            label={t('account.displayName')}
            defaultValue={user.displayName ?? ''}
            maxLength={80}
            invalid={invalid('displayName')}
            autoComplete="nickname"
          />
        )}
      </Form>
      <p role="status">{update.isSuccess && t('account.nameSaved')}</p>
    </Section>
  );
}

function Picture({ user }: { user: UserResponse }) {
  const { t } = useTranslation();
  const store = useStoreProfile();
  const inputId = useId();
  const upload = useMutation({
    mutationFn: (file: File) => {
      if (file.size > AVATAR_MAX_BYTES) return Promise.reject(new ApiError('PAYLOAD_TOO_LARGE'));
      if (!AVATAR_TYPES.includes(file.type)) {
        return Promise.reject(new ApiError('VALIDATION_FAILED'));
      }
      return api('/users/me/avatar', userResponseSchema, { method: 'POST', body: file });
    },
    onSuccess: store,
  });
  const remove = useMutation({
    mutationFn: () => api('/users/me/avatar', noContent, { method: 'DELETE' }),
    onSuccess: () => store({ ...user, avatarUrl: null }),
  });
  const error = upload.error ?? remove.error;
  return (
    <Section title={t('account.picture')}>
      {user.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={t('account.pictureAlt')}
          width={128}
          height={128}
          className="rounded-lg"
        />
      ) : (
        <p>{t('account.noPicture')}</p>
      )}
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="block font-bold">
          {t('account.choosePicture')}
        </label>
        <input
          id={inputId}
          type="file"
          accept={AVATAR_TYPES.join()}
          disabled={upload.isPending}
          className="max-w-full file:me-3 file:min-h-11 file:rounded-md file:border file:border-navy-500 file:bg-white file:px-4 file:font-semibold"
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            remove.reset();
            if (file) upload.mutate(file);
            event.target.value = '';
          }}
        />
        <p className="text-sm text-navy-700">{t('account.pictureHint')}</p>
      </div>
      {error instanceof ApiError && error.code === 'VALIDATION_FAILED' ? (
        <Notice tone="error" role="alert">
          <p>{t('account.badPicture')}</p>
        </Notice>
      ) : (
        error && <ErrorNotice error={error} />
      )}
      {user.avatarUrl && (
        <Button variant="secondary" disabled={remove.isPending} onClick={() => remove.mutate()}>
          {t('account.removePicture')}
        </Button>
      )}
    </Section>
  );
}

function CurrentPasswordField({ invalid }: { invalid: boolean }) {
  const { t } = useTranslation();
  return (
    <Field
      name="password"
      type="password"
      label={t('auth.currentPassword')}
      invalid={invalid}
      autoComplete="current-password"
      required
    />
  );
}

function ChangePassword() {
  const { t } = useTranslation();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: (body: { password: string; code: string; newPassword: string }) =>
      api('/auth/password/change', sessionResponseSchema, { method: 'POST', body }),
    onSuccess: (session) => {
      setCsrfToken(session.csrfToken);
      client.setQueryData(SESSION_KEY, session);
    },
  });
  return (
    <Section title={t('account.password')}>
      {change.isSuccess ? (
        <Notice tone="success" role="status">
          <p>{t('account.passwordChanged')}</p>
        </Notice>
      ) : (
        <Form
          schema={changePasswordSchema}
          submitLabel={t('account.changePassword')}
          mutation={change}
        >
          {(invalid) => (
            <>
              <CurrentPasswordField invalid={invalid('password')} />
              <NewPasswordField name="newPassword" invalid={invalid('newPassword')} />
              <CodeField invalid={invalid('code')} />
            </>
          )}
        </Form>
      )}
    </Section>
  );
}

function RenewRecoveryCodes() {
  const { t } = useTranslation();
  const renew = useMutation({
    mutationFn: (body: { password: string; code: string }) =>
      api('/auth/recovery-codes/regenerate', recoveryCodesResponseSchema, {
        method: 'POST',
        body,
      }),
    gcTime: 0,
  });
  return (
    <Section title={t('recovery.title')}>
      {renew.data ? (
        <RecoveryCodes codes={renew.data.recoveryCodes} onDone={() => renew.reset()} />
      ) : (
        <>
          <p className="max-w-[72ch]">{t('account.renewIntro')}</p>
          <Form
            schema={reauthenticationSchema}
            submitLabel={t('account.renewCodes')}
            mutation={renew}
          >
            {(invalid) => (
              <>
                <CurrentPasswordField invalid={invalid('password')} />
                <CodeField invalid={invalid('code')} />
              </>
            )}
          </Form>
        </>
      )}
    </Section>
  );
}

function DeleteAccount() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const remove = useMutation({
    mutationFn: (body: { password: string; code: string }) =>
      api('/users/me', noContent, { method: 'DELETE', body }),
    onSuccess: () => window.location.assign('/'),
  });
  return (
    <Section title={t('account.delete')}>
      <p className="max-w-[72ch]">{t('account.deleteIntro')}</p>
      {open ? (
        <>
          <Form
            schema={reauthenticationSchema}
            submitLabel={t('account.deleteForever')}
            submitVariant="danger"
            mutation={remove}
          >
            {(invalid) => (
              <>
                <CurrentPasswordField invalid={invalid('password')} />
                <CodeField invalid={invalid('code')} />
              </>
            )}
          </Form>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
        </>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {t('account.delete')}
        </Button>
      )}
    </Section>
  );
}
