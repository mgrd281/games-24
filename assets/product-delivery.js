const dayMs = 86400000;

function gregorianEaster(year) {
  const century = Math.floor(year / 100);
  const cycle = year % 19;
  const lunarCorrection = Math.floor((8 * century + 13) / 25);
  const epact = (19 * cycle + century - Math.floor(century / 4) - lunarCorrection + 15) % 30;
  const offset = (32 + 2 * (century % 4) + 2 * Math.floor((year % 100) / 4) - epact - (year % 4)) % 7;
  const correction = Math.floor((cycle + 11 * epact + 22 * offset) / 451);
  return Date.UTC(year, 2, 22 + epact + offset - 7 * correction);
}

function germanDeliveryRange(orderDay) {
  const dates = [];
  for (let stamp = orderDay + dayMs; dates.length < 2; stamp += dayMs) {
    const date = new Date(stamp);
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;

    const monthDay = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
    const fromEaster = (stamp - gregorianEaster(date.getUTCFullYear())) / dayMs;
    if ([101, 501, 1003, 1225, 1226].includes(monthDay) || [-2, 1, 39, 50].includes(fromEaster)) continue;

    const repentanceDay = weekday === 3 && monthDay >= 1116 && monthDay <= 1122;
    const regionalHoliday = repentanceDay || fromEaster === 60 || [106, 308, 808, 815, 920, 1031, 1101].includes(monthDay);
    if (regionalHoliday) return;
    dates.push(date);
  }
  return dates;
}

class DeliveryWindow extends HTMLElement {
  #timer;
  #expiresAt;

  connectedCallback() {
    const orderDay = Date.parse(this.dataset.day);
    if (!Number.isFinite(orderDay) || !this.dataset.template?.includes('[dates]')) return;
    const berlinDay = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin' });
    if (berlinDay.format(orderDay) !== berlinDay.format(Date.now())) return;

    const range = germanDeliveryRange(orderDay);
    if (!range) return;
    const [start, end] = range;
    const format = new Intl.DateTimeFormat(document.documentElement.lang || 'de', {
      timeZone: 'UTC', day: 'numeric', month: 'short',
    });
    const dates = start.getUTCMonth() === end.getUTCMonth() && format.formatRange
      ? format.formatRange(start, end)
      : `${format.format(start)} – ${format.format(end)}`;
    this.textContent = this.dataset.template.replace('[dates]', dates);
    this.closest('details').querySelector('[data-delivery-duration]').hidden = false;

    const summerMidnight = orderDay + 22 * 3600000;
    this.#expiresAt = berlinDay.format(summerMidnight) === berlinDay.format(orderDay)
      ? summerMidnight + 3600000
      : summerMidnight;
    this.#timer = setTimeout(this.#checkExpiry, this.#expiresAt - Date.now());
    window.addEventListener('pageshow', this.#checkExpiry);
  }

  #checkExpiry = () => {
    if (Date.now() < this.#expiresAt) return;
    const duration = this.closest('details').querySelector('[data-delivery-duration]');
    this.textContent = duration.textContent;
    duration.hidden = true;
  };

  disconnectedCallback() {
    clearTimeout(this.#timer);
    window.removeEventListener('pageshow', this.#checkExpiry);
  }
}

if (!customElements.get('delivery-window')) customElements.define('delivery-window', DeliveryWindow);
