/* FUKUNYAN · fukunyan-web
   Live weather (Open-Meteo) + JPY→KRW (open.er-api.com), card filtering, search.
   No cookies, no storage, no third-party scripts. */

(() => {
  'use strict';

  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=33.5902&longitude=130.4017' +
    '&current=temperature_2m,weather_code' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code' +
    '&timezone=Asia%2FTokyo&forecast_days=7';
  const FX_URL = 'https://open.er-api.com/v6/latest/JPY';

  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* WMO weather codes → emoji + Korean label */
  const WMO = {
    0:  ['☀️', '맑음'],
    1:  ['🌤️', '대체로 맑음'],
    2:  ['⛅', '구름 조금'],
    3:  ['☁️', '흐림'],
    45: ['🌫️', '안개'],
    48: ['🌫️', '서리 안개'],
    51: ['🌦️', '약한 이슬비'],
    53: ['🌦️', '이슬비'],
    55: ['🌧️', '강한 이슬비'],
    56: ['🌧️', '어는 이슬비'],
    57: ['🌧️', '어는 이슬비'],
    61: ['🌧️', '약한 비'],
    63: ['🌧️', '비'],
    65: ['🌧️', '강한 비'],
    66: ['🌧️', '어는 비'],
    67: ['🌧️', '어는 비'],
    71: ['🌨️', '약한 눈'],
    73: ['🌨️', '눈'],
    75: ['❄️', '많은 눈'],
    77: ['🌨️', '눈날림'],
    80: ['🌦️', '약한 소나기'],
    81: ['🌦️', '소나기'],
    82: ['⛈️', '강한 소나기'],
    85: ['🌨️', '눈 소나기'],
    86: ['❄️', '많은 눈 소나기'],
    95: ['⛈️', '천둥번개'],
    96: ['⛈️', '천둥번개·우박'],
    99: ['⛈️', '강한 천둥번개']
  };
  const wxInfo = (code) => WMO[code] || ['🌡️', '날씨 정보'];

  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const nf = new Intl.NumberFormat('ko-KR');
  const num = (v, d = 0) =>
    Number(v).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });

  async function getJSON(url, ms = 9000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- weather ---------- */
  function renderWeather(data) {
    const cur = data.current || {};
    const daily = data.daily || {};
    const [emoji, label] = wxInfo(cur.weather_code);

    $('wx-emoji').textContent = emoji;
    $('wx-temp').textContent = num(cur.temperature_2m, 1);
    $('wx-desc').textContent = `${label} · 후쿠오카 하카타 기준`;
    $('hero-temp').textContent = num(cur.temperature_2m, 0);

    const times = daily.time || [];
    const max = daily.temperature_2m_max || [];
    const min = daily.temperature_2m_min || [];
    const rain = daily.precipitation_probability_max || [];

    const list = $('wx-days');
    list.textContent = '';
    times.forEach((iso, i) => {
      const d = new Date(iso + 'T12:00:00+09:00');
      const dw = i === 0 ? '오늘' : i === 1 ? '내일' : WEEK[d.getDay()];
      const li = document.createElement('li');
      li.className = 'wx-day' + (i === 0 ? ' is-today' : '');
      li.innerHTML =
        `<span class="dw">${dw}</span>` +
        `<span class="di" aria-hidden="true">${wxInfo(daily.weather_code?.[i])[0]}</span>` +
        `<span class="dt">${Math.round(max[i])}°</span>` +
        `<span class="dn">${Math.round(min[i])}°</span>` +
        `<span class="dp">${rain[i] ?? 0}%</span>`;
      li.title = `${dw} ${wxInfo(daily.weather_code?.[i])[1]} · 최고 ${Math.round(max[i])}° / 최저 ${Math.round(min[i])}° · 강수 ${rain[i] ?? 0}%`;
      list.appendChild(li);
    });

    const rainy = times
      .map((iso, i) => ({ i, p: rain[i] ?? 0, iso }))
      .filter((x) => x.p >= 50)
      .map((x) => WEEK[new Date(x.iso + 'T12:00:00+09:00').getDay()] + '요일');
    $('wx-line').textContent = rainy.length
      ? `비 소식: ${rainy.slice(0, 3).join(', ')} (강수 확률 50% 이상)`
      : '이번 주는 비 소식이 거의 없어요. 걷기 좋은 날씨입니다.';

    const now = new Date();
    $('wx-updated').textContent =
      `업데이트 ${now.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`;
  }

  function weatherError() {
    $('wx-emoji').textContent = '🌥️';
    $('wx-temp').textContent = '--';
    $('wx-desc').textContent = '날씨를 불러오지 못했어요';
    $('wx-line').innerHTML = '잠시 후 <button class="retry" type="button" id="wx-retry">다시 시도</button>';
    $('wx-updated').textContent = '연결 실패';
    $('wx-days').textContent = '';
    const btn = $('wx-retry');
    if (btn) btn.addEventListener('click', () => loadWeather(0), { once: true });
  }

  async function loadWeather(attempt = 0) {
    try {
      renderWeather(await getJSON(WEATHER_URL));
    } catch (e) {
      /* one quiet retry: forecast APIs occasionally answer 429 on shared IPs */
      if (attempt < 1) {
        setTimeout(() => loadWeather(attempt + 1), 1800);
      } else {
        weatherError();
      }
    }
  }

  /* ---------- FX ---------- */
  function renderFx(data) {
    const krw = data?.rates?.KRW;
    if (typeof krw !== 'number') throw new Error('no rate');
    const per100 = krw * 100;

    $('fx-100').textContent = num(per100, 0);
    $('fx-1').textContent = `1엔 = ${num(krw, 2)}원`;
    $('hero-fx').textContent = num(per100, 0);
    $('fx-10k').textContent = `${num(10000 / krw, 0)}엔`;
    $('fx-100k').textContent = `${num(100000 / krw, 0)}엔`;
    $('fx-50kjpy').textContent = `${num(krw * 50000, 0)}원`;

    const t = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
    const md = `${String(t.getUTCMonth() + 1).padStart(2, '0')}/${String(t.getUTCDate()).padStart(2, '0')}`;
    const hm = `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
    $('fx-updated').textContent = `${md} ${hm} UTC 기준`;
  }

  async function loadFx(attempt = 0) {
    try {
      renderFx(await getJSON(FX_URL));
    } catch (e) {
      if (attempt < 1) return setTimeout(() => loadFx(attempt + 1), 1800);
      $('fx-100').textContent = '---';
      $('fx-1').textContent = '환율을 불러오지 못했어요';
      $('fx-updated').textContent = '연결 실패';
    }
  }

  /* ---------- filtering ---------- */
  const sections = [...document.querySelectorAll('main > section')];
  const cards = [...document.querySelectorAll('[data-cat]')].filter(
    (el) => el.dataset.cat !== 'all'
  );
  const tabButtons = [...document.querySelectorAll('.tab')];

  let currentFilter = 'all';

  function applyFilter(cat) {
    currentFilter = cat;
    tabButtons.forEach((b) => {
      const on = b.dataset.filter === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    cards.forEach((card) => {
      const match = cat === 'all' || card.dataset.cat === cat;
      card.hidden = !match;
    });

    sections.forEach((sec) => {
      const own = [...sec.querySelectorAll('[data-cat]')];
      if (!own.length) return;
      const visible = own.some((el) => !el.hidden);
      sec.classList.toggle('is-empty', !visible);
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  /* ---------- search ---------- */
  const searchInputs = [$('search'), $('search-m')].filter(Boolean);
  const runSearch = (value, source) => {
      searchInputs.forEach((el) => { if (el !== source) el.value = value; });
      const q = value.trim().toLowerCase();
      if (!q) {
        applyFilter(currentFilter);
        return;
      }
      tabButtons.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      cards.forEach((card) => {
        card.hidden = !card.textContent.toLowerCase().includes(q);
      });
      sections.forEach((sec) => {
        const own = [...sec.querySelectorAll('[data-cat]')];
        if (!own.length) return;
        sec.classList.toggle('is-empty', !own.some((el) => !el.hidden));
      });
  };
  searchInputs.forEach((el) => {
    el.addEventListener('input', () => runSearch(el.value, el));
  });

  /* ---------- bottom nav highlight ---------- */
  const navLinks = [...document.querySelectorAll('.bottom-nav a')];
  const watch = ['top', 'live', 'deals', 'pr']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && watch.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          navLinks.forEach((a) =>
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    watch.forEach((el) => io.observe(el));
  }

  /* ---------- reveal on scroll ---------- */
  if (!reduced && 'IntersectionObserver' in window) {
    const revealable = [...document.querySelectorAll('.card, .pr-card, .line-banner, .cafe-banner')];
    revealable.forEach((el) => el.classList.add('reveal'));
    const ro = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('reveal', 'in');
            ro.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    revealable.forEach((el) => ro.observe(el));
    /* failsafe: never leave content invisible if the observer stays quiet */
    setTimeout(() => revealable.forEach((el) => el.classList.add('in')), 2500);
  }

  /* ---------- boot ---------- */
  loadWeather();
  loadFx();
})();
