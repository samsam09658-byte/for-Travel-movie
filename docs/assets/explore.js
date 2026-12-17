/* FUKUNYAN · explore.js
   1) 인터랙티브 후쿠오카 탐험 지도 (Leaflet + OpenStreetMap, 무료·키 없음)
   2) 가용 시간·여행 스타일별 퀵 코스 필터 ("몇 시간 있으세요? / 누구랑?")
   3) 찜한 스팟 → "내 후쿠오카 동선" 원클릭 복사·공유 (localStorage)
   기존 app.js(날씨·환율·탭·검색·Q&A), saved.js(회원 저장함), community.js 와는
   DOM·저장소 키를 겹치지 않게 따로 동작합니다. data-cat 속성은 쓰지 않아요. */

(() => {
  'use strict';

  const MAP_URL = 'https://samsam09658-byte.github.io/for-Travel-movie/';
  const STORE_KEY = 'fukunyan_trip_v1';

  const CAT_LABEL = { food: '맛집·야타이', shop: '쇼핑·카페', near: '근교·온천' };
  const CAT_EMOJI = { food: '🍜', shop: '🛍️', near: '♨️' };
  const WHO_LABEL = { solo: '혼자', couple: '커플', family: '가족', friends: '친구' };
  const POPULAR = ['hakata-station', 'canal-city', 'nakasu-yatai', 'ohori-park', 'momochi'];

  /* ---------- 스팟 카탈로그 (실제 위경도) ---------- */
  const SPOTS = [
    { id: 'hakata-station', name: '하카타역', cat: 'shop', lat: 33.5902, lng: 130.4207,
      desc: '공항 지하철 직결 · 첫날 숙소 거점으로 가장 편한 역', anchor: '#deals', anchorLabel: '숙소·패스 보기' },
    { id: 'canal-city', name: '캐널시티 하카타', cat: 'shop', lat: 33.5898, lng: 130.4113,
      desc: '운하 산책로와 라멘 스타디움, 쇼핑몰이 한 건물에', anchor: '#deals', anchorLabel: '맛집·쿠폰 보기' },
    { id: 'nakasu-yatai', name: '나카스 야타이 거리', cat: 'food', lat: 33.5927, lng: 130.4036,
      desc: '강변 포장마차 골목 · 라멘·교자·모츠나베', anchor: '#course', anchorLabel: '퀵 코스 보기' },
    { id: 'tenjin-underground', name: '텐진 지하상가', cat: 'shop', lat: 33.5900, lng: 130.3985,
      desc: '590m 실내 상가 · 비 오는 날 동선의 중심', anchor: '#season', anchorLabel: '비 오는 날 카드' },
    { id: 'tenjin-park', name: '텐진 중앙공원', cat: 'shop', lat: 33.5890, lng: 130.4012,
      desc: '12월 빛의 숲 · 크리스마스 어드벤트', anchor: '#season', anchorLabel: '축제·이벤트 보기' },
    { id: 'tenjin-lunch', name: '텐진 동쪽 출구 맛집', cat: 'food', lat: 33.5897, lng: 130.4003,
      desc: '브레이크타임 없이 15시에도 여는 식당 4곳', anchor: '#deals', anchorLabel: '맛집·쿠폰 보기' },
    { id: 'donki-tenjin', name: '돈키호테 텐진', cat: 'shop', lat: 33.5881, lng: 130.3986,
      desc: '면세 10% + 매장·앱 쿠폰 함께 쓰기', anchor: '#deals', anchorLabel: '면세·쿠폰 보기' },
    { id: 'ohori-park', name: '오호리 공원', cat: 'shop', lat: 33.5860, lng: 130.3765,
      desc: '호수 한 바퀴 산책 · 주변 로스터리 카페', anchor: '#course', anchorLabel: '퀵 코스 보기' },
    { id: 'momochi', name: '모모치해변 · 후쿠오카 타워', cat: 'shop', lat: 33.5934, lng: 130.3516,
      desc: '해변 산책과 전망대 · 노을 시간이 좋아요', anchor: '#course', anchorLabel: '퀵 코스 보기' },
    { id: 'gion-hakata', name: '하카타 기온 상점가', cat: 'food', lat: 33.5912, lng: 130.4148,
      desc: '하카타역 도보 8분 · 로컬 라멘과 상점가', anchor: '#deals', anchorLabel: '맛집·쿠폰 보기' },
    { id: 'nakasu-izakaya', name: '나카스 이자카야 골목', cat: 'food', lat: 33.5922, lng: 130.4048,
      desc: '야타이 옆 골목 · 모츠나베와 사케 한 잔', anchor: '#deals', anchorLabel: '맛집·쿠폰 보기' },
    { id: 'fukuoka-airport', name: '후쿠오카 공항', cat: 'near', lat: 33.5859, lng: 130.4506,
      desc: '공항선 2정거장 · 시내 진입과 근교 이동의 시작점', anchor: '#deals', anchorLabel: 'eSIM·패스 보기' },
    { id: 'dazaifu', name: '다자이후 텐만구', cat: 'near', lat: 33.5217, lng: 130.5348,
      desc: '지하철+니시테츠 약 40분 · 참배길 간식', anchor: '#course', anchorLabel: '퀵 코스 보기' },
    { id: 'yufuin', name: '유후인 긴린코', cat: 'near', lat: 33.2626, lng: 131.3550,
      desc: '온천 마을과 호수 산책 · 버스 투어로 하루', anchor: '#deals', anchorLabel: '유후인·벳푸 투어' },
    { id: 'beppu', name: '벳푸 온천가', cat: 'near', lat: 33.2797, lng: 131.5006,
      desc: '지옥 순례와 온천 거리 · 유후인과 묶어 하루', anchor: '#deals', anchorLabel: '유후인·벳푸 투어' }
  ];
  const spotById = {};
  SPOTS.forEach((s) => { spotById[s.id] = s; });

  /* ---------- 퀵 코스 ---------- */
  const COURSES = [
    {
      id: 'quick2', chip: '2시간 틈새', emoji: '⚡', title: '2시간 틈새 — 하카타역 반경 한 바퀴',
      duration: '약 2시간', transport: '도보 + 지하철 (2정거장 이내)',
      summary: '환승·출국 전 남는 2시간. 하카타역에서 멀리 가지 않고 라멘 → 캐널시티 → 나카스 야타이를 도는 동선이에요.',
      stops: [
        { spot: 'hakata-station', time: '0:00', note: '기온 출구로 나와 짐은 코인락커에 맡겨요.', move: '도보 8분' },
        { spot: 'gion-hakata', time: '0:10', note: '하카타 라멘 1그릇 — 점심 전후가 대기가 짧아요.', move: '도보 12분' },
        { spot: 'canal-city', time: '0:50', note: '운하 사진 한 장, 5층 라멘 스타디움 구경.', move: '지하철 1정거장 (나카스카와바타)' },
        { spot: 'nakasu-yatai', time: '1:30', note: '강변 야타이 구경 — 낮에는 준비 중인 점포가 많아요.', move: '지하철 1정거장 → 하카타역' }
      ],
      who: {
        solo: '카운터 라멘집 위주로 고르면 기다림이 짧아요.',
        couple: '캐널시티 운하 앞 사진 한 장 → 야타이 구경 순서가 좋아요.',
        family: '짐이 있으면 하카타역 코인락커부터. 캐널시티 실내가 편해요.',
        friends: '야타이에서 교자·맥주 한 잔 곁들여도 2시간 안쪽.'
      }
    },
    {
      id: 'half', chip: '반나절', emoji: '🌤️', title: '반나절 — 텐진 쇼핑 → 오호리 공원 → 모모치 해변',
      duration: '약 4시간 30분', transport: '지하철 + 도보 + 버스',
      summary: '점심때쯤 시작해 저녁 전까지. 텐진에서 밥과 쇼핑을 끝내고 공원과 바다로 이동해요.',
      stops: [
        { spot: 'tenjin-underground', time: '12:00', note: '지하상가 동·서 출구를 한 줄로 통과.', move: '도보 3분' },
        { spot: 'tenjin-lunch', time: '12:40', note: '브레이크타임 없는 식당에서 점심.', move: '지하철 2정거장 (오호리코엔)+도보 8분' },
        { spot: 'ohori-park', time: '14:00', note: '호수 한 바퀴 산책, 카페에서 커피 한 잔.', move: '버스 또는 지하철+버스 약 25분' },
        { spot: 'momochi', time: '16:30', note: '해변 산책과 후쿠오카 타워 전망대.', move: '버스로 텐진 복귀 약 25분' }
      ],
      who: {
        solo: '오호리 공원 카페에서 한 시간 여유를 챙겨도 좋아요.',
        couple: '모모치 해변 노을 시간(16:30 전후)에 맞추면 사진이 잘 나와요.',
        family: '지하상가 → 점심 → 공원 순서로 이동이 짧아 아이와 편해요.',
        friends: '텐진 지하상가 쇼핑 시간을 30분 더 얹어도 무리 없어요.'
      }
    },
    {
      id: 'ip2d1', chip: '1박 2일 핵심', emoji: '🧳', title: '1박 2일 핵심 — 하카타 거점 하루 + 다자이후',
      duration: '1박 2일', transport: '지하철 + 니시테츠 + 도보',
      summary: '첫날은 하카타·텐진·나카스를 잇고, 둘째 날은 다자이후를 다녀와 공항으로 바로 가요.',
      stops: [
        { spot: 'hakata-station', time: '1일차 10:00', note: '도착 후 짐을 숙소에 맡기고 지하철 패스 준비.', move: '지하철 1정거장 + 도보 10분' },
        { spot: 'canal-city', time: '1일차 11:00', note: '운하 산책 · 라멘으로 점심.', move: '도보 12분' },
        { spot: 'tenjin-underground', time: '1일차 14:00', note: '쇼핑·백화점·카페 — 비 와도 실내.', move: '지하철 2정거장' },
        { spot: 'nakasu-yatai', time: '1일차 18:30', note: '야타이에서 저녁 — 주말은 17시 이전에 자리 잡기.', move: '지하철 1정거장 → 하카타역 숙소' },
        { spot: 'gion-hakata', time: '2일차 08:30', note: '기온 상점가 아침 산책과 조식.', move: '지하철+니시테츠 약 40분' },
        { spot: 'dazaifu', time: '2일차 10:00', note: '텐만구 참배 · 참배길 간식 한 번.', move: '니시테츠+지하철 → 공항 약 50분' },
        { spot: 'fukuoka-airport', time: '2일차 15:00', note: '출국 전 면세점 — 여권 챙기기.', move: '' }
      ],
      who: {
        solo: '첫날 하카타역 도보권 숙소를 잡으면 짐 옮기는 수고가 줄어요.',
        couple: '둘째 날 다자이후는 오전 이른 시간이 한적해요.',
        family: '둘째 날은 다자이후 하나만 넣고 공항 여유를 넉넉히 두세요.',
        friends: '첫날 밤 나카스 야타이, 둘째 날은 늦게 출발해도 돼요.'
      }
    },
    {
      id: 'rain', chip: '비 오는 날', emoji: '☔', title: '비 오는 날 — 실내만 골라 걷는 5시간',
      duration: '약 5시간', transport: '지하철 위주 · 우산 최소',
      summary: '우산을 접고 다닐 수 있는 실내 상가·몰만 이었어요. 15시처럼 애매한 시간에도 밥이 됩니다.',
      stops: [
        { spot: 'tenjin-underground', time: '11:00', note: '지하상가 동쪽 출구에서 시작 — 590m 실내 도로.', move: '지하상가 안 도보 3분' },
        { spot: 'tenjin-lunch', time: '12:30', note: '브레이크타임 없는 식당 4곳 중 한 곳.', move: '지하철 1정거장 (나카스카와바타)+도보 5분' },
        { spot: 'canal-city', time: '14:30', note: '실내 쇼핑·운하 산책로·라멘 스타디움.', move: '지하철 1정거장' },
        { spot: 'hakata-station', time: '17:00', note: 'JR하카타시티·아미플라자에서 선물과 저녁.', move: '' }
      ],
      who: {
        solo: '지하상가·몰 안에서 점심·카페·쇼핑을 다 해결할 수 있어요.',
        couple: '캐널시티 실내 광장에서 커피 한 잔 쉬어가기 좋아요.',
        family: '유모차·아이는 지하상가 → 몰 동선이 가장 안전해요.',
        friends: '몰 안 영화관·게임센터를 끼워 넣어도 좋아요.'
      }
    },
    {
      id: 'first', chip: '첫 방문 필수', emoji: '⭐', title: '첫 방문 필수 — 하카타·텐진·오호리·모모치·나카스',
      duration: '하루 종일 (약 8시간)', transport: '지하철 1일권 + 도보',
      summary: '후쿠오카가 처음이라면 이 순서대로. 하카타역에서 시작해 바다를 보고 나카스 야타이로 마무리해요.',
      stops: [
        { spot: 'hakata-station', time: '09:30', note: '하카타역 출발 · 지하철 1일권 구입.', move: '지하철 1정거장 + 도보 5분' },
        { spot: 'canal-city', time: '10:00', note: '운하 산책로와 라멘 스타디움.', move: '지하철 1정거장 (나카스카와바타)+도보 5분' },
        { spot: 'tenjin-underground', time: '12:00', note: '지하상가에서 점심과 쇼핑.', move: '지하철 2정거장 (오호리코엔)+도보 8분' },
        { spot: 'ohori-park', time: '14:30', note: '호수 산책과 카페.', move: '지하철+버스 약 25분' },
        { spot: 'momochi', time: '16:00', note: '모모치해변 · 후쿠오카 타워.', move: '버스+지하철 약 35분' },
        { spot: 'nakasu-yatai', time: '19:00', note: '강변 야타이에서 저녁.', move: '' }
      ],
      who: {
        solo: '지하철 1일권으로 이동을 아끼고 점심은 텐진에서 짧게.',
        couple: '모모치 해변과 후쿠오카 타워를 노을 시간에 맞추세요.',
        family: '오호리 공원 산책을 조금 길게 잡으면 아이가 쉴 수 있어요.',
        friends: '마지막 나카스 야타이에서 한 잔 — 첫날 밤 일정으로 좋아요.'
      }
    }
  ];

  /* ---------- helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mapsDir = (spot) =>
    'https://www.google.com/maps/dir/?api=1&destination=' + spot.lat + ',' + spot.lng;

  let route = [];
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    if (Array.isArray(raw)) route = raw.filter((id) => !!spotById[id]);
  } catch (e) { route = []; }

  function saveRoute() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(route)); } catch (e) {}
  }

  let toastTimer = null;
  function ensureToast() {
    if ($('#xp-toast')) return;
    const t = document.createElement('div');
    t.id = 'xp-toast';
    t.className = 'xp-toast';
    t.setAttribute('role', 'status');
    t.setAttribute('aria-live', 'polite');
    document.body.appendChild(t);
  }
  function toast(msg) {
    ensureToast();
    const el = $('#xp-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2400);
  }

  /* ---------- 1) 탐험 지도 ---------- */
  let map = null;
  const markerMap = {};
  let currentCat = 'all';

  function iconFor(cat) {
    return L.divIcon({
      className: 'xp-pin xp-pin--' + cat,
      html: '<span class="xp-pin-b">' + CAT_EMOJI[cat] + '</span>',
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18]
    });
  }

  function addLabel(id) {
    return route.indexOf(id) !== -1 ? '★ 동선에 있음' : '＋ 동선 담기';
  }

  function popupNode(spot) {
    const wrap = document.createElement('div');
    wrap.className = 'xp-pop';
    wrap.innerHTML =
      '<span class="xp-pop-cat">' + CAT_EMOJI[spot.cat] + ' ' + CAT_LABEL[spot.cat] + '</span>' +
      '<strong class="xp-pop-name">' + esc(spot.name) + '</strong>' +
      '<p class="xp-pop-desc">' + esc(spot.desc) + '</p>' +
      '<div class="xp-pop-actions">' +
        '<a class="xp-pop-link" href="' + spot.anchor + '">' + esc(spot.anchorLabel) + ' →</a>' +
        '<a class="xp-pop-link" href="' + mapsDir(spot) + '" target="_blank" rel="noopener">구글맵 길찾기 ↗</a>' +
        '<button type="button" class="xp-pop-add' + (route.indexOf(spot.id) !== -1 ? ' is-on' : '') + '" data-add-spot="' + spot.id + '">' + addLabel(spot.id) + '</button>' +
      '</div>';
    const link = wrap.querySelector('a[href^="#"]');
    if (link) link.addEventListener('click', () => { if (map) map.closePopup(); });
    return wrap;
  }

  function mapFallback() {
    const el = $('#xp-map');
    if (el) el.hidden = true;
    const tools = $('.xp-map-tools');
    if (tools) tools.hidden = true;
    const fb = $('#xp-map-fallback');
    if (fb) fb.hidden = false;
  }

  function spotsFor(cat) {
    /* 전체 = 후쿠오카 시내(맛집·쇼핑 11곳). 공항·다자이후·유후인·벳푸는 '근교·온천'/'근교까지 전체'에서 */
    if (cat === 'all') return SPOTS.filter((s) => s.cat !== 'near');
    return SPOTS.filter((s) => s.cat === cat);
  }

  function fitTo(cat) {
    if (!map) return;
    let list;
    /* 전체 = 후쿠오카 시내. 다자이후·유후인·벳푸·공항은 '근교·온천'에서 */
    if (cat === 'all') list = SPOTS.filter((s) => s.cat !== 'near');
    else list = SPOTS.filter((s) => s.cat === cat);
    if (!list.length) return;
    const b = L.latLngBounds(list.map((s) => [s.lat, s.lng]));
    map.fitBounds(b, { padding: [36, 36], maxZoom: cat === 'near' ? 11 : 15 });
  }

  function fitAll() {
    if (!map) return;
    SPOTS.forEach((s) => { if (!map.hasLayer(markerMap[s.id])) markerMap[s.id].addTo(map); });
    const b = L.latLngBounds(SPOTS.map((s) => [s.lat, s.lng]));
    map.fitBounds(b, { padding: [30, 30], maxZoom: 11 });
  }

  function showCat(cat, fit) {
    currentCat = cat;
    if (map) {
      map.closePopup();
      Object.keys(markerMap).forEach((id) => {
        if (map.hasLayer(markerMap[id])) map.removeLayer(markerMap[id]);
      });
      spotsFor(cat).forEach((s) => { markerMap[s.id].addTo(map); });
      if (fit !== false) fitTo(cat);
    }
    $$('#xp-cats .xp-chip').forEach((b) => {
      const on = b.getAttribute('data-pcat') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    paintSpotList();
  }

  function paintSpotList() {
    const ul = $('#xp-spot-list');
    if (!ul) return;
    ul.innerHTML = spotsFor(currentCat).map((s) => {
      const on = route.indexOf(s.id) !== -1;
      return '<li class="xp-spot-item">' +
        '<button type="button" class="xp-spot-go" data-focus-spot="' + s.id + '">' +
          '<span class="xp-spot-emoji" aria-hidden="true">' + CAT_EMOJI[s.cat] + '</span>' +
          '<span class="xp-spot-name">' + esc(s.name) + '</span>' +
        '</button>' +
        '<button type="button" class="xp-spot-add' + (on ? ' is-on' : '') + '" data-add-spot="' + s.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(s.name) + ' 동선에 담기">' + (on ? '★' : '＋') + '</button>' +
        '</li>';
    }).join('');
  }

  function focusSpot(id) {
    const spot = spotById[id];
    if (!spot) return;
    if (!map) { toast('지도가 준비되지 않았어요. 아래 스팟 목록을 이용해 주세요.'); return; }
    if (currentCat !== 'all' && currentCat !== spot.cat) showCat('all', false);
    const m = markerMap[id];
    if (!m) return;
    if (!map.hasLayer(m)) m.addTo(map);
    map.setView([spot.lat, spot.lng], 15, { animate: true });
    setTimeout(() => { m.openPopup(); }, 260);
    const sec = $('#explore');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function initMap() {
    const el = $('#xp-map');
    if (!el) return;
    if (!window.L || typeof window.L.map !== 'function') { mapFallback(); return; }
    try {
      map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(map);
      if (map.attributionControl && map.attributionControl.setPrefix) {
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
      }
      SPOTS.forEach((spot) => {
        const m = L.marker([spot.lat, spot.lng], {
          icon: iconFor(spot.cat),
          title: spot.name,
          alt: spot.name,
          keyboard: true
        });
        m.bindPopup(popupNode(spot), { maxWidth: 270, minWidth: 210, autoPan: true });
        markerMap[spot.id] = m;
      });
      showCat('all', true);
      setTimeout(() => { if (map) map.invalidateSize(); }, 400);
    } catch (e) {
      map = null;
      mapFallback();
    }
  }

  /* ---------- 2) 퀵 코스 ---------- */
  let currentCourse = 'quick2';
  let currentWho = 'solo';

  function paintCourse() {
    $$('#course-chips .xp-chip').forEach((b) => {
      const on = b.getAttribute('data-course') === currentCourse;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $$('#who-chips .xp-chip').forEach((b) => {
      const on = b.getAttribute('data-who') === currentWho;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const c = COURSES.filter((x) => x.id === currentCourse)[0] || COURSES[0];
    const panel = $('#course-panel');
    if (!panel) return;
    const whoTip = c.who[currentWho] || c.who.solo;

    panel.innerHTML =
      '<article class="course-card">' +
        '<div class="course-top">' +
          '<span class="course-emoji" aria-hidden="true">' + c.emoji + '</span>' +
          '<div class="course-head">' +
            '<p class="course-eyebrow">' + esc(c.chip) + '</p>' +
            '<h3>' + esc(c.title) + '</h3>' +
          '</div>' +
        '</div>' +
        '<p class="course-summary">' + esc(c.summary) + '</p>' +
        '<div class="course-meta">' +
          '<span class="course-badge">🕒 ' + esc(c.duration) + '</span>' +
          '<span class="course-badge">🚇 ' + esc(c.transport) + '</span>' +
          '<span class="course-badge">📍 핵심 스팟 ' + c.stops.length + '곳</span>' +
        '</div>' +
        '<ol class="course-stops">' +
          c.stops.map((st) => {
            const s = spotById[st.spot];
            const on = route.indexOf(s.id) !== -1;
            return '<li class="course-stop">' +
              '<div class="course-time">' + esc(st.time) + '</div>' +
              '<div class="course-dot" aria-hidden="true"></div>' +
              '<div class="course-body">' +
                '<div class="course-stop-head">' +
                  '<strong>' + esc(s.name) + '</strong>' +
                  '<button type="button" class="course-add' + (on ? ' is-on' : '') + '" data-add-spot="' + s.id + '">' + (on ? '★ 동선에 있음' : '＋ 동선 담기') + '</button>' +
                '</div>' +
                '<p>' + esc(st.note) + '</p>' +
                (st.move ? '<p class="course-move">→ 다음 이동: ' + esc(st.move) + '</p>' : '') +
              '</div>' +
            '</li>';
          }).join('') +
        '</ol>' +
        '<div class="course-who-tip"><span aria-hidden="true">👥</span><p><b>' + WHO_LABEL[currentWho] + '라면</b> ' + esc(whoTip) + '</p></div>' +
        '<div class="course-actions">' +
          '<button type="button" class="btn primary" data-add-course="' + c.id + '">🧳 이 코스 통째로 동선에 담기</button>' +
          '<a class="btn ghost" href="#myroute">내 동선 보기</a>' +
        '</div>' +
      '</article>';

    const status = $('#course-status');
    if (status) status.textContent = c.chip + ' 코스가 열렸어요. ' + c.duration + ', ' + c.transport;
  }

  /* ---------- 3) 내 후쿠오카 동선 ---------- */
  function routeText() {
    if (!route.length) return '';
    const lines = ['🐱 내 후쿠오카 동선 (후쿠냥)'];
    route.forEach((id, i) => {
      const s = spotById[id];
      if (s) lines.push((i + 1) + '. ' + s.name + ' — ' + s.desc);
    });
    lines.push('');
    lines.push('총 ' + route.length + '곳 · 후쿠냥 후쿠오카 가이드');
    lines.push(MAP_URL);
    return lines.join('\n');
  }

  function say(text) {
    const m = $('#trip-msg');
    if (m) m.textContent = text;
  }

  function paintAddButtons() {
    $$('[data-add-spot]').forEach((b) => {
      const id = b.getAttribute('data-add-spot');
      const on = route.indexOf(id) !== -1;
      if (b.classList.contains('xp-spot-add')) {
        b.textContent = on ? '★' : '＋';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      } else if (b.classList.contains('course-add')) {
        b.textContent = on ? '★ 동선에 있음' : '＋ 동선 담기';
      } else if (b.classList.contains('xp-pop-add')) {
        b.textContent = on ? '★ 동선에 있음' : '＋ 동선 담기';
      }
      b.classList.toggle('is-on', on);
    });
    const badge = $('#trip-tab-count');
    if (badge) {
      badge.textContent = String(route.length);
      badge.hidden = route.length === 0;
    }
    const count = $('#trip-count');
    if (count) count.textContent = String(route.length);
  }

  function paintRoute() {
    const empty = $('#trip-empty');
    const body = $('#trip-body');
    const side = $('#trip-side');
    const list = $('#trip-list');
    const text = $('#trip-text');
    const copy = $('#trip-copy');
    const share = $('#trip-share');
    const clear = $('#trip-clear');
    const has = route.length > 0;

    if (empty) empty.hidden = has;
    if (body) body.hidden = !has;
    if (side) side.hidden = !has;
    if (copy) copy.disabled = !has;
    if (share) share.disabled = !has;
    if (clear) clear.disabled = !has;
    if (text) text.value = routeText();

    if (list) {
      list.innerHTML = route.map((id, i) => {
        const s = spotById[id];
        if (!s) return '';
        return '<li class="trip-item" data-id="' + s.id + '">' +
          '<span class="trip-num">' + (i + 1) + '</span>' +
          '<div class="trip-main">' +
            '<strong>' + esc(s.name) + '</strong>' +
            '<span class="trip-cat">' + CAT_EMOJI[s.cat] + ' ' + CAT_LABEL[s.cat] + '</span>' +
            '<p>' + esc(s.desc) + '</p>' +
            '<a class="trip-map" href="' + mapsDir(s) + '" target="_blank" rel="noopener">구글맵 길찾기 ↗</a>' +
          '</div>' +
          '<div class="trip-ops">' +
            '<button type="button" data-trip-up="' + s.id + '" aria-label="' + esc(s.name) + ' 위로"' + (i === 0 ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" data-trip-down="' + s.id + '" aria-label="' + esc(s.name) + ' 아래로"' + (i === route.length - 1 ? ' disabled' : '') + '>▼</button>' +
            '<button type="button" data-trip-del="' + s.id + '" aria-label="' + esc(s.name) + ' 빼기">✕</button>' +
          '</div>' +
        '</li>';
      }).join('');
    }
    paintAddButtons();
  }

  function addSpots(ids, label) {
    let added = 0;
    ids.forEach((id) => {
      if (spotById[id] && route.indexOf(id) === -1) { route.push(id); added += 1; }
    });
    saveRoute();
    paintRoute();
    if (added > 0) toast(label || ('🧳 ' + added + '곳을 내 동선에 담았어요'));
    else toast('이미 모두 내 동선에 담겨 있어요');
    return added;
  }

  function toggleSpot(id) {
    const s = spotById[id];
    if (!s) return;
    const i = route.indexOf(id);
    if (i === -1) {
      route.push(id);
      toast('🧳 ' + s.name + ' — 내 동선에 담았어요');
    } else {
      route.splice(i, 1);
      toast('동선에서 뺐어요: ' + s.name);
    }
    saveRoute();
    paintRoute();
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  async function doCopy() {
    const text = routeText();
    if (!text) return;
    const ok = await copyText(text);
    if (ok) {
      toast('📋 복사했어요 — 카카오톡·메모장에 붙여넣어 보세요');
      say('복사했어요. 카카오톡 대화창이나 메모장을 길게 눌러 붙여넣기 하면 됩니다.');
    } else {
      const ta = $('#trip-text');
      if (ta) { ta.focus(); ta.select(); }
      say('자동 복사가 안 됐어요. 오른쪽 텍스트를 길게 눌러 직접 복사해 주세요.');
    }
  }

  async function doShare() {
    const text = routeText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: '내 후쿠오카 동선 (후쿠냥)', text: text });
        say('공유 창을 열었어요. 카카오톡을 고르면 바로 보낼 수 있어요.');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const ok = await copyText(text);
    if (ok) {
      toast('📤 공유 기능이 없는 브라우저라 복사했어요');
      say('공유 기능이 없는 브라우저예요. 동선을 복사했으니 카카오톡에 붙여넣어 보내세요.');
    } else {
      say('공유·복사가 안 됐어요. 텍스트를 직접 선택해 복사해 주세요.');
    }
  }

  /* ---------- events ---------- */
  function bind() {
    const cats = $('#xp-cats');
    if (cats) {
      cats.addEventListener('click', (ev) => {
        const b = ev.target.closest ? ev.target.closest('[data-pcat]') : null;
        if (!b) return;
        showCat(b.getAttribute('data-pcat'), true);
      });
    }
    const fitAllBtn = $('#xp-fit-all');
    if (fitAllBtn) fitAllBtn.addEventListener('click', () => {
      if (map) { showCat('all', false); fitAll(); }
    });    const fitCityBtn = $('#xp-fit-city');
    if (fitCityBtn) fitCityBtn.addEventListener('click', () => {
      if (map) { showCat('all', false); fitTo('all'); }
    });

    const courseChips = $('#course-chips');
    if (courseChips) {
      courseChips.addEventListener('click', (ev) => {
        const b = ev.target.closest ? ev.target.closest('[data-course]') : null;
        if (!b) return;
        currentCourse = b.getAttribute('data-course');
        paintCourse();
      });
    }
    const whoChips = $('#who-chips');
    if (whoChips) {
      whoChips.addEventListener('click', (ev) => {
        const b = ev.target.closest ? ev.target.closest('[data-who]') : null;
        if (!b) return;
        currentWho = b.getAttribute('data-who');
        paintCourse();
      });
    }

    const popularBtn = $('#trip-popular');
    if (popularBtn) popularBtn.addEventListener('click', () => addSpots(POPULAR, '⭐ 인기 5곳을 내 동선에 담았어요'));

    const copyBtn = $('#trip-copy');
    if (copyBtn) copyBtn.addEventListener('click', doCopy);
    const shareBtn = $('#trip-share');
    if (shareBtn) shareBtn.addEventListener('click', doShare);
    const clearBtn = $('#trip-clear');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!route.length) return;
      route = [];
      saveRoute();
      paintRoute();
      say('');
      toast('내 동선을 비웠어요');
    });

    document.addEventListener('click', (ev) => {
      const t = ev.target;
      if (!t || !t.closest) return;

      const addBtn = t.closest('[data-add-spot]');
      if (addBtn) { ev.preventDefault(); toggleSpot(addBtn.getAttribute('data-add-spot')); return; }

      const courseBtn = t.closest('[data-add-course]');
      if (courseBtn) {
        ev.preventDefault();
        const c = COURSES.filter((x) => x.id === courseBtn.getAttribute('data-add-course'))[0];
        if (c) addSpots(c.stops.map((st) => st.spot), '🧳 ' + c.chip + ' 코스를 동선에 담았어요');
        return;
      }

      const goBtn = t.closest('[data-focus-spot]');
      if (goBtn) { ev.preventDefault(); focusSpot(goBtn.getAttribute('data-focus-spot')); return; }

      const op = t.closest('[data-trip-up],[data-trip-down],[data-trip-del]');
      if (op) {
        ev.preventDefault();
        const id = op.getAttribute('data-trip-up') || op.getAttribute('data-trip-down') || op.getAttribute('data-trip-del');
        const i = route.indexOf(id);
        if (i === -1) return;
        if (op.hasAttribute('data-trip-up') && i > 0) {
          route.splice(i, 1); route.splice(i - 1, 0, id);
        } else if (op.hasAttribute('data-trip-down') && i < route.length - 1) {
          route.splice(i, 1); route.splice(i + 1, 0, id);
        } else if (op.hasAttribute('data-trip-del')) {
          route.splice(i, 1);
        } else {
          return;
        }
        saveRoute();
        paintRoute();
      }
    });
  }

  /* ---------- boot ---------- */
  ensureToast();
  initMap();
  paintSpotList();
  paintCourse();
  paintRoute();
  bind();

  window.addEventListener('load', () => { if (map) map.invalidateSize(); });
})();
