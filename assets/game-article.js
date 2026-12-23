import { StandardEvents } from '@shopify/events';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

// Look up symbols by label so edited or reordered rows never inherit another fact's icon.
const factIcons = new Map([
  ['entwickler & publisher', 'M3 21h18M5 21V5l10-2v18M15 9l4 1v11M8.5 8h.1m3-.6h.1m-3.2 4.1h.1m3-.6h.1M9 21v-5h2v5'],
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

function gameFacts(entries) {
  const list = element('div', '', 'game-specs__list');
  const credits = element('dl', '', 'game-specs__credits');
  const fields = element('dl', '', 'game-specs__fields');
  for (const entry of entries) {
    const label = entry.firstElementChild.textContent.trim();
    const key = label.toLowerCase().replace(/\s+/g, ' ');
    const term = element('dt', label);
    term.prepend(factIcon(key));
    const value = element('dd');
    // Keep the merchant's emphasis and line breaks without importing inline styles.
    for (const part of entry.lastElementChild.childNodes) {
      if (part.nodeName === 'STRONG') value.append(element('strong', part.textContent));
      else if (part.nodeName === 'BR') value.append(element('br'));
      else if (part.nodeType !== Node.COMMENT_NODE) value.append(part.textContent);
    }
    const row = element('div');
    row.append(term, value);
    if (key === 'entwickler & publisher' || key === 'erscheinungsdatum') {
      credits.append(row);
    } else {
      fields.append(row);
    }
  }
  if (credits.childElementCount) list.append(credits);
  if (fields.childElementCount) list.append(fields);
  return list;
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
    return background?.match(/url\(["']?(data:image\/webp;base64,[a-z0-9+/=]+)["']?\)/i)?.[1];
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

  const gallery = article.querySelector('template[data-game-scenes]')?.content.cloneNode(true);
  if (!gallery) return;
  gallery.querySelectorAll('.game-article__gallery img').forEach((img, i) => { img.src = images[i]; });

  const title = element('h3', facts.querySelector('h3').textContent.trim());
  title.tabIndex = -1;
  const specs = gameFacts(entries);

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
  extra.append(title, specs, chapters);
  extra.closest('.game-article__more').hidden = false;
  description.replaceChildren(highlights, gallery.querySelector('.game-article__gallery'));
  article.append(gallery.querySelector('dialog'));
}

class GameArticle extends HTMLElement {
  #picker;
  #toggle;
  #scenes;
  #gameplay;
  #sceneDialog;
  #screen;
  #sceneIndex = 0;

  connectedCallback() {
    const extra = this.querySelector('.game-article__extra');
    if (!extra) return;
    if (!this.hasAttribute('data-ready')) {
      this.setAttribute('data-ready', '');
      arrangeEditorial(this, this.querySelector('.product-guide__description'), extra);
    }
    this.#gameplay ??= this.querySelector('.game-article__play');
    this.#scenes ??= this.querySelector('.game-article__gallery');
    this.#sceneDialog = this.querySelector('.game-scene-viewer');
    if (this.#scenes && this.#sceneDialog) {
      this.#screen = window.matchMedia('(min-width: 1000px)');
      this.#screen.addEventListener('change', this.#positionScenes);
      this.#positionScenes();
      this.#scenes.addEventListener('click', this.#openScene);
      this.#sceneDialog.addEventListener('click', this.#handleScene);
      this.#sceneDialog.addEventListener('keydown', this.#navigateScene);
    }
    this.#toggle = this.querySelector('.game-article__toggle');
    this.#toggle?.addEventListener('click', this.#toggleDetails);
    this.#picker = this.closest('.game-product')?.querySelector('.product-details variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  disconnectedCallback() {
    this.#screen?.removeEventListener('change', this.#positionScenes);
    this.#scenes?.removeEventListener('click', this.#openScene);
    this.#sceneDialog?.removeEventListener('click', this.#handleScene);
    this.#sceneDialog?.removeEventListener('keydown', this.#navigateScene);
    this.#scenes?.remove();
    this.#gameplay?.remove();
    this.#toggle?.removeEventListener('click', this.#toggleDetails);
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  #positionScenes = () => {
    const media = this.closest('.game-product')?.querySelector('.product-information__media');
    const above = this.#screen.matches && media?.querySelector('.slideshow--single-media');
    const slot = above ? media : this.querySelector('.product-guide__description');
    if (slot && slot !== this.#scenes.parentElement) slot.append(this.#scenes);
    if (!this.#gameplay) return;
    const service = this.closest('.game-product')?.querySelector('.product-details product-service');
    const info = this.querySelector('.game-article__info') || this.querySelector('.game-article__side');
    if (above && service) service.append(this.#gameplay);
    else info?.insertBefore(this.#gameplay, info.querySelector('.game-article__steps'));
  };

  #showScene(index) {
    const images = this.#scenes.querySelectorAll('img');
    this.#sceneIndex = (index + images.length) % images.length;
    const source = images[this.#sceneIndex];
    const image = this.#sceneDialog.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    this.#sceneDialog.querySelector('span').textContent = source.alt;
  }

  #openScene = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    this.#showScene(Array.from(this.#scenes.children).indexOf(button));
    this.#sceneDialog.showModal();
  };

  #handleScene = (event) => {
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-step')) this.#showScene(this.#sceneIndex + Number(button.dataset.step));
    else if (button || event.target === this.#sceneDialog) this.#sceneDialog.close();
  };

  #navigateScene = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.#showScene(this.#sceneIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  };

  #toggleDetails = () => {
    const extra = this.querySelector('.game-article__extra');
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
  #updateVariant = async (event) => {
    try {
      const { detail } = await event.promise;
      if (!this.isConnected) return;
      const next = detail?.html?.getElementById(this.id);
      if (!next) return;
      for (const selector of ['[data-article-number]', '[data-article-specs]', '[data-article-related]']) {
        const updated = next.querySelector(selector);
        if (updated) this.querySelector(selector).replaceWith(updated.cloneNode(true));
      }
    } catch (error) {
      if (error.name !== 'AbortError') console.warn(error);
    }
  };
}

if (!customElements.get('game-article')) customElements.define('game-article', GameArticle);
