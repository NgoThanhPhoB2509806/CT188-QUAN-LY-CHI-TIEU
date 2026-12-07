const STORAGE_KEY = "finmate_savings_goals_v1";
const defaultGoals = [
    {
        id: 1,
        name: "Quỹ dự phòng",
        targetAmount: 10000000,
        currentAmount: 2500000
    }
];

const goalContainer = document.getElementById("goalContainer");
const goalModal = document.getElementById("goalModal");
const goalForm = document.getElementById("goalForm");
const depositModal = document.getElementById("depositModal");
const depositForm = document.getElementById("depositForm");
const storageErrorBox = document.getElementById("storageError");

let hasStorageReadError = false;
let goals = loadGoals();
let activeDepositGoalId = null;

function showStorageError(message) {
    if (!storageErrorBox) return;
    storageErrorBox.textContent = message;
    storageErrorBox.classList.remove("hidden");
}

function clearStorageError() {
    if (!storageErrorBox) return;
    storageErrorBox.textContent = "";
    storageErrorBox.classList.add("hidden");
}

function formatMoney(amount) {
    if (window.FinMateCommon) {
        return window.FinMateCommon.formatMoney(amount);
    }
    return Number(amount || 0).toLocaleString("vi-VN") + " đ";
}

function loadGoals() {
    hasStorageReadError = false;
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === null) {
            return defaultGoals.map(function (item) {
                return { ...item };
            });
        }
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) {
            throw new Error("Dữ liệu mục tiêu không đúng định dạng danh sách.");
        }
        clearStorageError();
        return parsed;
    } catch (err) {
        hasStorageReadError = true;
        showStorageError("Không thể đọc dữ liệu mục tiêu đã lưu trong trình duyệt.");
        return [];
    }
}

function saveGoals() {
    if (hasStorageReadError) {
        alert("Dữ liệu lưu trữ trước đó đang bị lỗi, không thể ghi đè tự động.");
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
        clearStorageError();
        return true;
    } catch (err) {
        showStorageError("Không thể lưu mục tiêu vào bộ nhớ trình duyệt.");
        alert("Không thể lưu dữ liệu mục tiêu.");
        return false;
    }
}

function updateCurrentMonth() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    document.getElementById("currentMonth").textContent = "Tháng " + month + "/" + year;
}

function openModal() {
    goalModal.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    goalModal.classList.remove("open");
    document.body.style.overflow = "";
}

function openDepositModal(id) {
    const goal = goals.find(function (g) {
        return g.id === id;
    });
    if (!goal) return;

    activeDepositGoalId = id;
    document.getElementById("depositModalTitle").textContent = "Thêm tiền: " + goal.name;
    document.getElementById("depositAmount").value = "";
    depositModal.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeDepositModal() {
    depositModal.classList.remove("open");
    document.body.style.overflow = "";
    activeDepositGoalId = null;
}

function addQuickAmount(value) {
    const input = document.getElementById("depositAmount");
    const currentVal = parseFloat(input.value) || 0;
    input.value = currentVal + value;
}

function handleOutsideClick(event, modalId) {
    if (event.target.id === modalId) {
        if (modalId === "goalModal") closeModal();
        if (modalId === "depositModal") closeDepositModal();
    }
}

document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (goalModal.classList.contains("open")) closeModal();
    if (depositModal.classList.contains("open")) closeDepositModal();
});

goalForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = document.getElementById("goalName").value.trim();
    const target = parseFloat(document.getElementById("targetAmount").value);
    const currentRaw = document.getElementById("currentAmount").value;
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
    if (saveGoals()) {
        renderGoals();
        goalForm.reset();
        document.getElementById("currentAmount").value = 0;
        closeModal();
    } else {
        goals.pop();
    }
});

depositForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const amount = parseFloat(document.getElementById("depositAmount").value);
    if (isNaN(amount) || amount <= 0) {
        alert("Số tiền cộng thêm phải lớn hơn 0!");
        return;
    }

    const goal = goals.find(function (g) {
        return g.id === activeDepositGoalId;
    });
    if (goal) {
        goal.currentAmount += amount;
        if (saveGoals()) {
            renderGoals();
        } else {
            goal.currentAmount -= amount;
        }
    }

    depositForm.reset();
    closeDepositModal();
});

function updateSummary() {
    let totalSaved = 0;
    let totalTarget = 0;

    goals.forEach(function (goal) {
        totalSaved += Number(goal.currentAmount) || 0;
        totalTarget += Number(goal.targetAmount) || 0;
    });

    let overallPercent = 0;
    if (totalTarget > 0) {
        overallPercent = Math.round((totalSaved / totalTarget) * 100);
        if (overallPercent > 100) overallPercent = 100;
    }

    document.getElementById("totalSaved").textContent = formatMoney(totalSaved);
    document.getElementById("totalTarget").textContent = formatMoney(totalTarget);
    document.getElementById("overallPercent").textContent = overallPercent + "%";
    document.getElementById("goalCountText").textContent = goals.length + " mục tiêu";
}

function createGoalCard(goal) {
    const currentAmount = Number(goal.currentAmount) || 0;
    const targetAmount = Number(goal.targetAmount) || 0;
    const rawPercent = targetAmount > 0 ? Math.round((currentAmount / targetAmount) * 100) : 0;
    const percent = Math.min(Math.max(rawPercent, 0), 100);
    const isCompleted = currentAmount >= targetAmount && targetAmount > 0;
    const remaining = Math.max(targetAmount - currentAmount, 0);

    const card = document.createElement("div");
    card.className = "goal-card" + (isCompleted ? " completed" : "");

    const cardTop = document.createElement("div");
    cardTop.className = "card-top";

    const title = document.createElement("h3");
    title.textContent = goal.name;

    const badge = document.createElement("span");
    badge.className = "badge-percent" + (isCompleted ? " completed" : "");
    badge.textContent = isCompleted ? "Hoàn thành" : percent + "%";

    cardTop.appendChild(title);
    cardTop.appendChild(badge);

    const cardInfo = document.createElement("div");
    cardInfo.className = "card-info";

    const savedSpan = document.createElement("span");
    savedSpan.textContent = "Đã tiết kiệm: ";
    const savedStrong = document.createElement("strong");
    savedStrong.textContent = formatMoney(currentAmount);
    savedSpan.appendChild(savedStrong);

    const targetSpan = document.createElement("span");
    targetSpan.textContent = "Mục tiêu: ";
    const targetStrong = document.createElement("strong");
    targetStrong.textContent = formatMoney(targetAmount);
    targetSpan.appendChild(targetStrong);

    cardInfo.appendChild(savedSpan);
    cardInfo.appendChild(targetSpan);

    const progressContainer = document.createElement("div");
    progressContainer.className = "progress-container";

    const progressBar = document.createElement("div");
    progressBar.className = "progress-bar" + (isCompleted ? " completed" : "");
    progressBar.style.width = percent + "%";
    progressContainer.appendChild(progressBar);

    const cardBottom = document.createElement("div");
    cardBottom.className = "card-bottom";

    const statusSpan = document.createElement("span");
    if (isCompleted) {
        statusSpan.className = "status-done";
        statusSpan.textContent = "Đã đạt mục tiêu";
    } else {
        statusSpan.textContent = "Còn " + formatMoney(remaining);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const depositBtn = document.createElement("button");
    depositBtn.type = "button";
    depositBtn.className = "btn btn-sm";
    depositBtn.textContent = "+ Cập nhật";
    depositBtn.addEventListener("click", function () {
        openDepositModal(goal.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger btn-sm";
    deleteBtn.textContent = "Xóa";
    deleteBtn.addEventListener("click", function () {
        deleteGoal(goal.id);
    });

    actions.appendChild(depositBtn);
    actions.appendChild(deleteBtn);

    cardBottom.appendChild(statusSpan);
    cardBottom.appendChild(actions);

    card.appendChild(cardTop);
    card.appendChild(cardInfo);
    card.appendChild(progressContainer);
    card.appendChild(cardBottom);

    return card;
}

function renderGoals() {
    goalContainer.replaceChildren();
    updateSummary();

    if (goals.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Chưa có mục tiêu tiết kiệm nào. Hãy bấm + Tạo mục tiêu để bắt đầu.";
        goalContainer.appendChild(empty);
        return;
    }

    goals.forEach(function (goal) {
        goalContainer.appendChild(createGoalCard(goal));
    });
}

function deleteGoal(id) {
    if (confirm("Bạn có chắc chắn muốn xóa mục tiêu này?")) {
        goals = goals.filter(function (g) {
            return g.id !== id;
        });
        if (saveGoals()) {
            renderGoals();
        }
    }
}

window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY || event.key === "finmate_settings_v1" || event.key === null) {
        goals = loadGoals();
        renderGoals();
    }
});

updateCurrentMonth();
renderGoals();
