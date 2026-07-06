// --------------------------------------------------
// APP STATE & CONSTANTS
// --------------------------------------------------
const STATE = {
    user: null,
};

// --------------------------------------------------
// AUTHENTICATION LOGIC (Login / Signup - Spring Security)
// --------------------------------------------------
async function handleLogin(username, password) {
    const apiHost = "/api/v1";
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);
    
    try {
        const response = await fetch(`${apiHost}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`로그인 실패 (HTTP ${response.status})`);
        }
        
        const data = await response.json();
        // UI 표시용 유저 객체 생성
        STATE.user = { name: data.name || username.split('@')[0].toUpperCase(), username: data.username, email: data.username };
        
        // Save login info to SessionStorage (UI 표시용)
        sessionStorage.setItem("user", JSON.stringify(STATE.user));
        
        // Redirect to entry page controller endpoint
        window.location.href = "entry";
    } catch (error) {
        alert(`로그인에 실패했습니다. 아이디 또는 비밀번호를 확인해주세요.`);
    }
}

async function handleSignup(name, email, password) {
    const apiHost = "/api/v1";
    
    try {
        const response = await fetch(`${apiHost}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, userId: email, password })
        });
        
        if (!response.ok) {
            throw new Error(`회원가입 실패 (HTTP ${response.status})`);
        }
        
        await handleLogin(email, password);
    } catch (error) {
        alert(`회원가입에 실패했습니다: ${error.message}`);
    }
}

// --------------------------------------------------
// INITIALIZATION
// --------------------------------------------------
function init() {
    // Redirect to entry if already logged in
    const cachedUser = sessionStorage.getItem("user");
    if (cachedUser) {
        window.location.href = "entry";
        return;
    }

    // Register Event Listeners
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const formLogin = document.getElementById('login-form');
    const formSignup = document.getElementById('signup-form');

    if (tabLogin && tabSignup && formLogin && formSignup) {
        tabLogin.addEventListener('click', () => {
            tabLogin.classList.add('active');
            tabSignup.classList.remove('active');
            formLogin.classList.add('active');
            formSignup.classList.remove('active');
        });

        tabSignup.addEventListener('click', () => {
            tabSignup.classList.add('active');
            tabLogin.classList.remove('active');
            formSignup.classList.add('active');
            formLogin.classList.remove('active');
        });
    }

    if (formLogin) {
        formLogin.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            if (email && password) {
                handleLogin(email, password);
            }
        });
    }

    if (formSignup) {
        formSignup.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value.trim();
            const userId = document.getElementById('signup-email').value.trim();
            const password = document.getElementById('signup-password').value;
            const confirm = document.getElementById('signup-confirm').value;
            
            if (password !== confirm) {
                alert("비밀번호가 일치하지 않습니다. 다시 확인해 주세요.");
                return;
            }
            
            if (name && userId && password) {
                handleSignup(name, userId, password);
            }
        });
    }
}

// DOMContentLoaded Race Condition 방지
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
