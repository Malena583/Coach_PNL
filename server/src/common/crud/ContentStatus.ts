export const ContentStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
} as const;

export type ContentStatus =
  (typeof ContentStatus)[keyof typeof ContentStatus];
