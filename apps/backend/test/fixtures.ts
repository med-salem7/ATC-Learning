import { type Content, parseLesson, type QuizSource } from '../src/content/load.js';

const body = (title: string) => `---
topic: ${title === 'Météo générale' ? 'sujet-b' : 'sujet-a'}
title: ${title}
position: ${title === 'Leçon deux' ? 2 : 1}
minutes: 10
resources:
  - { citation: Référence de test, scope: ICAO, edition: 1re édition, verifiedOn: '2026-01-02' }
---
## [OBJECTIVES] Objectifs
- Comprendre.
## [INTRODUCTION] Introduction
Texte.
## [EXPLANATION verify] Règle à vérifier
| A | B |
| --- | --- |
| 1 | 2 |
## [TERMINOLOGY] Vocabulaire
Texte.
## [EXAMPLE 3d=tower] Exemple
Texte.
## [SUMMARY] Résumé
Texte.
## [REVISION_QUESTIONS] Questions
Texte.
`;

const question = (n: number): QuizSource['questions'][number] => ({
  key: `q${n}`,
  text: `Question ${n}`,
  verify: n === 1,
  // Question 3 has two correct answers.
  correct: n === 3 ? ['Juste 3a', 'Juste 3b'] : [`Juste ${n}`],
  wrong: [`Faux ${n}a`, `Faux ${n}b`],
  explanation: `SECRET-EXPLICATION ${n}`,
});

const quiz = (slug: string, feedback: QuizSource['feedback']): QuizSource => ({
  slug,
  subject: 'matiere-un',
  title: slug,
  feedback,
  draw: 3,
  questions: [1, 2, 3, 4].map(question),
});

/** Small catalogue seeded for every test run; a new object each time, so tests may alter it. */
export const fixtureContent = (): Content => ({
  structure: {
    years: [
      {
        number: 1,
        title: 'Première année',
        subjects: [
          {
            slug: 'matiere-un',
            title: 'Matière un',
            topics: [
              { slug: 'sujet-a', title: 'Sujet A', proposed: false },
              { slug: 'sujet-b', title: 'Sujet B', proposed: true },
            ],
          },
        ],
      },
      { number: 2, title: 'Deuxième année', subjects: [] },
    ],
  },
  lessons: [
    parseLesson('lecon-un', body('Leçon un')),
    parseLesson('lecon-deux', body('Leçon deux')),
    parseLesson('meteo-generale', body('Météo générale')),
  ],
  documents: [],
  reviews: [],
  quizzes: [quiz('quiz-immediat', 'IMMEDIATE'), quiz('quiz-final', 'AFTER_SUBMIT')],
});
