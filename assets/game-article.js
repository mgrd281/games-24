import { StandardEvents } from '@shopify/events';

// Look up symbols by label so edited or reordered rows never inherit another fact's icon.
const factIcons = new Map([
  ['entwickler und herausgeber', 'M3 21h18M5 21V5l10-2v18M15 9l4 1v11M8.5 8h.1m3-.6h.1m-3.2 4.1h.1m3-.6h.1M9 21v-5h2v5'],
  ['erscheinungsdatum', 'M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 9h.1m4.9 0h.1m4.9 0h.1M7 17.5h.1m4.9 0h.1'],
  ['genre & spielmodus', 'M7 5.5h10c2 0 3.1 1.7 3.6 4l1.2 6.3c.6 3.5-2.4 4.7-4.4 2.4L15 15.5H9l-2.4 2.7c-2 2.3-5 1.1-4.4-2.4l1.2-6.3c.5-2.3 1.6-4 3.6-4ZM6 10.5h4m-2-2v4m7-1h.2m2.3-2.3h.2'],
  ['sprache', 'M3 6h12M9 3v3m3.5 0c-.5 5-4.5 9.5-9 12m2-9c1.2 2.6 3 4.6 5.5 6m1 6 4.5-11h.5l4.5 11m-8-3.5H20'],
  ['freier speicherplatz', 'M2.5 14.5 5 5.8A2 2 0 0 1 7 4.5h10a2 2 0 0 1 2 1.3l2.5 8.7m-17-2h15a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM6 16h.1m3.4 0h.1'],
  ['altersfreigabe', 'm12 2 8 3v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8.5 11.5l2.5 2.5 4.5-5'],
  ['zusatzkäufe', 'M5 8h14l1.2 11a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2L5 8Zm3.5 0V6a3.5 3.5 0 0 1 7 0v2M12 12v5m-2.5-2.5h5'],
]);

function factIcon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  path.setAttribute('d', factIcons.get(key) || 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.2');
  svg.append(path);
  return svg;
}

function decorateFacts(extra, brandLink, topics) {
  const vendor = brandLink?.querySelector('strong')?.textContent.trim().toLowerCase();
  const labels = new Set();
  for (const term of extra.querySelectorAll('.game-specs__list dt')) {
    const label = term.textContent.trim().replace(/\s+/g, ' ');
    const key = label.toLowerCase();
    labels.add(label.split(' & ')[0]);
    if (!term.querySelector('svg')) term.prepend(factIcon(key));

    // Only link a plain publisher value when it matches the product's vendor.
    const value = term.nextElementSibling;
    if (key !== 'entwickler und herausgeber' || !vendor || !value?.matches('dd') ||
        value.childElementCount || value.textContent.trim().toLowerCase() !== vendor) continue;
    const link = document.createElement('a');
    link.href = brandLink.href;
    link.append(...value.childNodes);
    value.append(link);
  }
  topics.textContent = ['Genre', 'Sprache', 'Altersfreigabe'].filter((label) => labels.has(label)).join(' · ');
}

// The editor holds the complete, readable article. Only move marked sections
// into the theme layout. Ordinary descriptions and additional text stay intact.
function arrangeEditorial(article, more) {
  const description = article.querySelector('.product-guide__description');
  const extra = description.querySelector(':scope > .game-article__extra');
  const heading = extra?.querySelector('h3');
  if (!heading) return;

  const side = article.querySelector('.game-article__side');
  const info = side.querySelector('.game-article__info') || side;
  const steps = description.querySelector(':scope > .game-article__steps');
  const faq = description.querySelector(':scope > .game-article__faq');
  if (steps) info.append(steps);
  if (faq) side.append(faq);

  decorateFacts(extra, article.querySelector('.game-article__brand a'), more.querySelector('.game-article__topics'));
  heading.tabIndex = -1;
  extra.id = more.querySelector('.game-article__toggle').getAttribute('aria-controls');
  extra.hidden = true;
  more.prepend(extra);
  more.hidden = false;
  description.after(article.querySelector('.game-article__details'));
  article.classList.add('game-article--editorial');
}

class GameArticle extends HTMLElement {
  #picker;
  #pending;
  #toggle;
  #gameplay;
  #screen;

  connectedCallback() {
    const more = this.querySelector('.game-article__more');
    if (more?.hidden) arrangeEditorial(this, more);
    if (this.classList.contains('game-article--editorial')) {
      this.#gameplay ??= this.querySelector('.game-article__play');
    }
    if (this.#gameplay) {
      this.#screen = window.matchMedia('(min-width: 1000px)');
      this.#screen.addEventListener('change', this.#positionGameplay);
      this.#positionGameplay();
    }
    this.#toggle = this.querySelector('.game-article__more:not([hidden]) .game-article__toggle');
    this.#toggle?.addEventListener('click', this.#toggleDetails);
    this.#picker = this.closest('.game-product')?.querySelector('.product-details variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  disconnectedCallback() {
    this.#pending = null;
    this.#screen?.removeEventListener('change', this.#positionGameplay);
    this.#gameplay?.remove();
    this.#toggle?.removeEventListener('click', this.#toggleDetails);
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  #positionGameplay = () => {
    const media = this.closest('.game-product')?.querySelector('.product-information__media');
    const above = this.#screen.matches && media?.querySelector('game-gallery, .slideshow--single-media');
    const service = this.closest('.game-product')?.querySelector('.product-details product-service.game-service');
    const info = this.querySelector('.game-article__info') || this.querySelector('.game-article__side');
    if (above && service) service.append(this.#gameplay);
    else info?.insertBefore(this.#gameplay, info.querySelector('.game-article__steps'));
  };

  #toggleDetails = () => {
    const extra = this.querySelector('.game-article__more > .game-article__extra');
    const opening = extra.hidden;
    extra.hidden = !opening;
    this.#toggle.setAttribute('aria-expanded', String(opening));

    // The control follows the content. Start reading at the heading and return to the button on collapse.
    const target = opening ? extra.querySelector('h3') : this.#toggle;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: opening ? 'nearest' : 'center', behavior: 'instant' });
  };

  // Reuse the theme's resolved selection and its server-rendered fields. No
  // second request, client-side variant list, or reset of opened questions.
  #updateVariant = async ({ promise }) => {
    this.#pending = promise;
    const related = this.querySelector('[data-article-related]');
    if (related) related.inert = true;
    try {
      const { detail } = await promise;
      if (!this.isConnected || this.#pending !== promise) return;
      const next = detail?.html?.getElementById(this.id);
      if (!next) return;
      for (const selector of ['[data-article-number]', '[data-article-specs]']) {
        const updated = next.querySelector(selector);
        if (updated) this.querySelector(selector)?.replaceWith(updated.cloneNode(true));
      }
      const accessories = detail.resource && next.querySelector('[data-article-related]');
      if (accessories) related?.replaceWith(accessories.cloneNode(true));
    } catch (error) {
      if (error.name !== 'AbortError') console.warn(error);
    } finally {
      if (this.#pending === promise) {
        this.#pending = null;
        if (related?.isConnected) related.hidden = true;
      }
    }
  };
}

if (!customElements.get('game-article')) customElements.define('game-article', GameArticle);
