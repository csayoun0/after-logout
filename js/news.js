const DEFAULT_STOCKS = [
    { code: '161510', name: 'PLUS 고배당주',       exchange: 'KOSPI', price: 27705,  change: -5,    changePct: -0.02, seed: 161510 },
    { code: '434730', name: 'HANARO 원자력Select', exchange: 'KOSPI', price: 95620,  change: 1885,  changePct:  2.01, seed: 434730 },
    { code: '005930', name: '삼성전자',             exchange: 'KOSPI', price: 271500, change: 5000,  changePct:  1.88, seed: 5930   }
];

// 탭 순서는 PDF와 동일: 일봉 | 주봉 | 월봉 | 1일 | 3개월 | 1년 | 3년 | 10년
const PERIODS = [
    { key: 'daily',   label: '일봉',   points: 100, type: 'daily',    vol: 0.015 },
    { key: 'weekly',  label: '주봉',   points:  52, type: 'weekly',   vol: 0.020 },
    { key: 'monthly', label: '월봉',   points:  24, type: 'monthly',  vol: 0.025 },
    { key: '1d',      label: '1일',    points:  78, type: 'intraday', vol: 0.003 },
    { key: '3m',      label: '3개월',  points:  65, type: 'daily',    vol: 0.015 },
    { key: '1y',      label: '1년',    points: 252, type: 'daily',    vol: 0.020 },
    { key: '3y',      label: '3년',    points: 156, type: 'weekly',   vol: 0.025 },
    { key: '10y',     label: '10년',   points: 520, type: 'weekly',   vol: 0.030 }
];

let watchlist = [];
const charts = {};
const activePeriods = {};

// ── 데이터 유지 ──
function loadWatchlist() {
    try {
        const stored = localStorage.getItem('chang-watchlist');
        if (stored) return JSON.parse(stored);
    } catch (_) {}
    return DEFAULT_STOCKS.map(s => ({ ...s }));
}

function saveWatchlist() {
    localStorage.setItem('chang-watchlist', JSON.stringify(watchlist));
}

// ── 차트 데이터 생성 (seeded random → 새로고침해도 동일한 모양) ──
function seededRand(seed) {
    let s = Math.abs(seed * 9301 + 49297) % 233280;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function genPrices(basePrice, n, vol, seed) {
    const r = seededRand(seed);
    const prices = [];
    let p = basePrice * (0.78 + r() * 0.12);
    for (let i = 0; i < n; i++) {
        const drift = (basePrice - p) * (0.01 + (i / n) * 0.025);
        p = p + drift + p * vol * (r() - 0.47);
        p = Math.max(p, basePrice * 0.35);
        prices.push(Math.round(p));
    }
    prices.push(basePrice);
    return prices;
}

function genLabels(n, type) {
    const now = new Date();
    const step = Math.ceil(n / 6);
    return Array.from({ length: n + 1 }, (_, i) => {
        const d = new Date(now);
        const ri = n - i;
        if (type === 'intraday') {
            const mins = ri * 5;
            const h = 9 + Math.floor(mins / 60), m = mins % 60;
            return ri % 13 === 0 ? `${h}:${String(m).padStart(2, '0')}` : '';
        }
        if (type === 'daily')   { d.setDate(d.getDate() - ri);       return ri % step === 0 ? `${d.getMonth()+1}/${d.getDate()}` : ''; }
        if (type === 'weekly')  { d.setDate(d.getDate() - ri * 7);   return ri % step === 0 ? `${String(d.getFullYear()).slice(2)}/${d.getMonth()+1}` : ''; }
        if (type === 'monthly') { d.setMonth(d.getMonth() - ri);     return `${String(d.getFullYear()).slice(2)}/${d.getMonth()+1}`; }
        return '';
    });
}

// ── 차트 렌더 ──
function renderChart(stock, periodKey) {
    const p = PERIODS.find(x => x.key === periodKey) || PERIODS[4];
    const canvas = document.getElementById(`chart-${stock.code}`);
    if (!canvas) return;

    if (charts[stock.code]) { charts[stock.code].destroy(); }

    const prices = genPrices(stock.price, p.points, p.vol, stock.seed + p.points);
    const labels = genLabels(p.points, p.type);
    const up = stock.change >= 0;

    charts[stock.code] = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                data: prices,
                fill: true,
                backgroundColor: up ? 'rgba(38,166,154,0.12)' : 'rgba(239,83,80,0.12)',
                borderColor:     up ? '#26a69a' : '#ef5350',
                borderWidth: 1.5,
                pointRadius: 0,
                tension: 0.35
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    callbacks: { label: ctx => `${ctx.parsed.y.toLocaleString()}원` }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: { font: { size: 10 }, color: '#aaa', maxRotation: 0 }
                },
                y: {
                    position: 'right',
                    grid: { color: 'rgba(0,0,0,0.04)' },
                    border: { display: false },
                    ticks: {
                        font: { size: 10 },
                        color: '#aaa',
                        callback: v => v >= 10000 ? (v / 10000).toFixed(1) + '만' : v.toLocaleString()
                    }
                }
            }
        }
    });
}

// ── 카드 HTML ──
function createStockCard(stock) {
    const period = activePeriods[stock.code] || '3m';
    const up = stock.change >= 0;
    const sign = up ? '+' : '';
    const arrow = up ? '▲' : '▼';
    const cls = up ? 'up' : 'down';

    const tabs = PERIODS.map(p =>
        `<button class="period-btn${p.key === period ? ' active' : ''}"
                 data-code="${stock.code}" data-period="${p.key}">${p.label}</button>`
    ).join('');

    const card = document.createElement('div');
    card.className = 'stock-card';
    card.id = `stock-${stock.code}`;
    card.innerHTML = `
        <div class="stock-header">
            <div class="stock-info">
                <div class="stock-name">${stock.name}</div>
                <div class="stock-meta">${stock.code} · ${stock.exchange}</div>
            </div>
            <button class="remove-btn" data-code="${stock.code}" title="삭제">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div class="stock-price-row">
            <span class="stock-price">${stock.price.toLocaleString()}원</span>
            <span class="change ${cls}">${arrow} ${sign}${stock.change.toLocaleString()} (${sign}${stock.changePct.toFixed(2)}%)</span>
        </div>
        <div class="period-tabs">${tabs}</div>
        <div class="chart-wrap">
            <canvas id="chart-${stock.code}"></canvas>
        </div>
    `;
    return card;
}

// ── 목록 렌더 ──
function renderList() {
    const container = document.getElementById('stockList');
    container.innerHTML = '';

    if (watchlist.length === 0) {
        container.innerHTML = '<p class="empty-msg">등록된 관심종목이 없습니다.<br>종목코드를 입력하여 추가해보세요.</p>';
        return;
    }

    watchlist.forEach(stock => container.appendChild(createStockCard(stock)));

    container.querySelectorAll('.period-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const { code, period } = this.dataset;
            activePeriods[code] = period;
            container.querySelectorAll(`.period-btn[data-code="${code}"]`)
                     .forEach(b => b.classList.toggle('active', b.dataset.period === period));
            renderChart(watchlist.find(s => s.code === code), period);
        });
    });

    container.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            const code = this.dataset.code;
            const stock = watchlist.find(s => s.code === code);
            if (!stock) return;
            if (!confirm(`'${stock.name}'을(를) 관심종목에서 삭제할까요?`)) return;
            if (charts[code]) { charts[code].destroy(); delete charts[code]; }
            watchlist = watchlist.filter(s => s.code !== code);
            saveWatchlist();
            renderList();
        });
    });

    // 카드가 DOM에 붙은 뒤 차트 그리기
    setTimeout(() => watchlist.forEach(s => renderChart(s, activePeriods[s.code] || '3m')), 50);
}

// ── 종목 추가 ──
function addStock() {
    const input = document.getElementById('stockInput');
    const code = input.value.trim().replace(/\D/g, '').padStart(6, '0');

    if (code === '000000') { alert('유효한 종목코드를 입력해주세요.'); return; }
    if (watchlist.find(s => s.code === code)) { alert('이미 등록된 종목입니다.'); return; }

    // 실제 서비스에서는 증권 API로 종목명·가격 조회; 여기서는 샘플 데이터 사용
    const seedVal = parseInt(code, 10) || code.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const price = 10000 + Math.floor((seedVal % 500) * 1000);
    const change = Math.round((Math.random() * 2 - 1) * price * 0.03);
    const changePct = parseFloat(((change / price) * 100).toFixed(2));

    watchlist.push({ code, name: `종목 ${code}`, exchange: 'KOSPI', price, change, changePct, seed: seedVal });
    saveWatchlist();
    input.value = '';
    renderList();
}

// ── 초기화 ──
document.addEventListener('DOMContentLoaded', () => {
    watchlist = loadWatchlist();
    renderList();

    document.getElementById('addStockBtn').addEventListener('click', addStock);
    document.getElementById('stockInput').addEventListener('keydown', e => { if (e.key === 'Enter') addStock(); });

    // 프로필 이미지 폴백
    const img = document.getElementById('profileImg');
    const fallback = document.getElementById('pFallback');
    if (img && fallback) {
        const show = () => { img.style.display = 'none'; fallback.style.display = 'flex'; };
        img.addEventListener('error', show);
        if (img.complete && img.naturalWidth === 0) show();
    }
});
