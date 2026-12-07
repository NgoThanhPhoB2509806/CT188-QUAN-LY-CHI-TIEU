// Kho lưu trữ dữ liệu trong trình duyệt
const GOALS_KEY = "qlct_savings_goals";
const TX_KEY = "transactions";
const SETTINGS_KEY = "qlct_settings";
const THEME_KEY = "qlct_theme";
const NAME_KEY = "qlct_user_name";

// Hàm dùng chung cho tất cả các trang
function toggleMenu() {
    var navbar = document.querySelector(".navbar");
    if (navbar) {
        navbar.classList.toggle("active");
    }
}

function formatMoney(amount) {
    var num = Math.round(Number(amount) || 0);
    return num.toLocaleString("vi-VN") + " đ";
}

function formatDate(value) {
    if (!value) return "-";
    var parts = String(value).split("-");
    return parts.length === 3 ? parts[2] + "/" + parts[1] + "/" + parts[0] : value;
}

function toDateString(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, "0");
    var d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
}

function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-").map(Number);
    var parsed = new Date(parts[0], parts[1] - 1, parts[2]);
    return parsed.getFullYear() === parts[0] &&
        parsed.getMonth() === parts[1] - 1 &&
        parsed.getDate() === parts[2];
}

function showErrorBox(elementId, message) {
    var box = elementId ? document.getElementById(elementId) : null;
    if (!box) return;
    box.textContent = message;
    box.classList.remove("hidden");
    box.classList.add("error");
}

function readJson(key, fallback, errorBoxId) {
    try {
        var raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
        showErrorBox(errorBoxId, "Không thể đọc dữ liệu đã lưu trong trình duyệt.");
        return fallback;
    }
}

function saveJson(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (err) {
        return false;
    }
}

function getValidTransactions(errorBoxId) {
    var list = readJson(TX_KEY, [], errorBoxId);
    if (!Array.isArray(list)) return [];
    var result = [];
    for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (!item || typeof item !== "object") continue;
        var amount = Number(item.amount);
        if (!isValidDate(item.date) || !Number.isFinite(amount) || amount <= 0) continue;
        if (item.type !== "income" && item.type !== "expense") continue;
        result.push({
            id: item.id !== undefined && item.id !== null && item.id !== "" ? item.id : Date.now() + i,
            date: item.date,
            type: item.type,
            category: String(item.category || "").trim() || "Chưa phân loại",
            description: String(item.description || item.note || "").trim(),
            amount: amount
        });
    }
    return result;
}

function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");
}

function updateHeaderUser() {
    var settings = readJson(SETTINGS_KEY, {});
    var savedName = String(settings.fullName || localStorage.getItem(NAME_KEY) || "").trim();
    var displayName = savedName || "Tài khoản";
    var initials = savedName
        ? savedName.split(/\s+/).map(function (p) { return p[0]; }).join("").slice(0, 2).toUpperCase()
        : "TK";

    var nameEl = document.getElementById("headerUserName");
    var avatarEl = document.getElementById("headerUserAvatar");
    if (nameEl) nameEl.textContent = displayName;
    if (avatarEl) {
        avatarEl.textContent = "";
        if (settings.avatarDataUrl) {
            var img = document.createElement("img");
            img.src = settings.avatarDataUrl;
            img.alt = "Ảnh đại diện";
            avatarEl.appendChild(img);
        } else {
            avatarEl.textContent = initials;
        }
    }
}

function initCommon() {
    var settings = readJson(SETTINGS_KEY, {});
    var theme = localStorage.getItem(THEME_KEY) || settings.theme || "light";
    applyTheme(theme);
    updateHeaderUser();
}

function csvCell(value) {
    var text = String(value === null || value === undefined ? "" : value);
    return '"' + text.replace(/"/g, '""') + '"';
}

function exportTransactionsCsv(list, filename) {
    var rows = [["Ngày", "Danh mục", "Mô tả", "Loại giao dịch", "Số tiền"]];
    for (var i = 0; i < list.length; i++) {
        var item = list[i];
        rows.push([
            item.date,
            item.category,
            item.description || "Không có",
            item.type === "income" ? "Thu nhập" : "Chi tiêu",
            item.amount
        ]);
    }
    var content = "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

// Trang Mục tiêu tiết kiệm (index.html)
var goals = [];
var activeDepositGoalId = null;

function openModal() {
    var modal = document.getElementById("goalModal");
    if (!modal) return;
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    var modal = document.getElementById("goalModal");
    var form = document.getElementById("goalForm");
    if (!modal || !form) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
    form.reset();
    document.getElementById("currentAmount").value = 0;
}

function openDepositModal(id) {
    var goal = goals.find(function (g) { return g.id === id; });
    var modal = document.getElementById("depositModal");
    if (!goal || !modal) return;
    activeDepositGoalId = id;
    document.getElementById("depositModalTitle").textContent = "Thêm tiền: " + goal.name;
    document.getElementById("depositAmount").value = "";
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeDepositModal() {
    var modal = document.getElementById("depositModal");
    var form = document.getElementById("depositForm");
    if (!modal || !form) return;
    modal.classList.remove("open");
    document.body.style.overflow = "";
    form.reset();
    activeDepositGoalId = null;
}

function addQuickAmount(value) {
    var input = document.getElementById("depositAmount");
    if (!input) return;
    input.value = (parseFloat(input.value) || 0) + value;
}

function handleOutsideClick(event, modalId) {
    if (event.target.id === modalId) {
        if (modalId === "goalModal") closeModal();
        if (modalId === "depositModal") closeDepositModal();
    }
}

function renderGoals() {
    var container = document.getElementById("goalContainer");
    if (!container) return;
    container.innerHTML = "";

    var totalSaved = 0;
    var totalTarget = 0;
    var totalCapped = 0;

    for (var i = 0; i < goals.length; i++) {
        var cur = Number(goals[i].currentAmount) || 0;
        var tgt = Number(goals[i].targetAmount) || 0;
        totalSaved += cur;
        totalTarget += tgt;
        if (tgt > 0) totalCapped += Math.min(Math.max(cur, 0), tgt);
    }

    var overallPercent = 0;
    if (totalTarget > 0) {
        overallPercent = Math.floor((totalCapped / totalTarget) * 100);
        if (totalCapped < totalTarget && overallPercent >= 100) overallPercent = 99;
        if (overallPercent > 100) overallPercent = 100;
    }

    document.getElementById("totalSaved").textContent = formatMoney(totalSaved);
    document.getElementById("totalTarget").textContent = formatMoney(totalTarget);
    document.getElementById("overallPercent").textContent = overallPercent + "%";
    document.getElementById("goalCountText").textContent = goals.length + " mục tiêu";

    if (goals.length === 0) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Chưa có mục tiêu tiết kiệm nào. Hãy bấm + Tạo mục tiêu để bắt đầu.";
        container.appendChild(empty);
        return;
    }

    goals.forEach(function (goal) {
        var current = Number(goal.currentAmount) || 0;
        var target = Number(goal.targetAmount) || 0;
        var isCompleted = current >= target && target > 0;
        var rawPercent = target > 0 ? Math.floor((current / target) * 100) : 0;
        var percent = isCompleted ? 100 : Math.min(Math.max(rawPercent, 0), 99);
        var remaining = Math.max(target - current, 0);

        var card = document.createElement("div");
        card.className = "goal-card" + (isCompleted ? " completed" : "");

        var top = document.createElement("div");
        top.className = "card-top";
        var h3 = document.createElement("h3");
        h3.textContent = goal.name;
        var badge = document.createElement("span");
        badge.className = "badge-percent" + (isCompleted ? " completed" : "");
        badge.textContent = isCompleted ? "Hoàn thành" : percent + "%";
        top.appendChild(h3);
        top.appendChild(badge);

        var info = document.createElement("div");
        info.className = "card-info";
        var s1 = document.createElement("span");
        s1.textContent = "Đã tiết kiệm: ";
        var st1 = document.createElement("strong");
        st1.textContent = formatMoney(current);
        s1.appendChild(st1);
        var s2 = document.createElement("span");
        s2.textContent = "Mục tiêu: ";
        var st2 = document.createElement("strong");
        st2.textContent = formatMoney(target);
        s2.appendChild(st2);
        info.appendChild(s1);
        info.appendChild(s2);

        var barWrap = document.createElement("div");
        barWrap.className = "progress-container";
        var bar = document.createElement("div");
        bar.className = "progress-bar" + (isCompleted ? " completed" : "");
        bar.style.width = percent + "%";
        barWrap.appendChild(bar);

        var bottom = document.createElement("div");
        bottom.className = "card-bottom";
        var status = document.createElement("span");
        if (isCompleted) {
            status.className = "status-done";
            status.textContent = "Đã đạt mục tiêu";
        } else {
            status.textContent = "Còn " + formatMoney(remaining);
        }

        var actions = document.createElement("div");
        actions.className = "card-actions";
        var addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "btn btn-sm";
        addBtn.textContent = "+ Cập nhật";
        addBtn.onclick = function () { openDepositModal(goal.id); };

        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger btn-sm";
        delBtn.textContent = "Xóa";
        delBtn.onclick = function () { deleteGoal(goal.id); };

        actions.appendChild(addBtn);
        actions.appendChild(delBtn);
        bottom.appendChild(status);
        bottom.appendChild(actions);

        card.appendChild(top);
        card.appendChild(info);
        card.appendChild(barWrap);
        card.appendChild(bottom);
        container.appendChild(card);
    });
}

function deleteGoal(id) {
    if (!confirm("Bạn có chắc chắn muốn xóa mục tiêu này?")) return;
    goals = goals.filter(function (g) { return g.id !== id; });
    saveJson(GOALS_KEY, goals);
    renderGoals();
}

function initGoalsPage() {
    var container = document.getElementById("goalContainer");
    if (!container) return;

    var raw = localStorage.getItem(GOALS_KEY);
    if (raw === null) {
        goals = [{ id: 1, name: "Quỹ dự phòng", targetAmount: 10000000, currentAmount: 2500000 }];
    } else {
        var parsed = readJson(GOALS_KEY, [], "storageError");
        goals = Array.isArray(parsed) ? parsed.filter(function (g) {
            return g && String(g.name || "").trim() &&
                Number.isFinite(Number(g.targetAmount)) && Number(g.targetAmount) > 0 &&
                Number.isFinite(Number(g.currentAmount)) && Number(g.currentAmount) >= 0;
        }).map(function (g, idx) {
            return {
                id: g.id !== undefined && g.id !== null && g.id !== "" ? g.id : Date.now() + idx,
                name: String(g.name).trim(),
                targetAmount: Number(g.targetAmount),
                currentAmount: Number(g.currentAmount)
            };
        }) : [];
    }

    var now = new Date();
    document.getElementById("currentMonth").textContent = "Tháng " + (now.getMonth() + 1) + "/" + now.getFullYear();

    document.getElementById("goalForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var name = document.getElementById("goalName").value.trim();
        var target = Number(document.getElementById("targetAmount").value);
        var current = Number(document.getElementById("currentAmount").value || 0);

        if (!name) return alert("Vui lòng nhập tên mục tiêu!");
        if (!Number.isFinite(target) || target <= 0) return alert("Số tiền mục tiêu phải lớn hơn 0!");
        if (!Number.isFinite(current) || current < 0) return alert("Số tiền hiện tại phải lớn hơn hoặc bằng 0!");

        goals.push({ id: Date.now(), name: name, targetAmount: target, currentAmount: current });
        if (!saveJson(GOALS_KEY, goals)) {
            goals.pop();
            return alert("Không thể lưu dữ liệu mục tiêu.");
        }
        renderGoals();
        closeModal();
    });

    document.getElementById("depositForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var amount = Number(document.getElementById("depositAmount").value);
        if (!Number.isFinite(amount) || amount <= 0) return alert("Số tiền cộng thêm phải lớn hơn 0!");

        var goal = goals.find(function (g) { return g.id === activeDepositGoalId; });
        if (!goal) return closeDepositModal();

        goal.currentAmount += amount;
        if (!saveJson(GOALS_KEY, goals)) {
            goal.currentAmount -= amount;
            return alert("Không thể lưu dữ liệu mục tiêu.");
        }
        renderGoals();
        closeDepositModal();
    });

    document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        if (document.getElementById("goalModal").classList.contains("open")) closeModal();
        if (document.getElementById("depositModal").classList.contains("open")) closeDepositModal();
    });

    renderGoals();
}

// Trang Lịch sử giao dịch (LSGD.html)
function initHistoryPage() {
    var listEl = document.getElementById("transactionList");
    if (!listEl) return;

    var transactions = getValidTransactions("storageError");
    var selectedId = null;
    var popup = document.getElementById("transactionPopup");
    var detailView = document.getElementById("detailView");
    var editView = document.getElementById("editView");

    function updateCategoryOptions() {
        var select = document.getElementById("categoryFilter");
        var oldVal = select.value;
        select.innerHTML = '<option value="all">Tất cả danh mục</option>';
        var categories = [];
        for (var i = 0; i < transactions.length; i++) {
            var cat = transactions[i].category;
            if (cat && categories.indexOf(cat) === -1) categories.push(cat);
        }
        categories.sort(function (a, b) { return a.localeCompare(b, "vi"); });
        for (var j = 0; j < categories.length; j++) {
            select.appendChild(new Option(categories[j], categories[j]));
        }
        if (categories.indexOf(oldVal) !== -1) select.value = oldVal;
    }

    function renderTransactions() {
        var keyword = document.getElementById("searchInput").value.trim().toLowerCase();
        var start = document.getElementById("startDate").value;
        var end = document.getElementById("endDate").value;
        var type = document.getElementById("typeFilter").value;
        var category = document.getElementById("categoryFilter").value;

        var filtered = transactions.slice().reverse().filter(function (item) {
            var text = (item.category + " " + item.description).toLowerCase();
            return (!keyword || text.indexOf(keyword) !== -1) &&
                (!start || item.date >= start) &&
                (!end || item.date <= end) &&
                (type === "all" || item.type === type) &&
                (category === "all" || item.category === category);
        }).sort(function (a, b) {
            return b.date.localeCompare(a.date);
        });

        listEl.innerHTML = "";
        var totalIncome = 0;
        var totalExpense = 0;

        filtered.forEach(function (item) {
            var tr = document.createElement("tr");
            var cells = [formatDate(item.date), item.category, item.description || "Không có"];
            cells.forEach(function (val) {
                var td = document.createElement("td");
                td.textContent = val;
                tr.appendChild(td);
            });

            var typeTd = document.createElement("td");
            var badge = document.createElement("span");
            badge.className = "type-badge " + item.type;
            badge.textContent = item.type === "income" ? "Thu nhập" : "Chi tiêu";
            typeTd.appendChild(badge);
            tr.appendChild(typeTd);

            var amountTd = document.createElement("td");
            amountTd.className = "text-right " + (item.type === "income" ? "income-text" : "expense-text");
            amountTd.textContent = (item.type === "income" ? "+ " : "- ") + formatMoney(item.amount);
            tr.appendChild(amountTd);

            var actionTd = document.createElement("td");
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-sm";
            btn.textContent = "Xem";
            btn.onclick = function () { showDetails(item.id); };
            actionTd.appendChild(btn);
            tr.appendChild(actionTd);

            listEl.appendChild(tr);
            if (item.type === "income") totalIncome += item.amount;
            else totalExpense += item.amount;
        });

        var balance = totalIncome - totalExpense;
        var balanceEl = document.getElementById("balanceTotal");
        document.getElementById("incomeTotal").textContent = formatMoney(totalIncome);
        document.getElementById("expenseTotal").textContent = formatMoney(totalExpense);
        balanceEl.textContent = formatMoney(balance);
        balanceEl.className = "summary-value " + (balance < 0 ? "expense-text" : "balance-text");
        document.getElementById("emptyMessage").classList.toggle("hidden", filtered.length > 0);
    }

    function showDetails(id) {
        var item = transactions.find(function (t) { return t.id === id; });
        if (!item) return;
        selectedId = id;
        document.getElementById("detailDate").textContent = formatDate(item.date);
        document.getElementById("detailType").textContent = item.type === "income" ? "Thu nhập" : "Chi tiêu";
        document.getElementById("detailCategory").textContent = item.category;
        document.getElementById("detailDescription").textContent = item.description || "Không có mô tả";
        document.getElementById("detailAmount").textContent = formatMoney(item.amount);
        detailView.classList.remove("hidden");
        editView.classList.add("hidden");
        popup.classList.add("open");
        document.body.style.overflow = "hidden";
    }

    function openEditForm(id) {
        document.getElementById("transactionForm").reset();
        selectedId = id;
        if (id === null) {
            document.getElementById("formTitle").textContent = "Thêm giao dịch";
            document.getElementById("transactionDate").value = toDateString(new Date());
            document.getElementById("transactionType").value = "expense";
        } else {
            var item = transactions.find(function (t) { return t.id === id; });
            if (!item) return;
            document.getElementById("formTitle").textContent = "Sửa giao dịch";
            document.getElementById("transactionDate").value = item.date;
            document.getElementById("transactionType").value = item.type;
            document.getElementById("transactionCategory").value = item.category;
            document.getElementById("transactionDescription").value = item.description;
            document.getElementById("transactionAmount").value = item.amount;
        }
        detailView.classList.add("hidden");
        editView.classList.remove("hidden");
        popup.classList.add("open");
        document.body.style.overflow = "hidden";
    }

    function closePopup() {
        popup.classList.remove("open");
        document.body.style.overflow = "";
        selectedId = null;
    }

    document.getElementById("transactionForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var date = document.getElementById("transactionDate").value;
        var category = document.getElementById("transactionCategory").value.trim();
        var amount = Number(document.getElementById("transactionAmount").value);

        if (!isValidDate(date)) return alert("Vui lòng chọn ngày hợp lệ.");
        if (!category) return alert("Vui lòng nhập danh mục.");
        if (!Number.isFinite(amount) || amount <= 0) return alert("Số tiền phải lớn hơn 0.");

        var item = {
            id: selectedId !== null ? selectedId : Date.now() + Math.random(),
            date: date,
            type: document.getElementById("transactionType").value,
            category: category,
            description: document.getElementById("transactionDescription").value.trim(),
            amount: amount
        };

        if (selectedId !== null) {
            transactions = transactions.map(function (oldItem) {
                return oldItem.id === selectedId ? item : oldItem;
            });
        } else {
            transactions.push(item);
        }

        if (!saveJson(TX_KEY, transactions)) return alert("Không thể lưu dữ liệu giao dịch.");
        updateCategoryOptions();
        renderTransactions();
        closePopup();
    });

    document.getElementById("addButton").onclick = function () { openEditForm(null); };
    document.getElementById("editButton").onclick = function () { openEditForm(selectedId); };
    document.getElementById("deleteButton").onclick = function () {
        if (!confirm("Bạn có chắc muốn xóa giao dịch này không?")) return;
        transactions = transactions.filter(function (t) { return t.id !== selectedId; });
        saveJson(TX_KEY, transactions);
        updateCategoryOptions();
        renderTransactions();
        closePopup();
    };
    document.getElementById("closePopupButton").onclick = closePopup;
    document.getElementById("closeEditButton").onclick = closePopup;
    document.getElementById("cancelEditButton").onclick = function () {
        if (selectedId !== null) showDetails(selectedId);
        else closePopup();
    };

    document.getElementById("searchInput").addEventListener("input", renderTransactions);
    document.getElementById("typeFilter").addEventListener("change", renderTransactions);
    document.getElementById("categoryFilter").addEventListener("change", renderTransactions);
    ["startDate", "endDate"].forEach(function (id) {
        document.getElementById(id).addEventListener("change", function () {
            var s = document.getElementById("startDate").value;
            var e = document.getElementById("endDate").value;
            if (s && e && s > e) {
                alert("Ngày bắt đầu không được lớn hơn ngày kết thúc.");
                return;
            }
            renderTransactions();
        });
    });

    document.getElementById("resetButton").onclick = function () {
        document.getElementById("searchInput").value = "";
        document.getElementById("startDate").value = "";
        document.getElementById("endDate").value = "";
        document.getElementById("typeFilter").value = "all";
        document.getElementById("categoryFilter").value = "all";
        renderTransactions();
    };

    popup.addEventListener("click", function (e) {
        if (e.target === popup) closePopup();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && popup.classList.contains("open")) closePopup();
    });

    updateCategoryOptions();
    renderTransactions();
}

// Trang Báo cáo thống kê (BCTK.html)
function initReportPage() {
    var tableBody = document.getElementById("transactionTable");
    if (!tableBody) return;

    var allTransactions = getValidTransactions("reportMessage");
    var currentData = [];
    var visibleTransactions = [];
    var currentPage = 1;
    var trendChart = null;
    var categoryChart = null;
    var colors = ["#1d4ed8", "#d97706", "#b91c1c", "#15803d", "#6d28d9", "#0f766e", "#0369a1", "#4d7c0f"];

    function getDateLabel() {
        var s = document.getElementById("startDate").value;
        var e = document.getElementById("endDate").value;
        if (!s && !e) return "Toàn thời gian";
        return (s ? formatDate(s) : "Đầu kỳ") + " - " + (e ? formatDate(e) : "Hiện tại");
    }

    function populateCategories() {
        var select = document.getElementById("categoryFilter");
        var list = [];
        for (var i = 0; i < allTransactions.length; i++) {
            var cat = allTransactions[i].category;
            if (list.indexOf(cat) === -1) list.push(cat);
        }
        list.sort(function (a, b) { return a.localeCompare(b, "vi"); });
        select.innerHTML = '<option value="all">Tất cả danh mục</option>';
        list.forEach(function (c) { select.appendChild(new Option(c, c)); });
    }

    function renderStats() {
        var income = 0;
        var expense = 0;
        var catTotals = {};

        currentData.forEach(function (item) {
            if (item.type === "income") income += item.amount;
            else {
                expense += item.amount;
                catTotals[item.category] = (catTotals[item.category] || 0) + item.amount;
            }
        });

        var balance = income - expense;
        var topCat = "Chưa có dữ liệu";
        var maxCat = 0;
        for (var key in catTotals) {
            if (catTotals[key] > maxCat) {
                maxCat = catTotals[key];
                topCat = key;
            }
        }

        var startVal = document.getElementById("startDate").value;
        var endVal = document.getElementById("endDate").value;
        var src = currentData.length ? currentData : allTransactions;
        var dates = src.map(function (t) { return t.date; }).sort();
        var first = startVal ? new Date(startVal + "T00:00:00") : (dates.length ? new Date(dates[0] + "T00:00:00") : null);
        var last = endVal ? new Date(endVal + "T00:00:00") : (dates.length ? new Date(dates[dates.length - 1] + "T00:00:00") : null);
        var days = (first && last) ? Math.max(1, Math.floor((last - first) / 86400000) + 1) : 0;

        document.getElementById("totalIncome").textContent = formatMoney(income);
        document.getElementById("totalExpense").textContent = formatMoney(expense);
        var balEl = document.getElementById("balance");
        balEl.textContent = formatMoney(balance);
        balEl.className = "summary-value " + (balance < 0 ? "expense-text" : "balance-text");
        document.getElementById("savingsRate").textContent = income > 0 ? ((balance / income) * 100).toFixed(1) + "%" : "-";
        document.getElementById("transactionCount").textContent = currentData.length.toLocaleString("vi-VN");
        document.getElementById("topExpenseCategory").textContent = topCat;
        document.getElementById("averageDailyExpense").textContent = formatMoney(days > 0 ? expense / days : 0);
        document.getElementById("trendCaption").textContent = getDateLabel();
    }

    function getFilteredRows() {
        var kw = document.getElementById("searchInput").value.trim().toLowerCase();
        var sortBy = document.getElementById("sortBy").value;
        var rows = currentData.filter(function (item) {
            if (!kw) return true;
            var text = (item.date + " " + formatDate(item.date) + " " + item.category + " " + item.description).toLowerCase();
            return text.indexOf(kw) !== -1;
        });

        rows.sort(function (a, b) {
            if (sortBy === "date-asc") return a.date.localeCompare(b.date);
            if (sortBy === "amount-desc") return b.amount - a.amount;
            if (sortBy === "amount-asc") return a.amount - b.amount;
            return b.date.localeCompare(a.date);
        });
        return rows;
    }

    function renderTable() {
        var results = getFilteredRows();
        visibleTransactions = results;
        var pageSize = Number(document.getElementById("pageSize").value);
        var pageCount = Math.ceil(results.length / pageSize);
        currentPage = Math.min(Math.max(currentPage, 1), Math.max(pageCount, 1));
        var startIdx = (currentPage - 1) * pageSize;
        var pageItems = results.slice(startIdx, startIdx + pageSize);

        tableBody.innerHTML = "";
        document.getElementById("emptyMessage").classList.toggle("hidden", results.length > 0);

        pageItems.forEach(function (item) {
            var tr = document.createElement("tr");
            var td1 = document.createElement("td");
            td1.textContent = formatDate(item.date);
            var td2 = document.createElement("td");
            td2.textContent = item.category;
            var td3 = document.createElement("td");
            td3.textContent = item.description || "Không có";
            var td4 = document.createElement("td");
            var badge = document.createElement("span");
            badge.className = "type-badge " + item.type;
            badge.textContent = item.type === "income" ? "Thu nhập" : "Chi tiêu";
            td4.appendChild(badge);
            var td5 = document.createElement("td");
            td5.className = "text-right " + (item.type === "income" ? "income-text" : "expense-text");
            td5.textContent = (item.type === "income" ? "+ " : "- ") + formatMoney(item.amount);
            tr.append(td1, td2, td3, td4, td5);
            tableBody.appendChild(tr);
        });

        var shownStart = results.length ? startIdx + 1 : 0;
        var shownEnd = Math.min(startIdx + pageSize, results.length);
        document.getElementById("paginationSummary").textContent = "Hiển thị " + shownStart + "-" + shownEnd + " trong " + results.length + " giao dịch";
        document.getElementById("pageInfo").textContent = (pageCount ? currentPage : 0) + " / " + pageCount;
        document.getElementById("tableSummary").textContent = results.length + " giao dịch (" + getDateLabel() + ")";
        document.getElementById("previousPageBtn").disabled = currentPage <= 1;
        document.getElementById("nextPageBtn").disabled = currentPage >= pageCount;
    }

    function renderCharts() {
        var canvas1 = document.getElementById("incomeExpenseChart");
        var canvas2 = document.getElementById("categoryChart");
        var empty1 = document.getElementById("trendEmpty");
        var empty2 = document.getElementById("categoryEmpty");
        var fb1 = document.getElementById("trendFallback");
        var fb2 = document.getElementById("categoryFallback");

        if (trendChart) { trendChart.destroy(); trendChart = null; }
        if (categoryChart) { categoryChart.destroy(); categoryChart = null; }

        if (!currentData.length) {
            canvas1.classList.add("hidden"); fb1.classList.add("hidden"); empty1.classList.remove("hidden");
        } else if (typeof Chart === "undefined") {
            canvas1.classList.add("hidden"); empty1.classList.add("hidden");
            fb1.textContent = "Không tải được biểu đồ khi chưa có mạng."; fb1.classList.remove("hidden");
        } else {
            empty1.classList.add("hidden"); fb1.classList.add("hidden"); canvas1.classList.remove("hidden");
            var buckets = {};
            var dates = currentData.map(function (t) { return t.date; }).sort();
            var sVal = document.getElementById("startDate").value || dates[0];
            var eVal = document.getElementById("endDate").value || dates[dates.length - 1];
            var days = Math.floor((new Date(eVal + "T00:00:00") - new Date(sVal + "T00:00:00")) / 86400000) + 1;
            var daily = days <= 45;

            currentData.forEach(function (item) {
                var key = daily ? item.date : item.date.slice(0, 7);
                if (!buckets[key]) buckets[key] = { income: 0, expense: 0 };
                buckets[key][item.type] += item.amount;
            });

            var keys = Object.keys(buckets).sort();
            var labels = keys.map(function (k) {
                return daily ? k.slice(8, 10) + "/" + k.slice(5, 7) : "Th " + k.slice(5, 7) + "/" + k.slice(2, 4);
            });
            var isDark = document.body.classList.contains("dark");
            trendChart = new Chart(canvas1, {
                type: "bar",
                data: {
                    labels: labels,
                    datasets: [
                        { label: "Thu nhập", data: keys.map(function (k) { return buckets[k].income; }), backgroundColor: isDark ? "#4ade80" : "#15803d" },
                        { label: "Chi tiêu", data: keys.map(function (k) { return buckets[k].expense; }), backgroundColor: isDark ? "#f87171" : "#b91c1c" }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { labels: { color: isDark ? "#cbd5e1" : "#475569" } } },
                    scales: {
                        x: { ticks: { color: isDark ? "#cbd5e1" : "#475569" } },
                        y: { beginAtZero: true, ticks: { color: isDark ? "#cbd5e1" : "#475569" } }
                    }
                }
            });
        }

        var expTotals = {};
        currentData.forEach(function (item) {
            if (item.type === "expense") expTotals[item.category] = (expTotals[item.category] || 0) + item.amount;
        });
        var expCats = Object.keys(expTotals).sort(function (a, b) { return expTotals[b] - expTotals[a]; });

        if (!expCats.length) {
            canvas2.classList.add("hidden"); fb2.classList.add("hidden"); empty2.classList.remove("hidden");
        } else if (typeof Chart === "undefined") {
            canvas2.classList.add("hidden"); empty2.classList.add("hidden");
            fb2.textContent = "Không tải được biểu đồ khi chưa có mạng."; fb2.classList.remove("hidden");
        } else {
            empty2.classList.add("hidden"); fb2.classList.add("hidden"); canvas2.classList.remove("hidden");
            var dark = document.body.classList.contains("dark");
            categoryChart = new Chart(canvas2, {
                type: "doughnut",
                data: {
                    labels: expCats,
                    datasets: [{
                        data: expCats.map(function (c) { return expTotals[c]; }),
                        backgroundColor: expCats.map(function (c, idx) { return colors[idx % colors.length]; }),
                        borderColor: dark ? "#1e293b" : "#ffffff",
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "bottom", labels: { color: dark ? "#cbd5e1" : "#475569" } } }
                }
            });
        }
    }

    function applyFilters() {
        var s = document.getElementById("startDate").value;
        var e = document.getElementById("endDate").value;
        var msg = document.getElementById("reportMessage");
        if (s && e && s > e) {
            msg.textContent = "Ngày bắt đầu không được lớn hơn ngày kết thúc.";
            msg.classList.remove("hidden");
            msg.classList.add("error");
            return;
        }
        msg.classList.add("hidden");

        var type = document.getElementById("typeFilter").value;
        var cat = document.getElementById("categoryFilter").value;
        currentData = allTransactions.filter(function (item) {
            return (!s || item.date >= s) && (!e || item.date <= e) &&
                (type === "all" || item.type === type) &&
                (cat === "all" || item.category === cat);
        });
        currentPage = 1;
        renderStats();
        renderTable();
        renderCharts();
    }

    function setPeriod(period) {
        var today = new Date();
        var from = null;
        var to = today;
        if (period === "month") from = new Date(today.getFullYear(), today.getMonth(), 1);
        else if (period === "last-month") {
            from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            to = new Date(today.getFullYear(), today.getMonth(), 0);
        } else if (period === "three-months") from = new Date(today.getFullYear(), today.getMonth() - 2, 1);
        else if (period === "year") from = new Date(today.getFullYear(), 0, 1);
        else if (period === "all") to = null;

        document.getElementById("startDate").value = from ? toDateString(from) : "";
        document.getElementById("endDate").value = to ? toDateString(to) : "";
        document.querySelectorAll(".period-button").forEach(function (btn) {
            btn.classList.toggle("active", btn.dataset.period === period);
        });
        applyFilters();
    }

    document.getElementById("filterBtn").onclick = applyFilters;
    document.getElementById("resetFiltersBtn").onclick = function () {
        document.getElementById("typeFilter").value = "all";
        document.getElementById("categoryFilter").value = "all";
        document.getElementById("searchInput").value = "";
        setPeriod("month");
    };
    document.getElementById("printBtn").onclick = function () { window.print(); };
    document.getElementById("exportBtn").onclick = function () {
        if (!visibleTransactions.length) return alert("Không có giao dịch phù hợp để xuất báo cáo.");
        exportTransactionsCsv(visibleTransactions, "bao-cao-thu-chi-" + toDateString(new Date()) + ".csv");
    };
    document.getElementById("typeFilter").addEventListener("change", applyFilters);
    document.getElementById("categoryFilter").addEventListener("change", applyFilters);
    document.getElementById("searchInput").addEventListener("input", function () { currentPage = 1; renderTable(); });
    document.getElementById("pageSize").addEventListener("change", function () { currentPage = 1; renderTable(); });
    document.getElementById("sortBy").addEventListener("change", function () { currentPage = 1; renderTable(); });
    document.getElementById("previousPageBtn").onclick = function () {
        if (currentPage > 1) { currentPage--; renderTable(); }
    };
    document.getElementById("nextPageBtn").onclick = function () {
        var pageCount = Math.ceil(getFilteredRows().length / Number(document.getElementById("pageSize").value));
        if (currentPage < pageCount) { currentPage++; renderTable(); }
    };
    document.querySelectorAll(".period-button").forEach(function (btn) {
        btn.onclick = function () { setPeriod(btn.dataset.period); };
    });
    ["startDate", "endDate"].forEach(function (id) {
        document.getElementById(id).addEventListener("change", function () {
            document.querySelectorAll(".period-button").forEach(function (b) { b.classList.remove("active"); });
            applyFilters();
        });
    });

    populateCategories();
    setPeriod("month");
}

// Trang Cài đặt (settings.html)
function initSettingsPage() {
    var form = document.getElementById("settingsForm");
    if (!form) return;

    var fullNameInput = document.getElementById("fullName");
    var emailInput = document.getElementById("email");
    var phoneInput = document.getElementById("phone");
    var bioInput = document.getElementById("profileNote");
    var avatarPreview = document.getElementById("avatarPreview");
    var avatarUpload = document.getElementById("avatarUpload");
    var toast = document.getElementById("toast");
    var currentAvatar = "";
    var toastTimer = null;

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add("visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove("visible"); }, 2500);
    }

    function renderAvatar() {
        var name = fullNameInput.value.trim();
        var initials = name ? name.split(/\s+/).map(function (p) { return p[0]; }).join("").slice(0, 2).toUpperCase() : "TK";
        avatarPreview.textContent = "";
        if (currentAvatar) {
            var img = document.createElement("img");
            img.src = currentAvatar;
            img.alt = "Ảnh đại diện";
            avatarPreview.appendChild(img);
        } else {
            avatarPreview.textContent = initials;
        }
    }

    var saved = readJson(SETTINGS_KEY, {}, "settingsError");
    var theme = saved.theme || localStorage.getItem(THEME_KEY) || "light";
    fullNameInput.value = saved.fullName !== undefined ? saved.fullName : (localStorage.getItem(NAME_KEY) || "");
    emailInput.value = saved.email || "";
    phoneInput.value = saved.phone || "";
    bioInput.value = saved.profileNote || "";
    currentAvatar = saved.avatarDataUrl || "";
    document.querySelectorAll('input[name="theme"]').forEach(function (r) {
        r.checked = r.value === (theme === "dark" ? "dark" : "light");
    });
    renderAvatar();

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        var checked = document.querySelector('input[name="theme"]:checked');
        var next = readJson(SETTINGS_KEY, {});
        next.fullName = fullNameInput.value.trim();
        next.email = emailInput.value.trim();
        next.phone = phoneInput.value.trim();
        next.profileNote = bioInput.value.trim();
        next.theme = checked ? checked.value : "light";
        next.avatarDataUrl = currentAvatar;

        if (!saveJson(SETTINGS_KEY, next)) return alert("Không thể lưu cài đặt.");
        if (next.fullName) localStorage.setItem(NAME_KEY, next.fullName);
        else localStorage.removeItem(NAME_KEY);
        localStorage.setItem(THEME_KEY, next.theme);
        applyTheme(next.theme);
        updateHeaderUser();
        renderAvatar();
        showToast("Đã lưu thay đổi vào trình duyệt.");
    });

    document.querySelectorAll('input[name="theme"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
            if (!radio.checked) return;
            var t = radio.value === "dark" ? "dark" : "light";
            var data = readJson(SETTINGS_KEY, {});
            data.theme = t;
            saveJson(SETTINGS_KEY, data);
            localStorage.setItem(THEME_KEY, t);
            applyTheme(t);
        });
    });

    avatarUpload.addEventListener("change", function (e) {
        var file = e.target.files[0];
        if (!file) return;
        if ((file.type !== "image/jpeg" && file.type !== "image/png") || file.size > 2 * 1024 * 1024) {
            showToast("Vui lòng chọn ảnh JPG hoặc PNG tối đa 2 MB.");
            e.target.value = "";
            return;
        }
        var reader = new FileReader();
        reader.onload = function () {
            currentAvatar = reader.result;
            var data = readJson(SETTINGS_KEY, {});
            data.avatarDataUrl = currentAvatar;
            if (!saveJson(SETTINGS_KEY, data)) return showToast("Không thể lưu ảnh vào localStorage.");
            renderAvatar();
            updateHeaderUser();
            showToast("Đã cập nhật ảnh đại diện.");
        };
        reader.readAsDataURL(file);
    });

    document.getElementById("removeAvatarBtn").onclick = function () {
        currentAvatar = "";
        avatarUpload.value = "";
        var data = readJson(SETTINGS_KEY, {});
        data.avatarDataUrl = "";
        saveJson(SETTINGS_KEY, data);
        renderAvatar();
        updateHeaderUser();
        showToast("Đã xóa ảnh đại diện.");
    };

    document.getElementById("exportCsvBtn").onclick = function () {
        var list = getValidTransactions();
        if (!list.length) return showToast("Chưa có giao dịch nào để xuất CSV.");
        exportTransactionsCsv(list, "quan-ly-chi-tieu-giao-dich.csv");
        showToast("Đã xuất tệp CSV giao dịch.");
    };

    document.getElementById("clearDataBtn").onclick = function () {
        if (!confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử giao dịch và mục tiêu tiết kiệm không?")) return;
        localStorage.removeItem(TX_KEY);
        localStorage.setItem(GOALS_KEY, "[]");
        showToast("Đã xóa dữ liệu giao dịch và mục tiêu tiết kiệm.");
    };
}

document.addEventListener("DOMContentLoaded", function () {
    initCommon();
    initGoalsPage();
    initHistoryPage();
    initReportPage();
    initSettingsPage();
});
