// Ensure user is authenticated as manager
const currentUser = checkAuth('manager');

document.addEventListener('DOMContentLoaded', () => {
    if(!currentUser) return;
    loadTeamData();
});

function loadTeamData() {
    const registry = JSON.parse(localStorage.getItem('userRegistry')) || {};
    const tableBody = document.getElementById('team-table-body');
    const emptyState = document.getElementById('empty-state');
    
    const employees = Object.values(registry).filter(u => u.username !== 'manager'); // Filter out manager self data if any
    
    if (employees.length === 0) {
        document.querySelector('.table-container').style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    tableBody.innerHTML = '';
    
    employees.forEach(emp => {
        const tr = document.createElement('tr');
        
        let riskBadge = '';
        if (emp.score >= 65) {
            riskBadge = '<span class="badge badge-danger">High Risk</span>';
        } else if (emp.score >= 35) {
            riskBadge = '<span class="badge badge-warning">Medium Risk</span>';
        } else {
            riskBadge = '<span class="badge badge-success">Low Risk</span>';
        }

        const date = emp.lastActive ? new Date(emp.lastActive).toLocaleString() : 'N/A';
        
        tr.innerHTML = `
            <td><strong>${emp.username}</strong></td>
            <td>${riskBadge}</td>
            <td>${emp.hours.toFixed(1)} h</td>
            <td>${emp.switches}</td>
            <td><span style="font-size: 0.85rem; color: var(--text-muted);">${date}</span></td>
            <td>
                <button class="btn-secondary small-btn" onclick="viewDetails('${emp.username}', ${emp.score})">Analyze</button>
            </td>
        `;
        
        tableBody.appendChild(tr);
    });
}

function viewDetails(username, score) {
    const modal = document.getElementById('detail-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    
    modalTitle.innerHTML = `<i class="fa-solid fa-chart-user"></i> Insights for ${username}`;
    
    if (score >= 65) {
        modalBody.innerHTML = `
            <div class="alert-item danger-alert">Critical Burnout Risk Detected</div>
            <p><strong>Primary Drivers:</strong> Sustained long hours and extreme context switching.</p>
            <p><strong>Recommendation:</strong> Schedule a 1-on-1 check-in immediately to discuss workload redistribution and mandatory time off.</p>
        `;
    } else if (score >= 35) {
        modalBody.innerHTML = `
            <div class="alert-item warning-alert">Elevated Burnout Risk Detected</div>
            <p><strong>Primary Drivers:</strong> Moderate fragmentation or lack of adequate break times.</p>
            <p><strong>Recommendation:</strong> Monitor workload capacity for the next sprint and encourage more deep-work blocks.</p>
        `;
    } else {
        modalBody.innerHTML = `
            <div class="alert-item default-alert">Healthy Workload</div>
            <p><strong>Status:</strong> Productivity patterns look sustainable.</p>
            <p><strong>Recommendation:</strong> Continue current task allocation strategy.</p>
        `;
    }
    
    modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('detail-modal');
    modal.style.display = 'none';
}

// Close modal when clicking outside of it
window.onclick = function(event) {
    const modal = document.getElementById('detail-modal');
    if (event.target === modal) {
        modal.style.display = "none";
    }
}
