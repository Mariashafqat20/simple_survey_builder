// Enhanced Survey Builder Pro Application
const App = (() => {
    const LS_KEY = 'sb_pro_enhanced_v3';
    let state = { 
        userId: null, 
        view: 'auth',
        theme: 'light',
        notifications: []
    };
    
    let db = { 
        users: [], 
        surveys: [], 
        questions: [], 
        responses: [],
        settings: {
            allowRegistration: true,
            maxSurveysPerUser: 10,
            requireEmailVerification: false
        }
    };

    // Utility Functions
    const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
    const nowISO = () => new Date().toISOString();
    const fmtDate = (iso) => new Date(iso).toLocaleString();
    const fmtDateShort = (iso) => new Date(iso).toLocaleDateString();
    
    const save = () => {
        localStorage.setItem(LS_KEY, JSON.stringify(db));
        localStorage.setItem(LS_KEY + '_state', JSON.stringify(state));
    };
    
    const load = () => {
        const raw = localStorage.getItem(LS_KEY);
        const rawState = localStorage.getItem(LS_KEY + '_state');
        
        if (raw) { 
            try { 
                db = JSON.parse(raw); 
                // Ensure new properties exist
                if (!db.settings) {
                    db.settings = {
                        allowRegistration: true,
                        maxSurveysPerUser: 10,
                        requireEmailVerification: false
                    };
                }
            } catch { 
                seed(); 
            } 
        } else { 
            seed(); 
        }
        
        if (rawState) {
            try {
                const savedState = JSON.parse(rawState);
                state = { ...state, ...savedState };
            } catch {}
        }
    };
    
    const escapeHtml = (s) => (s||'').replace(/[&<>"']/g, m => 
        ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    
    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };
    
    const debounce = (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    };

    // Enhanced Notification System
    const showNotification = (message, type = 'info', duration = 3000) => {
        const notification = {
            id: uid(),
            message,
            type,
            timestamp: Date.now()
        };
        
        state.notifications.push(notification);
        renderNotifications();
        
        setTimeout(() => {
            state.notifications = state.notifications.filter(n => n.id !== notification.id);
            renderNotifications();
        }, duration);
    };
    
    const renderNotifications = () => {
        let container = document.getElementById('notifications-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notifications-container';
            container.className = 'fixed top-4 right-4 z-50 space-y-2';
            document.body.appendChild(container);
        }
        
        container.innerHTML = state.notifications.map(notif => `
            <div class="notification ${notif.type} show animate-bounceIn rounded-lg p-4 min-w-80 shadow-xl border-l-4 ${
                notif.type === 'success' ? 'bg-green-500 border-green-600' :
                notif.type === 'error' ? 'bg-red-500 border-red-600' :
                notif.type === 'warning' ? 'bg-yellow-500 border-yellow-600' :
                'bg-blue-500 border-blue-600'
            } text-white">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            ${notif.type === 'success' ? '<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>' :
                            notif.type === 'error' ? '<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>' :
                            notif.type === 'warning' ? '<path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>' :
                            '<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>'}
                        </svg>
                        <span class="font-medium">${escapeHtml(notif.message)}</span>
                    </div>
                    <button onclick="App.removeNotification('${notif.id}')" class="text-white hover:text-gray-200 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </div>
        `).join('');
    };
    
    const removeNotification = (id) => {
        state.notifications = state.notifications.filter(n => n.id !== id);
        renderNotifications();
    };

    // Enhanced Toast System
    const toast = (msg, type = 'info') => {
        showNotification(msg, type);
    };

    // Data Management
    const seed = () => {
        db = { 
            users: [], 
            surveys: [], 
            questions: [], 
            responses: [],
            settings: {
                allowRegistration: true,
                maxSurveysPerUser: 10,
                requireEmailVerification: false
            }
        };
        
        // Create demo users
        const admin = { 
            id: uid(), 
            name: 'Admin User', 
            email: 'admin@demo.test', 
            pass: btoa('admin123'), 
            role: 'admin', 
            createdAt: nowISO(),
            lastLogin: nowISO()
        };
        const user1 = { 
            id: uid(), 
            name: 'Alice Johnson', 
            email: 'alice@demo.test', 
            pass: btoa('user1234'), 
            role: 'user', 
            createdAt: nowISO(),
            lastLogin: nowISO()
        };
        const user2 = { 
            id: uid(), 
            name: 'Bob Smith', 
            email: 'bob@demo.test', 
            pass: btoa('user1234'), 
            role: 'user', 
            createdAt: nowISO(),
            lastLogin: nowISO()
        };
        db.users.push(admin, user1, user2);
        
        // Create demo surveys
        const s1 = { 
            id: uid(), 
            title: 'Customer Satisfaction Survey', 
            description: 'Help us improve our services by sharing your feedback', 
            status: 'active', 
            createdBy: admin.id, 
            createdAt: nowISO(),
            updatedAt: nowISO(),
            settings: {
                allowMultipleSubmissions: false,
                requireLogin: true,
                showProgress: true
            }
        };
        const s2 = { 
            id: uid(), 
            title: 'Employee Engagement Survey', 
            description: 'Share your workplace experience and suggestions', 
            status: 'active', 
            createdBy: admin.id, 
            createdAt: nowISO(),
            updatedAt: nowISO(),
            settings: {
                allowMultipleSubmissions: true,
                requireLogin: true,
                showProgress: true
            }
        };
        const s3 = { 
            id: uid(), 
            title: 'Product Feedback Survey', 
            description: 'Tell us about your experience with our products', 
            status: 'draft', 
            createdBy: admin.id, 
            createdAt: nowISO(),
            updatedAt: nowISO(),
            settings: {
                allowMultipleSubmissions: false,
                requireLogin: false,
                showProgress: true
            }
        };
        db.surveys.push(s1, s2, s3);
        
        // Create demo questions
        db.questions.push(
            { id: uid(), surveyId: s1.id, text: 'How satisfied are you with our overall service?', type: 'rating', required: true, order: 1, settings: { min: 1, max: 5 } },
            { id: uid(), surveyId: s1.id, text: 'What do you like most about our service?', type: 'text', required: false, order: 2, settings: { maxLength: 500 } },
            { id: uid(), surveyId: s1.id, text: 'Which features do you use regularly?', type: 'multi', options: ['Customer Support', 'Documentation', 'Mobile App', 'Dashboard', 'API'], required: false, order: 3 },
            { id: uid(), surveyId: s1.id, text: 'Would you recommend us to others?', type: 'single', options: ['Definitely Yes', 'Probably Yes', 'Not Sure', 'Probably No', 'Definitely No'], required: true, order: 4 },
            { id: uid(), surveyId: s1.id, text: 'How likely are you to use our service again?', type: 'scale', options: ['1 - Very Unlikely', '2', '3', '4', '5 - Very Likely'], required: true, order: 5 },
            
            { id: uid(), surveyId: s2.id, text: 'How do you rate your work environment?', type: 'rating', required: true, order: 1 },
            { id: uid(), surveyId: s2.id, text: 'What improvements would you suggest for our workplace?', type: 'text', required: false, order: 2 },
            { id: uid(), surveyId: s2.id, text: 'Which benefits matter most to you?', type: 'multi', options: ['Health Insurance', 'Flexible Hours', 'Remote Work', 'Professional Development', 'Retirement Plans'], required: false, order: 3 },
            { id: uid(), surveyId: s2.id, text: 'How satisfied are you with career growth opportunities?', type: 'single', options: ['Very Satisfied', 'Satisfied', 'Neutral', 'Unsatisfied', 'Very Unsatisfied'], required: true, order: 4 },
            
            { id: uid(), surveyId: s3.id, text: 'How easy was it to use our product?', type: 'rating', required: true, order: 1 },
            { id: uid(), surveyId: s3.id, text: 'What features would you like to see in future updates?', type: 'text', required: false, order: 2 }
        );
        
        // Create demo responses
        const q1 = db.questions[0], q2 = db.questions[1], q3 = db.questions[2], q4 = db.questions[3], q5 = db.questions[4];
        db.responses.push(
            { 
                id: uid(), 
                surveyId: s1.id, 
                userId: user1.id, 
                createdAt: nowISO(), 
                timeSpent: 120,
                answers: [
                    { questionId: q1.id, value: 5 },
                    { questionId: q2.id, value: 'Excellent customer support team and easy-to-use interface!' },
                    { questionId: q3.id, value: ['Customer Support', 'Dashboard', 'Mobile App'] },
                    { questionId: q4.id, value: 'Definitely Yes' },
                    { questionId: q5.id, value: '5 - Very Likely' }
                ]
            },
            { 
                id: uid(), 
                surveyId: s1.id, 
                userId: user2.id, 
                createdAt: nowISO(), 
                timeSpent: 95,
                answers: [
                    { questionId: q1.id, value: 4 },
                    { questionId: q2.id, value: 'The mobile app is very intuitive and reliable.' },
                    { questionId: q3.id, value: ['Mobile App', 'Documentation'] },
                    { questionId: q4.id, value: 'Probably Yes' },
                    { questionId: q5.id, value: '4' }
                ]
            },
            { 
                id: uid(), 
                surveyId: s2.id, 
                userId: user1.id, 
                createdAt: nowISO(), 
                timeSpent: 180,
                answers: [
                    { questionId: db.questions[5].id, value: 4 },
                    { questionId: db.questions[6].id, value: 'More team-building activities and flexible remote work options.' },
                    { questionId: db.questions[7].id, value: ['Health Insurance', 'Remote Work', 'Professional Development'] },
                    { questionId: db.questions[8].id, value: 'Satisfied' }
                ]
            }
        );
        save();
    };

    const currentUser = () => db.users.find(u => u.id === state.userId) || null;

    // View Management
    const setView = (view) => {
        state.view = view;
        ['authSection', 'adminDashboard', 'userDashboard', 'takeSection'].forEach(id => {
            document.getElementById(id).classList.add('hidden');
        });
        
        const user = currentUser();
        if (view === 'auth') {
            document.getElementById('authSection').classList.remove('hidden');
        } else if (user?.role === 'admin') {
            document.getElementById('adminDashboard').classList.remove('hidden');
            renderAdminDashboard();
        } else if (user?.role === 'user') {
            document.getElementById('userDashboard').classList.remove('hidden');
            renderUserDashboard();
        } else if (view === 'take') {
            document.getElementById('takeSection').classList.remove('hidden');
        }
        updateUI();
    };

    const updateUI = () => {
        const user = currentUser();
        const whoami = document.getElementById('whoami');
        const roleInd = document.getElementById('roleIndicator');
        const logoutBtn = document.getElementById('logoutBtn');
        const loginBtn = document.getElementById('loginBtn');
        const mainNav = document.getElementById('mainNav');
        const mobileNav = document.getElementById('mobileNav');

        if (user) {
            whoami.textContent = user.name;
            roleInd.textContent = user.role.toUpperCase();
            roleInd.classList.remove('hidden');
            roleInd.className = 'ml-2 text-xs px-2 py-0.5 rounded-full font-semibold ' + 
                (user.role === 'admin' ? 'bg-violet-100 text-violet-700' : 'bg-green-100 text-green-700');
            logoutBtn.classList.remove('hidden');
            loginBtn.classList.add('hidden');
            
            // Desktop Navigation
            mainNav.innerHTML = user.role === 'admin' 
                ? `<button data-view="dashboard" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Dashboard</button>
                   <button data-view="surveys" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Surveys</button>
                   <button data-view="responses" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Responses</button>
                   <button data-view="users" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Users</button>
                   <button data-view="settings" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Settings</button>`
                : `<button data-view="dashboard" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Dashboard</button>
                   <button data-view="available" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Available Surveys</button>
                   <button data-view="history" class="nav-btn px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">My History</button>`;
            
            // Mobile Navigation
            mobileNav.innerHTML = user.role === 'admin'
                ? `<div class="flex flex-col gap-2">
                     <button data-view="dashboard" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Dashboard</button>
                     <button data-view="surveys" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Surveys</button>
                     <button data-view="responses" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Responses</button>
                     <button data-view="users" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Users</button>
                     <button data-view="settings" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Settings</button>
                   </div>`
                : `<div class="flex flex-col gap-2">
                     <button data-view="dashboard" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Dashboard</button>
                     <button data-view="available" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">Available Surveys</button>
                     <button data-view="history" class="nav-btn w-full text-left px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 transition">My History</button>
                   </div>`;
            
            // Add click handlers for navigation
            const navButtons = [...mainNav.querySelectorAll('.nav-btn'), ...mobileNav.querySelectorAll('.nav-btn')];
            navButtons.forEach(btn => {
                btn.onclick = () => {
                    navButtons.forEach(b => b.classList.remove('bg-slate-900', 'text-white'));
                    btn.classList.add('bg-slate-900', 'text-white');
                    if (user.role === 'admin') renderAdminView(btn.dataset.view);
                    else renderUserView(btn.dataset.view);
                };
            });
            
            // Activate first nav item
            if (navButtons.length > 0) {
                navButtons[0].click();
            }
        } else {
            whoami.textContent = '';
            roleInd.classList.add('hidden');
            logoutBtn.classList.add('hidden');
            loginBtn.classList.remove('hidden');
            mainNav.innerHTML = '';
            mobileNav.innerHTML = '';
        }
    };

    // Admin Views
    const renderAdminDashboard = () => {
        renderAdminView('dashboard');
    };

    const renderAdminView = (view) => {
        const content = document.getElementById('adminContent');
        
        switch(view) {
            case 'dashboard':
                renderAdminDashboardView(content);
                break;
            case 'surveys':
                renderAdminSurveysView(content);
                break;
            case 'responses':
                renderAdminResponsesView(content);
                break;
            case 'users':
                renderAdminUsersView(content);
                break;
            case 'settings':
                renderAdminSettingsView(content);
                break;
            default:
                renderAdminDashboardView(content);
        }
    };

    const renderAdminDashboardView = (content) => {
        const stats = {
            surveys: db.surveys.length,
            activeSurveys: db.surveys.filter(s => s.status === 'active').length,
            questions: db.questions.length,
            responses: db.responses.length,
            users: db.users.filter(u => u.role === 'user').length,
            avgResponseTime: db.responses.length ? 
                Math.round(db.responses.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / db.responses.length) : 0
        };
        
        const recentResponses = db.responses.slice(-5).reverse();
        const popularSurveys = db.surveys.map(s => ({
            ...s,
            responseCount: db.responses.filter(r => r.surveyId === s.id).length
        })).sort((a, b) => b.responseCount - a.responseCount).slice(0, 3);

        content.innerHTML = `
            <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fadeIn">
                <!-- Total Surveys Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg">
                            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                        </div>
                        <span class="text-4xl font-bold text-indigo-600">${stats.surveys}</span>
                    </div>
                    <h3 class="font-semibold text-slate-700">Total Surveys</h3>
                    <p class="text-sm text-slate-500 mt-1">${stats.activeSurveys} active</p>
                </div>

                <!-- Questions Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg">
                            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                        </div>
                        <span class="text-4xl font-bold text-green-600">${stats.questions}</span>
                    </div>
                    <h3 class="font-semibold text-slate-700">Questions</h3>
                    <p class="text-sm text-slate-500 mt-1">Across all surveys</p>
                </div>

                <!-- Responses Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shadow-lg">
                            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                            </svg>
                        </div>
                        <span class="text-4xl font-bold text-violet-600">${stats.responses}</span>
                    </div>
                    <h3 class="font-semibold text-slate-700">Responses</h3>
                    <p class="text-sm text-slate-500 mt-1">Total submissions</p>
                </div>

                <!-- Users Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-12 w-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-lg">
                            <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
                            </svg>
                        </div>
                        <span class="text-4xl font-bold text-amber-600">${stats.users}</span>
                    </div>
                    <h3 class="font-semibold text-slate-700">Active Users</h3>
                    <p class="text-sm text-slate-500 mt-1">Survey participants</p>
                </div>
            </div>

            <div class="grid lg:grid-cols-3 gap-6">
                <!-- Recent Responses -->
                <div class="lg:col-span-2 rounded-2xl border-2 bg-white p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-bold">Recent Responses</h3>
                        <button onclick="App.renderAdminView('responses')" class="text-sm text-indigo-600 hover:text-indigo-700 font-medium">View All →</button>
                    </div>
                    <div id="recentList" class="space-y-3">
                        ${recentResponses.length ? recentResponses.map(r => {
                            const s = db.surveys.find(x => x.id === r.surveyId);
                            const u = db.users.find(x => x.id === r.userId);
                            return `<div class="p-3 rounded-lg border hover:border-indigo-300 transition">
                                <div class="flex items-center justify-between">
                                    <div class="flex-1">
                                        <p class="font-semibold text-sm">${escapeHtml(s?.title || 'Unknown')}</p>
                                        <p class="text-xs text-slate-500 mt-1">${escapeHtml(u?.name || 'Anonymous')} • ${fmtDate(r.createdAt)}</p>
                                        <p class="text-xs text-slate-400 mt-1">Time spent: ${r.timeSpent || 0} seconds</p>
                                    </div>
                                    <button onclick="App.analyzeSurvey('${s?.id}')" class="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-semibold hover:bg-indigo-100 transition">View</button>
                                </div>
                            </div>`;
                        }).join('') : '<p class="text-sm text-slate-500 text-center py-8">No responses yet</p>'}
                    </div>
                </div>

                <!-- Quick Actions & Popular Surveys -->
                <div class="space-y-6">
                    <!-- Quick Actions -->
                    <div class="rounded-2xl border-2 bg-white p-6">
                        <h3 class="text-lg font-bold mb-4">Quick Actions</h3>
                        <div class="space-y-3">
                            <button onclick="App.openSurveyModal()" class="w-full px-4 py-3 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition shadow-md enhanced-button">+ Create Survey</button>
                            <button onclick="App.exportJSON()" class="w-full px-4 py-3 rounded-lg bg-white border-2 font-semibold hover:bg-slate-50 transition enhanced-button">Export Data</button>
                            <button onclick="App.seed();App.setView('dashboard')" class="w-full px-4 py-3 rounded-lg bg-white border-2 font-semibold hover:bg-slate-50 transition enhanced-button">Reset Demo Data</button>
                        </div>
                    </div>

                    <!-- Popular Surveys -->
                    <div class="rounded-2xl border-2 bg-white p-6">
                        <h3 class="text-lg font-bold mb-4">Popular Surveys</h3>
                        <div class="space-y-3">
                            ${popularSurveys.length ? popularSurveys.map(s => `
                                <div class="p-3 rounded-lg border">
                                    <p class="font-semibold text-sm">${escapeHtml(s.title)}</p>
                                    <p class="text-xs text-slate-500 mt-1">${s.responseCount} responses</p>
                                    <div class="w-full bg-slate-200 rounded-full h-2 mt-2">
                                        <div class="bg-green-600 h-2 rounded-full" style="width: ${Math.min((s.responseCount / Math.max(stats.responses, 1)) * 100, 100)}%"></div>
                                    </div>
                                </div>
                            `).join('') : '<p class="text-sm text-slate-500 text-center py-4">No survey data</p>'}
                        </div>
                    </div>
                </div>
            </div>
        `;
    };

    const renderAdminSurveysView = (content) => {
        content.innerHTML = `
            <div class="flex items-center justify-between mb-6">
                <input id="searchSurvey" type="search" placeholder="Search surveys..." class="w-64 px-4 py-2 rounded-lg border-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition enhanced-input" />
                <button onclick="App.openSurveyModal()" class="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition shadow-md enhanced-button">+ New Survey</button>
            </div>
            <div id="surveysList" class="space-y-4"></div>
        `;
        renderSurveysList();
        content.querySelector('#searchSurvey').oninput = debounce(renderSurveysList, 300);
    };

    const renderSurveysList = () => {
        const term = (document.querySelector('#searchSurvey')?.value || '').toLowerCase();
        const list = document.getElementById('surveysList');
        const filtered = db.surveys.filter(s => 
            s.title.toLowerCase().includes(term) || (s.description||'').toLowerCase().includes(term)
        );
        
        if (!filtered.length) {
            list.innerHTML = '<div class="text-center py-12"><p class="text-slate-500">No surveys found. Create your first survey!</p></div>';
            return;
        }
        
        list.innerHTML = filtered.map(s => {
            const qCount = db.questions.filter(q => q.surveyId === s.id).length;
            const rCount = db.responses.filter(r => r.surveyId === s.id).length;
            const completionRate = db.users.filter(u => u.role === 'user').length > 0 
                ? Math.round((rCount / db.users.filter(u => u.role === 'user').length) * 100) 
                : 0;
                
            return `<div class="card-survey rounded-xl border-2 bg-white p-5 animate-fadeIn">
                <div class="flex items-start justify-between gap-4">
                    <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                            <h3 class="text-lg font-bold">${escapeHtml(s.title)}</h3>
                            <span class="badge ${s.status==='active'?'badge-success':'badge-warning'}">${s.status}</span>
                            ${s.settings?.requireLogin === false ? '<span class="badge badge-info">Public</span>' : ''}
                        </div>
                        <p class="text-sm text-slate-600 mb-3">${escapeHtml(s.description || '')}</p>
                        <div class="flex items-center gap-4 text-xs text-slate-500">
                            <span>📝 ${qCount} questions</span>
                            <span>✓ ${rCount} responses</span>
                            <span>📊 ${completionRate}% completion</span>
                            <span>🕒 ${fmtDate(s.createdAt)}</span>
                        </div>
                        ${rCount > 0 ? `
                            <div class="mt-3">
                                <div class="w-full bg-slate-200 rounded-full h-2">
                                    <div class="bg-green-600 h-2 rounded-full" style="width: ${completionRate}%"></div>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                    <div class="flex flex-col gap-2">
                        <button onclick="App.openSurveyModal('${s.id}')" class="px-3 py-1.5 rounded-lg bg-white border-2 font-medium hover:bg-slate-50 transition text-sm whitespace-nowrap enhanced-button">Edit</button>
                        <button onclick="App.openQuestionsModal('${s.id}')" class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition text-sm whitespace-nowrap enhanced-button">Questions</button>
                        <button onclick="App.analyzeSurvey('${s.id}')" class="px-3 py-1.5 rounded-lg bg-violet-600 text-white font-medium hover:bg-violet-700 transition text-sm whitespace-nowrap enhanced-button">Analytics</button>
                        <button onclick="App.previewSurvey('${s.id}')" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition text-sm whitespace-nowrap enhanced-button">Preview</button>
                        <button onclick="App.deleteSurvey('${s.id}')" class="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-700 transition text-sm whitespace-nowrap enhanced-button">Delete</button>
                    </div>
                </div>
            </div>`;
        }).join('');
    };

    const renderAdminResponsesView = (content) => {
        content.innerHTML = `
            <div class="mb-6 flex gap-3 flex-wrap">
                <select id="filterSurvey" class="px-4 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                    <option value="">All Surveys</option>
                    ${db.surveys.map(s => `<option value="${s.id}">${escapeHtml(s.title)}</option>`).join('')}
                </select>
                <select id="filterDate" class="px-4 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                    <option value="">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                </select>
                <button onclick="App.exportCSV()" class="px-5 py-2.5 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition shadow-md enhanced-button">Export CSV</button>
                <button onclick="App.exportPDF()" class="px-5 py-2.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition shadow-md enhanced-button">Export PDF</button>
            </div>
            <div id="responsesList" class="space-y-3"></div>
        `;
        renderResponsesList();
        content.querySelector('#filterSurvey').onchange = renderResponsesList;
        content.querySelector('#filterDate').onchange = renderResponsesList;
    };

    const renderResponsesList = () => {
        const surveyFilter = document.querySelector('#filterSurvey')?.value || '';
        const dateFilter = document.querySelector('#filterDate')?.value || '';
        const list = document.getElementById('responsesList');
        
        let filtered = db.responses.filter(r => {
            if (surveyFilter && r.surveyId !== surveyFilter) return false;
            
            if (dateFilter) {
                const responseDate = new Date(r.createdAt);
                const now = new Date();
                switch(dateFilter) {
                    case 'today':
                        return responseDate.toDateString() === now.toDateString();
                    case 'week':
                        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                        return responseDate >= weekAgo;
                    case 'month':
                        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                        return responseDate >= monthAgo;
                }
            }
            return true;
        }).reverse();
        
        list.innerHTML = filtered.map(r => {
            const s = db.surveys.find(x => x.id === r.surveyId);
            const u = db.users.find(x => x.id === r.userId);
            return `<div class="rounded-xl border-2 bg-white p-4 hover:border-indigo-300 transition">
                <div class="flex items-start justify-between mb-3">
                    <div>
                        <h4 class="font-bold">${escapeHtml(s?.title || 'Unknown Survey')}</h4>
                        <p class="text-sm text-slate-600 mt-1">Submitted by <span class="font-semibold">${escapeHtml(u?.name || 'Anonymous')}</span> on ${fmtDate(r.createdAt)}</p>
                        <p class="text-xs text-slate-500 mt-1">Time spent: ${r.timeSpent || 0} seconds</p>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="App.analyzeSurvey('${s?.id}')" class="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition text-sm enhanced-button">Analytics</button>
                        <button onclick="App.viewResponse('${r.id}')" class="px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition text-sm enhanced-button">Details</button>
                    </div>
                </div>
                <div class="border-t pt-3 space-y-2">
                    ${r.answers.slice(0, 2).map(a => {
                        const q = db.questions.find(x => x.id === a.questionId);
                        let val = a.value;
                        if (Array.isArray(val)) val = val.join(', ');
                        if (val && val.length > 100) val = val.substring(0, 100) + '...';
                        return `<div class="text-sm"><span class="font-medium text-slate-700">${escapeHtml(q?.text || 'Q')}:</span> <span class="text-slate-600">${escapeHtml(String(val || 'N/A'))}</span></div>`;
                    }).join('')}
                    ${r.answers.length > 2 ? `<div class="text-sm text-slate-500">+ ${r.answers.length - 2} more answers</div>` : ''}
                </div>
            </div>`;
        }).join('') || '<p class="text-center py-12 text-slate-500">No responses found</p>';
    };

    const renderAdminUsersView = (content) => {
        content.innerHTML = `
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-xl font-bold">User Management</h3>
                <button onclick="App.openUserModal()" class="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition shadow-md enhanced-button">+ Add User</button>
            </div>
            <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                ${db.users.map(u => {
                    const responseCount = db.responses.filter(r => r.userId === u.id).length;
                    const lastSurvey = db.responses.filter(r => r.userId === u.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
                    return `
                    <div class="rounded-xl border-2 bg-white p-5 hover-lift">
                        <div class="flex items-start justify-between mb-3">
                            <div class="flex items-center gap-3">
                                <div class="h-12 w-12 rounded-full ${u.role==='admin'?'bg-violet-100 text-violet-600':'bg-green-100 text-green-600'} flex items-center justify-center font-bold text-lg">
                                    ${u.name.charAt(0)}
                                </div>
                                <div>
                                    <h4 class="font-bold">${escapeHtml(u.name)}</h4>
                                    <p class="text-xs text-slate-500">${escapeHtml(u.email)}</p>
                                    <p class="text-xs text-slate-400 mt-1">Joined ${fmtDateShort(u.createdAt)}</p>
                                </div>
                            </div>
                        </div>
                        <div class="space-y-2 mb-3">
                            <div class="flex justify-between text-sm">
                                <span class="text-slate-600">Surveys Taken:</span>
                                <span class="font-semibold">${responseCount}</span>
                            </div>
                            ${lastSurvey ? `
                                <div class="flex justify-between text-sm">
                                    <span class="text-slate-600">Last Activity:</span>
                                    <span class="font-semibold">${fmtDateShort(lastSurvey.createdAt)}</span>
                                </div>
                            ` : ''}
                        </div>
                        <div class="flex items-center justify-between mt-3">
                            <span class="badge ${u.role==='admin'?'bg-violet-100 text-violet-700':'bg-green-100 text-green-700'}">${u.role}</span>
                            <div class="flex gap-2">
                                <button onclick="App.openUserModal('${u.id}')" class="px-3 py-1 rounded-lg bg-white border text-xs font-medium hover:bg-slate-50 enhanced-button">Edit</button>
                                <button onclick="App.viewUserActivity('${u.id}')" class="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 enhanced-button">Activity</button>
                                ${u.id !== state.userId ? `<button onclick="App.deleteUser('${u.id}')" class="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 enhanced-button">Delete</button>` : ''}
                            </div>
                        </div>
                    </div>
                `}).join('')}
            </div>
        `;
    };

    const renderAdminSettingsView = (content) => {
        content.innerHTML = `
            <div class="max-w-4xl space-y-6">
                <div class="rounded-2xl border-2 bg-white p-6">
                    <h3 class="text-xl font-bold mb-4">Application Settings</h3>
                    <form id="appSettingsForm" class="space-y-4">
                        <div class="grid md:grid-cols-2 gap-4">
                            <div>
                                <label class="flex items-center gap-2">
                                    <input type="checkbox" id="allowRegistration" ${db.settings.allowRegistration ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                                    <span class="font-medium">Allow User Registration</span>
                                </label>
                                <p class="text-sm text-slate-500 mt-1">Allow new users to register accounts</p>
                            </div>
                            <div>
                                <label class="flex items-center gap-2">
                                    <input type="checkbox" id="requireEmailVerification" ${db.settings.requireEmailVerification ? 'checked' : ''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                                    <span class="font-medium">Require Email Verification</span>
                                </label>
                                <p class="text-sm text-slate-500 mt-1">Send verification emails for new accounts</p>
                            </div>
                        </div>
                        <div>
                            <label for="maxSurveys" class="block text-sm font-medium mb-2">Maximum Surveys Per User</label>
                            <input type="number" id="maxSurveys" value="${db.settings.maxSurveysPerUser}" min="1" max="100" class="w-32 px-3 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                            <p class="text-sm text-slate-500 mt-1">Limit the number of surveys a user can create</p>
                        </div>
                        <div class="flex gap-3">
                            <button type="button" onclick="App.saveAppSettings()" class="px-5 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition enhanced-button">Save Settings</button>
                            <button type="button" onclick="App.resetAppSettings()" class="px-5 py-2.5 rounded-lg bg-white border-2 font-semibold hover:bg-slate-50 transition enhanced-button">Reset to Defaults</button>
                        </div>
                    </form>
                </div>

                <div class="rounded-2xl border-2 bg-white p-6">
                    <h3 class="text-xl font-bold mb-4">Data Management</h3>
                    <div class="grid md:grid-cols-2 gap-4">
                        <button onclick="App.exportJSON()" class="px-4 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition enhanced-button">
                            <div class="flex items-center gap-2">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                                </svg>
                                Export All Data (JSON)
                            </div>
                        </button>
                        <button onclick="App.exportCSV()" class="px-4 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition enhanced-button">
                            <div class="flex items-center gap-2">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                                </svg>
                                Export Responses (CSV)
                            </div>
                        </button>
                    </div>
                </div>

                <div class="rounded-2xl border-2 bg-rose-50 p-6">
                    <h3 class="text-xl font-bold mb-4 text-rose-800">Danger Zone</h3>
                    <div class="space-y-3">
                        <button onclick="App.clearAllData()" class="px-4 py-3 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition enhanced-button">
                            Clear All Data
                        </button>
                        <button onclick="App.seed();App.setView('dashboard')" class="px-4 py-3 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 transition enhanced-button">
                            Reset Demo Data
                        </button>
                    </div>
                </div>
            </div>
        `;
    };

    // User Views
    const renderUserDashboard = () => {
        renderUserView('dashboard');
    };

    const renderUserView = (view) => {
        const content = document.getElementById('userContent');
        const user = currentUser();
        
        switch(view) {
            case 'dashboard':
                renderUserDashboardView(content, user);
                break;
            case 'available':
                renderUserAvailableView(content, user);
                break;
            case 'history':
                renderUserHistoryView(content, user);
                break;
            default:
                renderUserDashboardView(content, user);
        }
    };

    const renderUserDashboardView = (content, user) => {
        const myResponses = db.responses.filter(r => r.userId === user.id);
        const available = db.surveys.filter(s => s.status === 'active');
        const recentActivity = myResponses.slice(-3).reverse();
        
        content.innerHTML = `
            <div class="grid md:grid-cols-2 gap-6 mb-8">
                <!-- Available Surveys Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-14 w-14 rounded-xl gradient-user flex items-center justify-center shadow-lg">
                            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                        </div>
                        <span class="text-5xl font-bold text-green-600">${available.length}</span>
                    </div>
                    <h3 class="text-lg font-semibold mb-2">Available Surveys</h3>
                    <p class="text-sm text-slate-600">Ready for you to complete</p>
                    <button onclick="App.renderUserView('available')" class="mt-4 w-full px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition enhanced-button">View Surveys</button>
                </div>

                <!-- My Submissions Card -->
                <div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                    <div class="flex items-center justify-between mb-3">
                        <div class="h-14 w-14 rounded-xl bg-gradient-to-br from-violet-500 to-violet-600 flex items-center justify-center shadow-lg">
                            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
                            </svg>
                        </div>
                        <span class="text-5xl font-bold text-violet-600">${myResponses.length}</span>
                    </div>
                    <h3 class="text-lg font-semibold mb-2">My Submissions</h3>
                    <p class="text-sm text-slate-600">Surveys you've completed</p>
                    <button onclick="App.renderUserView('history')" class="mt-4 w-full px-4 py-2 rounded-lg bg-violet-600 text-white font-semibold hover:bg-violet-700 transition enhanced-button">View History</button>
                </div>
            </div>

            <div class="rounded-2xl border-2 bg-white p-6">
                <h3 class="text-lg font-bold mb-4">Recent Activity</h3>
                <div id="userRecent">
                    ${recentActivity.length ? recentActivity.map(r => {
                        const s = db.surveys.find(x => x.id === r.surveyId);
                        return `<div class="p-4 rounded-lg border mb-3 last:mb-0 hover:border-indigo-300 transition">
                            <div class="flex items-center justify-between">
                                <div>
                                    <p class="font-semibold">${escapeHtml(s?.title || 'Survey')}</p>
                                    <p class="text-sm text-slate-500 mt-1">Completed ${fmtDate(r.createdAt)} • Time spent: ${r.timeSpent || 0} seconds</p>
                                </div>
                                <span class="badge badge-success">✓ Submitted</span>
                            </div>
                        </div>`;
                    }).join('') : '<p class="text-sm text-slate-500 text-center py-8">No surveys completed yet. Start taking surveys!</p>'}
                </div>
            </div>
        `;
    };

    const renderUserAvailableView = (content, user) => {
        const available = db.surveys.filter(s => s.status === 'active');
        
        content.innerHTML = `
            <div class="flex items-center justify-between mb-6">
                <h3 class="text-2xl font-bold">Available Surveys</h3>
                <div class="text-sm text-slate-500">${available.length} surveys available</div>
            </div>
            <div class="grid md:grid-cols-2 gap-6">
                ${available.map(s => {
                    const qCount = db.questions.filter(q => q.surveyId === s.id).length;
                    const taken = db.responses.some(r => r.surveyId === s.id && r.userId === user.id);
                    const estimatedTime = Math.ceil(qCount * 0.5); // 30 seconds per question estimate
                    
                    return `<div class="rounded-2xl border-2 bg-white p-6 hover-lift">
                        <div class="flex items-start justify-between mb-3">
                            <h4 class="text-xl font-bold">${escapeHtml(s.title)}</h4>
                            ${taken ? '<span class="badge badge-success">✓ Completed</span>' : '<span class="badge badge-info">New</span>'}
                        </div>
                        <p class="text-slate-600 mb-4">${escapeHtml(s.description || '')}</p>
                        <div class="flex items-center gap-4 text-sm text-slate-500 mb-4">
                            <span>📝 ${qCount} questions</span>
                            <span>⏱️ ~${estimatedTime} min</span>
                            ${s.settings?.requireLogin === false ? '<span class="badge badge-info">Public</span>' : ''}
                        </div>
                        <button onclick="App.takeSurvey('${s.id}')" class="w-full px-4 py-3 rounded-lg ${taken ? 'bg-slate-400' : 'bg-green-600 hover:bg-green-700'} text-white font-semibold transition shadow-md enhanced-button">
                            ${taken ? 'Retake Survey' : 'Take Survey'}
                        </button>
                    </div>`;
                }).join('') || '<p class="col-span-2 text-center py-12 text-slate-500">No surveys available at the moment</p>'}
            </div>
        `;
    };

    const renderUserHistoryView = (content, user) => {
        const myResponses = db.responses.filter(r => r.userId === user.id).reverse();
        
        content.innerHTML = `
            <div class="flex items-center justify-between mb-6">
                <h3 class="text-2xl font-bold">My Submission History</h3>
                <div class="text-sm text-slate-500">${myResponses.length} total submissions</div>
            </div>
            <div class="space-y-4">
                ${myResponses.map(r => {
                    const s = db.surveys.find(x => x.id === r.surveyId);
                    const completionPercentage = Math.round((r.answers.filter(a => a.value !== null && a.value !== '').length / db.questions.filter(q => q.surveyId === r.surveyId).length) * 100);
                    
                    return `<div class="rounded-xl border-2 bg-white p-5 hover:border-indigo-300 transition">
                        <div class="flex items-start justify-between mb-4">
                            <div class="flex-1">
                                <h4 class="font-bold text-lg">${escapeHtml(s?.title || 'Survey')}</h4>
                                <p class="text-sm text-slate-500 mt-1">Submitted on ${fmtDate(r.createdAt)} • Time spent: ${r.timeSpent || 0} seconds</p>
                                <div class="flex items-center gap-4 mt-2">
                                    <div class="text-sm text-slate-600">
                                        <span class="font-medium">Completion:</span> ${completionPercentage}%
                                    </div>
                                    <div class="text-sm text-slate-600">
                                        <span class="font-medium">Questions:</span> ${r.answers.length}
                                    </div>
                                </div>
                            </div>
                            <span class="badge badge-success">✓ Completed</span>
                        </div>
                        <div class="border-t pt-4 space-y-3">
                            ${r.answers.slice(0, 3).map(a => {
                                const q = db.questions.find(x => x.id === a.questionId);
                                let val = a.value;
                                if (Array.isArray(val)) val = val.join(', ');
                                if (val && val.length > 80) val = val.substring(0, 80) + '...';
                                return `<div class="text-sm">
                                    <p class="font-medium text-slate-700">${escapeHtml(q?.text || 'Question')}</p>
                                    <p class="text-slate-600 mt-1">${escapeHtml(String(val || 'N/A'))}</p>
                                </div>`;
                            }).join('')}
                            ${r.answers.length > 3 ? `
                                <div class="text-center">
                                    <button onclick="App.viewResponse('${r.id}')" class="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
                                        View all ${r.answers.length} answers
                                    </button>
                                </div>
                            ` : ''}
                        </div>
                    </div>`;
                }).join('') || '<p class="text-center py-12 text-slate-500">No submissions yet. Start taking surveys to see your history here!</p>'}
            </div>
        `;
    };

    // Survey Taking Functionality
    const takeSurvey = (surveyId) => {
        const s = db.surveys.find(x => x.id === surveyId);
        const qs = db.questions.filter(q => q.surveyId === surveyId).sort((a,b) => a.order - b.order);
        const startTime = Date.now();
        
        state.view = 'take';
        document.getElementById('takeSection').classList.remove('hidden');
        document.getElementById('adminDashboard').classList.add('hidden');
        document.getElementById('userDashboard').classList.add('hidden');
        
        const card = document.getElementById('takeSurveyCard');
        card.innerHTML = `
            <div class="rounded-2xl border-2 bg-white p-8 shadow-lg">
                <div class="mb-8">
                    <h2 class="text-3xl font-bold mb-3">${escapeHtml(s.title)}</h2>
                    <p class="text-lg text-slate-600">${escapeHtml(s.description || '')}</p>
                    <div class="mt-4 flex items-center gap-2 text-sm text-slate-500">
                        <span>📝 ${qs.length} questions</span>
                        <span>•</span>
                        <span>* Required fields</span>
                        ${s.settings?.showProgress ? '<span>•</span><span id="progressText">Progress: 0%</span>' : ''}
                    </div>
                    ${s.settings?.showProgress ? `
                        <div class="mt-3 w-full bg-slate-200 rounded-full h-2">
                            <div id="progressBar" class="bg-indigo-600 h-2 rounded-full progress-bar" style="width: 0%"></div>
                        </div>
                    ` : ''}
                </div>
                <form id="surveyForm" class="space-y-6"></form>
            </div>
        `;
        
        const form = card.querySelector('#surveyForm');
        let currentQuestion = 0;
        
        const renderQuestion = (index) => {
            form.innerHTML = '';
            if (index >= qs.length) {
                renderSubmission();
                return;
            }
            
            const q = qs[index];
            const qDiv = document.createElement('div');
            qDiv.className = 'p-5 rounded-xl border-2 bg-slate-50 animate-fadeIn';
            qDiv.id = `question-${index}`;
            
            let inputHTML = '';
            if (q.type === 'text') {
                inputHTML = `
                    <textarea 
                        data-qid="${q.id}" 
                        rows="4" 
                        ${q.required?'required':''} 
                        class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition enhanced-input" 
                        placeholder="Type your answer here..."
                        maxlength="${q.settings?.maxLength || 1000}"
                    ></textarea>
                    ${q.settings?.maxLength ? `<div class="text-xs text-slate-500 mt-1 text-right"><span id="charCount-${q.id}">0</span>/${q.settings.maxLength} characters</div>` : ''}
                `;
            } else if (q.type === 'single') {
                inputHTML = (q.options || []).map(opt => `
                    <label class="flex items-center gap-3 p-3 rounded-lg border-2 hover:bg-white transition cursor-pointer">
                        <input type="radio" name="q_${q.id}" value="${escapeHtml(opt)}" ${q.required?'required':''} class="w-5 h-5 text-indigo-600"/>
                        <span class="font-medium">${escapeHtml(opt)}</span>
                    </label>
                `).join('');
            } else if (q.type === 'multi') {
                inputHTML = (q.options || []).map(opt => `
                    <label class="flex items-center gap-3 p-3 rounded-lg border-2 hover:bg-white transition cursor-pointer">
                        <input type="checkbox" data-qid="${q.id}" value="${escapeHtml(opt)}" class="w-5 h-5 text-indigo-600"/>
                        <span class="font-medium">${escapeHtml(opt)}</span>
                    </label>
                `).join('');
            } else if (q.type === 'rating') {
                inputHTML = `
                    <div class="flex items-center justify-center gap-1 mb-4">
                        ${[1,2,3,4,5].map(n => `
                            <label class="rating-star flex flex-col items-center gap-2 p-3 rounded-lg border-2 hover:bg-white transition cursor-pointer">
                                <input type="radio" name="q_${q.id}" value="${n}" ${q.required?'required':''} class="sr-only"/>
                                <span class="text-3xl">${n >= 1 ? '⭐' : '☆'}</span>
                                <span class="text-sm font-medium">${n}</span>
                            </label>
                        `).join('')}
                    </div>
                    <div class="flex justify-between text-sm text-slate-500 px-2">
                        <span>Poor</span>
                        <span>Excellent</span>
                    </div>
                `;
            } else if (q.type === 'scale') {
                inputHTML = `
                    <div class="space-y-2">
                        ${(q.options || []).map(opt => `
                            <label class="flex items-center gap-3 p-3 rounded-lg border-2 hover:bg-white transition cursor-pointer">
                                <input type="radio" name="q_${q.id}" value="${escapeHtml(opt)}" ${q.required?'required':''} class="w-5 h-5 text-indigo-600"/>
                                <span class="font-medium">${escapeHtml(opt)}</span>
                            </label>
                        `).join('')}
                    </div>
                `;
            }
            
            qDiv.innerHTML = `
                <div class="flex items-start gap-3 mb-4">
                    <div class="h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold flex-shrink-0">${index + 1}</div>
                    <div class="flex-1">
                        <h4 class="font-bold text-lg">${escapeHtml(q.text)} ${q.required ? '<span class="text-rose-600">*</span>' : ''}</h4>
                        <p class="text-sm text-slate-500 mt-1">
                            ${q.type === 'rating' ? 'Rate from 1 to 5 stars' : 
                              q.type === 'multi' ? 'Select all that apply' : 
                              q.type === 'scale' ? 'Select one option' : 
                              q.type === 'text' ? 'Type your answer' : 
                              'Choose one option'}
                        </p>
                    </div>
                </div>
                ${inputHTML}
                <div class="flex justify-between mt-6">
                    <button type="button" onclick="App.previousQuestion(${index})" class="px-4 py-2 rounded-lg bg-white border-2 hover:bg-slate-50 transition enhanced-button ${index === 0 ? 'invisible' : ''}">
                        ← Previous
                    </button>
                    <button type="button" onclick="App.nextQuestion(${index})" class="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition enhanced-button">
                        ${index === qs.length - 1 ? 'Submit Survey' : 'Next →'}
                    </button>
                </div>
            `;
            form.appendChild(qDiv);
            
            // Add character count for text areas
            if (q.type === 'text' && q.settings?.maxLength) {
                const textarea = form.querySelector(`[data-qid="${q.id}"]`);
                const charCount = form.querySelector(`#charCount-${q.id}`);
                textarea.addEventListener('input', (e) => {
                    charCount.textContent = e.target.value.length;
                    if (e.target.value.length > q.settings.maxLength * 0.9) {
                        charCount.classList.add('text-rose-600');
                    } else {
                        charCount.classList.remove('text-rose-600');
                    }
                });
            }
            
            // Add rating star interactions
            if (q.type === 'rating') {
                const stars = form.querySelectorAll('.rating-star');
                stars.forEach((star, idx) => {
                    star.addEventListener('mouseenter', () => {
                        stars.forEach((s, i) => {
                            s.classList.toggle('hover', i <= idx);
                        });
                    });
                    star.addEventListener('mouseleave', () => {
                        stars.forEach(s => s.classList.remove('hover'));
                    });
                    star.addEventListener('click', () => {
                        stars.forEach((s, i) => {
                            s.classList.toggle('active', i <= idx);
                        });
                    });
                });
            }
            
            updateProgress(index);
        };
        
        const updateProgress = (currentIndex) => {
            if (!s.settings?.showProgress) return;
            
            const progress = Math.round(((currentIndex + 1) / qs.length) * 100);
            const progressText = document.getElementById('progressText');
            const progressBar = document.getElementById('progressBar');
            
            if (progressText) progressText.textContent = `Progress: ${progress}%`;
            if (progressBar) progressBar.style.width = `${progress}%`;
        };
        
        const nextQuestion = (currentIndex) => {
            const q = qs[currentIndex];
            let isValid = true;
            
            if (q.required) {
                if (q.type === 'text') {
                    const value = form.querySelector(`[data-qid="${q.id}"]`).value.trim();
                    if (!value) isValid = false;
                } else if (['single', 'rating', 'scale'].includes(q.type)) {
                    const selected = form.querySelector(`input[name="q_${q.id}"]:checked`);
                    if (!selected) isValid = false;
                } else if (q.type === 'multi') {
                    const selected = form.querySelectorAll(`[data-qid="${q.id}"]:checked`);
                    if (selected.length === 0) isValid = false;
                }
            }
            
            if (!isValid) {
                showNotification('Please answer this required question', 'warning');
                return;
            }
            
            currentQuestion = currentIndex + 1;
            renderQuestion(currentQuestion);
        };
        
        const previousQuestion = (currentIndex) => {
            currentQuestion = currentIndex - 1;
            renderQuestion(currentQuestion);
        };
        
        const renderSubmission = () => {
            const timeSpent = Math.round((Date.now() - startTime) / 1000);
            form.innerHTML = `
                <div class="text-center py-12 animate-fadeIn">
                    <div class="h-16 w-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-4">
                        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                        </svg>
                    </div>
                    <h3 class="text-2xl font-bold mb-2">Survey Complete!</h3>
                    <p class="text-slate-600 mb-6">Thank you for taking the time to complete this survey.</p>
                    <div class="space-y-2 text-sm text-slate-500 mb-6">
                        <p>Time spent: ${timeSpent} seconds</p>
                        <p>Questions answered: ${qs.length}</p>
                    </div>
                    <button type="button" onclick="App.submitSurvey('${surveyId}', ${timeSpent})" class="px-6 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition enhanced-button">
                        Submit Your Responses
                    </button>
                </div>
            `;
        };
        
        // Store functions in global scope for button clicks
        window.App = window.App || {};
        window.App.nextQuestion = nextQuestion;
        window.App.previousQuestion = previousQuestion;
        window.App.submitSurvey = (surveyId, timeSpent) => {
            const answers = qs.map(q => {
                if (q.type === 'text') {
                    return { questionId: q.id, value: form.querySelector(`[data-qid="${q.id}"]`)?.value.trim() || '' };
                } else if (q.type === 'single' || q.type === 'rating' || q.type === 'scale') {
                    return { questionId: q.id, value: form.querySelector(`input[name="q_${q.id}"]:checked`)?.value || null };
                } else if (q.type === 'multi') {
                    return { questionId: q.id, value: [...form.querySelectorAll(`[data-qid="${q.id}"]:checked`)].map(i => i.value) };
                }
            });
            
            db.responses.push({ 
                id: uid(), 
                surveyId, 
                userId: state.userId, 
                createdAt: nowISO(), 
                timeSpent,
                answers 
            });
            save();
            
            showNotification('Survey submitted successfully! Thank you for your participation.', 'success');
            
            const user = currentUser();
            if (user.role === 'admin') setView('dashboard');
            else setView('dashboard');
        };
        
        renderQuestion(0);
    };

    // Modal Management
    const openModal = (title, bodyHTML, actions = []) => {
        const m = document.getElementById('modal');
        document.getElementById('modalTitle').textContent = title;
        document.getElementById('modalBody').innerHTML = bodyHTML;
        const footer = document.getElementById('modalFooter');
        footer.innerHTML = '';
        actions.forEach(a => {
            const btn = document.createElement('button');
            btn.textContent = a.label;
            btn.className = `px-5 py-2 rounded-lg font-semibold transition enhanced-button ${a.primary ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-white border-2 hover:bg-slate-50'}`;
            btn.onclick = a.onClick;
            footer.appendChild(btn);
        });
        m.classList.remove('hidden');
        m.classList.add('flex');
    };

    const closeModal = () => {
        document.getElementById('modal').classList.add('hidden');
        document.getElementById('modal').classList.remove('flex');
    };

    // Enhanced Survey Modal
    const openSurveyModal = (id = null) => {
        const s = id ? db.surveys.find(x => x.id === id) : { 
            title: '', 
            description: '', 
            status: 'draft',
            settings: {
                allowMultipleSubmissions: false,
                requireLogin: true,
                showProgress: true
            }
        };
        
        openModal(id ? 'Edit Survey' : 'Create New Survey', `
            <form id="surveyForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-bold mb-2">Survey Title *</label>
                    <input id="sTitle" value="${escapeHtml(s.title || '')}" required class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input" placeholder="e.g., Customer Satisfaction Survey"/>
                </div>
                <div>
                    <label class="block text-sm font-bold mb-2">Description</label>
                    <textarea id="sDesc" rows="3" class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input" placeholder="Brief description of the survey...">${escapeHtml(s.description || '')}</textarea>
                </div>
                <div class="grid md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-bold mb-2">Status</label>
                        <select id="sStatus" class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                            <option value="draft" ${s.status==='draft'?'selected':''}>Draft</option>
                            <option value="active" ${s.status==='active'?'selected':''}>Active</option>
                            <option value="paused" ${s.status==='paused'?'selected':''}>Paused</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-bold mb-2">Access</label>
                        <select id="sAccess" class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                            <option value="private" ${s.settings?.requireLogin !== false ?'selected':''}>Private (Login Required)</option>
                            <option value="public" ${s.settings?.requireLogin === false ?'selected':''}>Public (No Login Required)</option>
                        </select>
                    </div>
                </div>
                <div class="space-y-3">
                    <h4 class="font-bold text-sm">Survey Settings</h4>
                    <div class="grid md:grid-cols-2 gap-3">
                        <label class="flex items-center gap-2">
                            <input type="checkbox" id="sMultiple" ${s.settings?.allowMultipleSubmissions?'checked':''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                            <span class="text-sm font-medium">Allow Multiple Submissions</span>
                        </label>
                        <label class="flex items-center gap-2">
                            <input type="checkbox" id="sProgress" ${s.settings?.showProgress !== false ?'checked':''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500">
                            <span class="text-sm font-medium">Show Progress Bar</span>
                        </label>
                    </div>
                </div>
            </form>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: id ? 'Save Changes' : 'Create Survey', primary: true, onClick: () => {
                const title = document.getElementById('sTitle').value.trim();
                const desc = document.getElementById('sDesc').value.trim();
                const status = document.getElementById('sStatus').value;
                const access = document.getElementById('sAccess').value;
                const allowMultiple = document.getElementById('sMultiple').checked;
                const showProgress = document.getElementById('sProgress').checked;
                
                if (!title) { showNotification('Survey title is required', 'error'); return; }
                
                if (id) {
                    s.title = title; 
                    s.description = desc; 
                    s.status = status;
                    s.updatedAt = nowISO();
                    s.settings = {
                        allowMultipleSubmissions: allowMultiple,
                        requireLogin: access !== 'public',
                        showProgress: showProgress
                    };
                } else {
                    db.surveys.push({ 
                        id: uid(), 
                        title, 
                        description: desc, 
                        status, 
                        createdBy: state.userId, 
                        createdAt: nowISO(),
                        updatedAt: nowISO(),
                        settings: {
                            allowMultipleSubmissions: allowMultiple,
                            requireLogin: access !== 'public',
                            showProgress: showProgress
                        }
                    });
                }
                save(); 
                closeModal(); 
                renderSurveysList(); 
                showNotification('Survey saved successfully!', 'success');
            }}
        ]);
    };

    // Enhanced Questions Modal
    const openQuestionsModal = (surveyId) => {
        const s = db.surveys.find(x => x.id === surveyId);
        const qs = db.questions.filter(q => q.surveyId === surveyId).sort((a,b) => a.order - b.order);
        
        const renderQList = () => {
            const list = qs.map((q, i) => `
                <div class="p-4 rounded-lg border-2 bg-white hover:border-indigo-300 transition">
                    <div class="flex items-start justify-between gap-3">
                        <div class="flex-1">
                            <div class="flex items-center gap-2 mb-2">
                                <span class="px-2 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">${q.type}</span>
                                ${q.required ? '<span class="px-2 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">Required</span>' : ''}
                                <span class="text-xs text-slate-500">#${i + 1}</span>
                            </div>
                            <p class="font-semibold">${escapeHtml(q.text)}</p>
                            ${q.options ? `<p class="text-sm text-slate-500 mt-1">Options: ${q.options.join(', ')}</p>` : ''}
                            ${q.settings ? `<p class="text-xs text-slate-400 mt-1">Settings: ${JSON.stringify(q.settings)}</p>` : ''}
                        </div>
                        <div class="flex gap-1">
                            <button onclick="App.moveQuestion('${surveyId}','${q.id}',-1)" class="px-2 py-1 rounded bg-white border hover:bg-slate-50 enhanced-button" title="Move Up">↑</button>
                            <button onclick="App.moveQuestion('${surveyId}','${q.id}',1)" class="px-2 py-1 rounded bg-white border hover:bg-slate-50 enhanced-button" title="Move Down">↓</button>
                            <button onclick="App.editQuestion('${surveyId}','${q.id}')" class="px-3 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700 text-sm enhanced-button">Edit</button>
                            <button onclick="App.deleteQuestion('${q.id}','${surveyId}')" class="px-3 py-1 rounded bg-rose-600 text-white hover:bg-rose-700 text-sm enhanced-button">Delete</button>
                        </div>
                    </div>
                </div>
            `).join('');
            document.getElementById('qList').innerHTML = list || '<p class="text-center py-6 text-slate-500">No questions yet. Add your first question below.</p>';
        };
        
        openModal(`Manage Questions - ${escapeHtml(s.title)}`, `
            <div class="mb-6">
                <div class="flex items-center justify-between mb-3">
                    <h4 class="font-bold">Survey Questions (${qs.length})</h4>
                    <button onclick="App.importQuestions('${surveyId}')" class="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 enhanced-button">Import Questions</button>
                </div>
                <div id="qList" class="space-y-3 max-h-96 overflow-y-auto pr-2"></div>
            </div>
            <div class="p-5 rounded-xl border-2 bg-slate-50">
                <h4 class="font-bold mb-3">Add New Question</h4>
                <form id="qForm" class="space-y-3">
                    <input id="qText" placeholder="Enter your question here..." required class="w-full px-4 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input"/>
                    <div class="grid sm:grid-cols-4 gap-3">
                        <select id="qType" class="px-4 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                            <option value="text">Text Answer</option>
                            <option value="single">Single Choice</option>
                            <option value="multi">Multiple Choice</option>
                            <option value="rating">Rating (1-5)</option>
                            <option value="scale">Likert Scale</option>
                        </select>
                        <input id="qOpts" placeholder="Options (comma separated)" class="px-4 py-2 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input col-span-2"/>
                        <label class="flex items-center gap-2 px-4">
                            <input id="qReq" type="checkbox" class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/> 
                            <span class="font-medium text-sm">Required</span>
                        </label>
                    </div>
                    <div id="qSettings" class="hidden space-y-2">
                        <div class="grid sm:grid-cols-2 gap-2">
                            <input id="qMin" type="number" placeholder="Min value" class="px-3 py-2 rounded-lg border-2 enhanced-input"/>
                            <input id="qMax" type="number" placeholder="Max value" class="px-3 py-2 rounded-lg border-2 enhanced-input"/>
                        </div>
                        <input id="qMaxLength" type="number" placeholder="Max characters" class="px-3 py-2 rounded-lg border-2 enhanced-input"/>
                    </div>
                    <button type="submit" class="px-5 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition enhanced-button">+ Add Question</button>
                </form>
            </div>
        `, [{ label: 'Close', onClick: closeModal }]);
        
        renderQList();
        
        // Show/hide settings based on question type
        document.getElementById('qType').onchange = (e) => {
            const settingsDiv = document.getElementById('qSettings');
            const optsInput = document.getElementById('qOpts');
            
            if (['single', 'multi', 'scale'].includes(e.target.value)) {
                settingsDiv.classList.add('hidden');
                optsInput.placeholder = 'Options (comma separated)';
                optsInput.classList.remove('hidden');
            } else if (e.target.value === 'text') {
                settingsDiv.classList.remove('hidden');
                optsInput.classList.add('hidden');
            } else {
                settingsDiv.classList.add('hidden');
                optsInput.classList.add('hidden');
            }
        };
        
        document.getElementById('qForm').onsubmit = (e) => {
            e.preventDefault();
            const text = document.getElementById('qText').value.trim();
            const type = document.getElementById('qType').value;
            const opts = document.getElementById('qOpts').value.split(',').map(s=>s.trim()).filter(Boolean);
            const req = document.getElementById('qReq').checked;
            
            if (!text) {
                showNotification('Question text is required', 'error');
                return;
            }
            
            const order = (qs.length ? Math.max(...qs.map(q=>q.order||0)) : 0) + 1;
            const q = { id: uid(), surveyId, text, type, required: req, order };
            
            // Add settings based on question type
            if (['single','multi','scale'].includes(type) && opts.length) {
                q.options = opts;
            } else if (type === 'text') {
                q.settings = {};
                const maxLength = document.getElementById('qMaxLength').value;
                if (maxLength) q.settings.maxLength = parseInt(maxLength);
            }
            
            db.questions.push(q);
            qs.push(q);
            save();
            renderQList();
            document.getElementById('qForm').reset();
            showNotification('Question added successfully!', 'success');
        };
    };

    const moveQuestion = (surveyId, qid, delta) => {
        const qs = db.questions.filter(q => q.surveyId === surveyId).sort((a,b) => a.order - b.order);
        const idx = qs.findIndex(x => x.id === qid);
        if (idx === -1 || idx + delta < 0 || idx + delta >= qs.length) return;
        
        // Swap orders
        const tempOrder = qs[idx].order;
        qs[idx].order = qs[idx + delta].order;
        qs[idx + delta].order = tempOrder;
        
        save();
        openQuestionsModal(surveyId);
    };

    const editQuestion = (surveyId, qid) => {
        const q = db.questions.find(x => x.id === qid);
        openModal('Edit Question', `
            <form id="eqForm" class="space-y-4">
                <input id="eqText" value="${escapeHtml(q.text)}" required class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input"/>
                <div class="grid sm:grid-cols-3 gap-3">
                    <select id="eqType" class="px-4 py-2 rounded-lg border-2 enhanced-input">
                        <option value="text" ${q.type==='text'?'selected':''}>Text</option>
                        <option value="single" ${q.type==='single'?'selected':''}>Single Choice</option>
                        <option value="multi" ${q.type==='multi'?'selected':''}>Multiple Choice</option>
                        <option value="rating" ${q.type==='rating'?'selected':''}>Rating</option>
                        <option value="scale" ${q.type==='scale'?'selected':''}>Likert Scale</option>
                    </select>
                    <input id="eqOpts" value="${escapeHtml((q.options||[]).join(', '))}" placeholder="Options" class="px-4 py-2 rounded-lg border-2 enhanced-input"/>
                    <label class="flex items-center gap-2 px-4">
                        <input id="eqReq" type="checkbox" ${q.required?'checked':''} class="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"/> 
                        Required
                    </label>
                </div>
                ${q.settings ? `
                    <div class="space-y-2">
                        <h4 class="font-bold text-sm">Question Settings</h4>
                        <input id="eqMaxLength" value="${q.settings.maxLength || ''}" type="number" placeholder="Max characters" class="w-full px-3 py-2 rounded-lg border-2 enhanced-input"/>
                    </div>
                ` : ''}
            </form>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: 'Save', primary: true, onClick: () => {
                q.text = document.getElementById('eqText').value.trim();
                q.type = document.getElementById('eqType').value;
                q.required = document.getElementById('eqReq').checked;
                const opts = document.getElementById('eqOpts').value.split(',').map(s=>s.trim()).filter(Boolean);
                
                if (['single','multi','scale'].includes(q.type)) {
                    q.options = opts.length ? opts : ['Option 1', 'Option 2'];
                    delete q.settings;
                } else {
                    delete q.options;
                    const maxLength = document.getElementById('eqMaxLength')?.value;
                    if (maxLength) {
                        q.settings = { maxLength: parseInt(maxLength) };
                    } else {
                        delete q.settings;
                    }
                }
                
                save(); 
                closeModal(); 
                openQuestionsModal(surveyId); 
                showNotification('Question updated!', 'success');
            }}
        ]);
    };

    const deleteQuestion = (qid, surveyId) => {
        db.questions = db.questions.filter(x => x.id !== qid);
        save();
        openQuestionsModal(surveyId);
        showNotification('Question deleted!', 'success');
    };

    const deleteSurvey = (id) => {
        const s = db.surveys.find(x => x.id === id);
        openModal('Delete Survey', `
            <div class="space-y-4">
                <p class="text-lg">Are you sure you want to delete the survey <strong>"${escapeHtml(s.title)}"</strong>?</p>
                <div class="bg-rose-50 border border-rose-200 rounded-lg p-4">
                    <p class="text-rose-800 text-sm">
                        ⚠️ This action cannot be undone. This will permanently delete:
                    </p>
                    <ul class="text-rose-700 text-sm mt-2 space-y-1">
                        <li>• ${db.questions.filter(q => q.surveyId === id).length} questions</li>
                        <li>• ${db.responses.filter(r => r.surveyId === id).length} responses</li>
                        <li>• All associated analytics data</li>
                    </ul>
                </div>
            </div>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: 'Delete Survey', primary: true, onClick: () => {
                db.surveys = db.surveys.filter(x => x.id !== id);
                db.questions = db.questions.filter(q => q.surveyId !== id);
                db.responses = db.responses.filter(r => r.surveyId !== id);
                save(); 
                closeModal(); 
                renderSurveysList(); 
                showNotification('Survey deleted successfully!', 'success');
            }}
        ]);
    };

    // Enhanced Analytics
    const analyzeSurvey = (surveyId) => {
        const s = db.surveys.find(x => x.id === surveyId);
        const qs = db.questions.filter(q => q.surveyId === surveyId).sort((a,b) => a.order - b.order);
        const rs = db.responses.filter(r => r.surveyId === surveyId);
        
        const completionRate = db.users.filter(u => u.role === 'user').length > 0 
            ? Math.round((rs.length / db.users.filter(u => u.role === 'user').length) * 100) 
            : 0;
        
        const avgTime = rs.length ? Math.round(rs.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / rs.length) : 0;
        
        const body = `
            <div class="mb-6 grid md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg bg-slate-50 border">
                    <p class="text-sm text-slate-600">Total Responses</p>
                    <p class="text-2xl font-bold">${rs.length}</p>
                </div>
                <div class="p-4 rounded-lg bg-slate-50 border">
                    <p class="text-sm text-slate-600">Completion Rate</p>
                    <p class="text-2xl font-bold">${completionRate}%</p>
                </div>
                <div class="p-4 rounded-lg bg-slate-50 border">
                    <p class="text-sm text-slate-600">Avg. Time</p>
                    <p class="text-2xl font-bold">${avgTime}s</p>
                </div>
            </div>
            <div class="space-y-6">
                ${qs.map(q => {
                    let content = '';
                    if (q.type === 'text') {
                        const answers = rs.map(r => r.answers.find(a => a.questionId === q.id)?.value).filter(Boolean).slice(0,5);
                        content = answers.length 
                            ? answers.map(a => `<div class="p-3 rounded-lg bg-slate-50 border text-sm mb-2">"${escapeHtml(String(a))}"</div>`).join('')
                            : '<p class="text-slate-500">No text answers yet</p>';
                    } else {
                        const data = {};
                        rs.forEach(r => {
                            const ans = r.answers.find(a => a.questionId === q.id)?.value;
                            if (q.type === 'multi') {
                                (ans || []).forEach(v => data[v] = (data[v]||0)+1);
                            } else if (ans) {
                                data[ans] = (data[ans]||0)+1;
                            }
                        });
                        
                        const labels = q.options || Object.keys(data);
                        const total = rs.length;
                        
                        content = labels.map(l => {
                            const count = data[l] || 0;
                            const pct = total ? Math.round(count / total * 100) : 0;
                            return `<div class="mb-3">
                                <div class="flex justify-between text-sm mb-1">
                                    <span class="font-medium">${escapeHtml(String(l))}</span>
                                    <span class="text-slate-600">${count} (${pct}%)</span>
                                </div>
                                <div class="h-3 bg-slate-200 rounded-full overflow-hidden">
                                    <div class="h-full bg-gradient-to-r from-indigo-500 to-violet-500 progress-bar" style="width:${pct}%"></div>
                                </div>
                            </div>`;
                        }).join('');
                    }
                    
                    const responseCount = rs.filter(r => r.answers.some(a => a.questionId === q.id && a.value !== null && a.value !== '')).length;
                    const responseRate = rs.length ? Math.round(responseCount / rs.length * 100) : 0;
                    
                    return `<div class="p-5 rounded-xl border-2 bg-slate-50">
                        <div class="flex items-start justify-between mb-3">
                            <h4 class="font-bold">${escapeHtml(q.text)}</h4>
                            <span class="text-sm text-slate-500">${responseRate}% response rate</span>
                        </div>
                        ${content}
                    </div>`;
                }).join('')}
            </div>
        `;
        
        openModal(`Analytics - ${escapeHtml(s.title)}`, body, [
            { label: 'Close', onClick: closeModal },
            { label: 'Export Report', primary: true, onClick: () => exportSurveyReport(surveyId) }
        ]);
    };

    const exportSurveyReport = (surveyId) => {
        const s = db.surveys.find(x => x.id === surveyId);
        const qs = db.questions.filter(q => q.surveyId === surveyId);
        const rs = db.responses.filter(r => r.surveyId === surveyId);
        
        const report = {
            survey: s,
            questions: qs,
            responses: rs,
            generatedAt: nowISO(),
            summary: {
                totalResponses: rs.length,
                completionRate: Math.round((rs.length / db.users.filter(u => u.role === 'user').length) * 100),
                averageTime: rs.length ? Math.round(rs.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / rs.length) : 0
            }
        };
        
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `survey_report_${s.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
        a.click();
        showNotification('Survey report exported!', 'success');
    };

    // User Management
    const openUserModal = (id = null) => {
        const u = id ? db.users.find(x => x.id === id) : { name: '', email: '', role: 'user' };
        openModal(id ? 'Edit User' : 'Add User', `
            <form id="uForm" class="space-y-4">
                <input id="uName" value="${escapeHtml(u.name||'')}" placeholder="Full Name" required class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input"/>
                <input id="uEmail" value="${escapeHtml(u.email||'')}" type="email" placeholder="Email" required class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input"/>
                <input id="uPass" type="password" placeholder="${id?'New Password (leave blank to keep current)':'Password'}" ${id?'':'required minlength="6"'} class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input"/>
                <select id="uRole" class="w-full px-4 py-3 rounded-lg border-2 focus:border-indigo-500 transition enhanced-input">
                    <option value="user" ${u.role==='user'?'selected':''}>User</option>
                    <option value="admin" ${u.role==='admin'?'selected':''}>Admin</option>
                </select>
            </form>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: id ? 'Save' : 'Create', primary: true, onClick: () => {
                const name = document.getElementById('uName').value.trim();
                const email = document.getElementById('uEmail').value.trim();
                const pass = document.getElementById('uPass').value;
                const role = document.getElementById('uRole').value;
                
                if (!name || !email || (!id && !pass)) { 
                    showNotification('Please fill all required fields', 'error'); 
                    return; 
                }
                
                if (!validateEmail(email)) {
                    showNotification('Please enter a valid email address', 'error');
                    return;
                }
                
                // Check for duplicate email
                if (db.users.some(user => user.email.toLowerCase() === email.toLowerCase() && user.id !== id)) {
                    showNotification('A user with this email already exists', 'error');
                    return;
                }
                
                if (id) {
                    u.name = name; 
                    u.email = email; 
                    u.role = role;
                    u.updatedAt = nowISO();
                    if (pass) u.pass = btoa(pass);
                } else {
                    db.users.push({ 
                        id: uid(), 
                        name, 
                        email, 
                        pass: btoa(pass), 
                        role, 
                        createdAt: nowISO(),
                        lastLogin: null
                    });
                }
                save(); 
                closeModal(); 
                renderAdminUsersView(document.getElementById('adminContent')); 
                showNotification('User saved successfully!', 'success');
            }}
        ]);
    };

    const deleteUser = (id) => {
        if (id === state.userId) { 
            showNotification('You cannot delete your own account', 'error'); 
            return; 
        }
        
        const u = db.users.find(x => x.id === id);
        const responseCount = db.responses.filter(r => r.userId === id).length;
        
        openModal('Delete User', `
            <div class="space-y-4">
                <p class="text-lg">Delete user <strong>"${escapeHtml(u.name)}"</strong>?</p>
                ${responseCount > 0 ? `
                    <div class="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <p class="text-amber-800 text-sm">
                            ⚠️ This user has ${responseCount} survey responses. Deleting the user will also remove all their responses.
                        </p>
                    </div>
                ` : ''}
            </div>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: 'Delete User', primary: true, onClick: () => {
                db.users = db.users.filter(x => x.id !== id);
                db.responses = db.responses.filter(r => r.userId !== id);
                save(); 
                closeModal(); 
                renderAdminUsersView(document.getElementById('adminContent')); 
                showNotification('User deleted successfully!', 'success');
            }}
        ]);
    };

    const viewUserActivity = (userId) => {
        const u = db.users.find(x => x.id === userId);
        const userResponses = db.responses.filter(r => r.userId === userId).reverse();
        
        openModal(`User Activity - ${escapeHtml(u.name)}`, `
            <div class="space-y-4">
                <div class="grid md:grid-cols-3 gap-4 mb-4">
                    <div class="p-3 rounded-lg bg-slate-50 border">
                        <p class="text-sm text-slate-600">Total Surveys</p>
                        <p class="text-xl font-bold">${userResponses.length}</p>
                    </div>
                    <div class="p-3 rounded-lg bg-slate-50 border">
                        <p class="text-sm text-slate-600">Avg. Time</p>
                        <p class="text-xl font-bold">${userResponses.length ? Math.round(userResponses.reduce((sum, r) => sum + (r.timeSpent || 0), 0) / userResponses.length) : 0}s</p>
                    </div>
                    <div class="p-3 rounded-lg bg-slate-50 border">
                        <p class="text-sm text-slate-600">Last Activity</p>
                        <p class="text-xl font-bold">${userResponses.length ? fmtDateShort(userResponses[0].createdAt) : 'Never'}</p>
                    </div>
                </div>
                
                <h4 class="font-bold">Recent Surveys</h4>
                <div class="space-y-2 max-h-96 overflow-y-auto">
                    ${userResponses.map(r => {
                        const s = db.surveys.find(x => x.id === r.surveyId);
                        return `<div class="p-3 rounded-lg border">
                            <p class="font-semibold">${escapeHtml(s?.title || 'Unknown Survey')}</p>
                            <p class="text-sm text-slate-500">Completed ${fmtDate(r.createdAt)} • Time: ${r.timeSpent || 0}s</p>
                        </div>`;
                    }).join('') || '<p class="text-slate-500 text-center py-4">No survey activity</p>'}
                </div>
            </div>
        `, [{ label: 'Close', onClick: closeModal }]);
    };

    const viewResponse = (responseId) => {
        const r = db.responses.find(x => x.id === responseId);
        const s = db.surveys.find(x => x.id === r.surveyId);
        const u = db.users.find(x => x.id === r.userId);
        
        openModal(`Response Details - ${escapeHtml(s?.title || 'Survey')}`, `
            <div class="space-y-4">
                <div class="grid md:grid-cols-2 gap-4 text-sm">
                    <div>
                        <p class="font-semibold">Submitted By</p>
                        <p class="text-slate-600">${escapeHtml(u?.name || 'Anonymous')}</p>
                    </div>
                    <div>
                        <p class="font-semibold">Submission Date</p>
                        <p class="text-slate-600">${fmtDate(r.createdAt)}</p>
                    </div>
                    <div>
                        <p class="font-semibold">Time Spent</p>
                        <p class="text-slate-600">${r.timeSpent || 0} seconds</p>
                    </div>
                    <div>
                        <p class="font-semibold">Completion</p>
                        <p class="text-slate-600">${Math.round((r.answers.filter(a => a.value !== null && a.value !== '').length / db.questions.filter(q => q.surveyId === r.surveyId).length) * 100)}%</p>
                    </div>
                </div>
                
                <div class="border-t pt-4">
                    <h4 class="font-bold mb-3">Answers</h4>
                    <div class="space-y-4">
                        ${r.answers.map(a => {
                            const q = db.questions.find(x => x.id === a.questionId);
                            let val = a.value;
                            if (Array.isArray(val)) val = val.join(', ');
                            return `<div class="p-3 rounded-lg border">
                                <p class="font-semibold text-sm mb-2">${escapeHtml(q?.text || 'Question')}</p>
                                <p class="text-slate-700">${escapeHtml(String(val || 'No response'))}</p>
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            </div>
        `, [{ label: 'Close', onClick: closeModal }]);
    };

    // Settings Management
    const saveAppSettings = () => {
        db.settings.allowRegistration = document.getElementById('allowRegistration').checked;
        db.settings.requireEmailVerification = document.getElementById('requireEmailVerification').checked;
        db.settings.maxSurveysPerUser = parseInt(document.getElementById('maxSurveys').value) || 10;
        save();
        showNotification('Application settings saved successfully!', 'success');
    };

    const resetAppSettings = () => {
        db.settings = {
            allowRegistration: true,
            maxSurveysPerUser: 10,
            requireEmailVerification: false
        };
        save();
        renderAdminSettingsView(document.getElementById('adminContent'));
        showNotification('Settings reset to defaults!', 'success');
    };

    const clearAllData = () => {
        openModal('Clear All Data', `
            <div class="space-y-4">
                <div class="bg-rose-50 border border-rose-200 rounded-lg p-4">
                    <p class="text-rose-800 font-semibold">⚠️ Extreme Danger Zone</p>
                    <p class="text-rose-700 text-sm mt-2">
                        This will permanently delete ALL data including:
                    </p>
                    <ul class="text-rose-700 text-sm mt-2 space-y-1">
                        <li>• ${db.users.length} user accounts</li>
                        <li>• ${db.surveys.length} surveys</li>
                        <li>• ${db.questions.length} questions</li>
                        <li>• ${db.responses.length} responses</li>
                    </ul>
                    <p class="text-rose-800 font-bold text-sm mt-3">This action cannot be undone!</p>
                </div>
                <p class="text-slate-600">Type <strong>DELETE ALL</strong> to confirm:</p>
                <input id="confirmDelete" type="text" class="w-full px-4 py-3 rounded-lg border-2 border-rose-300 focus:border-rose-500 transition enhanced-input" placeholder="DELETE ALL"/>
            </div>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: 'Clear All Data', primary: true, onClick: () => {
                if (document.getElementById('confirmDelete').value === 'DELETE ALL') {
                    db = { 
                        users: [], 
                        surveys: [], 
                        questions: [], 
                        responses: [],
                        settings: {
                            allowRegistration: true,
                            maxSurveysPerUser: 10,
                            requireEmailVerification: false
                        }
                    };
                    state.userId = null;
                    save();
                    closeModal();
                    setView('auth');
                    showNotification('All data has been cleared', 'success');
                } else {
                    showNotification('Confirmation text does not match', 'error');
                }
            }}
        ]);
    };

    // Export Functions
    const exportJSON = () => {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'surveybuilder_export.json';
        a.click();
        showNotification('Data exported successfully!', 'success');
    };

    const exportCSV = () => {
        const rows = [['Survey Title', 'User Name', 'Submission Date', 'Time Spent (s)', 'Question', 'Answer']];
        db.responses.forEach(r => {
            const s = db.surveys.find(x => x.id === r.surveyId);
            const u = db.users.find(x => x.id === r.userId);
            r.answers.forEach(a => {
                const q = db.questions.find(x => x.id === a.questionId);
                let v = a.value;
                if (Array.isArray(v)) v = v.join(' | ');
                rows.push([
                    s?.title||'', 
                    u?.name||'', 
                    r.createdAt, 
                    r.timeSpent||0, 
                    q?.text||'', 
                    v||''
                ]);
            });
        });
        const csv = rows.map(r => r.map(x => '"' + String(x).replace(/"/g,'""') + '"').join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'survey_responses.csv';
        a.click();
        showNotification('CSV exported successfully!', 'success');
    };

    const exportPDF = () => {
        showNotification('PDF export feature coming soon!', 'info');
        // In a real implementation, this would use a PDF generation library
    };

    // Authentication Functions
    const login = (email, pass) => {
        const u = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.pass === btoa(pass));
        if (!u) return false;
        
        state.userId = u.id;
        u.lastLogin = nowISO();
        save();
        setView('dashboard');
        showNotification(`Welcome back, ${u.name}!`, 'success');
        return true;
    };

    const logout = () => {
        const user = currentUser();
        state.userId = null;
        setView('auth');
        if (user) {
            showNotification(`Goodbye, ${user.name}!`, 'info');
        }
    };

    const register = (name, email, pass, role) => {
        if (!db.settings.allowRegistration) {
            showNotification('Registration is currently disabled', 'error');
            return false;
        }
        
        if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            showNotification('A user with this email already exists', 'error');
            return false;
        }
        
        if (!validateEmail(email)) {
            showNotification('Please enter a valid email address', 'error');
            return false;
        }
        
        db.users.push({ 
            id: uid(), 
            name, 
            email, 
            pass: btoa(pass), 
            role, 
            createdAt: nowISO(),
            lastLogin: null
        });
        save();
        showNotification('Account created successfully! Please login.', 'success');
        return true;
    };

    // Preview Functionality
    const previewSurvey = (surveyId) => {
        takeSurvey(surveyId);
    };

    // Import Questions
    const importQuestions = (surveyId) => {
        openModal('Import Questions', `
            <div class="space-y-4">
                <p class="text-slate-600">Paste your questions in JSON format:</p>
                <textarea id="importData" rows="10" class="w-full px-4 py-3 rounded-lg border-2 font-mono text-sm enhanced-input" placeholder='[{"text": "Question 1", "type": "text", "required": true}, ...]'></textarea>
                <div class="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p class="text-blue-800 text-sm font-semibold">Expected JSON format:</p>
                    <pre class="text-blue-700 text-xs mt-1">[
  {
    "text": "Your question here",
    "type": "text|single|multi|rating|scale",
    "required": true/false,
    "options": ["Option1", "Option2"] // for single/multi/scale types
  }
]</pre>
                </div>
            </div>
        `, [
            { label: 'Cancel', onClick: closeModal },
            { label: 'Import Questions', primary: true, onClick: () => {
                try {
                    const importData = JSON.parse(document.getElementById('importData').value);
                    if (!Array.isArray(importData)) {
                        throw new Error('Expected an array of questions');
                    }
                    
                    const existingQuestions = db.questions.filter(q => q.surveyId === surveyId);
                    const startOrder = existingQuestions.length ? Math.max(...existingQuestions.map(q => q.order)) + 1 : 1;
                    
                    importData.forEach((qData, index) => {
                        const question = {
                            id: uid(),
                            surveyId: surveyId,
                            text: qData.text || `Question ${index + 1}`,
                            type: qData.type || 'text',
                            required: Boolean(qData.required),
                            order: startOrder + index
                        };
                        
                        if (['single', 'multi', 'scale'].includes(question.type) && Array.isArray(qData.options)) {
                            question.options = qData.options;
                        }
                        
                        db.questions.push(question);
                    });
                    
                    save();
                    closeModal();
                    openQuestionsModal(surveyId);
                    showNotification(`Successfully imported ${importData.length} questions!`, 'success');
                } catch (error) {
                    showNotification('Invalid JSON format: ' + error.message, 'error');
                }
            }}
        ]);
    };

    // Event Binding
    const bindEvents = () => {
        document.getElementById('year').textContent = new Date().getFullYear();
        document.getElementById('logoutBtn').onclick = logout;
        document.getElementById('loginBtn').onclick = () => setView('auth');
        document.getElementById('backBtn').onclick = () => setView('dashboard');
        
        // Mobile menu toggle
        document.getElementById('mobileMenuBtn').onclick = () => {
            const mobileNav = document.getElementById('mobileNav');
            mobileNav.classList.toggle('hidden');
        };
        
        // Tab switching
        const tabLogin = document.getElementById('tabLogin');
        const tabReg = document.getElementById('tabRegister');
        const loginForm = document.getElementById('loginForm');
        const regForm = document.getElementById('registerForm');
        
        tabLogin.onclick = () => {
            tabLogin.classList.add('bg-slate-900', 'text-white');
            tabReg.classList.remove('bg-slate-900', 'text-white');
            loginForm.classList.remove('hidden');
            regForm.classList.add('hidden');
        };
        
        tabReg.onclick = () => {
            tabReg.classList.add('bg-slate-900', 'text-white');
            tabLogin.classList.remove('bg-slate-900', 'text-white');
            regForm.classList.remove('hidden');
            loginForm.classList.add('hidden');
        };
        
        // Form submissions
        loginForm.onsubmit = (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const pass = document.getElementById('loginPassword').value;
            if (!login(email, pass)) {
                showNotification('Invalid email or password', 'error');
            }
        };
        
        regForm.onsubmit = (e) => {
            e.preventDefault();
            const name = document.getElementById('regName').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const pass = document.getElementById('regPassword').value;
            const role = document.getElementById('regRole').value;
            
            if (register(name, email, pass, role)) {
                tabLogin.click();
                document.getElementById('loginEmail').value = email;
                document.getElementById('loginPassword').value = '';
            }
        };
        
        // Quick login buttons
        document.getElementById('quickAdminLogin').onclick = () => {
            if (!login('admin@demo.test', 'admin123')) {
                showNotification('Demo admin login failed', 'error');
            }
        };
        
        document.getElementById('quickUserLogin').onclick = () => {
            if (!login('alice@demo.test', 'user1234')) {
                showNotification('Demo user login failed', 'error');
            }
        };
        
        // Modal close events
        document.getElementById('modalClose').onclick = closeModal;
        document.getElementById('modal').onclick = (e) => {
            if (e.target.id === 'modal') closeModal();
        };
    };

    // Initialize Application
    const init = () => {
        load();
        bindEvents();
        if (currentUser()) {
            setView('dashboard');
        } else {
            setView('auth');
        }
        
        // Add global error handler
        window.addEventListener('error', (e) => {
            console.error('Application error:', e.error);
            showNotification('An unexpected error occurred', 'error');
        });
    };

    // Public API
    return { 
        init, 
        setView, 
        renderAdminView, 
        renderUserView,
        takeSurvey,
        openSurveyModal,
        openQuestionsModal,
        openUserModal,
        deleteSurvey,
        deleteUser,
        deleteQuestion,
        moveQuestion,
        editQuestion,
        analyzeSurvey,
        exportJSON,
        exportCSV,
        exportPDF,
        saveAppSettings,
        resetAppSettings,
        clearAllData,
        seed,
        removeNotification,
        viewUserActivity,
        viewResponse,
        previewSurvey,
        importQuestions,
        nextQuestion: () => {}, // These will be set dynamically
        previousQuestion: () => {},
        submitSurvey: () => {}
    };
})();

// Initialize the application when DOM is loaded
window.addEventListener('DOMContentLoaded', App.init);