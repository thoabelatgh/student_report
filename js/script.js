// ===== Configuration =====
const API_URL = 'api.php';

// ===== Utility: Get URL parameter =====
function getClassParam() {
    const params = new URLSearchParams(window.location.search);
    const cls = params.get('class');
    if (!['8th', '9th', '10th'].includes(cls)) {
        window.location.href = 'index.html';
        return null;
    }
    return cls;
}

// ===== Utility: Show toast notification =====
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// ===== Utility: Calculate grade =====
function getGrade(average) {
    if (average >= 90) return { grade: 'A', class: 'grade-a' };
    if (average >= 80) return { grade: 'B', class: 'grade-b' };
    if (average >= 70) return { grade: 'C', class: 'grade-c' };
    if (average >= 60) return { grade: 'D', class: 'grade-d' };
    return { grade: 'F', class: 'grade-f' };
}

// ===== API Call Helper =====
async function apiCall(action, className, data = null) {
    const url = `${API_URL}?action=${encodeURIComponent(action)}&class=${encodeURIComponent(className)}`;
    const options = {
        method: data ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json' }
    };
    if (data) {
        options.body = JSON.stringify(data);
    }
    const response = await fetch(url, options);
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error || 'Something went wrong');
    }
    return result;
}

// =============================================
//           STUDENTS PAGE (CRUD)
// =============================================
let currentClass = null;

function initStudentsPage() {
    currentClass = getClassParam();
    if (!currentClass) return;

    document.title = `Students - Class ${currentClass}`;
    document.getElementById('pageTitle').textContent = `Class ${currentClass} - Students`;
    document.getElementById('reportLink').href = `report.html?class=${currentClass}`;

    loadStudents();
}

async function loadStudents() {
    try {
        const students = await apiCall('list', currentClass);
        renderStudentTable(students);
    } catch (err) {
        showToast('Error loading students: ' + err.message, 'error');
    }
}

function renderStudentTable(students) {
    const tbody = document.getElementById('studentTable');

    if (!students || students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <div class="icon">&#128203;</div>
                    <p>No students found. Click "Add Student" to get started.</p>
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = students.map(s => `
        <tr>
            <td><strong>${escapeHtml(s.regno)}</strong></td>
            <td>${escapeHtml(s.name)}</td>
            <td>${s.math}</td>
            <td>${s.science}</td>
            <td>${s.english}</td>
            <td>${s.history}</td>
            <td>${s.geography}</td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-warning btn-sm" onclick="openEditModal('${escapeAttr(s.regno)}')">&#9998; Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteStudent('${escapeAttr(s.regno)}')">&#128465; Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeAttr(text) {
    return text.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ===== Modal Operations =====
function openAddModal() {
    document.getElementById('modalTitle').textContent = 'Add New Student';
    document.getElementById('editMode').value = 'add';
    document.getElementById('regno').value = '';
    document.getElementById('regno').readOnly = false;
    document.getElementById('name').value = '';
    document.getElementById('math').value = '';
    document.getElementById('science').value = '';
    document.getElementById('english').value = '';
    document.getElementById('history').value = '';
    document.getElementById('geography').value = '';
    document.getElementById('studentModal').classList.add('active');
}

async function openEditModal(regno) {
    try {
        const students = await apiCall('list', currentClass);
        const student = students.find(s => s.regno === regno);
        if (!student) {
            showToast('Student not found', 'error');
            return;
        }

        document.getElementById('modalTitle').textContent = 'Edit Student';
        document.getElementById('editMode').value = 'edit';
        document.getElementById('regno').value = student.regno;
        document.getElementById('regno').readOnly = true;
        document.getElementById('name').value = student.name;
        document.getElementById('math').value = student.math;
        document.getElementById('science').value = student.science;
        document.getElementById('english').value = student.english;
        document.getElementById('history').value = student.history;
        document.getElementById('geography').value = student.geography;
        document.getElementById('studentModal').classList.add('active');
    } catch (err) {
        showToast('Error: ' + err.message, 'error');
    }
}

function closeModal() {
    document.getElementById('studentModal').classList.remove('active');
}

async function saveStudent() {
    const mode = document.getElementById('editMode').value;
    const studentData = {
        regno: document.getElementById('regno').value.trim(),
        name: document.getElementById('name').value.trim(),
        math: parseInt(document.getElementById('math').value) || 0,
        science: parseInt(document.getElementById('science').value) || 0,
        english: parseInt(document.getElementById('english').value) || 0,
        history: parseInt(document.getElementById('history').value) || 0,
        geography: parseInt(document.getElementById('geography').value) || 0
    };

    if (!studentData.regno || !studentData.name) {
        showToast('Please fill in Reg No and Name', 'error');
        return;
    }

    const subjects = ['math', 'science', 'english', 'history', 'geography'];
    for (const sub of subjects) {
        if (studentData[sub] < 0 || studentData[sub] > 100) {
            showToast(`${sub} marks must be between 0 and 100`, 'error');
            return;
        }
    }

    try {
        const action = mode === 'add' ? 'add' : 'update';
        await apiCall(action, currentClass, studentData);
        showToast(mode === 'add' ? 'Student added successfully!' : 'Student updated successfully!');
        closeModal();
        loadStudents();
    } catch (err) {
        showToast('Error: ' + err.message, 'error');
    }
}

async function deleteStudent(regno) {
    if (!confirm(`Are you sure you want to delete student with Reg No: ${regno}?`)) {
        return;
    }

    try {
        await apiCall('delete', currentClass, { regno });
        showToast('Student deleted successfully!');
        loadStudents();
    } catch (err) {
        showToast('Error: ' + err.message, 'error');
    }
}

// =============================================
//           REPORT PAGE
// =============================================
function initReportPage() {
    currentClass = getClassParam();
    if (!currentClass) return;

    document.title = `Report - Class ${currentClass}`;
    document.getElementById('reportTitle').textContent = `Class ${currentClass} - Report Card`;
    document.getElementById('studentsLink').href = `students.html?class=${currentClass}`;

    loadReport();
}

async function loadReport() {
    try {
        const students = await apiCall('list', currentClass);
        renderReport(students);
    } catch (err) {
        showToast('Error loading report: ' + err.message, 'error');
    }
}

function renderReport(students) {
    const tbody = document.getElementById('reportTable');
    const summaryDiv = document.getElementById('reportSummary');

    if (!students || students.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="empty-state">
                    <div class="icon">&#128203;</div>
                    <p>No students found in this class.</p>
                </td>
            </tr>`;
        summaryDiv.innerHTML = '';
        return;
    }

    // Calculate stats
    let totalStudents = students.length;
    let classTotal = 0;
    let highestAvg = 0;
    let lowestAvg = 100;
    let passCount = 0;

    const enriched = students.map(s => {
        const total = s.math + s.science + s.english + s.history + s.geography;
        const average = (total / 5).toFixed(1);
        const gradeInfo = getGrade(parseFloat(average));
        classTotal += parseFloat(average);
        if (parseFloat(average) > highestAvg) highestAvg = parseFloat(average);
        if (parseFloat(average) < lowestAvg) lowestAvg = parseFloat(average);
        if (parseFloat(average) >= 40) passCount++;
        return { ...s, total, average, gradeInfo };
    });

    const classAvg = (classTotal / totalStudents).toFixed(1);

    // Render summary
    summaryDiv.innerHTML = `
        <div class="summary-card">
            <div class="number">${totalStudents}</div>
            <div class="label">Total Students</div>
        </div>
        <div class="summary-card">
            <div class="number">${classAvg}</div>
            <div class="label">Class Average</div>
        </div>
        <div class="summary-card">
            <div class="number">${highestAvg.toFixed(1)}</div>
            <div class="label">Highest Average</div>
        </div>
        <div class="summary-card">
            <div class="number">${lowestAvg.toFixed(1)}</div>
            <div class="label">Lowest Average</div>
        </div>
    `;

    // Render table
    tbody.innerHTML = enriched.map(s => `
        <tr>
            <td><strong>${escapeHtml(s.regno)}</strong></td>
            <td>${escapeHtml(s.name)}</td>
            <td>${s.math}</td>
            <td>${s.science}</td>
            <td>${s.english}</td>
            <td>${s.history}</td>
            <td>${s.geography}</td>
            <td><strong>${s.total}</strong></td>
            <td><strong>${s.average}</strong></td>
            <td><span class="grade ${s.gradeInfo.class}">${s.gradeInfo.grade}</span></td>
        </tr>
    `).join('');
}
