const el = document.getElementById('countdown');
if (el) {
  const target = new Date(el.dataset.target ?? '2027-12-03T17:30:00-05:00').getTime();
  const units = {
    days: el.querySelector<HTMLElement>('[data-unit="days"]'),
    hours: el.querySelector<HTMLElement>('[data-unit="hours"]'),
    minutes: el.querySelector<HTMLElement>('[data-unit="minutes"]'),
    seconds: el.querySelector<HTMLElement>('[data-unit="seconds"]'),
  };
  const label = document.getElementById('countdown-label');
  const pad = (n: number) => String(n).padStart(2, '0');
  let timer = 0;

  const tick = () => {
    const diff = Math.max(0, target - Date.now());
    const s = Math.floor(diff / 1000);
    const values = {
      days: String(Math.floor(s / 86400)),
      hours: pad(Math.floor((s % 86400) / 3600)),
      minutes: pad(Math.floor((s % 3600) / 60)),
      seconds: pad(s % 60),
    };
    (Object.keys(units) as (keyof typeof units)[]).forEach((k) => {
      const node = units[k];
      if (node && node.textContent !== values[k]) node.textContent = values[k];
    });
    if (diff === 0) {
      if (label) label.textContent = 'Today we say “I do”';
      window.clearInterval(timer);
    }
  };

  tick();
  timer = window.setInterval(tick, 1000);
}
