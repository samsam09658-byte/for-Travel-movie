/* FUKUNYAN · explore.js
   1) 인터랙티브 후쿠오카 탐험 지도 (Leaflet + OpenStreetMap, 무료·키 없음)
   2) 가용 시간·여행 스타일별 퀵 코스 필터 ("몇 시간 있으세요? / 누구랑?")
   3) 찜한 스팟 → "내 후쿠오카 동선" 원클릭 복사·공유 (localStorage)
   기존 app.js(날씨·환율·탭·검색·Q&A), saved.js(회원 저장함), community.js 와는
   DOM·저장소 키를 겹치지 않게 따로 동작합니다. data-cat 속성은 쓰지 않아요. */

(() => {
  'use strict';

  /* 언어는 <html lang> で判定：ko（基本） / ja（/ja/） / en（/en/） */
  const HTML_LANG = (document.documentElement.lang || 'ko').toLowerCase();
  const LANG = HTML_LANG.indexOf('ja') === 0 ? 'ja' : HTML_LANG.indexOf('en') === 0 ? 'en' : 'ko';
  /* 韓国語の文言を ja / en に差し替える */
  const XL = {"맛집·야타이": {"ja": "グルメ・屋台", "en": "Food & yatai"}, "쇼핑·카페": {"ja": "ショッピング・カフェ", "en": "Shopping & cafés"}, "근교·온천": {"ja": "近郊・温泉", "en": "Day trips & onsen"}, "혼자": {"ja": "ひとり", "en": "Solo"}, "커플": {"ja": "カップル", "en": "Couple"}, "가족": {"ja": "家族", "en": "Family"}, "친구": {"ja": "友だち", "en": "Friends"}, "하카타역": {"ja": "博多駅", "en": "Hakata Station"}, "공항 지하철 직결 · 첫날 숙소 거점으로 가장 편한 역": {"ja": "空港地下鉄直結 · 初日の宿の拠点にいちばん便利な駅", "en": "Direct airport subway · the easiest station as a base for night one"}, "숙소·패스 보기": {"ja": "宿・パスを見る", "en": "Stays & passes"}, "캐널시티 하카타": {"ja": "キャナルシティ博多", "en": "Canal City Hakata"}, "운하 산책로와 라멘 스타디움, 쇼핑몰이 한 건물에": {"ja": "運河の散歩道とラーメンスタジアム、ショッピングモールが同じ建物に", "en": "Canal promenade, Ramen Stadium and shops all in one building"}, "맛집·쿠폰 보기": {"ja": "グルメ・クーポンを見る", "en": "Food & coupons"}, "나카스 야타이 거리": {"ja": "中洲屋台通り", "en": "Nakasu Yatai Street"}, "강변 포장마차 골목 · 라멘·교자·모츠나베": {"ja": "川沿いの屋台横丁 · ラーメン・餃子・もつ鍋", "en": "Riverside yatai lanes · ramen, gyoza and motsunabe"}, "퀵 코스 보기": {"ja": "クイックコースを見る", "en": "Quick courses"}, "텐진 지하상가": {"ja": "天神地下街", "en": "Tenjin Underground Mall"}, "590m 실내 상가 · 비 오는 날 동선의 중심": {"ja": "590mの屋内商店街 · 雨の日の動線の中心", "en": "590 m indoor arcade · the heart of a rainy-day route"}, "비 오는 날 카드": {"ja": "雨の日のカード", "en": "Rainy-day tips"}, "텐진 중앙공원": {"ja": "天神中央公園", "en": "Tenjin Central Park"}, "12월 빛의 숲 · 크리스마스 어드벤트": {"ja": "12月 光の森 · クリスマスアドベント", "en": "December Forest of Light · Christmas Advent"}, "축제·이벤트 보기": {"ja": "イベントを見る", "en": "Events & festivals"}, "텐진 동쪽 출구 맛집": {"ja": "天神東口のグルメ", "en": "Tenjin east exit eats"}, "브레이크타임 없이 15시에도 여는 식당 4곳": {"ja": "休憩時間なしで15時にも開いている食堂4軒", "en": "4 restaurants open at 15:00 with no break"}, "돈키호테 텐진": {"ja": "ドン・キホーテ天神", "en": "Don Quijote Tenjin"}, "면세 10% + 매장·앱 쿠폰 함께 쓰기": {"ja": "免税10% ＋ 店舗・アプリクーポンを併用", "en": "10% tax-free + in-store and app coupons together"}, "면세·쿠폰 보기": {"ja": "免税・クーポンを見る", "en": "Duty-free & coupons"}, "오호리 공원": {"ja": "大濠公園", "en": "Ohori Park"}, "호수 한 바퀴 산책 · 주변 로스터리 카페": {"ja": "湖を一周散歩 · 周辺のロースタリーカフェ", "en": "A lap around the lake · roastery cafés nearby"}, "모모치해변 · 후쿠오카 타워": {"ja": "ももち浜 · 福岡タワー", "en": "Momochi Beach · Fukuoka Tower"}, "해변 산책과 전망대 · 노을 시간이 좋아요": {"ja": "浜辺の散歩と展望台 · 夕焼けの時間がおすすめ", "en": "Beach walk and observatory · sunset is the best time"}, "하카타 기온 상점가": {"ja": "博多祇園商店街", "en": "Hakata Gion Shopping Street"}, "하카타역 도보 8분 · 로컬 라멘과 상점가": {"ja": "博多駅から徒歩8分 · 地元ラーメンと商店街", "en": "8 min on foot from Hakata Station · local ramen and shopping street"}, "나카스 이자카야 골목": {"ja": "中洲居酒屋横丁", "en": "Nakasu Izakaya Lanes"}, "야타이 옆 골목 · 모츠나베와 사케 한 잔": {"ja": "屋台の隣の横丁 · もつ鍋と日本酒一杯", "en": "Lanes beside the yatai · motsunabe and a glass of sake"}, "후쿠오카 공항": {"ja": "福岡空港", "en": "Fukuoka Airport"}, "공항선 2정거장 · 시내 진입과 근교 이동의 시작점": {"ja": "空港線2駅 · 市内への入り口と近郊移動の起点", "en": "2 stops on the Airport Line · gateway to the city and day trips"}, "eSIM·패스 보기": {"ja": "eSIM・パスを見る", "en": "eSIM & passes"}, "다자이후 텐만구": {"ja": "太宰府天満宮", "en": "Dazaifu Tenmangu"}, "지하철+니시테츠 약 40분 · 참배길 간식": {"ja": "地下鉄＋西鉄 約40分 · 参道の食べ歩き", "en": "Subway + Nishitetsu about 40 min · snacks on the approach"}, "유후인 긴린코": {"ja": "由布院 金鱗湖", "en": "Yufuin Kinrinko"}, "온천 마을과 호수 산책 · 버스 투어로 하루": {"ja": "温泉町と湖の散歩 · バスツアーで1日", "en": "Onsen town and lakeside walk · a day by bus tour"}, "유후인·벳푸 투어": {"ja": "由布院・別府ツアー", "en": "Yufuin · Beppu tour"}, "벳푸 온천가": {"ja": "別府温泉街", "en": "Beppu Onsen Town"}, "지옥 순례와 온천 거리 · 유후인과 묶어 하루": {"ja": "地獄めぐりと温泉街 · 由布院と組んで1日", "en": "Jigoku tour and onsen streets · a day paired with Yufuin"}, "2시간 틈새": {"ja": "2時間のすき間", "en": "2-hour gap"}, "2시간 틈새 — 하카타역 반경 한 바퀴": {"ja": "2時間のすき間 — 博多駅周辺をひと回り", "en": "2-hour gap — a loop around Hakata Station"}, "약 2시간": {"ja": "約2時間", "en": "About 2 hours"}, "도보 + 지하철 (2정거장 이내)": {"ja": "徒歩＋地下鉄（2駅以内）", "en": "Walk + subway (within 2 stops)"}, "환승·출국 전 남는 2시간. 하카타역에서 멀리 가지 않고 라멘 → 캐널시티 → 나카스 야타이를 도는 동선이에요.": {"ja": "乗り換え・出国前に残る2時間。博多駅から遠くへ行かず、ラーメン → キャナルシティ → 中洲屋台を回る動線です。", "en": "Two spare hours before a transfer or flight. Stay close to Hakata Station: ramen → Canal City → Nakasu yatai."}, "기온 출구로 나와 짐은 코인락커에 맡겨요.": {"ja": "祇園口を出て、荷物はコインロッカーに預けます。", "en": "Leave by the Gion exit and drop your bags in a coin locker."}, "도보 8분": {"ja": "徒歩8分", "en": "8 min walk"}, "하카타 라멘 1그릇 — 점심 전후가 대기가 짧아요.": {"ja": "博多ラーメン1杯 — 昼前後は待ちが短めです。", "en": "A bowl of Hakata ramen — waits are short around lunchtime."}, "도보 12분": {"ja": "徒歩12分", "en": "12 min walk"}, "운하 사진 한 장, 5층 라멘 스타디움 구경.": {"ja": "運河の写真を1枚、5階のラーメンスタジアムを見学。", "en": "One canal photo, then a look at the Ramen Stadium on the 5th floor."}, "지하철 1정거장 (나카스카와바타)": {"ja": "地下鉄1駅 (中洲川端)", "en": "1 subway stop (Nakasu-Kawabata)"}, "강변 야타이 구경 — 낮에는 준비 중인 점포가 많아요.": {"ja": "川沿いの屋台見学 — 昼間は準備中の店が多いです。", "en": "See the riverside yatai — many stalls are still setting up by day."}, "지하철 1정거장 → 하카타역": {"ja": "地下鉄1駅 → 博多駅", "en": "1 subway stop → Hakata Station"}, "카운터 라멘집 위주로 고르면 기다림이 짧아요.": {"ja": "カウンターのラーメン店を中心に選ぶと待ちが短いです。", "en": "Stick to counter ramen shops for shorter waits."}, "캐널시티 운하 앞 사진 한 장 → 야타이 구경 순서가 좋아요.": {"ja": "キャナルシティの運河前で写真1枚 → 屋台見学の順がいいです。", "en": "One photo in front of the Canal City canal → then the yatai."}, "짐이 있으면 하카타역 코인락커부터. 캐널시티 실내가 편해요.": {"ja": "荷物があるなら博多駅のコインロッカーから。キャナルシティは屋内が快適です。", "en": "With luggage, start at the Hakata Station coin lockers. Canal City is indoors and easy."}, "야타이에서 교자·맥주 한 잔 곁들여도 2시간 안쪽.": {"ja": "屋台で餃子・ビール一杯を添えても2時間以内。", "en": "Gyoza and a beer at a yatai still fits within two hours."}, "반나절": {"ja": "半日", "en": "Half day"}, "반나절 — 텐진 쇼핑 → 오호리 공원 → 모모치 해변": {"ja": "半日 — 天神ショッピング → 大濠公園 → ももち浜", "en": "Half day — Tenjin shopping → Ohori Park → Momochi Beach"}, "약 4시간 30분": {"ja": "約4時間30分", "en": "About 4 h 30 min"}, "지하철 + 도보 + 버스": {"ja": "地下鉄＋徒歩＋バス", "en": "Subway + walk + bus"}, "점심때쯤 시작해 저녁 전까지. 텐진에서 밥과 쇼핑을 끝내고 공원과 바다로 이동해요.": {"ja": "お昼ごろ始めて夕方まで。天神で食事と買い物を済ませ、公園と海へ移動します。", "en": "Start around lunch and finish before evening. Eat and shop in Tenjin, then head to the park and the sea."}, "지하상가 동·서 출구를 한 줄로 통과.": {"ja": "地下街の東・西出口を一列で通り抜け。", "en": "Pass through the mall east and west exits in one line."}, "도보 3분": {"ja": "徒歩3分", "en": "3 min walk"}, "브레이크타임 없는 식당에서 점심.": {"ja": "休みなしの食堂で昼食。", "en": "Lunch at a restaurant with no break."}, "지하철 2정거장 (오호리코엔)+도보 8분": {"ja": "地下鉄2駅 (大濠公園)＋徒歩8分", "en": "2 subway stops (Ohorikoen) + 8 min walk"}, "호수 한 바퀴 산책, 카페에서 커피 한 잔.": {"ja": "湖を一周散歩、カフェでコーヒー一杯。", "en": "A lap around the lake and a coffee at a café."}, "버스 또는 지하철+버스 약 25분": {"ja": "バスまたは地下鉄＋バス 約25分", "en": "Bus, or subway + bus, about 25 min"}, "해변 산책과 후쿠오카 타워 전망대.": {"ja": "浜辺の散歩と福岡タワー展望台。", "en": "Beach walk and the Fukuoka Tower observatory."}, "버스로 텐진 복귀 약 25분": {"ja": "バスで天神へ戻る 約25分", "en": "Bus back to Tenjin, about 25 min"}, "오호리 공원 카페에서 한 시간 여유를 챙겨도 좋아요.": {"ja": "大濠公園のカフェで1時間の余裕を取ってもいいですよ。", "en": "Taking an extra hour at an Ohori Park café is a good idea."}, "모모치 해변 노을 시간(16:30 전후)에 맞추면 사진이 잘 나와요.": {"ja": "ももち浜の夕焼けの時間(16:30前後)に合わせると写真がきれいに撮れます。", "en": "Time it for sunset at Momochi Beach (around 16:30) for great photos."}, "지하상가 → 점심 → 공원 순서로 이동이 짧아 아이와 편해요.": {"ja": "地下街 → 昼食 → 公園の順で移動が短く、子ども連れに楽です。", "en": "Mall → lunch → park keeps the hops short and is easy with kids."}, "텐진 지하상가 쇼핑 시간을 30분 더 얹어도 무리 없어요.": {"ja": "天神地下街の買い物時間を30分足しても無理はありません。", "en": "You can add 30 minutes of Tenjin Underground Mall shopping without rushing."}, "1박 2일 핵심": {"ja": "1泊2日の要点", "en": "2 days, 1 night essentials"}, "1박 2일 핵심 — 하카타 거점 하루 + 다자이후": {"ja": "1泊2日の要点 — 博多拠点の1日＋太宰府", "en": "2 days, 1 night essentials — a Hakata-based day + Dazaifu"}, "1박 2일": {"ja": "1泊2日", "en": "2 days, 1 night"}, "지하철 + 니시테츠 + 도보": {"ja": "地下鉄＋西鉄＋徒歩", "en": "Subway + Nishitetsu + walk"}, "첫날은 하카타·텐진·나카스를 잇고, 둘째 날은 다자이후를 다녀와 공항으로 바로 가요.": {"ja": "初日は博多・天神・中洲をつなぎ、2日目は太宰府へ行ってそのまま空港へ。", "en": "Day one links Hakata, Tenjin and Nakasu; day two visits Dazaifu and goes straight to the airport."}, "1일차 10:00": {"ja": "1日目 10:00", "en": "Day 1 · 10:00"}, "도착 후 짐을 숙소에 맡기고 지하철 패스 준비.": {"ja": "到着後、荷物を宿に預けて地下鉄パスを準備。", "en": "Drop bags at the hotel and get the subway pass ready."}, "지하철 1정거장 + 도보 10분": {"ja": "地下鉄1駅＋徒歩10分", "en": "1 subway stop + 10 min walk"}, "1일차 11:00": {"ja": "1日目 11:00", "en": "Day 1 · 11:00"}, "운하 산책 · 라멘으로 점심.": {"ja": "運河散歩 · ラーメンで昼食。", "en": "Canal walk · ramen for lunch."}, "1일차 14:00": {"ja": "1日目 14:00", "en": "Day 1 · 14:00"}, "쇼핑·백화점·카페 — 비 와도 실내.": {"ja": "買い物・百貨店・カフェ — 雨でも屋内。", "en": "Shopping, department stores and cafés — all indoors if it rains."}, "지하철 2정거장": {"ja": "地下鉄2駅", "en": "2 subway stops"}, "1일차 18:30": {"ja": "1日目 18:30", "en": "Day 1 · 18:30"}, "야타이에서 저녁 — 주말은 17시 이전에 자리 잡기.": {"ja": "屋台で夕食 — 週末は17時前に席を確保。", "en": "Dinner at the yatai — on weekends grab a seat before 17:00."}, "지하철 1정거장 → 하카타역 숙소": {"ja": "地下鉄1駅 → 博多駅の宿", "en": "1 subway stop → hotel by Hakata Station"}, "2일차 08:30": {"ja": "2日目 08:30", "en": "Day 2 · 08:30"}, "기온 상점가 아침 산책과 조식.": {"ja": "祇園商店街の朝散歩と朝食。", "en": "Morning walk and breakfast in Gion Shopping Street."}, "지하철+니시테츠 약 40분": {"ja": "地下鉄＋西鉄 約40分", "en": "Subway + Nishitetsu, about 40 min"}, "2일차 10:00": {"ja": "2日目 10:00", "en": "Day 2 · 10:00"}, "텐만구 참배 · 참배길 간식 한 번.": {"ja": "天満宮参拝 · 参道で食べ歩き一回。", "en": "Worship at Tenmangu · a snack on the approach."}, "니시테츠+지하철 → 공항 약 50분": {"ja": "西鉄＋地下鉄 → 空港 約50分", "en": "Nishitetsu + subway → airport, about 50 min"}, "2일차 15:00": {"ja": "2日目 15:00", "en": "Day 2 · 15:00"}, "출국 전 면세점 — 여권 챙기기.": {"ja": "出国前の免税店 — パスポートを忘れずに。", "en": "Duty-free before departure — don’t forget your passport."}, "첫날 하카타역 도보권 숙소를 잡으면 짐 옮기는 수고가 줄어요.": {"ja": "初日に博多駅徒歩圏の宿を取ると、荷物移動の手間が減ります。", "en": "Book a hotel within walking distance of Hakata Station for night one and you move your bags less."}, "둘째 날 다자이후는 오전 이른 시간이 한적해요.": {"ja": "2日目の太宰府は午前の早い時間が空いています。", "en": "Dazaifu is quiet early in the morning on day two."}, "둘째 날은 다자이후 하나만 넣고 공항 여유를 넉넉히 두세요.": {"ja": "2日目は太宰府だけにして、空港の余裕を多めに取りましょう。", "en": "On day two, do just Dazaifu and leave plenty of time for the airport."}, "첫날 밤 나카스 야타이, 둘째 날은 늦게 출발해도 돼요.": {"ja": "初日の夜は中洲屋台、2日目は遅めの出発でも大丈夫です。", "en": "Nakasu yatai on night one; day two can start late."}, "비 오는 날": {"ja": "雨の日", "en": "Rainy day"}, "비 오는 날 — 실내만 골라 걷는 5시간": {"ja": "雨の日 — 屋内だけを選んで歩く5時間", "en": "Rainy day — 5 hours of indoor-only stops"}, "약 5시간": {"ja": "約5時間", "en": "About 5 hours"}, "지하철 위주 · 우산 최소": {"ja": "地下鉄中心 · 傘は最小限", "en": "Mostly subway · minimal umbrella time"}, "우산을 접고 다닐 수 있는 실내 상가·몰만 이었어요. 15시처럼 애매한 시간에도 밥이 됩니다.": {"ja": "傘をたたんで歩ける屋内の商店街・モールだけをつなぎました。15時のような中途半端な時間でも食事ができます。", "en": "Only indoor arcades and malls where you can fold your umbrella. You can eat even at odd hours like 15:00."}, "지하상가 동쪽 출구에서 시작 — 590m 실내 도로.": {"ja": "地下街の東出口からスタート — 590mの屋内道路。", "en": "Start at the mall east exit — 590 m of indoor road."}, "지하상가 안 도보 3분": {"ja": "地下街の中を徒歩3分", "en": "3 min walk inside the mall"}, "브레이크타임 없는 식당 4곳 중 한 곳.": {"ja": "休みなしの食堂4軒のうちの1軒。", "en": "One of the 4 restaurants with no break."}, "지하철 1정거장 (나카스카와바타)+도보 5분": {"ja": "地下鉄1駅 (中洲川端)＋徒歩5分", "en": "1 subway stop (Nakasu-Kawabata) + 5 min walk"}, "실내 쇼핑·운하 산책로·라멘 스타디움.": {"ja": "屋内ショッピング・運河の散歩道・ラーメンスタジアム。", "en": "Indoor shopping, the canal promenade and Ramen Stadium."}, "지하철 1정거장": {"ja": "地下鉄1駅", "en": "1 subway stop"}, "JR하카타시티·아미플라자에서 선물과 저녁.": {"ja": "JR博多シティ・アミュプラザでお土産と夕食。", "en": "Gifts and dinner at JR Hakata City and Amu Plaza."}, "지하상가·몰 안에서 점심·카페·쇼핑을 다 해결할 수 있어요.": {"ja": "地下街・モールの中で昼食・カフェ・買い物が全部済みます。", "en": "Lunch, coffee and shopping can all be done inside the mall."}, "캐널시티 실내 광장에서 커피 한 잔 쉬어가기 좋아요.": {"ja": "キャナルシティの屋内広場でコーヒー一杯休むのがいいですよ。", "en": "A coffee break in Canal City’s indoor plaza is a nice pause."}, "유모차·아이는 지하상가 → 몰 동선이 가장 안전해요.": {"ja": "ベビーカー・子ども連れは地下街 → モールの動線がいちばん安全です。", "en": "With a stroller or kids, the mall → shopping centre route is safest."}, "몰 안 영화관·게임센터를 끼워 넣어도 좋아요.": {"ja": "モール内の映画館・ゲームセンターを挟んでもいいですよ。", "en": "You can slot in a cinema or arcade inside the mall."}, "첫 방문 필수": {"ja": "初訪問の必須", "en": "First-timer musts"}, "첫 방문 필수 — 하카타·텐진·오호리·모모치·나카스": {"ja": "初訪問の必須 — 博多・天神・大濠・ももち・中洲", "en": "First-timer musts — Hakata, Tenjin, Ohori, Momochi, Nakasu"}, "하루 종일 (약 8시간)": {"ja": "一日中 (約8時間)", "en": "All day (about 8 hours)"}, "지하철 1일권 + 도보": {"ja": "地下鉄1日券＋徒歩", "en": "Subway day pass + walk"}, "후쿠오카가 처음이라면 이 순서대로. 하카타역에서 시작해 바다를 보고 나카스 야타이로 마무리해요.": {"ja": "福岡が初めてならこの順番で。博多駅から始めて海を見て、中洲屋台で締めます。", "en": "First time in Fukuoka? Follow this order. Start at Hakata Station, see the sea, and finish at Nakasu yatai."}, "하카타역 출발 · 지하철 1일권 구입.": {"ja": "博多駅を出発 · 地下鉄1日券を購入。", "en": "Depart Hakata Station · buy a subway day pass."}, "지하철 1정거장 + 도보 5분": {"ja": "地下鉄1駅＋徒歩5分", "en": "1 subway stop + 5 min walk"}, "운하 산책로와 라멘 스타디움.": {"ja": "運河の散歩道とラーメンスタジアム。", "en": "The canal promenade and Ramen Stadium."}, "지하상가에서 점심과 쇼핑.": {"ja": "地下街で昼食と買い物。", "en": "Lunch and shopping in the underground mall."}, "호수 산책과 카페.": {"ja": "湖の散歩とカフェ。", "en": "Lakeside walk and a café."}, "지하철+버스 약 25분": {"ja": "地下鉄＋バス 約25分", "en": "Subway + bus, about 25 min"}, "모모치해변 · 후쿠오카 타워.": {"ja": "ももち浜 · 福岡タワー。", "en": "Momochi Beach · Fukuoka Tower."}, "버스+지하철 약 35분": {"ja": "バス＋地下鉄 約35分", "en": "Bus + subway, about 35 min"}, "강변 야타이에서 저녁.": {"ja": "川沿いの屋台で夕食。", "en": "Dinner at the riverside yatai."}, "지하철 1일권으로 이동을 아끼고 점심은 텐진에서 짧게.": {"ja": "地下鉄1日券で移動を節約し、昼食は天神で手早く。", "en": "Save on rides with the subway day pass, and keep lunch quick in Tenjin."}, "모모치 해변과 후쿠오카 타워를 노을 시간에 맞추세요.": {"ja": "ももち浜と福岡タワーを夕焼けの時間に合わせましょう。", "en": "Time Momochi Beach and Fukuoka Tower for sunset."}, "오호리 공원 산책을 조금 길게 잡으면 아이가 쉴 수 있어요.": {"ja": "大濠公園の散歩を少し長めに取ると、子どもが休めます。", "en": "Make the Ohori Park walk a little longer so the kids can rest."}, "마지막 나카스 야타이에서 한 잔 — 첫날 밤 일정으로 좋아요.": {"ja": "最後は中洲屋台で一杯 — 初日の夜の予定にちょうどいいです。", "en": "A last drink at Nakasu yatai — a fine plan for night one."}, "★ 동선에 있음": {"ja": "★ ルートに追加済み", "en": "★ In your route"}, "＋ 동선 담기": {"ja": "＋ ルートに追加", "en": "＋ Add to route"}, "\" target=\"_blank\" rel=\"noopener\">구글맵 길찾기 ↗</a>": {"ja": "\" target=\"_blank\" rel=\"noopener\">Googleマップ経路 ↗</a>", "en": "\" target=\"_blank\" rel=\"noopener\">Google Maps directions ↗</a>"}, " 동선에 담기\">": {"ja": " ルートに追加\">", "en": " Add to route\">"}, "지도가 준비되지 않았어요. 아래 스팟 목록을 이용해 주세요.": {"ja": "地図が準備できていません。下のスポット一覧をご利用ください。", "en": "The map is not ready yet. Please use the spot list below."}, "<span class=\"course-badge\">📍 핵심 스팟 ": {"ja": "<span class=\"course-badge\">📍 主要スポット ", "en": "<span class=\"course-badge\">📍 Key stops: "}, "곳</span>": {"ja": "か所</span>", "en": "</span>"}, "<p class=\"course-move\">→ 다음 이동: ": {"ja": "<p class=\"course-move\">→ 次の移動: ", "en": "<p class=\"course-move\">→ Next: "}, "라면</b> ": {"ja": "なら</b> ", "en": " → "}, "\">🧳 이 코스 통째로 동선에 담기</button>": {"ja": "\">🧳 このコースをまとめてルートに追加</button>", "en": "\">🧳 Add this whole course to my route</button>"}, "<a class=\"btn ghost\" href=\"#myroute\">내 동선 보기</a>": {"ja": "<a class=\"btn ghost\" href=\"#myroute\">ルートを見る</a>", "en": "<a class=\"btn ghost\" href=\"#myroute\">See my route</a>"}, " 코스가 열렸어요. ": {"ja": " コースを開きました。", "en": " course opened. "}, "🐱 내 후쿠오카 동선 (후쿠냥)": {"ja": "🐱 わたしの福岡ルート (フクニャン)", "en": "🐱 My Fukuoka route (Fukunyan)"}, "총 ": {"ja": "合計 ", "en": "Total "}, "곳 · 후쿠냥 후쿠오카 가이드": {"ja": "か所 · フクニャン福岡ガイド", "en": " places · Fukunyan Fukuoka Guide"}, " 위로\"": {"ja": " 上へ\"", "en": " up\""}, " 아래로\"": {"ja": " 下へ\"", "en": " down\""}, " 빼기\">✕</button>": {"ja": " 外す\">✕</button>", "en": " remove\">✕</button>"}, "곳을 내 동선에 담았어요": {"ja": "か所をルートに追加しました", "en": " spots added to my route"}, "이미 모두 내 동선에 담겨 있어요": {"ja": "すでに全部ルートに入っています", "en": "They are all in your route already"}, " — 내 동선에 담았어요": {"ja": " — ルートに追加しました", "en": " — added to my route"}, "동선에서 뺐어요: ": {"ja": "ルートから外しました: ", "en": "Removed from route: "}, "📋 복사했어요 — 카카오톡·메모장에 붙여넣어 보세요": {"ja": "📋 コピーしました — LINE・メモに貼り付けてみてください", "en": "📋 Copied — paste it into a message or notes"}, "복사했어요. 카카오톡 대화창이나 메모장을 길게 눌러 붙여넣기 하면 됩니다.": {"ja": "コピーしました。LINEのトークやメモを長押しして貼り付けできます。", "en": "Copied. Long-press in a chat or notes and paste."}, "자동 복사가 안 됐어요. 오른쪽 텍스트를 길게 눌러 직접 복사해 주세요.": {"ja": "自動コピーができませんでした。右のテキストを長押しして直接コピーしてください。", "en": "Automatic copy failed. Long-press the text on the right to copy it yourself."}, "내 후쿠오카 동선 (후쿠냥)": {"ja": "わたしの福岡ルート (フクニャン)", "en": "My Fukuoka route (Fukunyan)"}, "공유 창을 열었어요. 카카오톡을 고르면 바로 보낼 수 있어요.": {"ja": "共有画面を開きました。LINEを選べばすぐ送れます。", "en": "Share sheet opened — pick any app to send it."}, "📤 공유 기능이 없는 브라우저라 복사했어요": {"ja": "📤 共有機能がないブラウザなのでコピーしました", "en": "📤 This browser has no share, so it was copied"}, "공유 기능이 없는 브라우저예요. 동선을 복사했으니 카카오톡에 붙여넣어 보내세요.": {"ja": "共有機能がないブラウザです。ルートをコピーしたので、トークに貼り付けて送ってください。", "en": "This browser has no share function. The route was copied — paste it into a message to send."}, "공유·복사가 안 됐어요. 텍스트를 직접 선택해 복사해 주세요.": {"ja": "共有・コピーができませんでした。テキストを直接選択してコピーしてください。", "en": "Sharing and copying failed. Select the text and copy it yourself."}, "⭐ 인기 5곳을 내 동선에 담았어요": {"ja": "⭐ 人気5か所をルートに追加しました", "en": "⭐ Added the top 5 spots to my route"}, "내 동선을 비웠어요": {"ja": "ルートを空にしました", "en": "Cleared my route"}, " 코스를 동선에 담았어요": {"ja": " コースをルートに追加しました", "en": " course added to my route"}};
  const x = (ko) => (LANG === 'ko' ? ko : (XL[ko] && XL[ko][LANG]) || ko);

  const MAP_URL = 'https://samsam09658-byte.github.io/for-Travel-movie/';
  const STORE_KEY = 'fukunyan_trip_v1';

  const CAT_LABEL = { food: x('맛집·야타이'), shop: x('쇼핑·카페'), near: x('근교·온천') };
  const CAT_EMOJI = { food: '🍜', shop: '🛍️', near: '♨️' };
  const WHO_LABEL = { solo: x('혼자'), couple: x('커플'), family: x('가족'), friends: x('친구') };
  const POPULAR = ['hakata-station', 'canal-city', 'nakasu-yatai', 'ohori-park', 'momochi'];

  /* ---------- 스팟 카탈로그 (실제 위경도) ---------- */
  const SPOTS = [
    { id: 'hakata-station', name: x('하카타역'), cat: 'shop', lat: 33.5902, lng: 130.4207,
      desc: x('공항 지하철 직결 · 첫날 숙소 거점으로 가장 편한 역'), anchor: '#deals', anchorLabel: x('숙소·패스 보기') },
    { id: 'canal-city', name: x('캐널시티 하카타'), cat: 'shop', lat: 33.5898, lng: 130.4113,
      desc: x('운하 산책로와 라멘 스타디움, 쇼핑몰이 한 건물에'), anchor: '#deals', anchorLabel: x('맛집·쿠폰 보기') },
    { id: 'nakasu-yatai', name: x('나카스 야타이 거리'), cat: 'food', lat: 33.5927, lng: 130.4036,
      desc: x('강변 포장마차 골목 · 라멘·교자·모츠나베'), anchor: '#course', anchorLabel: x('퀵 코스 보기') },
    { id: 'tenjin-underground', name: x('텐진 지하상가'), cat: 'shop', lat: 33.5900, lng: 130.3985,
      desc: x('590m 실내 상가 · 비 오는 날 동선의 중심'), anchor: '#season', anchorLabel: x('비 오는 날 카드') },
    { id: 'tenjin-park', name: x('텐진 중앙공원'), cat: 'shop', lat: 33.5890, lng: 130.4012,
      desc: x('12월 빛의 숲 · 크리스마스 어드벤트'), anchor: '#season', anchorLabel: x('축제·이벤트 보기') },
    { id: 'tenjin-lunch', name: x('텐진 동쪽 출구 맛집'), cat: 'food', lat: 33.5897, lng: 130.4003,
      desc: x('브레이크타임 없이 15시에도 여는 식당 4곳'), anchor: '#deals', anchorLabel: x('맛집·쿠폰 보기') },
    { id: 'donki-tenjin', name: x('돈키호테 텐진'), cat: 'shop', lat: 33.5881, lng: 130.3986,
      desc: x('면세 10% + 매장·앱 쿠폰 함께 쓰기'), anchor: '#deals', anchorLabel: x('면세·쿠폰 보기') },
    { id: 'ohori-park', name: x('오호리 공원'), cat: 'shop', lat: 33.5860, lng: 130.3765,
      desc: x('호수 한 바퀴 산책 · 주변 로스터리 카페'), anchor: '#course', anchorLabel: x('퀵 코스 보기') },
    { id: 'momochi', name: x('모모치해변 · 후쿠오카 타워'), cat: 'shop', lat: 33.5934, lng: 130.3516,
      desc: x('해변 산책과 전망대 · 노을 시간이 좋아요'), anchor: '#course', anchorLabel: x('퀵 코스 보기') },
    { id: 'gion-hakata', name: x('하카타 기온 상점가'), cat: 'food', lat: 33.5912, lng: 130.4148,
      desc: x('하카타역 도보 8분 · 로컬 라멘과 상점가'), anchor: '#deals', anchorLabel: x('맛집·쿠폰 보기') },
    { id: 'nakasu-izakaya', name: x('나카스 이자카야 골목'), cat: 'food', lat: 33.5922, lng: 130.4048,
      desc: x('야타이 옆 골목 · 모츠나베와 사케 한 잔'), anchor: '#deals', anchorLabel: x('맛집·쿠폰 보기') },
    { id: 'fukuoka-airport', name: x('후쿠오카 공항'), cat: 'near', lat: 33.5859, lng: 130.4506,
      desc: x('공항선 2정거장 · 시내 진입과 근교 이동의 시작점'), anchor: '#deals', anchorLabel: x('eSIM·패스 보기') },
    { id: 'dazaifu', name: x('다자이후 텐만구'), cat: 'near', lat: 33.5217, lng: 130.5348,
      desc: x('지하철+니시테츠 약 40분 · 참배길 간식'), anchor: '#course', anchorLabel: x('퀵 코스 보기') },
    { id: 'yufuin', name: x('유후인 긴린코'), cat: 'near', lat: 33.2626, lng: 131.3550,
      desc: x('온천 마을과 호수 산책 · 버스 투어로 하루'), anchor: '#deals', anchorLabel: x('유후인·벳푸 투어') },
    { id: 'beppu', name: x('벳푸 온천가'), cat: 'near', lat: 33.2797, lng: 131.5006,
      desc: x('지옥 순례와 온천 거리 · 유후인과 묶어 하루'), anchor: '#deals', anchorLabel: x('유후인·벳푸 투어') }
  ];
  const spotById = {};
  SPOTS.forEach((s) => { spotById[s.id] = s; });

  /* ---------- 퀵 코스 ---------- */
  const COURSES = [
    {
      id: 'quick2', chip: x('2시간 틈새'), emoji: '⚡', title: x('2시간 틈새 — 하카타역 반경 한 바퀴'),
      duration: x('약 2시간'), transport: x('도보 + 지하철 (2정거장 이내)'),
      summary: x('환승·출국 전 남는 2시간. 하카타역에서 멀리 가지 않고 라멘 → 캐널시티 → 나카스 야타이를 도는 동선이에요.'),
      stops: [
        { spot: 'hakata-station', time: '0:00', note: x('기온 출구로 나와 짐은 코인락커에 맡겨요.'), move: x('도보 8분') },
        { spot: 'gion-hakata', time: '0:10', note: x('하카타 라멘 1그릇 — 점심 전후가 대기가 짧아요.'), move: x('도보 12분') },
        { spot: 'canal-city', time: '0:50', note: x('운하 사진 한 장, 5층 라멘 스타디움 구경.'), move: x('지하철 1정거장 (나카스카와바타)') },
        { spot: 'nakasu-yatai', time: '1:30', note: x('강변 야타이 구경 — 낮에는 준비 중인 점포가 많아요.'), move: x('지하철 1정거장 → 하카타역') }
      ],
      who: {
        solo: x('카운터 라멘집 위주로 고르면 기다림이 짧아요.'),
        couple: x('캐널시티 운하 앞 사진 한 장 → 야타이 구경 순서가 좋아요.'),
        family: x('짐이 있으면 하카타역 코인락커부터. 캐널시티 실내가 편해요.'),
        friends: x('야타이에서 교자·맥주 한 잔 곁들여도 2시간 안쪽.')
      }
    },
    {
      id: 'half', chip: x('반나절'), emoji: '🌤️', title: x('반나절 — 텐진 쇼핑 → 오호리 공원 → 모모치 해변'),
      duration: x('약 4시간 30분'), transport: x('지하철 + 도보 + 버스'),
      summary: x('점심때쯤 시작해 저녁 전까지. 텐진에서 밥과 쇼핑을 끝내고 공원과 바다로 이동해요.'),
      stops: [
        { spot: 'tenjin-underground', time: '12:00', note: x('지하상가 동·서 출구를 한 줄로 통과.'), move: x('도보 3분') },
        { spot: 'tenjin-lunch', time: '12:40', note: x('브레이크타임 없는 식당에서 점심.'), move: x('지하철 2정거장 (오호리코엔)+도보 8분') },
        { spot: 'ohori-park', time: '14:00', note: x('호수 한 바퀴 산책, 카페에서 커피 한 잔.'), move: x('버스 또는 지하철+버스 약 25분') },
        { spot: 'momochi', time: '16:30', note: x('해변 산책과 후쿠오카 타워 전망대.'), move: x('버스로 텐진 복귀 약 25분') }
      ],
      who: {
        solo: x('오호리 공원 카페에서 한 시간 여유를 챙겨도 좋아요.'),
        couple: x('모모치 해변 노을 시간(16:30 전후)에 맞추면 사진이 잘 나와요.'),
        family: x('지하상가 → 점심 → 공원 순서로 이동이 짧아 아이와 편해요.'),
        friends: x('텐진 지하상가 쇼핑 시간을 30분 더 얹어도 무리 없어요.')
      }
    },
    {
      id: 'ip2d1', chip: x('1박 2일 핵심'), emoji: '🧳', title: x('1박 2일 핵심 — 하카타 거점 하루 + 다자이후'),
      duration: x('1박 2일'), transport: x('지하철 + 니시테츠 + 도보'),
      summary: x('첫날은 하카타·텐진·나카스를 잇고, 둘째 날은 다자이후를 다녀와 공항으로 바로 가요.'),
      stops: [
        { spot: 'hakata-station', time: x('1일차 10:00'), note: x('도착 후 짐을 숙소에 맡기고 지하철 패스 준비.'), move: x('지하철 1정거장 + 도보 10분') },
        { spot: 'canal-city', time: x('1일차 11:00'), note: x('운하 산책 · 라멘으로 점심.'), move: x('도보 12분') },
        { spot: 'tenjin-underground', time: x('1일차 14:00'), note: x('쇼핑·백화점·카페 — 비 와도 실내.'), move: x('지하철 2정거장') },
        { spot: 'nakasu-yatai', time: x('1일차 18:30'), note: x('야타이에서 저녁 — 주말은 17시 이전에 자리 잡기.'), move: x('지하철 1정거장 → 하카타역 숙소') },
        { spot: 'gion-hakata', time: x('2일차 08:30'), note: x('기온 상점가 아침 산책과 조식.'), move: x('지하철+니시테츠 약 40분') },
        { spot: 'dazaifu', time: x('2일차 10:00'), note: x('텐만구 참배 · 참배길 간식 한 번.'), move: x('니시테츠+지하철 → 공항 약 50분') },
        { spot: 'fukuoka-airport', time: x('2일차 15:00'), note: x('출국 전 면세점 — 여권 챙기기.'), move: '' }
      ],
      who: {
        solo: x('첫날 하카타역 도보권 숙소를 잡으면 짐 옮기는 수고가 줄어요.'),
        couple: x('둘째 날 다자이후는 오전 이른 시간이 한적해요.'),
        family: x('둘째 날은 다자이후 하나만 넣고 공항 여유를 넉넉히 두세요.'),
        friends: x('첫날 밤 나카스 야타이, 둘째 날은 늦게 출발해도 돼요.')
      }
    },
    {
      id: 'rain', chip: x('비 오는 날'), emoji: '☔', title: x('비 오는 날 — 실내만 골라 걷는 5시간'),
      duration: x('약 5시간'), transport: x('지하철 위주 · 우산 최소'),
      summary: x('우산을 접고 다닐 수 있는 실내 상가·몰만 이었어요. 15시처럼 애매한 시간에도 밥이 됩니다.'),
      stops: [
        { spot: 'tenjin-underground', time: '11:00', note: x('지하상가 동쪽 출구에서 시작 — 590m 실내 도로.'), move: x('지하상가 안 도보 3분') },
        { spot: 'tenjin-lunch', time: '12:30', note: x('브레이크타임 없는 식당 4곳 중 한 곳.'), move: x('지하철 1정거장 (나카스카와바타)+도보 5분') },
        { spot: 'canal-city', time: '14:30', note: x('실내 쇼핑·운하 산책로·라멘 스타디움.'), move: x('지하철 1정거장') },
        { spot: 'hakata-station', time: '17:00', note: x('JR하카타시티·아미플라자에서 선물과 저녁.'), move: '' }
      ],
      who: {
        solo: x('지하상가·몰 안에서 점심·카페·쇼핑을 다 해결할 수 있어요.'),
        couple: x('캐널시티 실내 광장에서 커피 한 잔 쉬어가기 좋아요.'),
        family: x('유모차·아이는 지하상가 → 몰 동선이 가장 안전해요.'),
        friends: x('몰 안 영화관·게임센터를 끼워 넣어도 좋아요.')
      }
    },
    {
      id: 'first', chip: x('첫 방문 필수'), emoji: '⭐', title: x('첫 방문 필수 — 하카타·텐진·오호리·모모치·나카스'),
      duration: x('하루 종일 (약 8시간)'), transport: x('지하철 1일권 + 도보'),
      summary: x('후쿠오카가 처음이라면 이 순서대로. 하카타역에서 시작해 바다를 보고 나카스 야타이로 마무리해요.'),
      stops: [
        { spot: 'hakata-station', time: '09:30', note: x('하카타역 출발 · 지하철 1일권 구입.'), move: x('지하철 1정거장 + 도보 5분') },
        { spot: 'canal-city', time: '10:00', note: x('운하 산책로와 라멘 스타디움.'), move: x('지하철 1정거장 (나카스카와바타)+도보 5분') },
        { spot: 'tenjin-underground', time: '12:00', note: x('지하상가에서 점심과 쇼핑.'), move: x('지하철 2정거장 (오호리코엔)+도보 8분') },
        { spot: 'ohori-park', time: '14:30', note: x('호수 산책과 카페.'), move: x('지하철+버스 약 25분') },
        { spot: 'momochi', time: '16:00', note: x('모모치해변 · 후쿠오카 타워.'), move: x('버스+지하철 약 35분') },
        { spot: 'nakasu-yatai', time: '19:00', note: x('강변 야타이에서 저녁.'), move: '' }
      ],
      who: {
        solo: x('지하철 1일권으로 이동을 아끼고 점심은 텐진에서 짧게.'),
        couple: x('모모치 해변과 후쿠오카 타워를 노을 시간에 맞추세요.'),
        family: x('오호리 공원 산책을 조금 길게 잡으면 아이가 쉴 수 있어요.'),
        friends: x('마지막 나카스 야타이에서 한 잔 — 첫날 밤 일정으로 좋아요.')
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
    return route.indexOf(id) !== -1 ? x('★ 동선에 있음') : x('＋ 동선 담기');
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
        '<a class="xp-pop-link" href="' + mapsDir(spot) + x('" target="_blank" rel="noopener">구글맵 길찾기 ↗</a>') +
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
    /* 전체 = 후쿠오카 시내(맛집·쇼핑 11곳). 공항·다자이후·유후인·벳푸는 x('근교·온천')/'근교까지 전체'에서 */
    if (cat === 'all') return SPOTS.filter((s) => s.cat !== 'near');
    return SPOTS.filter((s) => s.cat === cat);
  }

  function fitTo(cat) {
    if (!map) return;
    let list;
    /* 전체 = 후쿠오카 시내. 다자이후·유후인·벳푸·공항은 x('근교·온천')에서 */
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
        '<button type="button" class="xp-spot-add' + (on ? ' is-on' : '') + '" data-add-spot="' + s.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(s.name) + x(' 동선에 담기">') + (on ? '★' : '＋') + '</button>' +
        '</li>';
    }).join('');
  }

  function focusSpot(id) {
    const spot = spotById[id];
    if (!spot) return;
    if (!map) { toast(x('지도가 준비되지 않았어요. 아래 스팟 목록을 이용해 주세요.')); return; }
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
          x('<span class="course-badge">📍 핵심 스팟 ') + c.stops.length + x('곳</span>') +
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
                  '<button type="button" class="course-add' + (on ? ' is-on' : '') + '" data-add-spot="' + s.id + '">' + (on ? x('★ 동선에 있음') : x('＋ 동선 담기')) + '</button>' +
                '</div>' +
                '<p>' + esc(st.note) + '</p>' +
                (st.move ? x('<p class="course-move">→ 다음 이동: ') + esc(st.move) + '</p>' : '') +
              '</div>' +
            '</li>';
          }).join('') +
        '</ol>' +
        '<div class="course-who-tip"><span aria-hidden="true">👥</span><p><b>' + WHO_LABEL[currentWho] + x('라면</b> ') + esc(whoTip) + '</p></div>' +
        '<div class="course-actions">' +
          '<button type="button" class="btn primary" data-add-course="' + c.id + x('">🧳 이 코스 통째로 동선에 담기</button>') +
          x('<a class="btn ghost" href="#myroute">내 동선 보기</a>') +
        '</div>' +
      '</article>';

    const status = $('#course-status');
    if (status) status.textContent = c.chip + x(' 코스가 열렸어요. ') + c.duration + ', ' + c.transport;
  }

  /* ---------- 3) 내 후쿠오카 동선 ---------- */
  function routeText() {
    if (!route.length) return '';
    const lines = [x('🐱 내 후쿠오카 동선 (후쿠냥)')];
    route.forEach((id, i) => {
      const s = spotById[id];
      if (s) lines.push((i + 1) + '. ' + s.name + ' — ' + s.desc);
    });
    lines.push('');
    lines.push(x('총 ') + route.length + x('곳 · 후쿠냥 후쿠오카 가이드'));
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
        b.textContent = on ? x('★ 동선에 있음') : x('＋ 동선 담기');
      } else if (b.classList.contains('xp-pop-add')) {
        b.textContent = on ? x('★ 동선에 있음') : x('＋ 동선 담기');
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
            '<a class="trip-map" href="' + mapsDir(s) + x('" target="_blank" rel="noopener">구글맵 길찾기 ↗</a>') +
          '</div>' +
          '<div class="trip-ops">' +
            '<button type="button" data-trip-up="' + s.id + '" aria-label="' + esc(s.name) + x(' 위로"') + (i === 0 ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" data-trip-down="' + s.id + '" aria-label="' + esc(s.name) + x(' 아래로"') + (i === route.length - 1 ? ' disabled' : '') + '>▼</button>' +
            '<button type="button" data-trip-del="' + s.id + '" aria-label="' + esc(s.name) + x(' 빼기">✕</button>') +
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
    if (added > 0) toast(label || ('🧳 ' + added + x('곳을 내 동선에 담았어요')));
    else toast(x('이미 모두 내 동선에 담겨 있어요'));
    return added;
  }

  function toggleSpot(id) {
    const s = spotById[id];
    if (!s) return;
    const i = route.indexOf(id);
    if (i === -1) {
      route.push(id);
      toast('🧳 ' + s.name + x(' — 내 동선에 담았어요'));
    } else {
      route.splice(i, 1);
      toast(x('동선에서 뺐어요: ') + s.name);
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
      toast(x('📋 복사했어요 — 카카오톡·메모장에 붙여넣어 보세요'));
      say(x('복사했어요. 카카오톡 대화창이나 메모장을 길게 눌러 붙여넣기 하면 됩니다.'));
    } else {
      const ta = $('#trip-text');
      if (ta) { ta.focus(); ta.select(); }
      say(x('자동 복사가 안 됐어요. 오른쪽 텍스트를 길게 눌러 직접 복사해 주세요.'));
    }
  }

  async function doShare() {
    const text = routeText();
    if (!text) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: x('내 후쿠오카 동선 (후쿠냥)'), text: text });
        say(x('공유 창을 열었어요. 카카오톡을 고르면 바로 보낼 수 있어요.'));
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const ok = await copyText(text);
    if (ok) {
      toast(x('📤 공유 기능이 없는 브라우저라 복사했어요'));
      say(x('공유 기능이 없는 브라우저예요. 동선을 복사했으니 카카오톡에 붙여넣어 보내세요.'));
    } else {
      say(x('공유·복사가 안 됐어요. 텍스트를 직접 선택해 복사해 주세요.'));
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
    if (popularBtn) popularBtn.addEventListener('click', () => addSpots(POPULAR, x('⭐ 인기 5곳을 내 동선에 담았어요')));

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
      toast(x('내 동선을 비웠어요'));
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
        if (c) addSpots(c.stops.map((st) => st.spot), '🧳 ' + c.chip + x(' 코스를 동선에 담았어요'));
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
