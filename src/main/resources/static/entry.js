// --------------------------------------------------
// APP STATE & CONSTANTS
// --------------------------------------------------
const STATE = {
    status: 'idle',      // 'idle', 'waiting', 'success', 'error'
    user: null,          // Loaded from sessionStorage
    token: null,
    
    // Waiting metrics
    initialPosition: 150,
    currentPosition: 150,
    averageWaitTimePerPerson: 1.5, // seconds
    estimatedTime: 0, // seconds
    
    // Timers
    pollingTimer: null,
};

// SVG Circular Progress Ring Setup (반지름 70 하드코딩)
const radius = 70;
const circumference = radius * 2 * Math.PI;

// Global DOM references
let circle = null;
const views = {};

// --------------------------------------------------
// VIEW NAVIGATION
// --------------------------------------------------
function showView(viewName) {
    Object.keys(views).forEach(key => {
        if (views[key]) {
            if (key === viewName) {
                views[key].style.display = 'flex';
            } else {
                views[key].style.display = 'none';
            }
        }
    });
}

// --------------------------------------------------
// UTILITY FUNCTIONS
// --------------------------------------------------
function formatTime(seconds) {
    if (seconds <= 0) return "0초";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
        return `${mins}분 ${secs}초`;
    }
    return `${secs}초`;
}

// Progress Ring Renderer
function updateProgressRing(percent) {
    if (!circle) return;
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
    
    const percentEl = document.getElementById('waiting-percent');
    if (percentEl) percentEl.innerText = `${Math.round(percent)}%`;
    
    const barEl = document.getElementById('horizontal-progress-bar');
    if (barEl) barEl.style.width = `${percent}%`;
}

// Tip text cycler
const TIPS = [
    "접속자가 몰려 대기 중입니다. 창을 그대로 유지해주세요.",
    "대기 번호는 서버 데이터베이스(Redis Sorted Set)에서 실시간으로 산정됩니다.",
    "새로고침을 하셔도 순서가 빨라지지 않으며 오히려 맨 뒤로 이동될 수 있습니다.",
    "서버 처리가 원활해지면 대기 속도가 빨라질 수 있습니다."
];
let tipIndex = 0;
setInterval(() => {
    if (STATE.status === 'waiting') {
        tipIndex = (tipIndex + 1) % TIPS.length;
        const tipEl = document.getElementById('loading-tip-text');
        if (tipEl) tipEl.innerText = TIPS[tipIndex];
    }
}, 5000);

function handleSuccess() {
    clearInterval(STATE.pollingTimer);
    STATE.status = 'success';
    
    sessionStorage.setItem("queue_passed", "true");
    
    setTimeout(() => {
        window.location.href = "booking"; // controller endpoint
    }, 1000);
}

// --------------------------------------------------
// STATS POLL LOGIC
// --------------------------------------------------
async function updateEntryGateStats() {
    const apiHost = "/api/v1";
    try {
        const response = await fetch(`${apiHost}/queue/stats`);
        if (response.ok) {
            const data = await response.json();
            const countEl = document.getElementById('entry-waiting-count');
            if (countEl) countEl.innerText = `${data.waitingCount}명`;
            const timeEl = document.getElementById('entry-estimated-time');
            if (timeEl) timeEl.innerText = `약 ${formatTime(data.estimatedWaitTime)}`;
        }
    } catch (e) {
        console.error("실시간 대기 통계 조회 실패:", e);
    }
}

// --------------------------------------------------
// REAL API POLL LOGIC (Spring Boot Backend Hook)
// --------------------------------------------------
async function pollBackendQueueStatus() {
    if (STATE.status !== 'waiting') return;
    
    const apiHost = "/api/v1";
    const emailParam = STATE.user ? STATE.user.email : 'guest@email.com';
    const requestUrl = `${apiHost}/queue/status?token=${encodeURIComponent(STATE.token)}&email=${encodeURIComponent(emailParam)}`;
    
    try {
        const response = await fetch(requestUrl);
        if (!response.ok) {
            throw new Error("HTTP Error Status: " + response.status);
        }
        
        const data = await response.json();

        const badge = document.getElementById('connection-status');
        if (badge) {
            badge.className = "status-badge live";
            const textEl = document.getElementById('status-text');
            if (textEl) textEl.innerText = "실시간 서버 연결 중";
        }

        if (data.allowed === true || data.position < 0) {
            handleSuccess();
        } else {
            STATE.currentPosition = data.position;
            STATE.estimatedTime = data.estimatedWaitTime || Math.round(data.position * STATE.averageWaitTimePerPerson);
            
            const processed = STATE.initialPosition - STATE.currentPosition;
            const percent = Math.min(100, Math.max(0, (processed / STATE.initialPosition) * 100));

            const posEl = document.getElementById('waiting-position');
            if (posEl) posEl.innerText = `${STATE.currentPosition} 명`;
            
            const timerEl = document.getElementById('waiting-timer');
            if (timerEl) timerEl.innerText = `약 ${formatTime(STATE.estimatedTime)}`;
            
            updateProgressRing(percent);
        }

    } catch (error) {
        const badge = document.getElementById('connection-status');
        if (badge) {
            badge.className = "status-badge error-state";
            const textEl = document.getElementById('status-text');
            if (textEl) textEl.innerText = "연결 재시도 중...";
        }
    }
}

// --------------------------------------------------
// ACTIONS
// --------------------------------------------------
async function joinQueue() {
    STATE.status = 'waiting';
    
    STATE.initialPosition = 150;
    STATE.currentPosition = STATE.initialPosition;
    STATE.estimatedTime = Math.round(STATE.currentPosition * STATE.averageWaitTimePerPerson);

    showView('waiting');
    updateProgressRing(0);
    
    const posEl = document.getElementById('waiting-position');
    if (posEl) posEl.innerText = `${STATE.currentPosition} 명`;
    
    const timerEl = document.getElementById('waiting-timer');
    if (timerEl) timerEl.innerText = `약 ${formatTime(STATE.estimatedTime)}`;

    const apiHost = "/api/v1";
    const emailParam = STATE.user ? STATE.user.email : 'guest@email.com';
    
    try {
        const response = await fetch(`${apiHost}/queue/join`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailParam })
        });
        
        if (!response.ok) {
            throw new Error(`서버 에러: ${response.status}`);
        }
        
        const data = await response.json();
        STATE.token = data.token;
        STATE.initialPosition = data.position;
        STATE.currentPosition = data.position;
        STATE.estimatedTime = data.estimatedWaitTime;
        
        if (posEl) posEl.innerText = `${STATE.currentPosition} 명`;
        if (timerEl) timerEl.innerText = `약 ${formatTime(STATE.estimatedTime)}`;
        
        if (data.allowed === true || data.position < 0) {
            handleSuccess();
        } else {
            STATE.pollingTimer = setInterval(pollBackendQueueStatus, 3000);
        }
        
    } catch (error) {
        const badge = document.getElementById('connection-status');
        if (badge) {
            badge.className = "status-badge error-state";
            const textEl = document.getElementById('status-text');
            if (textEl) textEl.innerText = "API 연결 에러";
        }
    }
}

function resetQueue() {
    clearInterval(STATE.pollingTimer);
    STATE.status = 'idle';
    STATE.token = null;
    showView('entry');
    updateEntryGateStats();
}

// --------------------------------------------------
// INITIALIZATION
// --------------------------------------------------
function init() {
    // DOM elements bind
    circle = document.getElementById('progress-ring-circle');
    
    views.entry = document.getElementById('view-entry');
    views.waiting = document.getElementById('view-waiting');
    
    // Init SVG progress ring properties
    if (circle) {
        circle.style.strokeDasharray = `${circumference} ${circumference}`;
        circle.style.strokeDashoffset = `${circumference}`;
    }
    
    // Header UI setup
    const cachedUser = sessionStorage.getItem("user");
    if (cachedUser) {
        STATE.user = JSON.parse(cachedUser);
        const nameSpan = document.getElementById('user-display-name');
        if (nameSpan) nameSpan.innerText = `${STATE.user.name} 님`;
        const profile = document.getElementById('user-profile');
        if (profile) profile.style.display = 'flex';
    }

    // Register Events safely (로그아웃 시 login 경로로 튕겨내도록 원복 및 처리)
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
            const emailParam = STATE.user ? STATE.user.email : null;
            if (emailParam) {
                try {
                    await fetch("/api/v1/queue/clear", {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: emailParam })
                    });
                } catch (e) {
                    console.error("Redis 대기열 삭제 에러:", e);
                }
            }
            sessionStorage.removeItem("user");
            sessionStorage.removeItem("queue_passed");
            window.location.href = "login";
        });
    }

    const btnJoin = document.getElementById('btn-join-queue');
    if (btnJoin) {
        btnJoin.addEventListener('click', () => {
            joinQueue();
        });
    }

    // Fetch initial stats
    updateEntryGateStats();

    // --------------------------------------------------
    // AUTOMATIC QUEUE ENTRY ON LANDING (UX 개선)
    // --------------------------------------------------
    joinQueue();
}

// DOMContentLoaded Race Condition 방지
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
