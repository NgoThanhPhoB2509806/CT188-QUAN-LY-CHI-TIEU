// Dùng cùng khóa với trang báo cáo.
const STORAGE_KEY = "transactions";

// Đọc giao dịch đã lưu trong trình duyệt.
let transactions = [];

try {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

    if (Array.isArray(savedData)) {
        transactions = savedData;
    }
} catch (error) {
    transactions = [];
}

// Thêm mã cho giao dịch cũ nếu chưa có mã.
transactions.forEach(function (item) {
    if (!item.id) {
        item.id = Date.now() + Math.random();
    }
});

let selectedId = null;

const popup = document.getElementById("transactionPopup");
const detailView = document.getElementById("detailView");
const editView = document.getElementById("editView");
const transactionList = document.getElementById("transactionList");

// Lưu mảng giao dịch vào localStorage.
function saveTransactions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Định dạng số tiền.
function formatMoney(amount) {
    return Number(amount).toLocaleString("vi-VN") + " ₫";
}

// Hiển thị ngày theo dạng ngày/tháng/năm.
function formatDate(date) {
    return date.split("-").reverse().join("/");
}

// Lấy các giao dịch phù hợp với từ khóa và bộ lọc.
function getFilteredTransactions() {
    const keyword = document
        .getElementById("searchInput")
        .value.toLowerCase();

    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const selectedType = document.getElementById("typeFilter").value;
    const selectedCategory = document.getElementById("categoryFilter").value;

    return transactions.filter(function (item) {
        const searchableText =
            (item.category + " " + (item.description || "")).toLowerCase();

        const matchesSearch = searchableText.includes(keyword);
        const matchesStartDate = !startDate || item.date >= startDate;
        const matchesEndDate = !endDate || item.date <= endDate;
        const matchesType =
            selectedType === "all" || item.type === selectedType;
        const matchesCategory =
            selectedCategory === "all" ||
            item.category === selectedCategory;

        return matchesSearch &&
            matchesStartDate &&
            matchesEndDate &&
            matchesType &&
            matchesCategory;
    });
}

// Cập nhật các lựa chọn danh mục theo dữ liệu hiện có.
function updateCategoryOptions() {
    const select = document.getElementById("categoryFilter");
    const oldValue = select.value;

    select.innerHTML = '<option value="all">Tất cả danh mục</option>';

    const categories = [];

    transactions.forEach(function (item) {
        if (!categories.includes(item.category)) {
            categories.push(item.category);
        }
    });

    categories.sort();

    categories.forEach(function (category) {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    });

    if (categories.includes(oldValue)) {
        select.value = oldValue;
    }
}

// Tạo một ô và thêm vào một dòng của bảng.
function addCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.appendChild(cell);
    return cell;
}

// Hiển thị bảng và cập nhật tổng thu, tổng chi, số dư.
function renderTransactions() {
    const list = getFilteredTransactions();
    transactionList.innerHTML = "";

    let totalIncome = 0;
    let totalExpense = 0;

    list.forEach(function (item) {
        const row = document.createElement("tr");

        addCell(row, formatDate(item.date));
        addCell(row, item.category);
        addCell(row, item.description || "—");

        const typeText = item.type === "income" ? "Thu" : "Chi";
        const typeCell = addCell(row, typeText);
        typeCell.className =
            item.type === "income" ? "income-text" : "expense-text";

        const sign = item.type === "income" ? "+ " : "− ";
        const amountCell = addCell(
            row,
            sign + formatMoney(item.amount)
        );
        amountCell.className =
            "text-right " +
            (item.type === "income" ? "income-text" : "expense-text");

        const actionCell = document.createElement("td");
        const detailButton = document.createElement("button");
        detailButton.textContent = "Xem";
        detailButton.addEventListener("click", function () {
            showDetails(item.id);
        });

        actionCell.appendChild(detailButton);
        row.appendChild(actionCell);
        transactionList.appendChild(row);

        if (item.type === "income") {
            totalIncome += Number(item.amount);
        } else {
            totalExpense += Number(item.amount);
        }
    });

    document.getElementById("incomeTotal").textContent =
        formatMoney(totalIncome);
    document.getElementById("expenseTotal").textContent =
        formatMoney(totalExpense);
    document.getElementById("balanceTotal").textContent =
        formatMoney(totalIncome - totalExpense);

    document.getElementById("emptyMessage").classList.toggle(
        "hidden",
        list.length > 0
    );
}

// Mở popup và hiển thị thông tin giao dịch.
function showDetails(id) {
    const item = transactions.find(function (transaction) {
        return transaction.id === id;
    });

    if (!item) {
        return;
    }

    selectedId = id;

    document.getElementById("detailDate").textContent =
        formatDate(item.date);
    document.getElementById("detailType").textContent =
        item.type === "income" ? "Thu nhập" : "Chi tiêu";
    document.getElementById("detailCategory").textContent =
        item.category;
    document.getElementById("detailDescription").textContent =
        item.description || "Không có mô tả";
    document.getElementById("detailAmount").textContent =
        formatMoney(item.amount);

    detailView.classList.remove("hidden");
    editView.classList.add("hidden");
    popup.classList.remove("hidden");
}

// Mở biểu mẫu để thêm hoặc chỉnh sửa.
function openEditForm(id) {
    const form = document.getElementById("transactionForm");
    form.reset();

    selectedId = id;

    if (id === null) {
        document.getElementById("formTitle").textContent = "Thêm giao dịch";

        const today = new Date();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        document.getElementById("transactionDate").value =
            `${today.getFullYear()}-${month}-${day}`;
        document.getElementById("transactionType").value = "expense";
    } else {
        const item = transactions.find(function (transaction) {
            return transaction.id === id;
        });

        if (!item) {
            return;
        }

        document.getElementById("formTitle").textContent = "Sửa giao dịch";
        document.getElementById("transactionDate").value = item.date;
        document.getElementById("transactionType").value = item.type;
        document.getElementById("transactionCategory").value = item.category;
        document.getElementById("transactionDescription").value =
            item.description || "";
        document.getElementById("transactionAmount").value = item.amount;
    }

    detailView.classList.add("hidden");
    editView.classList.remove("hidden");
    popup.classList.remove("hidden");
}

// Đóng popup.
function closePopup() {
    popup.classList.add("hidden");
    selectedId = null;
}

// Xóa giao dịch đang mở.
function deleteSelectedTransaction() {
    if (!confirm("Bạn có chắc muốn xóa giao dịch này không?")) {
        return;
    }

    transactions = transactions.filter(function (item) {
        return item.id !== selectedId;
    });

    saveTransactions();
    updateCategoryOptions();
    renderTransactions();
    closePopup();
}

// Lưu giao dịch mới hoặc các thay đổi.
document
    .getElementById("transactionForm")
    .addEventListener("submit", function (event) {
        event.preventDefault();

        const amount = Number(
            document.getElementById("transactionAmount").value
        );

        if (amount <= 0) {
            alert("Số tiền phải lớn hơn 0.");
            return;
        }

        const item = {
            id: selectedId || Date.now() + Math.random(),
            date: document.getElementById("transactionDate").value,
            type: document.getElementById("transactionType").value,
            category: document
                .getElementById("transactionCategory")
                .value.trim(),
            description: document
                .getElementById("transactionDescription")
                .value.trim(),
            amount: amount
        };

        if (selectedId) {
            transactions = transactions.map(function (oldItem) {
                return oldItem.id === selectedId ? item : oldItem;
            });
        } else {
            transactions.push(item);
        }

        saveTransactions();
        updateCategoryOptions();
        renderTransactions();
        closePopup();
    });

// Nút thêm giao dịch.
document.getElementById("addButton").addEventListener("click", function () {
    openEditForm(null);
});

// Nút sửa trong popup chi tiết.
document.getElementById("editButton").addEventListener("click", function () {
    openEditForm(selectedId);
});

// Nút xóa trong popup chi tiết.
document
    .getElementById("deleteButton")
    .addEventListener("click", deleteSelectedTransaction);

// Nút đóng popup và nút hủy chỉnh sửa.
document
    .getElementById("closePopupButton")
    .addEventListener("click", closePopup);

document
    .getElementById("cancelEditButton")
    .addEventListener("click", function () {
        if (selectedId) {
            showDetails(selectedId);
        } else {
            closePopup();
        }
    });

// Cập nhật bảng khi tìm kiếm hoặc đổi bộ lọc.
["searchInput", "startDate", "endDate", "typeFilter", "categoryFilter"]
    .forEach(function (id) {
        document.getElementById(id).addEventListener("input", renderTransactions);
        document.getElementById(id).addEventListener("change", renderTransactions);
    });

// Xóa các bộ lọc đã chọn.
document.getElementById("resetButton").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("startDate").value = "";
    document.getElementById("endDate").value = "";
    document.getElementById("typeFilter").value = "all";
    document.getElementById("categoryFilter").value = "all";

    renderTransactions();
});

// Bấm vào vùng tối bên ngoài popup để đóng.
popup.addEventListener("click", function (event) {
    if (event.target === popup) {
        closePopup();
    }
});

// Khởi tạo trang.
updateCategoryOptions();
renderTransactions();