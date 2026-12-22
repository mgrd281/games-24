// Scroll snap and fragment links also work before the component is upgraded.
class GameGallery extends HTMLElement {
  connectedCallback() {
    this.events?.abort();
    this.events = new AbortController();
    const { signal } = this.events;
    const track = this.querySelector('.game-gallery__track');
    if (!track) return;

    const slides = [...track.children];
    const thumbs = [...this.querySelectorAll('.game-gallery__thumb')];
    const dialog = this.querySelector('dialog');
    const trigger = this.querySelector('.game-gallery__expand');
    const canvas = dialog.querySelector('.game-gallery__canvas');
    const count = this.querySelector('.game-gallery__status');
    const caption = dialog.querySelector('span');
    const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    let current = 0;

    function showLarge() {
      const slide = slides[current];
      const picture = slide.querySelector('img').cloneNode();
      picture.sizes = '100vw';
      picture.loading = 'eager';
      canvas.replaceChildren(picture);
      caption.textContent = slide.dataset.name;
    }

    function update(index) {
      if (current === index || !slides[index]) return;
      thumbs[current].removeAttribute('aria-current');
      current = index;
      thumbs[current].setAttribute('aria-current', 'true');
      count.textContent = (current + 1) + ' / ' + slides.length;
      if (dialog.open) showLarge();
    }

    function move(index) {
      update((index + slides.length) % slides.length);
      track.scrollTo({ left: current * track.clientWidth * direction, behavior: 'instant' });
    }

    track.addEventListener('scroll', () => {
      if (track.clientWidth) update(Math.round(Math.abs(track.scrollLeft) / track.clientWidth));
    }, { signal });
    thumbs.forEach((thumb, index) => {
      thumb.addEventListener('click', event => {
        event.preventDefault();
        move(index);
      }, { signal });
    });
    this.querySelectorAll('[data-direction]').forEach(button => {
      button.addEventListener('click', () => move(current + Number(button.dataset.direction)), { signal });
    });
    this.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(current + (event.key === 'ArrowRight' ? direction : -direction));
      if (thumbs.includes(event.target)) thumbs[current].focus({ preventScroll: true });
    }, { signal });

    this.querySelector('.game-gallery__nav').hidden = false;
    if (typeof dialog.showModal !== 'function') return;
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      showLarge();
      dialog.showModal();
    }, { signal });
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target === canvas || event.target.closest('.game-gallery__close')) {
        dialog.close();
      }
    }, { signal });
    dialog.addEventListener('close', () => trigger.focus({ preventScroll: true }), { signal });
  }

  disconnectedCallback() {
    this.events?.abort();
  }
}

if (!customElements.get('game-gallery')) customElements.define('game-gallery', GameGallery);
