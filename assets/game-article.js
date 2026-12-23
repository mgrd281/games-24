import { StandardEvents } from '@shopify/events';

// Shopify owns the description, including its images, links and embedded media.
// Only the variant-dependent fields outside it need updating.
class GameArticle extends HTMLElement {
  #picker;

  connectedCallback() {
    this.#picker = this.closest('.game-product')?.querySelector('.product-details variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  disconnectedCallback() {
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#updateVariant);
  }

  #updateVariant = async (event) => {
    try {
      const { detail } = await event.promise;
      if (!this.isConnected) return;
      const next = detail?.html?.getElementById(this.id);
      if (!next) return;
      for (const selector of ['[data-article-number]', '[data-article-specs]', '[data-article-related]']) {
        const updated = next.querySelector(selector);
        if (updated) this.querySelector(selector)?.replaceWith(updated.cloneNode(true));
      }
    } catch (error) {
      if (error.name !== 'AbortError') console.warn(error);
    }
  };
}

if (!customElements.get('game-article')) customElements.define('game-article', GameArticle);
