const clamp = (value, limit) => Math.max(-limit, Math.min(value, limit));
const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// Keep offsets in viewport pixels. Bound the pan to the actual contained image,
// rather than letting the empty space around a portrait or panorama drift into view.
class ImageZoom {
  image = new Image();
  scale = 1;
  x = 0;
  y = 0;
  #gesture;
  #tap;

  constructor(canvas, step, signal) {
    this.canvas = canvas;
    this.image.draggable = false;
    canvas.replaceChildren(this.image);
    canvas.addEventListener('click', (event) => {
      if (!event.detail || (event.pointerType !== 'touch' && !event.sourceCapabilities?.firesTouchEvents)) {
        this.#toggle(event.detail ? event : null);
      }
    }, { signal });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || this.scale === 1) return;
      const { x, y } = this.#point(event);
      this.#transform(this.scale, -x * (this.scale - 1), -y * (this.scale - 1));
    }, { signal });

    const options = { signal, passive: false };
    canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      const [a, b] = event.touches;
      const origin = this.#point(a, b);
      this.#gesture = { a, origin, x: this.x, y: this.y, scale: this.scale, span: b ? distance(a, b) : 0 };
      if (b) this.#tap = null;
    }, options);
    canvas.addEventListener('touchmove', (event) => {
      event.preventDefault();
      const start = this.#gesture;
      if (!start) return;
      const [a, b] = event.touches;
      const point = this.#point(a, b);
      const scale = b && start.span ? Math.min(3, Math.max(1, start.scale * distance(a, b) / start.span)) : start.scale;
      this.canvas.toggleAttribute('data-moving', true);
      this.#transform(scale,
        point.x + (start.x - start.origin.x) * scale / start.scale,
        point.y + (start.y - start.origin.y) * scale / start.scale
      );
    }, options);
    canvas.addEventListener('touchend', (event) => {
      event.preventDefault();
      this.canvas.removeAttribute('data-moving');
      const start = this.#gesture;
      this.#gesture = null;
      if (!start || start.span || event.touches.length) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.a.clientX;
      if (distance(start.a, end) < 10) {
        if (this.#tap && event.timeStamp - this.#tap.time < 320 && distance(this.#tap, end) < 40) {
          this.#toggle(end);
          this.#tap = null;
        } else {
          this.#tap = { time: event.timeStamp, clientX: end.clientX, clientY: end.clientY };
        }
      } else if (start.scale === 1 && Math.abs(dx) > Math.max(36, Math.abs(end.clientY - start.a.clientY))) {
        step(dx < 0 ? 1 : -1);
      }
    }, options);
    canvas.addEventListener('touchcancel', () => this.reset(), { signal });
  }

  #point(a, b = a) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (a.clientX + b.clientX - rect.width) / 2 - rect.left,
      y: (a.clientY + b.clientY - rect.height) / 2 - rect.top,
    };
  }

  #toggle(event) {
    if (this.scale > 1) return this.reset();
    const point = event ? this.#point(event) : { x: 0, y: 0 };
    this.#transform(2, -point.x, -point.y);
  }

  #transform(scale, x, y) {
    const { naturalWidth, naturalHeight } = this.image;
    const { clientWidth, clientHeight } = this.canvas;
    const fit = naturalWidth ? Math.min(clientWidth / naturalWidth, clientHeight / naturalHeight) : 0;
    this.x = clamp(x, Math.max(0, (naturalWidth * fit * scale - clientWidth) / 2));
    this.y = clamp(y, Math.max(0, (naturalHeight * fit * scale - clientHeight) / 2));
    this.scale = scale;
    this.image.style.transform = 'translate(' + this.x + 'px,' + this.y + 'px) scale(' + scale + ')';
    if (scale > 1 && this.canvas.hasAttribute('data-zoomed')) return;
    this.canvas.toggleAttribute('data-zoomed', scale > 1);
    const action = scale > 1 ? this.canvas.dataset.reduce : this.canvas.dataset.enlarge;
    this.canvas.setAttribute('aria-label', action + ' – ' + this.image.alt);
  }

  reset() {
    this.#tap = this.#gesture = null;
    this.canvas.removeAttribute('data-moving');
    this.#transform(1, 0, 0);
  }
}

class GameGallery extends HTMLElement {
  #controller;
  #track;
  #slides;
  #navs;
  #dialog;
  #zoom;
  #index = 0;

  connectedCallback() {
    this.#controller = new AbortController();
    const { signal } = this.#controller;
    this.#track = this.querySelector('.gg-track');
    this.#dialog = this.querySelector('.gg-viewer');
    this.#navs = this.querySelectorAll('.gg-nav');
    this.#zoom = new ImageZoom(this.querySelector('.gg-canvas'), (step) => this.#select(this.#index + step), signal);
    this.#setupSlides();

    // The theme replaces media-gallery on variant changes. Reuse only the two
    // validated editorial stills, scoped to this product, even after a replacement.
    const article = this.closest('.game-product')?.querySelector('game-article');
    if (article && !this.hasAttribute('data-scenes')) {
      customElements.whenDefined('game-article').then(() => {
        if (signal.aborted) return;
        const scenes = article.querySelectorAll('.game-article__gallery img');
        if (!scenes.length) return;
        for (const scene of scenes) {
          const slide = document.createElement('a');
          slide.className = 'gg-slide';
          slide.href = scene.src;
          slide.setAttribute('aria-haspopup', 'dialog');
          slide.setAttribute('aria-label', scene.alt + ' – ' + this.dataset.open);
          slide.append(scene.cloneNode());
          this.#track.append(slide);
        }
        this.setAttribute('data-scenes', '');
        this.#setupSlides();
      });
    }

    this.addEventListener('click', this.#click, { signal });
    this.addEventListener('keydown', this.#keydown, { signal });
    this.#track.addEventListener('scroll', () => {
      const width = this.#track.clientWidth;
      if (!width || this.#dialog.open) return;
      const index = Math.round(this.#track.scrollLeft / width);
      if (index !== this.#index && this.#slides[index]) this.#select(index, false);
    }, { signal });
    this.#navs[0].addEventListener('scroll', this.#updateScrollButtons, { signal });
    this.#navs[0].addEventListener('pointerover', (event) => {
      const button = event.target.closest('button');
      if (button && event.pointerType === 'mouse' && matchMedia('(min-width: 768px) and (hover: hover)').matches) {
        this.#select(Number(button.dataset.index));
      }
    }, { signal });
    this.#dialog.addEventListener('close', () => {
      this.#zoom.reset();
      this.#slides[this.#index].focus({ preventScroll: true });
    }, { signal });
    const resize = new ResizeObserver(() => {
      this.#align();
      if (this.#dialog.open) this.#zoom.reset();
    });
    resize.observe(this.#track);
    const rail = this.#navs[0];
    const measure = new ResizeObserver(() => {
      const vertical = getComputedStyle(rail).flexDirection === 'column';
      this.toggleAttribute('data-overflow', vertical && rail.scrollHeight > this.#track.clientHeight);
      this.#updateScrollButtons();
    });
    measure.observe(rail);
    measure.observe(this.#track);
    signal.addEventListener('abort', () => measure.disconnect());
    signal.addEventListener('abort', () => resize.disconnect());
  }

  disconnectedCallback() {
    this.#controller.abort();
    this.#dialog.close();
  }

  #updateScrollButtons = () => {
    const rail = this.#navs[0];
    this.querySelector('[data-scroll="-1"]').disabled = rail.scrollTop <= 1;
    this.querySelector('[data-scroll="1"]').disabled = rail.scrollTop + rail.clientHeight >= rail.scrollHeight - 1;
  };

  #setupSlides() {
    this.#slides = Array.from(this.#track.children);
    const buttons = this.#slides.map((slide, index) => {
      const source = slide.querySelector('img');
      const position = this.dataset.position.replace('[i]', index + 1).replace('[n]', this.#slides.length);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = index;
      button.setAttribute('aria-label', [position, source.alt].filter(Boolean).join(' – '));
      const thumbnail = new Image();
      thumbnail.loading = 'lazy';
      thumbnail.alt = '';
      if (!slide.dataset.thumb) thumbnail.className = 'gg-scene';
      thumbnail.src = slide.dataset.thumb || source.src;
      button.append(thumbnail);
      return button;
    });
    for (const nav of this.#navs) {
      nav.hidden = buttons.length < 2;
      if (!nav.hidden) nav.replaceChildren(...buttons.map((button) => button.cloneNode(true)));
    }
    this.#select(this.#index);
  }

  #align() {
    this.#track.scrollLeft = this.#index * this.#track.clientWidth;
  }

  #select(index, align = true) {
    const count = this.#slides.length;
    this.#index = (index + count) % count;
    if (align) this.#align();
    this.#slides.forEach((slide, i) => { slide.tabIndex = i === this.#index ? 0 : -1; });
    for (const nav of this.#navs) {
      if (nav.hidden) continue;
      nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const button = nav.children[this.#index];
      button.setAttribute('aria-current', 'true');
      if (nav.clientHeight && (nav.scrollHeight > nav.clientHeight || nav.scrollWidth > nav.clientWidth)) {
        // Scroll the thumbnail strip only, never the product page behind the dialog.
        const area = nav.getBoundingClientRect();
        const item = button.getBoundingClientRect();
        nav.scrollBy({
          left: Math.min(0, item.left - area.left) + Math.max(0, item.right - area.right),
          top: Math.min(0, item.top - area.top) + Math.max(0, item.bottom - area.bottom),
        });
      }
    }
    if (!this.#dialog.open) return;
    const slide = this.#slides[this.#index];
    const label = slide.querySelector('img').alt || this.#dialog.getAttribute('aria-label');
    this.#zoom.image.alt = label;
    this.#zoom.image.src = slide.href;
    this.#zoom.reset();
    this.#dialog.querySelector('[role="status"]').textContent =
      this.#navs[1].children[this.#index]?.getAttribute('aria-label') || label;
  }

  #click = (event) => {
    const slide = event.target.closest('.gg-slide');
    if (slide && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      this.#dialog.showModal();
      this.#select(this.#slides.indexOf(slide));
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-close')) this.#dialog.close();
    if (button.dataset.scroll) {
      const rail = this.#navs[0];
      rail.scrollTop += Number(button.dataset.scroll) * rail.clientHeight * 0.8;
    }
    if (button.dataset.step) this.#select(this.#index + Number(button.dataset.step));
    if (button.dataset.index) this.#select(Number(button.dataset.index));
  };

  #keydown = (event) => {
    const nav = event.target.closest('.gg-nav');
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    if (!horizontal && !(nav && ['ArrowUp', 'ArrowDown'].includes(event.key))) return;
    event.preventDefault();
    this.#select(this.#index + (['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1));
    if (nav) nav.children[this.#index].focus({ preventScroll: true });
    else if (!this.#dialog.open) this.#slides[this.#index].focus({ preventScroll: true });
  };
}

if (!customElements.get('game-gallery')) customElements.define('game-gallery', GameGallery);
