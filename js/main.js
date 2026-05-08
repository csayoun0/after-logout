// 최신 글 목록 – 새 글을 쓸 때 이 배열 맨 앞에 추가하세요.
// 가장 최신 글이 배열 앞에 있어야 하며, 홈에는 처음 3개만 표시됩니다.
const POSTS = [
    {
        section: 'NEWS',
        title: '2026년 상반기 주목할 고배당 ETF 5선',
        preview: '시장 변동성이 높아지는 가운데 방어적 포트폴리오를 위한 배당 ETF를 살펴봤습니다. PLUS 고배당주, HANARO 원자력Select 등 다양한 선택지의 특성과 리스크를 정리했습니다.',
        url: 'news.html'
    },
    {
        section: 'INVESTMENT',
        title: '삼성전자 지금 살 때인가, 기다릴 때인가',
        preview: '반도체 업황 회복 신호와 HBM 수주 소식이 긍정적이지만, 단기 고점 가능성도 배제하기 어렵습니다. 매수 전 체크해야 할 포인트 3가지를 정리했습니다.',
        url: 'investment.html'
    },
    {
        section: 'IT & AI',
        title: 'Claude Code로 나만의 홈페이지 만들기 — 바이브 코딩 후기',
        preview: '코드를 직접 짜지 않아도 원하는 레이아웃과 기능을 구현할 수 있다는 게 인상적이었습니다. 전체 과정에서 배운 점과 실수했던 부분을 솔직하게 정리해봤습니다.',
        url: 'it-ai.html'
    }
];

function renderRecentPosts() {
    const container = document.getElementById('recentPosts');
    if (!container) return;

    container.innerHTML = POSTS.slice(0, 3).map(post => `
        <div class="post-item">
            <a href="${post.url}" class="post-title">${post.title}</a>
            <p class="post-preview">${post.preview}</p>
        </div>
    `).join('');
}

function initProfileImage() {
    const img = document.getElementById('profileImg');
    const fallback = document.getElementById('pFallback');
    if (!img || !fallback) return;

    const showFallback = () => {
        img.style.display = 'none';
        fallback.style.display = 'flex';
    };

    img.addEventListener('error', showFallback);
    if (img.complete && img.naturalWidth === 0) showFallback();
}

document.addEventListener('DOMContentLoaded', () => {
    renderRecentPosts();
    initProfileImage();
});
