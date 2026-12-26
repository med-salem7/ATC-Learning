import type { AttemptQuestion } from '@atc/shared';
import { useTranslation } from 'react-i18next';
import type { ContentLanguage } from '../../services/content-language';

/** One question. With a correction, the options are read-only and say which are right. */
export function Question({
  question,
  selected,
  language,
  onSelect,
}: {
  question: AttemptQuestion;
  language: ContentLanguage;
  selected: string[];
  onSelect?: (optionIds: string[]) => void;
}) {
  const { t } = useTranslation();
  const { correction, kind } = question;
  const multiple = kind === 'MULTIPLE';
  // A question without an English version stays in French.
  const english = language === 'en' && question.textEn !== null;
  const lang = english ? 'en' : 'fr';

  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 max-w-[72ch] font-display text-2xl font-semibold" lang={lang}>
        {english ? question.textEn : question.text}
      </legend>
      {multiple && <p className="text-navy-700">{t('quiz.multiple')}</p>}
      {question.options.map(({ id, text, textEn }) => {
        const checked = selected.includes(id);
        const isRight = correction?.correctOptionIds.includes(id);
        const mark = correction && (isRight ? 'right' : checked ? 'wrong' : undefined);
        return (
          <label
            key={id}
            className={`flex max-w-[72ch] items-start gap-3 rounded-md border-2 bg-white px-4 py-3 ${
              mark === 'right'
                ? 'border-emerald-700'
                : mark === 'wrong'
                  ? 'border-red-700'
                  : 'border-mist-200 hover:border-mist-400 has-checked:border-aviation-600 has-checked:bg-aviation-100'
            }`}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={question.id}
              checked={checked}
              disabled={!onSelect}
              onChange={() =>
                onSelect?.(
                  !multiple
                    ? [id]
                    : checked
                      ? selected.filter((other) => other !== id)
                      : [...selected, id],
                )
              }
              className="mt-1 size-5 shrink-0 accent-aviation-600"
            />
            <span className="flex-1" lang={lang}>
              {english ? textEn : text}
            </span>
            {mark && (
              <strong className={mark === 'right' ? 'text-emerald-800' : 'text-red-700'}>
                {t(`quiz.mark.${mark}`)}
              </strong>
            )}
          </label>
        );
      })}
      {correction && (
        <div
          role="status"
          className={`max-w-[72ch] space-y-2 rounded-md border-s-4 px-4 py-3 ${correction.isCorrect ? 'border-emerald-700 bg-emerald-50' : 'border-red-700 bg-red-50'}`}
        >
          <p className="font-bold">
            {correction.isCorrect
              ? t('quiz.correct')
              : selected.length === 0
                ? t('quiz.unanswered')
                : t('quiz.incorrect')}
          </p>
          <p lang={lang}>{english ? correction.explanationEn : correction.explanation}</p>
          {question.requiresVerification && (
            <p className="text-sm">
              <strong className="tag">{t('lesson.verify')}</strong>
              {t('lesson.verifyDetail')}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}
