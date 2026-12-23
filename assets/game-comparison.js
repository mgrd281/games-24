import { StandardEvents } from '@shopify/events';

/** Enhance the server-rendered table. Variant links also work without this script. */
class GameComparison extends HTMLElement {
  #picker;

  connectedCallback() {
    const table = this.querySelector('table');
    if (!table) return;

    const pair = table.querySelector('.game-comparison__pair');
    if (pair) {
      const first = pair.querySelector('select');
      if (pair.dataset.selected && pair.dataset.selected !== pair.querySelectorAll('select')[1].value) {
        first.value = pair.dataset.selected;
        if (!first.value) first.selectedIndex = 0;
      }
      pair.hidden = false;
    }

    this.addEventListener('change', this.#update);
    this.addEventListener('click', this.#choose);
    this.#picker = this.closest('.game-product')?.querySelector('.product-details variant-picker');
    this.#picker?.addEventListener(StandardEvents.productSelect, this.#syncVariant);
    this.#update();
  }

  disconnectedCallback() {
    this.removeEventListener('change', this.#update);
    this.removeEventListener('click', this.#choose);
    this.#picker?.removeEventListener(StandardEvents.productSelect, this.#syncVariant);
  }

  // Match Dwell's resolved selection, including unavailable combinations.
  #syncVariant = (event) => {
    event.promise.then(({ detail }) => {
      if (!this.isConnected) return;
      const selected = String(detail?.resource?.id);
      for (const cell of this.querySelectorAll('[data-version]')) {
        const current = cell.dataset.version === selected;
        cell.toggleAttribute('data-current', current);
        const link = cell.querySelector('.game-comparison__link');
        if (!link) continue;
        if (current) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }

      const pair = this.querySelector('.game-comparison__pair');
      if (pair) {
        pair.dataset.selected = selected;
        const [first, second] = pair.querySelectorAll('select');
        if (selected !== first.value && selected !== second.value && first.querySelector(`option[value="${selected}"]`)) {
          first.value = selected;
          this.#update();
        }
      }
    }).catch((error) => {
      if (error.name !== 'AbortError') console.warn(error);
    });
  };

  #update = () => {
    const selectors = Array.from(this.querySelectorAll('select'));
    const columns = selectors.map((select) => select.value);
    selectors.forEach((select, i) => {
      for (const option of select.options) option.disabled = option.value === columns[1 - i];
    });

    const filter = this.querySelector('.game-comparison__filter');
    const checkbox = filter.querySelector('input');
    const rows = Array.from(this.querySelectorAll('tbody tr'));

    if (columns.length) {
      for (const row of this.querySelectorAll('tr:not(.game-comparison__pair)')) {
        const cells = row.querySelectorAll('[data-version]');
        for (const cell of cells) cell.hidden = !columns.includes(cell.dataset.version);
        for (const id of columns) row.append(row.querySelector(`[data-version="${id}"]`));
      }
    }

    const matching = rows.filter((row) => {
      const [left, right] = row.querySelectorAll('td:not([hidden])');
      return left.textContent.trim() === right.textContent.trim();
    });
    filter.hidden = matching.length === 0 || matching.length === rows.length;
    if (filter.hidden) checkbox.checked = false;
    for (const row of rows) row.hidden = checkbox.checked && matching.includes(row);
  };

  // Use the theme's picker for one-option products. For combinations or other picker
  // types the native variant URL selects the exact SKU, avoiding intermediate states.
  #choose = (event) => {
    if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest('a');
    const cell = link?.closest('td[data-version]');
    const picker = this.#picker;
    if (!cell || !picker?.matches(':defined') || picker.querySelectorAll('.variant-option').length !== 1) return;

    const radio = picker.querySelector(`input[type="radio"][data-variant-id="${cell.dataset.version}"]`);
    if (!radio || radio.disabled) return;
    event.preventDefault();
    // Let the picker update ?variant= without retaining a stale comparison anchor.
    if (location.hash === '#' + this.id) history.replaceState(history.state, '', link.hash);
    if (!radio.checked) radio.click();
    radio.focus({ preventScroll: true });
    picker.scrollIntoView({ block: 'center' });
  };
}

if (!customElements.get('game-comparison')) customElements.define('game-comparison', GameComparison);
