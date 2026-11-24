import type {
  GrammarLessonDetailData,
  GrammarLessonsListData,
  GrammarTopic,
} from "@samido/shared";

import { AppError } from "../../lib/app-error";
import {
  findAllGrammarLessons,
  findCompletedGrammarChapters,
  findGrammarLessonByChapter,
  findGrammarPointsByLessonId,
  findGrammarPointsByTopic,
} from "./grammar.repo";

export async function listGrammarLessonsService(params: {
  userId?: number;
  topic?: GrammarTopic;
}): Promise<GrammarLessonsListData> {
  const [lessonRows, completedSet, topicPoints] = await Promise.all([
    findAllGrammarLessons(),
    params.userId
      ? findCompletedGrammarChapters(params.userId)
      : Promise.resolve(new Set<number>()),
    params.topic ? findGrammarPointsByTopic(params.topic) : Promise.resolve([]),
  ]);

  return {
    lessons: lessonRows.map((row) => ({
      chapter: Number(row.chapter),
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      isCompleted: completedSet.has(Number(row.chapter)),
    })),
    points: topicPoints,
  };
}

export async function getGrammarLessonDetailService(params: {
  chapter: number;
  userId?: number;
}): Promise<GrammarLessonDetailData> {
  if (
    !Number.isInteger(params.chapter) ||
    params.chapter < 1 ||
    params.chapter > 25
  ) {
    throw AppError.notFound("Bab tata bahasa tidak ditemukan.");
  }

  const lesson = await findGrammarLessonByChapter(params.chapter);
  if (!lesson) {
    throw AppError.notFound("Bab tata bahasa tidak ditemukan.");
  }

  const [points, completedSet] = await Promise.all([
    findGrammarPointsByLessonId(Number(lesson.id)),
    params.userId
      ? findCompletedGrammarChapters(params.userId)
      : Promise.resolve(new Set<number>()),
  ]);

  return {
    chapter: Number(lesson.chapter),
    slug: lesson.slug,
    title: lesson.title,
    summary: lesson.summary,
    isCompleted: completedSet.has(Number(lesson.chapter)),
    points,
  };
}
