// Ensure user is authenticated
const currentUser = checkAuth('employee');

// State
let tasks = [];
let workChartInstance = null;

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskNameInput = document.getElementById('task-name');
const taskCategoryInput = document.getElementById('task-category');
const startTimeInput = document.getElementById('start-time');
const endTimeInput = document.getElementById('end-time');
const taskList = document.getElementById('task-list');

// Summary Elements
const totalTasksEl = document.getElementById('total-tasks');
const totalHoursEl = document.getElementById('total-hours');
const totalSwitchesEl = document.getElementById('total-switches');

// Risk Elements
const riskLevelEl = document.getElementById('risk-level');
const riskProgressEl = document.getElementById('risk-progress');
const riskMessageEl = document.getElementById('risk-message');
const riskFactorsList = document.getElementById('risk-factors-list');

// Alert Elements
const alertsContainer = document.getElementById('alerts-container');
const resetBtn = document.getElementById('reset-btn');

// Load tasks from storage
function loadTasks() {
    const allTasks = JSON.parse(localStorage.getItem('allTasks')) || {};
    tasks = allTasks[currentUser.id] || [];
    
    renderTasks();
    updateSummary();
    calculateRisk();
    updateChart();
}

// Save tasks to storage
function saveTasks() {
    const allTasks = JSON.parse(localStorage.getItem('allTasks')) || {};
    allTasks[currentUser.id] = tasks;
    localStorage.setItem('allTasks', JSON.stringify(allTasks));
}

// Event Listeners
if(taskForm) taskForm.addEventListener('submit', addTask);
if(resetBtn) resetBtn.addEventListener('click', resetDashboard);

// Helper function to calculate duration in hours
function getDurationInHours(start, end) {
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);
    
    let hours = endHour - startHour;
    let mins = endMin - startMin;
    
    if (mins < 0) {
        hours--;
        mins += 60;
    }
    
    if (hours < 0) {
        hours += 24;
    }
    
    return hours + (mins / 60);
}

// Function to add a task
function addTask(e) {
    e.preventDefault();
    
    const name = taskNameInput.value.trim();
    const category = taskCategoryInput.value;
    const start = startTimeInput.value;
    const end = endTimeInput.value;
    
    if (!name || !start || !end) return;
    
    const duration = getDurationInHours(start, end);
    
    const task = {
        id: Date.now(),
        name,
        category,
        start,
        end,
        duration
    };
    
    tasks.push(task);
    tasks.sort((a, b) => a.start.localeCompare(b.start));
    
    saveTasks();
    loadTasks();
    
    taskNameInput.value = '';
    startTimeInput.value = end; 
    endTimeInput.value = '';
    taskNameInput.focus();
}

// Function to render tasks
function renderTasks() {
    taskList.innerHTML = '';
    
    if (tasks.length === 0) {
        taskList.innerHTML = '<li style="text-align:center; color: var(--text-muted); padding: 1rem;">No activities logged yet today.</li>';
        return;
    }
    
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = 'task-item';
        
        // Pick an icon based on category
        let icon = 'fa-check';
        if(task.category === 'deep-work') icon = 'fa-code';
        if(task.category === 'meeting') icon = 'fa-users';
        if(task.category === 'admin') icon = 'fa-envelope';
        if(task.category === 'break') icon = 'fa-mug-hot';

        li.innerHTML = `
            <div class="task-details">
                <h4><i class="fa-solid ${icon} category-icon ${task.category}"></i> ${task.name}</h4>
                <span class="task-time"><i class="fa-regular fa-clock"></i> ${task.start} - ${task.end} (${task.duration.toFixed(1)}h)</span>
            </div>
            <button onclick="deleteTask(${task.id})" class="btn-icon" title="Delete Task"><i class="fa-solid fa-xmark"></i></button>
        `;
        taskList.appendChild(li);
    });
}

window.deleteTask = function(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    loadTasks();
}

// Function to calculate switches and breaks
function analyzeProductivity() {
    let switches = 0; // Switching category context
    let noBreakCount = 0;
    
    if (tasks.length <= 1) return { switches: 0, noBreakCount: 0 };
    
    for (let i = 1; i < tasks.length; i++) {
        const prevTask = tasks[i-1];
        const currentTask = tasks[i];
        
        // A context switch is when changing from one category to a DIFFERENT category (excluding breaks)
        if (prevTask.category !== currentTask.category && prevTask.category !== 'break' && currentTask.category !== 'break') {
            switches++; 
        }
        
        if (currentTask.start <= prevTask.end && prevTask.category !== 'break' && currentTask.category !== 'break') {
            noBreakCount++;
        }
    }
    
    return { switches, noBreakCount };
}

// Function to update summary stats
function updateSummary() {
    const workTasks = tasks.filter(t => t.category !== 'break');
    totalTasksEl.textContent = workTasks.length;
    
    const totalHours = workTasks.reduce((acc, curr) => acc + curr.duration, 0);
    totalHoursEl.textContent = totalHours.toFixed(1);
    
    const { switches } = analyzeProductivity();
    totalSwitchesEl.textContent = switches;

    const switchBox = document.getElementById('switch-box');
    if (switches > 5) {
        switchBox.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
        switchBox.style.border = '1px solid var(--danger)';
    } else {
        switchBox.style.backgroundColor = 'var(--bg-color)';
        switchBox.style.border = 'none';
    }
}

// Core Algorithm for Burnout Detection
function calculateRisk() {
    let riskScore = 0; 
    let alerts = [];
    let factors = [];
    
    const workTasks = tasks.filter(t => t.category !== 'break');
    const breakTasks = tasks.filter(t => t.category === 'break');
    
    const totalWorkTasks = workTasks.length;
    const totalWorkHours = workTasks.reduce((acc, curr) => acc + curr.duration, 0);
    const totalBreakHours = breakTasks.reduce((acc, curr) => acc + curr.duration, 0);
    const { switches, noBreakCount } = analyzeProductivity();
    
    const workingLate = workTasks.some(t => {
        const endHour = parseInt(t.end.split(':')[0]);
        return endHour >= 21 || endHour < 6; 
    });
    
    // --- Rule Based Scoring System ---
    
    // 1. Intensity (Hours)
    if (totalWorkHours > 10) {
        riskScore += 35;
        alerts.push({ type: 'danger', text: 'Critical Workload: Exceeding 10 hours of active work today.' });
        factors.push('<i class="fa-solid fa-arrow-trend-up text-danger"></i> Excessive daily hours');
    } else if (totalWorkHours > 8) {
        riskScore += 20;
        alerts.push({ type: 'warning', text: 'High Workload: You have worked over 8 hours.' });
        factors.push('<i class="fa-solid fa-arrow-trend-up text-warning"></i> High workload volume');
    }
    
    // 2. Fragmentation (Context Switching)
    if (switches > 8) {
        riskScore += 25;
        alerts.push({ type: 'danger', text: 'Severe Fragmentation: Too many context switches destroy focus.' });
        factors.push('<i class="fa-solid fa-shuffle text-danger"></i> High task fragmentation');
    } else if (switches > 4) {
        riskScore += 15;
        factors.push('<i class="fa-solid fa-shuffle text-warning"></i> Moderate context switching');
    }
    
    // 3. Lack of Recovery (Breaks)
    if (totalWorkHours > 4 && totalBreakHours < 0.5) {
        riskScore += 20;
        alerts.push({ type: 'danger', text: 'Lack of Recovery: Very few breaks taken relative to work volume.' });
        factors.push('<i class="fa-solid fa-battery-quarter text-danger"></i> Insufficient break time');
    } else if (noBreakCount >= 3) {
        riskScore += 15;
        alerts.push({ type: 'warning', text: 'Working back-to-back without small pauses.' });
        factors.push('<i class="fa-solid fa-link text-warning"></i> Continous back-to-back work');
    }
    
    // 4. Working out of hours
    if (workingLate) {
        riskScore += 20;
        alerts.push({ type: 'danger', text: 'Late Night Work: Working past 9 PM drastically increases burnout risk.' });
        factors.push('<i class="fa-solid fa-moon text-danger"></i> Working during rest hours');
    }

    // Default Good Factors
    if (factors.length === 0) {
        factors.push('<i class="fa-solid fa-check text-success"></i> Healthy workload intensity');
        if (totalBreakHours > 0) factors.push('<i class="fa-solid fa-check text-success"></i> Taking adequate breaks');
    }
    
    // Save score to localstorage for Manager to see
    const currentUserData = JSON.parse(localStorage.getItem('currentUser'));
    currentUserData.latestScore = riskScore;
    currentUserData.lastActive = new Date().toISOString();
    localStorage.setItem('currentUser', JSON.stringify(currentUserData));
    
    // Save to an allUsers registry for manager view
    updateUserRegistry(currentUserData, riskScore, totalWorkHours, switches);

    riskScore = Math.min(riskScore, 100);
    updateRiskUI(riskScore, alerts, factors);
}

function updateUserRegistry(user, score, hours, switches) {
    const registry = JSON.parse(localStorage.getItem('userRegistry')) || {};
    registry[user.id] = {
        username: user.username,
        score: score,
        hours: hours,
        switches: switches,
        lastActive: user.lastActive
    };
    localStorage.setItem('userRegistry', JSON.stringify(registry));
}

// Function to update the Risk Indicator UI
function updateRiskUI(score, alerts, factors) {
    riskProgressEl.style.width = `${Math.max(score, 5)}%`; 
    
    let levelStr = "LOW";
    let color = "var(--success)";
    let msg = "Your workload is balanced. Keep it up!";
    
    if (score >= 65) {
        levelStr = "HIGH";
        color = "var(--danger)";
        msg = "Critical! You are at high risk of burnout. Please disconnect and rest.";
    } else if (score >= 35) {
        levelStr = "MEDIUM";
        color = "var(--warning)";
        msg = "Caution. Your workload is becoming heavy. Consider taking a break soon.";
    }
    
    riskLevelEl.textContent = levelStr;
    riskLevelEl.style.color = color;
    riskProgressEl.style.backgroundColor = color;
    riskMessageEl.textContent = msg;
    
    riskFactorsList.innerHTML = factors.map(f => `<li>${f}</li>`).join('');
    
    renderAlerts(alerts);
}

// Function to render alerts
function renderAlerts(alerts) {
    alertsContainer.innerHTML = '';
    
    if (alerts.length === 0 && tasks.length > 0) {
        alertsContainer.innerHTML = '<div class="alert-item default-alert"><i class="fa-solid fa-shield-check"></i> Doing great! No burnout signs detected.</div>';
        return;
    }
    
    if (tasks.length === 0) {
        alertsContainer.innerHTML = '<div class="alert-item default-alert"><i class="fa-solid fa-info-circle"></i> Log tasks to generate insights.</div>';
        return;
    }
    
    alerts.forEach(alert => {
        const div = document.createElement('div');
        div.className = `alert-item ${alert.type}-alert`;
        const icon = alert.type === 'danger' ? 'fa-triangle-exclamation' : 'fa-circle-exclamation';
        div.innerHTML = `<i class="fa-solid ${icon}"></i> ${alert.text}`;
        alertsContainer.appendChild(div);
    });
}

function updateChart() {
    const ctx = document.getElementById('workChart');
    if (!ctx) return;

    let deepWork = 0, meetings = 0, admin = 0, breaks = 0;

    tasks.forEach(t => {
        if(t.category === 'deep-work') deepWork += t.duration;
        else if(t.category === 'meeting') meetings += t.duration;
        else if(t.category === 'admin') admin += t.duration;
        else if(t.category === 'break') breaks += t.duration;
    });

    if (workChartInstance) {
        workChartInstance.destroy();
    }

    workChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Deep Work', 'Meetings', 'Admin/Emails', 'Breaks'],
            datasets: [{
                data: [deepWork, meetings, admin, breaks],
                backgroundColor: [
                    '#4f46e5', // Primary
                    '#f59e0b', // Warning
                    '#6b7280', // Gray
                    '#10b981'  // Success
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        font: { family: "'Inter', sans-serif" }
                    }
                }
            }
        }
    });
}

// Function to reset everything
function resetDashboard() {
    if(confirm("Are you sure you want to clear your activity log for today?")) {
        tasks = [];
        saveTasks();
        loadTasks();
    }
}

// Initialize
if(currentUser) {
    loadTasks();
}
