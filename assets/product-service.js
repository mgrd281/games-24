import { StandardEvents } from '@shopify/events';

class ProductService extends HTMLElement {
  #picker;
  #pending;

  connectedCallback() {
    this.#picker = this.closest('.product-details')?.querySelector('variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#select);
  }

  disconnectedCallback() {
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#select);
    this.#pending = null;
  }

  #select = async ({ promise }) => {
    this.#pending = promise;
    const slot = this.querySelector('[data-service-variant]');
    slot.inert = true;
    try {
      const { detail } = await promise;
      if (!this.isConnected || this.#pending !== promise) return;
      const updated = detail?.resource && detail.html?.getElementById(this.id)?.querySelector('[data-service-variant]');
      slot.replaceChildren(...(updated ? Array.from(updated.cloneNode(true).children) : []));
    } catch (error) {
      if (this.#pending === promise) slot.replaceChildren();
      if (error.name !== 'AbortError') console.warn(error);
    } finally {
      if (this.#pending === promise) slot.inert = false;
    }
  };
}

if (!customElements.get('product-service')) customElements.define('product-service', ProductService);
