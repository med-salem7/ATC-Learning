import { useMutation } from '@tanstack/react-query';
import { api, noContent } from '../../services/api-client';

/** A full page load follows, so nothing of the student stays in memory. */
export const useLogout = () =>
  useMutation({
    mutationFn: () => api('/auth/logout', noContent, { method: 'POST' }),
    onSuccess: () => window.location.assign('/'),
  });
