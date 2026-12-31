import type { ContributorContent, Problem } from './model';
import { proposeSlug } from './slug';

export const EMPTY_PROFILE: ContributorContent = {
  name: '',
  role: '',
  language: 'sv',
  bio: '',
  topics: [],
  portraitUrl: '',
  portraitAlt: '',
};

/** What is sent for a profile. While it is written, its topics are kept exactly as they were typed. */
export const profileToSave = (
  id: string,
  updatedAt: string | null,
  content: ContributorContent,
) => ({
  id,
  updatedAt,
  slug: proposeSlug(content.name, 'skribent'),
  content: { ...content, topics: content.topics.map((topic) => topic.trim()).filter(Boolean) },
});

/** A profile that was written in the invitation and could not be saved (decisions NFR7.44). */
export interface UnsavedProfile {
  id: string;
  content: ContributorContent;
  problems: Problem[];
}
