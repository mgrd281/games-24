class ProductShare extends HTMLElement {
  connectedCallback() {
    if (!navigator.share && !navigator.clipboard?.writeText) return;

    const button = this.querySelector('button');
    if (!button) return;
    if (!navigator.share) button.querySelector('span').textContent = this.dataset.copy;
    this.hidden = false;
    button.onclick = async () => {
      // The variant picker updates the address whenever the selection changes.
      const current = new URL(window.location.href);
      const variant = current.searchParams.get('variant');
      const product = new URL(current.pathname, current.origin);
      if (variant) product.searchParams.set('variant', variant);
      const url = product.href;
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, url });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }

      const status = this.querySelector('[role="status"]');
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = this.dataset.copied;
      } catch {
        status.textContent = this.dataset.error;
      }
      clearTimeout(this.timer);
      this.timer = setTimeout(() => (status.textContent = ''), 3000);
    };
  }
}

if (!customElements.get('product-share')) customElements.define('product-share', ProductShare);
