/** The page stands still while the next one loads, so it never waits longer than this. */
const MAX_WAIT_MS = 200;

/** Headline and photo: the parts of a story that travel between the list and the article. Animated in app/globals.css. */
type StoryParts = readonly [title?: Element | null, photo?: Element | null];
const PART_NAMES = ['story-title', 'story-photo'];

const isOnScreen = (element: Element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
};

function setNames(parts: StoryParts, isNamed: boolean) {
  parts.forEach((part, i) => {
    if (part instanceof HTMLElement) part.style.viewTransitionName = isNamed && isOnScreen(part) ? PART_NAMES[i] : '';
  });
}

const photoIn = (container: Element | null) => container?.querySelector('[data-photo]');

/** A headline link in the list. A link that only mentions a story inside another one has no photo of its own. */
export function teaserParts(link: Element | null): StoryParts {
  const headline = link?.closest('h3');
  return headline ? [headline, photoIn(headline.closest('article'))] : [link];
}

/** Null until the article page is there. */
export function articleParts(id: string): StoryParts | null {
  const article = document.querySelector(`[data-article="${CSS.escape(id)}"]`);
  return article && [article.querySelector('h1'), photoIn(article)];
}

/** Null until the list is there. */
export function listParts(id: string): StoryParts | null {
  if (!document.querySelector('main [data-story]')) return null;
  return teaserParts(document.querySelector(`main h3 [data-story="${CSS.escape(id)}"]`));
}

/** Null when it is not there by `deadline` (performance.now() time). */
function waitFor<T>(find: () => T | null, deadline: number): Promise<T | null> {
  return new Promise((resolve) => {
    const finish = (found: T | null) => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(found);
    };
    const check = () => {
      const found = find();
      if (found) finish(found);
    };
    const observer = new MutationObserver(check);
    const timer = setTimeout(() => finish(null), deadline - performance.now());
    observer.observe(document.body, { childList: true, subtree: true });
    check();
  });
}

const canAnimate = () => 'startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start(update: () => void | Promise<void>): ViewTransition {
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {}); // skipped: the change itself still happens
  return transition;
}

/** Crossfades the whole page around a change that is applied at once. */
export function crossfade(change: () => void) {
  if (canAnimate()) start(change);
  else change();
}

let isNavigating = false;

/** Goes to another page; the headline and photo move to their new place when that page arrives in time. */
export function navigateWithStory(navigate: () => void, from: StoryParts, findNext: () => StoryParts | null) {
  if (isNavigating) return; // second click of a double click
  if (!canAnimate()) return navigate();

  isNavigating = true;
  const deadline = performance.now() + MAX_WAIT_MS;
  let named = from;
  setNames(named, true);
  document.documentElement.dataset.storyTransition = '';
  const transition = start(async () => {
    navigate();
    const next = await waitFor(findNext, deadline);
    // Going back in history, the browser restores the scroll position just after the list has appeared.
    await new Promise((resolve) => setTimeout(resolve));
    setNames(named, false);
    if (!next) return transition.skipTransition();
    named = next;
    setNames(named, true);
  });
  transition.finished.finally(() => {
    setNames(named, false);
    delete document.documentElement.dataset.storyTransition;
    isNavigating = false;
  });
}
