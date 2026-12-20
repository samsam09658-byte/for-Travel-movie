/* FUKUNYAN · fukunyan-web
   Live weather (Open-Meteo) + JPY→KRW (open.er-api.com), card filtering, search,
   and the Q&A board (local preview by default, Supabase + Kakao login once configured).
   No cookies, no trackers. The only storage is localStorage for Q&A preview drafts. */

/* ── Q&A board config ──────────────────────────────────────────────────────────
   Leave both values empty to run the board in local-preview mode (questions are
   kept in this browser's localStorage). Fill them in to switch over to the real
   database + Kakao login with no other change:
     url      Supabase → Project Settings → API → Project URL
     anonKey  Supabase → Project Settings → API → anon public key
   The matching table/policy SQL is in work/supabase_setup.sql. */
window.SUPABASE_CONFIG = { url: "https://kyuysseapxdvtnzbpudu.supabase.co", anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5dXlzc2VhcHhkdnRuemJwdWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczOTM1MTQsImV4cCI6MjExMjk2OTUxNH0._DYMN86UhMP2_y2cMGtF5v7lzAwQa7jHOWPWzfPfUzw" };

(() => {
  'use strict';

  /* 言語は <html lang> で判定：ko（基本） / ja（/ja/） / en（/en/） */
  const HTML_LANG = (document.documentElement.lang || 'ko').toLowerCase();
  const LANG = HTML_LANG.indexOf('ja') === 0 ? 'ja' : HTML_LANG.indexOf('en') === 0 ? 'en' : 'ko';
  const IS_JA = LANG === 'ja';
  const IS_EN = LANG === 'en';
  const LOCALE = IS_JA ? 'ja-JP' : IS_EN ? 'en-US' : 'ko-KR';
  /* L4(ko, ja, en) */
  const L4 = (ko, ja, en) => (IS_JA ? ja : IS_EN ? en : ko);

  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=33.5902&longitude=130.4017' +
    '&current=temperature_2m,weather_code' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code' +
    '&timezone=Asia%2FTokyo&forecast_days=7';
  /* ko/ja は円→ウォン、en は米ドル→円 */
  const FX_URL = IS_EN ? 'https://open.er-api.com/v6/latest/USD' : 'https://open.er-api.com/v6/latest/JPY';
  const FALLBACK_JPY_KRW = 9.5;     /* 1円あたりのウォン（目安） */
  const FALLBACK_USD_JPY = 150;     /* 1米ドルあたりの円（目安） */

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
  const WMO_JA = {
    0: '快晴', 1: '晴れ時々くもり', 2: 'くもり時々晴れ', 3: 'くもり',
    45: '霧', 48: '霧（着氷）', 51: '弱い霧雨', 53: '霧雨', 55: '強い霧雨',
    56: '着氷性の霧雨', 57: '着氷性の霧雨', 61: '弱い雨', 63: '雨', 65: '強い雨',
    66: '着氷性の雨', 67: '着氷性の雨', 71: '弱い雪', 73: '雪', 75: '大雪', 77: '霧雪',
    80: '弱いにわか雨', 81: 'にわか雨', 82: '激しいにわか雨', 85: 'にわか雪', 86: '強いにわか雪',
    95: '雷雨', 96: '雷雨（ひょう）', 99: '激しい雷雨'
  };
  const WMO_EN = {
    0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Fog (freezing)', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
    80: 'Light showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Severe thunderstorm'
  };
  const wxInfo = (code) => {
    if (IS_JA) return [(WMO[code] || ['🌡️'])[0], WMO_JA[code] || '天気情報'];
    if (IS_EN) return [(WMO[code] || ['🌡️'])[0], WMO_EN[code] || 'Weather info'];
    return WMO[code] || ['🌡️', '날씨 정보'];
  };

  const WEEK = IS_JA
    ? ['日', '月', '火', '水', '木', '金', '土']
    : IS_EN
    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    : ['일', '월', '화', '수', '목', '금', '토'];
  const dayName = (d, i) => {
    if (IS_JA) return i === 0 ? '今日' : i === 1 ? '明日' : WEEK[d] + '曜日';
    if (IS_EN) return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEK[d];
    return i === 0 ? '오늘' : i === 1 ? '내일' : WEEK[d] + '요일';
  };
  const num = (v, d = 0) =>
    Number(v).toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });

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
    $('wx-desc').textContent = IS_JA ? `${label} · 福岡 博多エリア基準`
      : IS_EN ? `${label} · Fukuoka, Hakata area`
      : `${label} · 후쿠오카 하카타 기준`;
    $('hero-temp').textContent = num(cur.temperature_2m, 0);

    const times = daily.time || [];
    const max = daily.temperature_2m_max || [];
    const min = daily.temperature_2m_min || [];
    const rain = daily.precipitation_probability_max || [];

    const list = $('wx-days');
    list.textContent = '';
    times.forEach((iso, i) => {
      const d = new Date(iso + 'T12:00:00+09:00');
      const dw = dayName(d.getDay(), i);
      const li = document.createElement('li');
      li.className = 'wx-day' + (i === 0 ? ' is-today' : '');
      li.innerHTML =
        `<span class="dw">${dw}</span>` +
        `<span class="di" aria-hidden="true">${wxInfo(daily.weather_code?.[i])[0]}</span>` +
        `<span class="dt">${Math.round(max[i])}°</span>` +
        `<span class="dn">${Math.round(min[i])}°</span>` +
        `<span class="dp">${rain[i] ?? 0}%</span>`;
      li.title = IS_JA
        ? `${dw} ${wxInfo(daily.weather_code?.[i])[1]} · 最高 ${Math.round(max[i])}° / 最低 ${Math.round(min[i])}° · 降水 ${rain[i] ?? 0}%`
        : IS_EN
        ? `${dw} ${wxInfo(daily.weather_code?.[i])[1]} · High ${Math.round(max[i])}° / Low ${Math.round(min[i])}° · Rain ${rain[i] ?? 0}%`
        : `${dw} ${wxInfo(daily.weather_code?.[i])[1]} · 최고 ${Math.round(max[i])}° / 최저 ${Math.round(min[i])}° · 강수 ${rain[i] ?? 0}%`;
      list.appendChild(li);
    });

    const rainy = times
      .map((iso, i) => ({ i, p: rain[i] ?? 0, iso }))
      .filter((x) => x.p >= 50)
      .map((x) => {
        const w = WEEK[new Date(x.iso + 'T12:00:00+09:00').getDay()];
        return IS_JA ? w + '曜' : IS_EN ? w : w + '요일';
      });
    $('wx-line').textContent = rainy.length
      ? (IS_JA ? `雨の可能性: ${rainy.slice(0, 3).join('・')} (降水確率50%以上)`
        : IS_EN ? `Chance of rain: ${rainy.slice(0, 3).join(', ')} (50%+)`
        : `비 소식: ${rainy.slice(0, 3).join(', ')} (강수 확률 50% 이상)`)
      : (IS_JA ? '今週は雨の可能性が低め。歩きやすい日和です。'
        : IS_EN ? 'Little rain expected this week — good weather for walking.'
        : '이번 주는 비 소식이 거의 없어요. 걷기 좋은 날씨입니다.');

    const now = new Date();
    $('wx-updated').textContent =
      (IS_JA ? `更新 ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`
        : IS_EN ? `Updated ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`
        : `업데이트 ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })}`);
  }

  function weatherError() {
    $('wx-emoji').textContent = '🌥️';
    $('wx-temp').textContent = '--';
    $('wx-desc').textContent = L4('날씨를 불러오지 못했어요', '天気を読み込めませんでした', 'Could not load the weather');
    $('wx-line').innerHTML = L4(
      '잠시 후 <button class="retry" type="button" id="wx-retry">다시 시도</button>',
      '少し待って <button class="retry" type="button" id="wx-retry">再読み込み</button>',
      'One moment <button class="retry" type="button" id="wx-retry">Reload</button>'
    );
    $('wx-updated').textContent = L4('연결 실패', '接続エラー', 'Connection error');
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
    /* ko/ja: KRW per 1 JPY. en: JPY per 1 USD */
    const krw = data?.rates?.KRW;
    if (typeof krw !== 'number') throw new Error('no rate');
    const per100 = krw * 100;

    $('fx-100').textContent = num(per100, 0);
    $('hero-fx').textContent = num(per100, 0);
    if (IS_EN) {
      /* data is USD-based on /en/: krw holds JPY per 1 USD */
      $('fx-1').textContent = `1 USD = ${num(krw, 2)} JPY`;
      $('fx-10k').textContent = `${num(10000 / krw, 0)} USD`;
      $('fx-100k').textContent = `${num(100000 / krw, 0)} USD`;
      $('fx-50kjpy').textContent = `${num(krw * 50, 0)} JPY`;
    } else if (IS_JA) {
      $('fx-1').textContent = `1円 = ${num(krw, 2)}ウォン`;
      $('fx-10k').textContent = `${num(10000 / krw, 0)}円`;
      $('fx-100k').textContent = `${num(100000 / krw, 0)}円`;
      $('fx-50kjpy').textContent = `${num(krw * 50000, 0)}ウォン`;
    } else {
      $('fx-1').textContent = `1엔 = ${num(krw, 2)}원`;
      $('fx-10k').textContent = `${num(10000 / krw, 0)}엔`;
      $('fx-100k').textContent = `${num(100000 / krw, 0)}엔`;
      $('fx-50kjpy').textContent = `${num(krw * 50000, 0)}원`;
    }

    const t = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
    const md = `${String(t.getUTCMonth() + 1).padStart(2, '0')}/${String(t.getUTCDate()).padStart(2, '0')}`;
    const hm = `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
    $('fx-updated').textContent = `${md} ${hm} UTC` + (IS_JA ? ' 時点' : IS_EN ? '' : ' 기준');
  }

  async function loadFx(attempt = 0) {
    try {
      renderFx(await getJSON(FX_URL));
    } catch (e) {
      if (attempt < 1) return setTimeout(() => loadFx(attempt + 1), 1800);
      $('fx-100').textContent = '---';
      $('fx-1').textContent = L4('환율을 불러오지 못했어요', '為替レートを読み込めませんでした', 'Could not load the exchange rate');
      $('fx-updated').textContent = L4('연결 실패', '接続エラー', 'Connection error');
    }
  }

  /* ---------- filtering ---------- */
  const sections = [...document.querySelectorAll('main > section')];
  const cards = [...document.querySelectorAll('[data-cat]')].filter(
    (el) => el.dataset.cat !== 'all'
  );
  const tabButtons = [...document.querySelectorAll('.tab[data-filter]')];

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
  const watch = ['top', 'live', 'deals', 'qna', 'pr']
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

  /* ---------- Q&A board ---------- */
  const QNA_SITE = 'fukunyan';
  const QNA_KEY = 'fukunyan_qna_preview_v1';
  const CAT_LABEL = IS_JA
    ? { food: 'グルメ・カフェ', stay: '宿・パス', shop: 'ショッピング・交通' }
    : IS_EN
    ? { food: 'Food & cafés', stay: 'Stays & passes', shop: 'Shopping & transport' }
    : { food: '맛집·카페', stay: '숙소·패스', shop: '쇼핑·교통' };
  const SB = window.SUPABASE_CONFIG || {};
  const SB_URL = typeof SB.url === 'string' ? SB.url.trim() : '';
  const SB_KEY = typeof SB.anonKey === 'string' ? SB.anonKey.trim() : '';
  const SB_READY = /^https?:\/\//.test(SB_URL) && SB_KEY.length > 20;

  const qnaList = $('qna-list');
  const qnaStatus = $('qna-status');
  const qnaUserEl = $('qna-user');
  const qnaMsg = $('qna-msg');
  const qnaForm = $('qna-form');
  const kakaoBtn = $('kakao-login');
  const logoutBtn = $('qna-logout');

  let qnaCat = 'all';
  let qnaItems = [];
  let qnaClient = null;
  let qnaUser = null;

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const readLocal = () => {
    try {
      const v = JSON.parse(localStorage.getItem(QNA_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  };
  const writeLocal = (items) => {
    try { localStorage.setItem(QNA_KEY, JSON.stringify(items.slice(0, 40))); } catch (e) {}
  };

  function qnaSay(text) {
    if (qnaMsg) qnaMsg.textContent = text;
  }
  function qnaStatusSet(live, text) {
    if (!qnaStatus) return;
    qnaStatus.classList.toggle('is-live', !!live);
    qnaStatus.innerHTML =
      `<span aria-hidden="true">${live ? '☁️' : '🔧'}</span><span>${esc(text)}</span>`;
  }

  function qnaDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString(LOCALE, { month: 'numeric', day: 'numeric' });
  }

  function qnaItemHTML(it) {
    const cat = CAT_LABEL[it.category] || L4('질문', '質問', 'Question');
    const who = esc(it.author_name || L4('여행자', '旅行者', 'Traveller')) + (it.created_at ? ' · ' + qnaDate(it.created_at) : '');
    const mine = it.mine ? `<span class="badge warm">${L4('내 임시 저장', 'この端末の下書き', 'Draft on this device')}</span>` : `<span class="badge">${esc(cat)}</span>`;
    return (
      `<div class="card-top">${mine}<span class="dim">${who}</span></div>` +
      `<h3>${esc(it.title)}</h3>` +
      `<p class="q-body">${esc(it.body)}</p>` +
      (it.answer ? `<p class="qna-answer"><b class="qna-who">${L4('후쿠냥 답변', 'フクニャンの答え', "Fukunyan's answer")}</b>${esc(it.answer)}</p>` : '')
    );
  }

  function renderQna() {
    if (!qnaList) return;
    [...qnaList.querySelectorAll('.qna-item.is-mine')].forEach((el) => el.remove());
    const anchor = qnaList.querySelector('.qna-item');
    qnaItems.slice().reverse().forEach((it) => {
      const li = document.createElement('li');
      li.className = 'qna-item is-mine';
      li.dataset.qcat = it.category || 'food';
      li.innerHTML = qnaItemHTML(it);
      qnaList.insertBefore(li, anchor || qnaList.firstChild);
    });
    applyQnaFilter();
  }

  function applyQnaFilter() {
    if (!qnaList) return;
    let shown = 0;
    [...qnaList.querySelectorAll('.qna-item')].forEach((el) => {
      const ok = qnaCat === 'all' || el.dataset.qcat === qnaCat;
      el.hidden = !ok;
      if (ok) shown += 1;
    });
    const empty = $('qna-empty');
    if (empty) empty.hidden = shown > 0;
  }

  [...document.querySelectorAll('.chip[data-qcat]')].forEach((chip) => {
    chip.addEventListener('click', () => {
      qnaCat = chip.dataset.qcat;
      [...document.querySelectorAll('.chip[data-qcat]')].forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyQnaFilter();
    });
  });

  function paintQnaUser() {
    if (!qnaUser) {
      if (kakaoBtn) kakaoBtn.hidden = false;
      if (logoutBtn) logoutBtn.hidden = true;
      if (qnaUserEl) {
        qnaUserEl.textContent = qnaClient
          ? L4('카카오 로그인하면 닉네임으로 질문이 올라갑니다.', 'ログインすると、ニックネームで質問が掲載されます。', 'Sign in and your question appears under your nickname.')
          : L4('로그인은 정식 DB 연동 후 열립니다. 지금 쓴 질문은 이 기기에만 저장돼요.', 'ログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。', 'Sign-in turns on once the server is connected. For now questions are saved on this device only.');
      }
      return;
    }
    const meta = qnaUser.user_metadata || {};
    const nick = meta.nickname || meta.name || meta.full_name || meta.preferred_username || L4('회원', '会員', 'Member');
    if (kakaoBtn) kakaoBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
    if (qnaUserEl) qnaUserEl.textContent = IS_JA ? `${nick} さんでログイン中` : IS_EN ? `Signed in as ${nick}` : `${nick}님으로 로그인됨`;
  }

  async function saveProfile(consent) {
    /* 로그인한 회원의 닉네임·이메일·동의 여부를 사이트별로 1행 저장합니다. */
    if (!qnaClient || !qnaUser) return;
    try {
      const meta = qnaUser.user_metadata || {};
      await qnaClient.from('profiles').upsert({
        id: qnaUser.id,
        site: QNA_SITE,
        provider: (qnaUser.app_metadata || {}).provider || null,
        email: qnaUser.email || null,
        nickname: meta.nickname || meta.name || meta.full_name || null,
        marketing_agree: !!consent
      }, { onConflict: 'id,site' });
    } catch (e) {
      /* 회원 정보 저장이 실패해도 질문 등록은 그대로 진행합니다. */
    }
  }

  async function loadQuestions() {
    if (!qnaClient) return;
    try {
      const { data, error } = await qnaClient
        .from('questions')
        .select('id,title,body,category,author_name,answer,created_at')
        .eq('site', QNA_SITE)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      qnaItems = (data || []).map((it) => ({ ...it, mine: false }));
      renderQna();
    } catch (e) {
      /* keep the locally stored list on screen instead of an empty board */
    }
  }

  async function initQna() {
    if (!qnaList) return;
    if (!SB_READY) {
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      qnaStatusSet(false, L4('정식 DB·카카오 로그인 연동 준비 중 — 작성하신 질문은 이 기기에 임시 저장됩니다.', 'ログイン・データベースの準備中です。投稿した質問はこの端末に一時保存されます。', 'Login and database are being set up. Posted questions are saved on this device for now.'));
      return;
    }
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      qnaClient = window.__SB_CLIENT || mod.createClient(SB_URL, SB_KEY);
      window.__SB_CLIENT = qnaClient;
      const { data } = await qnaClient.auth.getSession();
      qnaUser = (data && data.session && data.session.user) || null;
      paintQnaUser();
      if (qnaUser) saveProfile(false);
      qnaClient.auth.onAuthStateChange((_evt, session) => {
        qnaUser = (session && session.user) || null;
        paintQnaUser();
        loadQuestions();
      });
      await loadQuestions();
      qnaStatusSet(true, L4('질문은 서버에 저장되어 모든 방문자가 볼 수 있습니다. 답변은 순서대로 달아 드려요.', '質問はサーバーに保存され、訪問した方も読めます。回答は順番にお返事します。', 'Questions are stored on the server so other visitors can read them too. We answer in order.'));
    } catch (e) {
      qnaClient = null;
      qnaUser = null;
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      paintQnaUser();
      qnaStatusSet(false, L4('로그인 서버에 연결하지 못했어요. 작성하신 질문은 이 기기에 임시 저장됩니다.', 'ログインサーバーに接続できませんでした。投稿した質問はこの端末に一時保存されます。', 'Could not reach the login server. Posted questions are saved on this device for now.'));
    }
  }

  if (kakaoBtn) {
    kakaoBtn.addEventListener('click', async () => {
      if (!qnaClient) {
        qnaSay(L4('카카오 로그인은 정식 DB 연동 후 열립니다. 지금 쓴 질문은 이 기기에만 임시 저장돼요.', 'ログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。', 'Sign-in turns on once the server is connected. For now questions are saved on this device only.'));
        return;
      }
      try {
        await qnaClient.auth.signInWithOAuth({
          provider: 'kakao',
          options: { redirectTo: location.origin + location.pathname }
        });
      } catch (e) {
        qnaSay(L4('로그인 창을 열지 못했어요. 잠시 후 다시 시도해 주세요.', 'ログイン画面を開けませんでした。少し待ってからもう一度お試しください。', 'Could not open the sign-in screen. Wait a moment and try again.'));
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (qnaClient) { try { await qnaClient.auth.signOut(); } catch (e) {} }
      qnaUser = null;
      paintQnaUser();
      qnaSay(L4('로그아웃했어요.', 'ログアウトしました。', 'Signed out.'));
    });
  }

  if (qnaForm) {
    qnaForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const title = ($('qna-title')?.value || '').trim();
      const body = ($('qna-body')?.value || '').trim();
      const category = $('qna-cat')?.value || 'food';
      const consent = $('qna-consent')?.checked;

      if (title.length < 2) return qnaSay(L4('제목을 2자 이상 적어 주세요.', 'タイトルは2文字以上で入力してください。', 'Enter a title of at least 2 characters.'));
      if (body.length < 5) return qnaSay(L4('내용을 5자 이상 적어 주세요.', '質問の内容は5文字以上で入力してください。', 'Enter at least 5 characters for your question.'));
      if (!consent) return qnaSay(L4('개인정보 수집·이용에 동의해야 등록할 수 있어요.', 'プライバシーポリシーへの同意が必要です。', 'You need to agree to the privacy policy.'));

      if (!qnaClient) {
        const items = readLocal();
        items.unshift({
          id: 'local-' + Date.now(),
          title, body, category,
          author_name: L4('내 질문(이 기기 저장)', '下書き（この端末）', 'Draft (this device)'),
          created_at: new Date().toISOString(),
          mine: true
        });
        writeLocal(items);
        qnaItems = items.map((it) => ({ ...it, mine: true }));
        renderQna();
        qnaForm.reset();
        qnaSay(L4('이 기기에 임시 저장했어요. 정식 DB와 카카오 로그인을 연결하면 그대로 게시판에 올릴 수 있습니다.', 'この端末に一時保存しました。データベースとログインを接続すると、そのままボードに掲載できます。', 'Saved on this device for now. Once the database and login are connected, it can go straight onto the board.'));
        return;
      }

      if (!qnaUser) return qnaSay(L4('카카오 로그인 후 등록할 수 있어요.', 'ログインしてから投稿できます。', 'Log in to post a question.'));

      const meta = qnaUser.user_metadata || {};
      const nick = meta.nickname || meta.name || meta.full_name || L4('여행자', '旅行者', 'Traveller');
      const btn = $('qna-submit');
      if (btn) btn.disabled = true;
      try {
        const { error } = await qnaClient.from('questions').insert({
          site: QNA_SITE,
          user_id: qnaUser.id,
          author_name: nick,
          category,
          title,
          body
        });
        if (error) throw error;
        await saveProfile(consent);
        qnaForm.reset();
        qnaSay(L4('질문이 등록됐어요. 답변이 달리면 알려 드릴게요.', '質問を投稿しました。回答がついたらお知らせします。', 'Question posted. We will let you know when there is an answer.'));
        await loadQuestions();
      } catch (e) {
        qnaSay(L4('등록하지 못했어요. 잠시 후 다시 시도해 주세요. (', '投稿できませんでした。少し待ってからもう一度お試しください。(', 'Could not post the question. Wait a moment and try again. (') + (e.message || 'error') + ')');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ---------- boot ---------- */
  loadWeather();
  loadFx();
  initQna();
})();
