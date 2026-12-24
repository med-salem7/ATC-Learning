import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sectionKindSchema, slugSchema, visualizationKeySchema } from '@atc/shared';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table';
import { gfmTable } from 'micromark-extension-gfm-table';
import { visit } from 'unist-util-visit';
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import {
  documentsFileSchema,
  type DocumentSource,
  lessonHeaderSchema,
  quizFileSchema,
  type ReviewEntry,
  reviewsFileSchema,
  type Structure,
  structureSchema,
  translationHeaderSchema,
} from './schema.js';

export const DEFAULT_CONTENT_DIR = fileURLToPath(new URL('../../../../content', import.meta.url));

type SectionKind = z.infer<typeof sectionKindSchema>;
interface SectionSource {
  kind: SectionKind;
  title: string;
  body: string;
  requiresVerification: boolean;
  visualizationKey: string | null;
}
export interface LessonSource extends z.infer<typeof lessonHeaderSchema> {
  slug: string;
  sections: SectionSource[];
  /** Same sections, in the same order. */
  english?: { title: string; sections: SectionSource[] };
}
export type QuizSource = z.infer<typeof quizFileSchema> & { slug: string };
export interface Content {
  structure: Structure;
  lessons: LessonSource[];
  quizzes: QuizSource[];
  documents: DocumentSource[];
  reviews: ReviewEntry[];
}

const REQUIRED_KINDS: SectionKind[] = [
  'OBJECTIVES',
  'INTRODUCTION',
  'EXPLANATION',
  'TERMINOLOGY',
  'EXAMPLE',
  'SUMMARY',
  'REVISION_QUESTIONS',
];

/** Content is trusted input, but a mistake must not become stored XSS. */
function assertSafeMarkdown(markdown: string): void {
  const tree = fromMarkdown(markdown, {
    extensions: [gfmTable()],
    mdastExtensions: [gfmTableFromMarkdown()],
  });
  visit(tree, (node) => {
    if (node.type === 'html') throw new Error(`raw HTML is not allowed: ${node.value}`);
    if ((node.type === 'link' || node.type === 'definition') && !/^https:\/\//.test(node.url)) {
      throw new Error(`only https links are allowed: ${node.url}`);
    }
    if (node.type === 'image' || node.type === 'imageReference') {
      throw new Error('images are not supported yet');
    }
  });
}

/**
 * Lesson format: YAML front matter, then sections headed `## [KIND] Title`. Options inside the
 * brackets: `verify` (needs confirmation) and `3d=key` or `tool=key` (interactive module).
 */
function parseFile<T extends z.ZodType>(source: string, headerSchema: T) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error('missing front matter');
  const header = headerSchema.parse(parseYaml(match[1] ?? ''));
  const [before, ...blocks] = (match[2] ?? '').split(/^## /m);
  if (before?.trim()) throw new Error('text before the first section');

  const sections = blocks.map((block): SectionSource => {
    const heading = /^\[([^\]]+)\] (.+)\n([\s\S]*)$/.exec(block);
    if (!heading) throw new Error(`malformed section heading: ${block.split('\n')[0]}`);
    const [, tags = '', title = '', rest = ''] = heading;
    const [kind, ...options] = tags.split(' ');
    const body = rest.trim();
    if (!body) throw new Error(`empty section: ${title}`);
    assertSafeMarkdown(body);
    const visualization = options.find((option) => /^(3d|tool)=/.test(option));
    const unknown = options.filter((option) => option !== 'verify' && option !== visualization);
    if (unknown.length > 0) throw new Error(`unknown section option: ${unknown.join(' ')}`);
    return {
      kind: sectionKindSchema.parse(kind),
      title: title.trim(),
      body,
      requiresVerification: options.includes('verify'),
      visualizationKey: visualization
        ? visualizationKeySchema.parse(visualization.split('=')[1])
        : null,
    };
  });
  const missing = REQUIRED_KINDS.filter((kind) => !sections.some((s) => s.kind === kind));
  if (missing.length > 0) throw new Error(`missing sections: ${missing.join(', ')}`);
  return { header, sections };
}

export function parseLesson(slug: string, source: string): LessonSource {
  const { header, sections } = parseFile(source, lessonHeaderSchema);
  return { ...header, slug: slugSchema.parse(slug), sections };
}

/** Section kinds, options and order must match, so both languages share the reading position. */
export function addTranslation(lesson: LessonSource, source: string): void {
  const { header, sections } = parseFile(source, translationHeaderSchema);
  const shape = (list: SectionSource[]) =>
    list.map((s) => `${s.kind} ${s.requiresVerification} ${s.visualizationKey}`).join('\n');
  if (shape(sections) !== shape(lesson.sections)) {
    throw new Error(`${lesson.slug}: the English sections do not match the French ones`);
  }
  lesson.english = { ...header, sections };
}

function readYaml<T extends z.ZodType>(file: string, schema: T, empty: unknown): z.output<T> {
  return schema.parse(existsSync(file) ? (parseYaml(readFileSync(file, 'utf8')) ?? empty) : empty);
}

function readAll<T>(dir: string, extension: string, parse: (slug: string, text: string) => T): T[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .sort()
    .map((name) => {
      try {
        return parse(basename(name, extension), readFileSync(join(dir, name), 'utf8'));
      } catch (error) {
        throw new Error(`${name}: ${error instanceof Error ? error.message : String(error)}`, {
          cause: error,
        });
      }
    });
}

function assertUnique(label: string, values: string[]): void {
  const repeated = values.find((value, index) => values.indexOf(value) !== index);
  if (repeated !== undefined) throw new Error(`duplicate ${label}: ${repeated}`);
}

/** Reads and cross-checks everything; any problem stops the seed before it writes. */
export function loadContent(root: string): Content {
  const dir = join(root, 'fr');
  const structure = structureSchema.parse(
    parseYaml(readFileSync(join(dir, 'structure.yaml'), 'utf8')),
  );
  const lessons = readAll(join(dir, 'lessons'), '.md', parseLesson);
  const quizzes = readAll(join(dir, 'quizzes'), '.yaml', (slug, text): QuizSource => {
    const quiz = quizFileSchema.parse(parseYaml(text));
    if (quiz.draw > quiz.questions.length) throw new Error('draw exceeds the number of questions');
    assertUnique(
      'question key',
      quiz.questions.map((q) => q.key),
    );
    for (const { key, correct, wrong, en } of quiz.questions) {
      assertUnique(`option in ${key}`, [...correct, ...wrong]);
      if (!en) continue;
      assertUnique(`English option in ${key}`, [...en.correct, ...en.wrong]);
      if (en.correct.length !== correct.length || en.wrong.length !== wrong.length) {
        throw new Error(`${key}: the English answers do not match the French ones`);
      }
    }
    return { ...quiz, slug: slugSchema.parse(slug) };
  });

  for (const [slug, text] of readAll(join(root, 'en/lessons'), '.md', (...file) => file)) {
    const lesson = lessons.find((l) => l.slug === slug);
    if (!lesson) throw new Error(`${slug}: English version of an unknown lesson`);
    addTranslation(lesson, text);
  }
  const documents = readYaml(join(root, 'documents.yaml'), documentsFileSchema, []);
  const reviews = readYaml(join(root, 'reviews.yaml'), reviewsFileSchema, []);

  const subjects = structure.years.flatMap((year) => year.subjects);
  const topics = subjects.flatMap((subject) => subject.topics);
  assertUnique(
    'subject',
    subjects.map((s) => s.slug),
  );
  assertUnique(
    'topic',
    topics.map((t) => t.slug),
  );
  assertUnique(
    'lesson position',
    lessons.map((l) => `${l.topic} #${l.position}`),
  );
  for (const lesson of lessons) {
    if (!topics.some((t) => t.slug === lesson.topic)) {
      throw new Error(`${lesson.slug}: unknown topic ${lesson.topic}`);
    }
  }
  for (const quiz of quizzes) {
    if (!subjects.some((s) => s.slug === quiz.subject)) {
      throw new Error(`${quiz.slug}: unknown subject ${quiz.subject}`);
    }
  }
  assertUnique(
    'document',
    documents.map((d) => d.key),
  );
  for (const lesson of lessons) {
    for (const resource of lesson.resources) {
      if ('document' in resource && !documents.some((d) => d.key === resource.document)) {
        throw new Error(`${lesson.slug}: unknown document ${resource.document}`);
      }
    }
  }
  for (const { lesson: slug, kind, resolvedOn } of reviews) {
    const lesson = lessons.find((l) => l.slug === slug);
    if (!lesson) throw new Error(`review of an unknown lesson: ${slug}`);
    if (lesson.review && kind === 'ERROR' && !resolvedOn) {
      throw new Error(`${slug}: signed although a reported error is still open`);
    }
  }
  return { structure, lessons, quizzes, documents, reviews };
}

/** What is still missing for each subject to be more than a title. */
export function coverage({ structure, lessons, quizzes }: Content) {
  const published = new Set(lessons.filter((l) => l.published).map((l) => l.topic));
  const subjects = structure.years.flatMap((year) => year.subjects);
  return {
    subjectsWithoutLesson: subjects
      .filter((s) => !s.topics.some((t) => published.has(t.slug)))
      .map((s) => s.slug),
    subjectsWithoutQuiz: subjects
      .filter((s) => !quizzes.some((q) => q.subject === s.slug))
      .map((s) => s.slug),
    topicsWithoutLesson: subjects
      .flatMap((s) => s.topics)
      .filter((t) => !published.has(t.slug))
      .map((t) => t.slug),
  };
}
