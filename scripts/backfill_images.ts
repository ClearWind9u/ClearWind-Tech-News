import type { NewsItem } from '../types/news';

/** Pages read at once, never two from the same host. */
const MAX_PARALLEL_PAGES = 4;
/** An image on this many stories of one source is the site's default share image, not a photo of the story. */
const SITE_DEFAULT_FROM = 3;

type Story = Pick<NewsItem, 'id' | 'url' | 'sourceName' | 'thumbnailUrl'>;

/** Photo URL by story id. `stored` is every stored story, so a default image already in use is recognised too. */
export async function findImagesForStories(
  missing: readonly Story[],
  stored: readonly Story[],
  lookUp: (pageUrl: string) => Promise<string | undefined>
): Promise<Map<string, string>> {
  const byHost = new Map<string, Story[]>();
  for (const story of missing) {
    const host = new URL(story.url).hostname;
    byHost.set(host, [...(byHost.get(host) ?? []), story]);
  }

  // Each worker takes a whole host and reads its pages one after another.
  const hosts = Array.from(byHost.values());
  const found = new Map<string, string>();
  const worker = async () => {
    for (let stories = hosts.shift(); stories; stories = hosts.shift()) {
      for (const story of stories) {
        const imageUrl = await lookUp(story.url);
        if (imageUrl) found.set(story.id, imageUrl);
      }
    }
  };
  await Promise.all(Array.from({ length: MAX_PARALLEL_PAGES }, worker));

  const uses = new Map<string, number>();
  const keyOf = (story: Story) => `${story.sourceName} ${found.get(story.id) ?? story.thumbnailUrl}`;
  for (const story of stored) uses.set(keyOf(story), (uses.get(keyOf(story)) ?? 0) + 1);
  for (const story of missing) {
    if ((uses.get(keyOf(story)) ?? 0) >= SITE_DEFAULT_FROM) found.delete(story.id);
  }
  return found;
}
