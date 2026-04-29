document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    
    // If we're on login page but already logged in, redirect
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (currentUser && window.location.pathname.includes('login.html')) {
        if (currentUser.role === 'manager') {
            window.location.href = 'manager.html';
        } else {
            window.location.href = 'index.html';
        }
    }

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value.trim().toLowerCase();
            
            let role = 'employee';
            if (username.includes('manager')) {
                role = 'manager';
            }

            const user = {
                username: username || 'Guest',
                role: role,
                id: username + '_' + Date.now()
            };

            localStorage.setItem('currentUser', JSON.stringify(user));
            
            // Initialize mock data if not exists
            if (!localStorage.getItem('allTasks')) {
                localStorage.setItem('allTasks', JSON.stringify({}));
            }

            if (role === 'manager') {
                window.location.href = 'manager.html';
            } else {
                window.location.href = 'index.html';
            }
        });
    }
});

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

function checkAuth(requiredRole = null) {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) {
        window.location.href = 'login.html';
        return null;
    }
    
    if (requiredRole && currentUser.role !== requiredRole) {
        // Redirect to appropriate dashboard if wrong role
        if (currentUser.role === 'manager') window.location.href = 'manager.html';
        else window.location.href = 'index.html';
        return null;
    }
    
    // Update UI username
    const usernameDisplays = document.querySelectorAll('.display-username');
    usernameDisplays.forEach(el => {
        el.textContent = currentUser.username;
    });

    return currentUser;
}
