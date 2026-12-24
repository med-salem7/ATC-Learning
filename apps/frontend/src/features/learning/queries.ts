import {
  attemptHistoryResponseSchema,
  attemptResponseSchema,
  documentsResponseSchema,
  lessonListResponseSchema,
  lessonResponseSchema,
  lessonSearchResponseSchema,
  progressResponseSchema,
  quizzesResponseSchema,
  subjectsResponseSchema,
  userResponseSchema,
} from '@atc/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import type { z } from 'zod';
import { api, noContent } from '../../services/api-client';

/** Everything below this key belongs to the logged-in student. */
const STUDENT = 'student';

function useStudentQuery<T extends z.ZodType>(
  path: string,
  schema: T,
): UseQueryResult<z.output<T>> {
  return useQuery({
    queryKey: [STUDENT, path],
    queryFn: ({ signal }) => api(path, schema, { signal }),
  });
}

export const useProgress = () => useStudentQuery('/progress', progressResponseSchema);
export const useSubjects = (year: number) =>
  useStudentQuery(`/years/${year}/subjects`, subjectsResponseSchema);
export const useSubjectLessons = (slug: string) =>
  useStudentQuery(`/subjects/${slug}/lessons`, lessonListResponseSchema);
export const useSubjectQuizzes = (slug: string) =>
  useStudentQuery(`/subjects/${slug}/quizzes`, quizzesResponseSchema);
export const useLesson = (slug: string) =>
  useStudentQuery(`/lessons/${slug}`, lessonResponseSchema);
export const useDocuments = () => useStudentQuery('/documents', documentsResponseSchema);
export const useBookmarks = () => useStudentQuery('/bookmarks', lessonListResponseSchema);
export const useProfile = () => useStudentQuery('/users/me', userResponseSchema);

const attemptPath = (id: string) => `/quiz-attempts/${id}`;
export const useAttempt = (id: string) => useStudentQuery(attemptPath(id), attemptResponseSchema);

export const useLessonSearch = (search: string) =>
  useInfiniteQuery({
    queryKey: [STUDENT, 'search', search],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({ search, ...(pageParam && { cursor: pageParam }) });
      return api(`/lessons?${query}`, lessonSearchResponseSchema, { signal });
    },
    getNextPageParam: ({ nextCursor }) => nextCursor,
  });

export const useAttemptHistory = () =>
  useInfiniteQuery({
    queryKey: [STUDENT, 'history'],
    initialPageParam: '',
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams(pageParam && { cursor: pageParam });
      return api(`/quiz-attempts?${query}`, attemptHistoryResponseSchema, { signal });
    },
    getNextPageParam: ({ nextCursor }) => nextCursor,
  });

function useInvalidateStudent() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: [STUDENT] });
}

export function useSaveProgress(slug: string) {
  return useMutation({
    mutationFn: (body: { sectionPosition: number; percentRead: number }) =>
      api(`/lessons/${slug}/progress`, noContent, { method: 'PUT', body }),
  });
}

/** Completion and bookmark: `true` creates the record, `false` removes it. */
export function useLessonFlag(slug: string, flag: 'completion' | 'bookmark') {
  const invalidate = useInvalidateStudent();
  return useMutation({
    mutationFn: (on: boolean) =>
      api(`/lessons/${slug}/${flag}`, noContent, { method: on ? 'PUT' : 'DELETE' }),
    onSuccess: invalidate,
  });
}

export const useStartAttempt = () =>
  useMutation({
    mutationFn: (quizSlug: string) =>
      api('/quiz-attempts', attemptResponseSchema, { method: 'POST', body: { quizSlug } }),
  });

export function useSubmitAttempt(id: string) {
  const client = useQueryClient();
  const invalidate = useInvalidateStudent();
  return useMutation({
    mutationFn: () => api(`${attemptPath(id)}/submit`, attemptResponseSchema, { method: 'POST' }),
    onSuccess: (attempt) => client.setQueryData([STUDENT, attemptPath(id)], attempt),
    // After an error too: another tab may have submitted it.
    onSettled: invalidate,
  });
}
