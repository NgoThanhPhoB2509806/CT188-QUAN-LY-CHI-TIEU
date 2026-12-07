const STORAGE_KEY = "transactions";

let transactions = [];
let hasStorageReadError = false;
let selectedId = null;

const popup = document.getElementById("transactionPopup");
const detailView = document.getElementById("detailView");
const editView = document.getElementById("editView");
const transactionList = document.getElementById("transactionList");
const storageErrorBox = document.getElementById("storageError");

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

function loadTransactions() {
    hasStorageReadError = false;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) {
            transactions = [];
            clearStorageError();
            return;
        }
        const savedData = JSON.parse(raw);
        if (!Array.isArray(savedData)) {
            throw new Error("Dữ liệu giao dịch không đúng định dạng danh sách.");
        }
        transactions = savedData;
        transactions.forEach(function (item) {
            if (!item.id) {
                item.id = Date.now() + Math.random();
            }
        });
        clearStorageError();
    } catch (error) {
        hasStorageReadError = true;
        transactions = [];
        showStorageError("Không thể đọc dữ liệu giao dịch đã lưu trong trình duyệt.");
    }
}

function saveTransactions() {
    if (hasStorageReadError) {
        alert("Dữ liệu cũ trong trình duyệt đang bị lỗi, không thể tự động ghi đè.");
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
        clearStorageError();
        return true;
    } catch (error) {
        showStorageError("Không thể lưu giao dịch vào bộ nhớ trình duyệt.");
        alert("Không thể lưu dữ liệu giao dịch.");
        return false;
    }
}

function formatMoney(amount) {
    if (window.FinMateCommon) {
        return window.FinMateCommon.formatMoney(amount);
    }
    return Number(amount || 0).toLocaleString("vi-VN") + " đ";
}

function formatDate(date) {
    if (!date) return "-";
    return String(date).split("-").reverse().join("/");
}

function getFilteredTransactions() {
    const keyword = document.getElementById("searchInput").value.trim().toLowerCase();
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const selectedType = document.getElementById("typeFilter").value;
    const selectedCategory = document.getElementById("categoryFilter").value;

    return transactions
        .filter(function (item) {
            const searchableText = ((item.category || "") + " " + (item.description || "")).toLowerCase();
            const matchesSearch = searchableText.includes(keyword);
            const matchesStartDate = !startDate || item.date >= startDate;
            const matchesEndDate = !endDate || item.date <= endDate;
            const matchesType = selectedType === "all" || item.type === selectedType;
            const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;

            return matchesSearch && matchesStartDate && matchesEndDate && matchesType && matchesCategory;
        })
        .sort(function (a, b) {
            return String(b.date || "").localeCompare(String(a.date || ""));
        });
}

function updateCategoryOptions() {
    const select = document.getElementById("categoryFilter");
    const oldValue = select.value;
    select.replaceChildren(new Option("Tất cả danh mục", "all"));

    const categories = [];
    transactions.forEach(function (item) {
        if (item.category && !categories.includes(item.category)) {
            categories.push(item.category);
        }
    });
    categories.sort(function (a, b) {
        return a.localeCompare(b, "vi");
    });

    categories.forEach(function (category) {
        select.appendChild(new Option(category, category));
    });

    if (categories.includes(oldValue)) {
        select.value = oldValue;
    }
}

function addCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.appendChild(cell);
    return cell;
}

function renderTransactions() {
    const list = getFilteredTransactions();
    transactionList.replaceChildren();

    let totalIncome = 0;
    let totalExpense = 0;

    list.forEach(function (item) {
        const row = document.createElement("tr");

        addCell(row, formatDate(item.date));
        addCell(row, item.category);
        addCell(row, item.description || "Không có");

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "type-badge " + (item.type === "income" ? "income" : "expense");
        badge.textContent = item.type === "income" ? "Thu" : "Chi";
        typeCell.appendChild(badge);
        row.appendChild(typeCell);

        const sign = item.type === "income" ? "+ " : "- ";
        const amountCell = addCell(row, sign + formatMoney(item.amount));
        amountCell.className = "text-right " + (item.type === "income" ? "income-text" : "expense-text");

        const actionCell = document.createElement("td");
        const detailButton = document.createElement("button");
        detailButton.type = "button";
        detailButton.className = "btn btn-sm";
        detailButton.textContent = "Xem";
        detailButton.addEventListener("click", function () {
            showDetails(item.id);
        });
        actionCell.appendChild(detailButton);
        row.appendChild(actionCell);

        transactionList.appendChild(row);

        if (item.type === "income") {
            totalIncome += Number(item.amount) || 0;
        } else {
            totalExpense += Number(item.amount) || 0;
        }
    });

    document.getElementById("incomeTotal").textContent = formatMoney(totalIncome);
    document.getElementById("expenseTotal").textContent = formatMoney(totalExpense);
    document.getElementById("balanceTotal").textContent = formatMoney(totalIncome - totalExpense);
    document.getElementById("emptyMessage").classList.toggle("hidden", list.length > 0);
}

function showDetails(id) {
    const item = transactions.find(function (transaction) {
        return transaction.id === id;
    });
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
}

function openEditForm(id) {
    const form = document.getElementById("transactionForm");
    form.reset();
    selectedId = id;

    if (id === null) {
        document.getElementById("formTitle").textContent = "Thêm giao dịch";
        const today = new Date();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");
        document.getElementById("transactionDate").value = today.getFullYear() + "-" + month + "-" + day;
        document.getElementById("transactionType").value = "expense";
    } else {
        const item = transactions.find(function (transaction) {
            return transaction.id === id;
        });
        if (!item) return;

        document.getElementById("formTitle").textContent = "Sửa giao dịch";
        document.getElementById("transactionDate").value = item.date;
        document.getElementById("transactionType").value = item.type;
        document.getElementById("transactionCategory").value = item.category;
        document.getElementById("transactionDescription").value = item.description || "";
        document.getElementById("transactionAmount").value = item.amount;
    }

    detailView.classList.add("hidden");
    editView.classList.remove("hidden");
    popup.classList.add("open");
}

function closePopup() {
    popup.classList.remove("open");
    selectedId = null;
}

function deleteSelectedTransaction() {
    if (!confirm("Bạn có chắc muốn xóa giao dịch này không?")) return;

    const previous = transactions.slice();
    transactions = transactions.filter(function (item) {
        return item.id !== selectedId;
    });

    if (saveTransactions()) {
        updateCategoryOptions();
        renderTransactions();
        closePopup();
    } else {
        transactions = previous;
    }
}

document.getElementById("transactionForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const category = document.getElementById("transactionCategory").value.trim();
    const amount = Number(document.getElementById("transactionAmount").value);

    if (!category) {
        alert("Vui lòng nhập danh mục.");
        return;
    }

    if (isNaN(amount) || amount <= 0) {
        alert("Số tiền phải lớn hơn 0.");
        return;
    }

    const item = {
        id: selectedId || Date.now() + Math.random(),
        date: document.getElementById("transactionDate").value,
        type: document.getElementById("transactionType").value,
        category: category,
        description: document.getElementById("transactionDescription").value.trim(),
        amount: amount
    };

    const previous = transactions.slice();
    if (selectedId) {
        transactions = transactions.map(function (oldItem) {
            return oldItem.id === selectedId ? item : oldItem;
        });
    } else {
        transactions.push(item);
    }

    if (saveTransactions()) {
        updateCategoryOptions();
        renderTransactions();
        closePopup();
    } else {
        transactions = previous;
    }
});

document.getElementById("addButton").addEventListener("click", function () {
    openEditForm(null);
});

document.getElementById("editButton").addEventListener("click", function () {
    openEditForm(selectedId);
});

document.getElementById("deleteButton").addEventListener("click", deleteSelectedTransaction);
document.getElementById("closePopupButton").addEventListener("click", closePopup);
document.getElementById("closeEditButton").addEventListener("click", closePopup);

document.getElementById("cancelEditButton").addEventListener("click", function () {
    if (selectedId) {
        showDetails(selectedId);
    } else {
        closePopup();
    }
});

["searchInput", "startDate", "endDate", "typeFilter", "categoryFilter"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderTransactions);
    document.getElementById(id).addEventListener("change", renderTransactions);
});

document.getElementById("resetButton").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("startDate").value = "";
    document.getElementById("endDate").value = "";
    document.getElementById("typeFilter").value = "all";
    document.getElementById("categoryFilter").value = "all";
    renderTransactions();
});

popup.addEventListener("click", function (event) {
    if (event.target === popup) {
        closePopup();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && popup.classList.contains("open")) {
        closePopup();
    }
});

window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY || event.key === "finmate_settings_v1" || event.key === null) {
        loadTransactions();
        updateCategoryOptions();
        renderTransactions();
    }
});

loadTransactions();
updateCategoryOptions();
renderTransactions();
