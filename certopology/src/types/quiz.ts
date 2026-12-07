export type QuestionCoreScope = 'protocol-mechanics' | 'cli-commands' | 'cross-topic-interactions';
export type QuestionScope = QuestionCoreScope | 'related-topics' | 'all';
export type QuestionFormat = 'single-choice' | 'multi-select' | 'cli-analysis' | 'scenario';

export type SectionMasteryStatus = 'not-started' | 'unfinished' | 'partially-finished' | 'mastered';
export type TopicMasteryStatus = 'not-started' | 'unfinished' | 'partially-finished' | 'mastered';

export interface QuizQuestion {
  id: string;
  certId: string;
  topicId: string;
  sectionId?: string;
  conceptTag?: string;
  isDynamic?: boolean;
  relatedTopicIds?: string[];
  scope: QuestionCoreScope;
  format: QuestionFormat;
  difficulty: 'Standard' | 'Hard' | 'Exam-Level';
  prompt: string;
  cliSnippet?: string;
  options: { id: string; text: string }[];
  correctOptionIds: string[];
  explanation: string;
  optionBreakdown?: Record<string, string>;
  commandOrRfcRef?: string;
}

export interface QuestionAttemptDetail {
  questionId: string;
  topicId: string;
  sectionId?: string;
  conceptTag: string;
  correct: boolean;
}

export interface SectionProgressRecord {
  sectionId: string;
  topicId: string;
  bestScorePercent: number;
  lastScorePercent: number;
  attempts: number;
  status: SectionMasteryStatus;
  lastAttemptAt: number;
}

export interface ConceptPerformance {
  key: string;
  topicId: string;
  sectionId?: string;
  conceptTag: string;
  attempts: number;
  correctCount: number;
  missedCount: number;
  lastMissedAt?: number;
  lastScorePercent: number;
}

export interface QuizAttemptSummary {
  id: string;
  certId: string;
  topicId: string;
  sectionId?: string;
  scope: QuestionScope;
  timestamp: number;
  totalQuestions: number;
  correctCount: number;
  durationSeconds: number;
  scorePercent: number;
  passedMastery?: boolean;
  missedConcepts?: string[];
  questionResults?: QuestionAttemptDetail[];
}
