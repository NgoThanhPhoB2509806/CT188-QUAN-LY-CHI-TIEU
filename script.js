const STORAGE_KEY = "finmate_savings_goals_v1";
const defaultGoals = [
    {
        id: 1,
        name: "Quỹ dự phòng",
        targetAmount: 10000000,
        currentAmount: 2500000
    }
];

function loadGoals() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (err) {
        console.error("Lỗi đọc dữ liệu localStorage:", err);
    }
    return [...defaultGoals];
}

function saveGoals() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
    } catch (err) {
        console.error("Lỗi lưu dữ liệu localStorage:", err);
    }
}

let goals = loadGoals();
let activeDepositGoalId = null;

const goalContainer = document.getElementById('goalContainer');
const goalModal = document.getElementById('goalModal');
const goalForm = document.getElementById('goalForm');
const depositModal = document.getElementById('depositModal');
const depositForm = document.getElementById('depositForm');

function updateCurrentMonth() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    document.getElementById('currentMonth').innerText = `Tháng ${month}/${year} 📅`;
}

function openModal() {
    goalModal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeModal() {
    goalModal.style.display = "none";
    document.body.style.overflow = "";
}

function openDepositModal(id) {
    const goal = goals.find(g => g.id === id);
    if (!goal) return;

    activeDepositGoalId = id;
    document.getElementById('depositModalTitle').innerText = `Thêm tiền: ${goal.name}`;
    document.getElementById('depositAmount').value = "";
    depositModal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeDepositModal() {
    depositModal.style.display = "none";
    document.body.style.overflow = "";
    activeDepositGoalId = null;
}

function addQuickAmount(value) {
    const input = document.getElementById('depositAmount');
    const currentVal = parseFloat(input.value) || 0;
    input.value = currentVal + value;
}

function handleOutsideClick(event, modalId) {
    if (event.target.id === modalId) {
        if (modalId === 'goalModal') closeModal();
        if (modalId === 'depositModal') closeDepositModal();
    }
}

goalForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const name = document.getElementById('goalName').value.trim();
    const target = parseFloat(document.getElementById('targetAmount').value);
    const currentRaw = document.getElementById('currentAmount').value;
    const current = currentRaw === "" ? 0 : parseFloat(currentRaw);

    if (!name) {
        alert("Vui lòng nhập tên mục tiêu!");
        return;
    }

    if (isNaN(target) || target <= 0) {
        alert("Số tiền mục tiêu phải lớn hơn 0!");
        return;
    }

    if (isNaN(current) || current < 0) {
        alert("Số tiền hiện tại phải lớn hơn hoặc bằng 0!");
        return;
    }

    const newGoal = {
        id: Date.now(),
        name: name,
        targetAmount: target,
        currentAmount: current
    };

    goals.push(newGoal);
    saveGoals();
    renderGoals();

    goalForm.reset();
    document.getElementById('currentAmount').value = 0;
    closeModal();
});

depositForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const amount = parseFloat(document.getElementById('depositAmount').value);
    if (isNaN(amount) || amount <= 0) {
        alert("Số tiền cộng thêm phải lớn hơn 0!");
        return;
    }

    const goal = goals.find(g => g.id === activeDepositGoalId);
    if (goal) {
        goal.currentAmount += amount;
        saveGoals();
        renderGoals();
    }

    depositForm.reset();
    closeDepositModal();
});

function updateSummary() {
    let totalSaved = 0;
    let totalTarget = 0;

    goals.forEach(goal => {
        totalSaved += goal.currentAmount;
        totalTarget += goal.targetAmount;
    });

    let overallPercent = 0;
    if (totalTarget > 0) {
        overallPercent = Math.round((totalSaved / totalTarget) * 100);
        if (overallPercent > 100) overallPercent = 100;
    }

    document.getElementById('totalSaved').innerText = `${totalSaved.toLocaleString()} đ`;
    document.getElementById('totalTarget').innerText = `${totalTarget.toLocaleString()} đ`;
    document.getElementById('overallPercent').innerText = `${overallPercent}%`;
    document.getElementById('goalCountText').innerText = `${goals.length} mục tiêu`;
}

function renderGoals() {
    goalContainer.innerHTML = "";
    updateSummary();

    if (goals.length === 0) {
        goalContainer.innerHTML = `
            <div class="empty-state">
                Chưa có mục tiêu tiết kiệm nào. Bấm <strong>+ Tạo mục tiêu</strong> để bắt đầu nhé!
            </div>
        `;
        return;
    }

    goals.forEach(goal => {
        const rawPercent = goal.targetAmount > 0 ? Math.round((goal.currentAmount / goal.targetAmount) * 100) : 0;
        const percent = Math.min(Math.max(rawPercent, 0), 100);
        const isCompleted = goal.currentAmount >= goal.targetAmount;

        let remaining = goal.targetAmount - goal.currentAmount;
        if (remaining < 0) remaining = 0;

        const card = document.createElement('div');
        card.classList.add('goal-card');
        if (isCompleted) card.classList.add('completed');

        card.innerHTML = `
            <div class="card-top">
                <div class="card-title">
                    <div class="card-icon">🎯</div>
                    <h3>${goal.name}</h3>
                </div>
                <div class="badge-percent ${isCompleted ? 'completed' : ''}">
                    ${isCompleted ? '✓ Hoàn thành' : `${percent}%`}
                </div>
            </div>

            <div class="card-info">
                <span>Đã tiết kiệm <strong>${goal.currentAmount.toLocaleString()} đ</strong></span>
                <span>Mục tiêu <strong>${goal.targetAmount.toLocaleString()} đ</strong></span>
            </div>

            <div class="progress-container">
                <div class="progress-bar ${isCompleted ? 'completed' : ''}" style="width: ${percent}%;"></div>
            </div>

            <div class="card-bottom">
                ${isCompleted
                    ? '<span class="status-done">🎉 Đã đạt mục tiêu!</span>'
                    : `<span>Còn ${remaining.toLocaleString()} đ</span>`
                }
                <div class="card-actions">
                    <span>Chưa đặt hạn</span>
                    <button class="btn-sub" onclick="openDepositModal(${goal.id})">+ Cập nhật tiết kiệm</button>
                    <button class="btn-del" onclick="deleteGoal(${goal.id})">Xóa</button>
                </div>
            </div>
        `;

        goalContainer.appendChild(card);
    });
}

function deleteGoal(id) {
    if (confirm("Bạn có chắc chắn muốn xóa mục tiêu này?")) {
        goals = goals.filter(g => g.id !== id);
        saveGoals();
        renderGoals();
    }
}

updateCurrentMonth();
renderGoals();