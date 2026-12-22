import { StandardEvents } from '@shopify/events';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// The existing editorial description is one inline-styled HTML document. Reflow
// only its known structure. Ordinary Shopify rich text stays exactly as rendered.
function arrangeEditorial(article, description, extra) {
  const source = description.querySelector(':scope > div[lang="de"]');
  if (description.children.length !== 1 || source?.children.length !== 11) return;
  const [cover, badges, story, world, radio, box, platforms, facts, activation, faq] = source.children;
  const perspective = story.querySelector('h4 + p');
  const locations = world.querySelector(':scope > p');
  const delivery = box.querySelector(':scope > p');
  const questions = faq.querySelectorAll(':scope > details');
  const images = [cover, platforms].map((section) => {
    const background = section.querySelector('div[style*="url("]')?.style.backgroundImage;
    return background?.match(/url\(.*?\)/)?.[0];
  });
  const entries = Array.from(facts.querySelectorAll('div')).filter(
    (row) => row.children.length === 2 && row.firstElementChild.matches('div') &&
      !row.firstElementChild.childElementCount && row.lastElementChild.matches('div') &&
      !row.lastElementChild.querySelector('div')
  );
  const chaptersWithHeadings = [story, world, radio, box, platforms, facts, activation, faq];
  if (
    !perspective || !locations || !delivery || !questions.length || !entries.length ||
    !images.every(Boolean) || !badges.querySelector('span') ||
    chaptersWithHeadings.some((chapter) => !chapter.querySelector('h3')) ||
    source.querySelector('img, video, iframe, table, form, ul, ol') ||
    box.querySelectorAll('p').length !== 1 || facts.querySelector('p, a') ||
    description.textContent.trim() !== source.textContent.trim()
  ) return;

  // Keep the remaining sentences in their original chapters, including emphasis and links.
  const sentences = (p) => p.textContent.trim().replace(/([.!?])\s+/g, '$1\n').split('\n');
  const viewpoint = sentences(perspective);
  const landscape = sentences(locations);
  const shipment = sentences(delivery);
  if (viewpoint.length < 3 || landscape.length < 2 || shipment.length < 2 ||
      [perspective, locations, delivery].some((p) => p.childElementCount)) return;

  const highlights = element('ul', '', 'game-article__highlights');
  const points = [viewpoint.shift(), viewpoint.shift(), landscape.pop(), shipment.shift(), shipment.join(' ')];
  for (const point of points) highlights.append(element('li', point));

  const gallery = element('div', '', 'game-article__gallery');
  gallery.setAttribute('aria-hidden', 'true');
  for (const background of images) {
    const tile = element('div');
    tile.style.backgroundImage = background;
    gallery.append(tile);
  }

  const table = element('table', '', 'game-specs');
  table.append(element('caption', facts.querySelector('h3').textContent));
  const rows = table.createTBody();
  for (const entry of entries) {
    const row = rows.insertRow();
    const key = element('th', entry.firstElementChild.textContent.trim());
    key.scope = 'row';
    row.append(key, element('td', entry.lastElementChild.textContent.trim()));
  }

  perspective.textContent = viewpoint.join(' ');
  locations.textContent = landscape.join(' ');
  const side = article.querySelector('.game-article__side');
  const info = side.querySelector('.game-article__info') || side;
  const gameplay = story.querySelector('a');
  if (gameplay) {
    gameplay.removeAttribute('style');
    gameplay.className = 'game-article__play';
    gameplay.querySelector('span')?.remove();
    info.append(gameplay);
  }

  // Move the merchant's own content, preserving the original FAQ and game links.
  function chapter(section) {
    const details = element('details', '', 'game-article__chapter');
    const heading = section.querySelector('h3');
    // Use the short chapter label for navigation, leaving the full title in the text.
    const label = heading.previousElementSibling;
    const title = label?.textContent.trim() && !label.childElementCount ? label : heading;
    const summary = element('summary', title.textContent.trim());
    title.remove();
    details.append(summary, section);
    return details;
  }
  const questionsBlock = element('div', '', 'game-article__faq');
  questionsBlock.append(element('h2', faq.querySelector('h3').textContent));
  for (const question of questions) {
    question.open = false;
    questionsBlock.append(question);
  }
  for (const node of [source, questionsBlock]) {
    node.querySelectorAll('[style]').forEach((el) => {
      if (!el.matches('span[style*="url("]')) el.removeAttribute('style');
    });
  }
  story.firstElementChild?.classList.add('game-article__label');
  const instructions = chapter(activation);
  instructions.classList.add('game-article__steps');
  info.append(instructions);
  side.append(questionsBlock);
  const chapters = element('div', '', 'game-article__chapters');
  chapters.append(story, chapter(world), chapter(radio), chapter(platforms));
  extra.append(table, chapters);
  description.replaceChildren(highlights, gallery);
}

class GameArticle extends HTMLElement {
  #picker;
  #toggle;
  #extra;

  connectedCallback() {
    this.#toggle = this.querySelector('.game-article__toggle');
    this.#extra = this.querySelector('.game-article__extra');
    if (!this.#toggle || !this.#extra) return;
    if (!this.hasAttribute('data-ready')) {
      this.setAttribute('data-ready', '');
      arrangeEditorial(this, this.querySelector('.product-guide__description'), this.#extra);
      this.#prepareRows();
    }
    this.#toggle.addEventListener('click', this.#toggleDetails);
    this.#picker = this.closest('.game-product')?.querySelector('.product-details variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  disconnectedCallback() {
    this.#toggle?.removeEventListener('click', this.#toggleDetails);
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  #prepareRows() {
    const table = this.querySelector('.game-article__details > table');
    const remaining = Array.from(table.rows).slice(3);
    this.#extra.querySelector('[data-continuation]')?.remove();
    if (remaining.length) {
      const continuation = table.cloneNode(false);
      continuation.setAttribute('data-continuation', '');
      continuation.createTBody().append(...remaining);
      this.#extra.prepend(continuation);
    }
    this.#toggle.hidden = !this.#extra.childElementCount;
    this.#extra.hidden = this.#toggle.getAttribute('aria-expanded') !== 'true';
  }

  #toggleDetails = (event) => {
    const collapsing = !this.#extra.hidden;
    this.#extra.hidden = collapsing;
    this.#toggle.setAttribute('aria-expanded', String(!collapsing));
    // Keyboard users should tab through the revealed text before the collapse button.
    if (!collapsing && event.detail === 0) {
      this.#extra.focus({ preventScroll: true });
      this.#extra.scrollIntoView({ block: 'start' });
    } else if (collapsing && this.#toggle.getBoundingClientRect().top < 0) {
      this.#toggle.scrollIntoView({ block: 'center' });
    }
  };

  // Reuse the theme's resolved selection and its server-rendered fields. No
  // second request, client-side variant list, or reset of opened questions.
  #updateVariant = async (event) => {
    try {
      const { detail } = await event.promise;
      if (!this.isConnected) return;
      const next = detail?.html?.getElementById(this.id);
      if (!next) return;
      for (const selector of ['[data-article-number]', '.game-article__details > table']) {
        const updated = next.querySelector(selector);
        if (updated) this.querySelector(selector).replaceWith(updated.cloneNode(true));
      }
      this.#prepareRows();
    } catch (error) {
      if (error.name !== 'AbortError') console.warn(error);
    }
  };
}

if (!customElements.get('game-article')) customElements.define('game-article', GameArticle);
