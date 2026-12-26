import { attemptQuestionSchema, type AttemptResponse } from '@atc/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { ErrorNotice } from '../../components/feedback';
import { api } from '../../services/api-client';
import type { ContentLanguage } from '../../services/content-language';
import { useSubmitAttempt } from '../learning/queries';
import { Question } from './Question';

export function QuizPlayer({
  attempt,
  language,
}: {
  attempt: AttemptResponse;
  language: ContentLanguage;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const { id, questions, feedbackMode } = attempt;
  const isAnswered = (index: number) => !!questions[index]?.selectedOptionIds.length;
  const firstOpen = questions.findIndex((_, index) => !isAnswered(index));
  // One step past the last question is the review before submitting.
  const [step, setStep] = useState(firstOpen === -1 ? questions.length : firstOpen);
  const [drafts, setDrafts] = useState<Record<string, string[]>>({});
  const submit = useSubmitAttempt(id);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const goTo = (next: number) => {
    moved.current = true;
    save.reset();
    setStep(next);
  };
  const save = useMutation({
    mutationFn: ({ questionId, optionIds }: { questionId: string; optionIds: string[] }) =>
      api(`/quiz-attempts/${id}/answers/${questionId}`, attemptQuestionSchema, {
        method: 'PUT',
        body: { optionIds },
      }),
    onSuccess: (updated) => {
      client.setQueryData<AttemptResponse>(
        ['student', `/quiz-attempts/${id}`],
        (old) =>
          old && {
            ...old,
            questions: old.questions.map((q) => (q.id === updated.id ? updated : q)),
          },
      );
      setDrafts((old) => ({ ...old, [updated.id]: updated.selectedOptionIds }));
      if (feedbackMode === 'AFTER_SUBMIT') goTo(step + 1);
    },
    // Answered or submitted in another tab: show what the server has.
    onError: () => client.invalidateQueries({ queryKey: ['student', `/quiz-attempts/${id}`] }),
  });

  useEffect(() => {
    if (moved.current) panel.current?.focus();
  }, [step]);

  const question = questions[step];
  const selected = question && (drafts[question.id] ?? question.selectedOptionIds);
  const missing = questions.filter((_, index) => !isAnswered(index)).length;
  const unsaved = questions.filter((q) => {
    const draft = drafts[q.id];
    return !!draft?.length && [...draft].sort().join() !== [...q.selectedOptionIds].sort().join();
  }).length;

  return (
    <div className="space-y-8">
      <nav aria-label={t('quiz.questions')}>
        <ol className="flex flex-wrap gap-1.5">
          {questions.map(({ id: questionId, position }, index) => (
            <li key={questionId}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                aria-label={t(isAnswered(index) ? 'quiz.goToAnswered' : 'quiz.goTo', { position })}
                onClick={() => goTo(index)}
                className={`size-11 rounded-md border border-navy-500 font-semibold current:border-navy-900 current:bg-sign current:text-navy-950 ${isAnswered(index) ? 'bg-navy-900 text-white' : 'bg-white'}`}
              >
                {position}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-current={question ? undefined : 'step'}
              onClick={() => goTo(questions.length)}
              className="min-h-11 rounded-md border border-navy-500 bg-white px-4 font-semibold current:bg-sign"
            >
              {t('quiz.finish')}
            </button>
          </li>
        </ol>
      </nav>

      <div ref={panel} tabIndex={-1} className="space-y-6 outline-none">
        {question && selected ? (
          <>
            <p className="text-navy-700">
              {t('quiz.position', { position: question.position, total: questions.length })}
            </p>
            <Question
              question={question}
              language={language}
              selected={selected}
              {...(!question.correction && {
                onSelect: (optionIds) => setDrafts({ ...drafts, [question.id]: optionIds }),
              })}
            />
            {save.error && <ErrorNotice error={save.error} />}
            {question.correction ? (
              <Button onClick={() => goTo(step + 1)}>{t('common.continue')}</Button>
            ) : (
              <Button
                disabled={selected.length === 0 || save.isPending}
                onClick={() => save.mutate({ questionId: question.id, optionIds: selected })}
              >
                {t(`quiz.answer.${feedbackMode}`)}
              </Button>
            )}
          </>
        ) : (
          <>
            <h2 className="text-2xl">{t('quiz.finishTitle')}</h2>
            <p>{missing === 0 ? t('quiz.allAnswered') : t('quiz.missing', { count: missing })}</p>
            {unsaved > 0 && <p className="font-bold">{t('quiz.unsaved', { count: unsaved })}</p>}
            {submit.error && <ErrorNotice error={submit.error} />}
            <Button disabled={submit.isPending} onClick={() => submit.mutate()}>
              {t('quiz.submit')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
