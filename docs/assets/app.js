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
  const CAT_LABEL = { food: '맛집·카페', stay: '숙소·패스', shop: '쇼핑·교통' };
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
    return d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  }

  function qnaItemHTML(it) {
    const cat = CAT_LABEL[it.category] || '질문';
    const who = esc(it.author_name || '여행자') + (it.created_at ? ' · ' + qnaDate(it.created_at) : '');
    const mine = it.mine ? '<span class="badge warm">내 임시 저장</span>' : `<span class="badge">${esc(cat)}</span>`;
    return (
      `<div class="card-top">${mine}<span class="dim">${who}</span></div>` +
      `<h3>${esc(it.title)}</h3>` +
      `<p class="q-body">${esc(it.body)}</p>` +
      (it.answer ? `<p class="qna-answer"><b class="qna-who">후쿠냥 답변</b>${esc(it.answer)}</p>` : '')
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
          ? '카카오 로그인하면 닉네임으로 질문이 올라갑니다.'
          : '로그인은 정식 DB 연동 후 열립니다. 지금 쓴 질문은 이 기기에만 저장돼요.';
      }
      return;
    }
    const meta = qnaUser.user_metadata || {};
    const nick = meta.nickname || meta.name || meta.full_name || meta.preferred_username || '회원';
    if (kakaoBtn) kakaoBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
    if (qnaUserEl) qnaUserEl.textContent = `${nick}님으로 로그인됨`;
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
      qnaStatusSet(false, '정식 DB·카카오 로그인 연동 준비 중 — 작성하신 질문은 이 기기에 임시 저장됩니다.');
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
      qnaStatusSet(true, '질문은 서버에 저장되어 모든 방문자가 볼 수 있습니다. 답변은 순서대로 달아 드려요.');
    } catch (e) {
      qnaClient = null;
      qnaUser = null;
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      paintQnaUser();
      qnaStatusSet(false, '로그인 서버에 연결하지 못했어요. 작성하신 질문은 이 기기에 임시 저장됩니다.');
    }
  }

  if (kakaoBtn) {
    kakaoBtn.addEventListener('click', async () => {
      if (!qnaClient) {
        qnaSay('카카오 로그인은 정식 DB 연동 후 열립니다. 지금 쓴 질문은 이 기기에만 임시 저장돼요.');
        return;
      }
      try {
        await qnaClient.auth.signInWithOAuth({
          provider: 'kakao',
          options: { redirectTo: location.origin + location.pathname }
        });
      } catch (e) {
        qnaSay('로그인 창을 열지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (qnaClient) { try { await qnaClient.auth.signOut(); } catch (e) {} }
      qnaUser = null;
      paintQnaUser();
      qnaSay('로그아웃했어요.');
    });
  }

  if (qnaForm) {
    qnaForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const title = ($('qna-title')?.value || '').trim();
      const body = ($('qna-body')?.value || '').trim();
      const category = $('qna-cat')?.value || 'food';
      const consent = $('qna-consent')?.checked;

      if (title.length < 2) return qnaSay('제목을 2자 이상 적어 주세요.');
      if (body.length < 5) return qnaSay('내용을 5자 이상 적어 주세요.');
      if (!consent) return qnaSay('개인정보 수집·이용에 동의해야 등록할 수 있어요.');

      if (!qnaClient) {
        const items = readLocal();
        items.unshift({
          id: 'local-' + Date.now(),
          title, body, category,
          author_name: '내 질문(이 기기 저장)',
          created_at: new Date().toISOString(),
          mine: true
        });
        writeLocal(items);
        qnaItems = items.map((it) => ({ ...it, mine: true }));
        renderQna();
        qnaForm.reset();
        qnaSay('이 기기에 임시 저장했어요. 정식 DB와 카카오 로그인을 연결하면 그대로 게시판에 올릴 수 있습니다.');
        return;
      }

      if (!qnaUser) return qnaSay('카카오 로그인 후 등록할 수 있어요.');

      const meta = qnaUser.user_metadata || {};
      const nick = meta.nickname || meta.name || meta.full_name || '여행자';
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
        qnaSay('질문이 등록됐어요. 답변이 달리면 알려 드릴게요.');
        await loadQuestions();
      } catch (e) {
        qnaSay('등록하지 못했어요. 잠시 후 다시 시도해 주세요. (' + (e.message || 'error') + ')');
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
