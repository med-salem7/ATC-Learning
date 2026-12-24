/** Validates content/ without a database and reports what is still missing. */
import { coverage, DEFAULT_CONTENT_DIR, loadContent } from '../content/load.js';

const content = loadContent(process.argv[2] ?? DEFAULT_CONTENT_DIR);
const { subjectsWithoutLesson, subjectsWithoutQuiz, topicsWithoutLesson } = coverage(content);
const openRemarks = content.reviews.filter((r) => r.kind !== 'VALIDATION' && !r.resolvedOn);
const lines = [
  `English versions: ${content.lessons.filter((l) => l.english).length}`,
  `Register: ${content.documents.length} documents, ${content.documents.filter((d) => !d.verifiedOn).length} never read`,
  `Review log: ${content.reviews.length} entries, ${openRemarks.length} open`,
  `${content.lessons.length} lessons, ${content.quizzes.length} quizzes, ${content.quizzes.reduce((n, q) => n + q.questions.length, 0)} questions`,
  `Reviewed lessons: ${content.lessons.filter((l) => l.review).length}`,
  `Subjects without a lesson: ${subjectsWithoutLesson.join(', ') || 'none'}`,
  `Subjects without a quiz: ${subjectsWithoutQuiz.join(', ') || 'none'}`,
  `Topics without a lesson (${topicsWithoutLesson.length}): ${topicsWithoutLesson.join(', ') || 'none'}`,
];
process.stdout.write(`${lines.join('\n')}\n`);
if (subjectsWithoutLesson.length + subjectsWithoutQuiz.length > 0) process.exitCode = 1;
