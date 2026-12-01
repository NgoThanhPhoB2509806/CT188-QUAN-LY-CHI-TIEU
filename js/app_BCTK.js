/* =====================================================
   BÁO CÁO & PHÂN TÍCH
===================================================== */

const STORAGE_KEY = "transactions";
const CHART_COLORS = [
    "#5575e8", "#f0ad4e", "#eb6974", "#39ae83",
    "#9168d9", "#e27ab0", "#35a9c5", "#9abf4b",
    "#607d9b", "#e1895f", "#7180d8", "#70b7a4"
];

let allTransactions = [];
let currentData = [];
let visibleTransactions = [];
let currentPage = 1;
let incomeExpenseChart = null;
let categoryChart = null;
let dataWarning = "";

const moneyFormatter = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0
});

function formatMoney(amount) {
    return moneyFormatter.format(amount);
}

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    if (!value) return "—";
    const parts = value.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

function showMessage(message, type) {
    const element = document.getElementById("reportMessage");
    if (!element) return;
    element.textContent = message;
    element.classList.remove("d-none", "error");
    if (type === "error") element.classList.add("error");
}

function clearMessage() {
    const element = document.getElementById("reportMessage");
    if (element) element.classList.add("d-none");
}

function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00`);
    return !Number.isNaN(parsed.getTime()) && localDateString(parsed) === value;
}

function normalizeTransaction(item) {
    if (!item || typeof item !== "object") return null;

    const amount = Number(item.amount);
    if (
        !isValidDate(item.date) ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        (item.type !== "income" && item.type !== "expense")
    ) {
        return null;
    }

    return {
        date: item.date,
        category: String(item.category || "Chưa phân loại"),
        description: String(item.description || item.note || "—"),
        type: item.type,
        amount
    };
}

function loadTransactions() {
    dataWarning = "";
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === null) {
            allTransactions = [];
            return;
        }

        const parsed = JSON.parse(stored);
        if (!Array.isArray(parsed)) {
            throw new Error("Dữ liệu giao dịch phải là một danh sách.");
        }

        const normalized = parsed.map(normalizeTransaction);
        const invalidCount = normalized.filter(item => item === null).length;
        allTransactions = normalized.filter(item => item !== null);

        if (invalidCount > 0) {
            dataWarning = `Có ${invalidCount} giao dịch không hợp lệ nên đã được bỏ qua khỏi báo cáo.`;
        }
    } catch (error) {
        console.error("Không thể đọc dữ liệu giao dịch:", error);
        allTransactions = [];
        dataWarning = "Không thể đọc dữ liệu giao dịch trên thiết bị. Hãy kiểm tra dữ liệu đã lưu trong trình duyệt.";
    }
}

function totalForType(data, type) {
    return data.reduce((total, item) => total + (item.type === type ? item.amount : 0), 0);
}

function calculateStatistics(data) {
    const income = totalForType(data, "income");
    const expense = totalForType(data, "expense");
    const balance = income - expense;
    const savingsRate = income > 0 ? (balance / income) * 100 : 0;
    const categoryTotals = new Map();

    data.forEach(item => {
        if (item.type === "expense") {
            categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + item.amount);
        }
    });

    const topCategory = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1])[0];
    const dateSpan = getSelectedDayCount();

    return {
        income,
        expense,
        balance,
        savingsRate,
        topCategory: topCategory ? topCategory[0] : "Chưa có dữ liệu",
        averageDailyExpense: dateSpan > 0 ? expense / dateSpan : 0
    };
}

function getSelectedDayCount() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    const dateData = allTransactions;
    let first = start ? new Date(`${start}T00:00:00`) : null;
    let last = end ? new Date(`${end}T00:00:00`) : null;

    if (!first && dateData.length) {
        const earliest = dateData.reduce((value, item) => item.date < value ? item.date : value, dateData[0].date);
        first = new Date(`${earliest}T00:00:00`);
    }
    if (!last && dateData.length) {
        const latest = dateData.reduce((value, item) => item.date > value ? item.date : value, dateData[0].date);
        last = new Date(`${latest}T00:00:00`);
    }
    if (!first || !last) return 0;

    return Math.max(1, Math.floor((last.getTime() - first.getTime()) / 86400000) + 1);
}

function renderStatistics(data) {
    const statistics = calculateStatistics(data);
    document.getElementById("totalIncome").textContent = formatMoney(statistics.income);
    document.getElementById("totalExpense").textContent = formatMoney(statistics.expense);

    const balance = document.getElementById("balance");
    balance.textContent = formatMoney(statistics.balance);
    balance.classList.toggle("negative", statistics.balance < 0);

    document.getElementById("savingsRate").textContent = `${statistics.savingsRate.toFixed(1)}%`;
    document.getElementById("transactionCount").textContent = new Intl.NumberFormat("vi-VN").format(data.length);
    document.getElementById("topExpenseCategory").textContent = statistics.topCategory;
    document.getElementById("averageDailyExpense").textContent = formatMoney(statistics.averageDailyExpense);
    renderPeriodComparisons(statistics);
}

function getPreviousPeriodRange() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    if (!start || !end) return null;

    const dayMilliseconds = 86400000;
    const startTime = Date.parse(`${start}T00:00:00Z`);
    const endTime = Date.parse(`${end}T00:00:00Z`);
    const periodLength = Math.floor((endTime - startTime) / dayMilliseconds) + 1;
    const previousEndTime = startTime - dayMilliseconds;
    const previousStartTime = previousEndTime - (periodLength - 1) * dayMilliseconds;

    return {
        start: new Date(previousStartTime).toISOString().slice(0, 10),
        end: new Date(previousEndTime).toISOString().slice(0, 10)
    };
}

function renderComparison(elementId, currentValue, previousValue, metric) {
    const element = document.getElementById(elementId);
    element.className = "comparison-note";

    if (!document.getElementById("startDate").value && !document.getElementById("endDate").value) {
        element.textContent = "Không áp dụng với toàn thời gian";
        return;
    }

    if (!document.getElementById("startDate").value || !document.getElementById("endDate").value) {
        element.textContent = "Chọn đủ ngày để so sánh kỳ trước";
        return;
    }

    if (currentValue === previousValue) {
        element.textContent = "Không đổi so với kỳ trước";
        return;
    }

    const difference = currentValue - previousValue;
    const isPositive = metric === "expense" ? difference < 0 : difference > 0;
    element.classList.add(isPositive ? "positive" : "negative");

    if (previousValue === 0) {
        element.textContent = `Mới phát sinh · ${formatMoney(Math.abs(difference))}`;
        return;
    }

    const percentage = Math.round(Math.abs(difference) / Math.abs(previousValue) * 100);
    const sign = difference > 0 ? "+" : "−";
    const arrow = difference > 0 ? "↑" : "↓";
    element.textContent = `${arrow} ${percentage}% · ${sign}${formatMoney(Math.abs(difference))} so với kỳ trước`;
}

function renderPeriodComparisons(currentStatistics) {
    const previousPeriod = getPreviousPeriodRange();
    if (!previousPeriod) {
        ["incomeComparison", "expenseComparison", "balanceComparison", "savingsComparison"]
            .forEach(id => renderComparison(id, 0, 0, "neutral"));
        return;
    }

    const type = document.getElementById("typeFilter").value;
    const category = document.getElementById("categoryFilter").value;
    const previousData = allTransactions.filter(item =>
        item.date >= previousPeriod.start &&
        item.date <= previousPeriod.end &&
        (type === "all" || item.type === type) &&
        (category === "all" || item.category === category)
    );
    const previousIncome = totalForType(previousData, "income");
    const previousExpense = totalForType(previousData, "expense");
    const previousBalance = previousIncome - previousExpense;
    const previousSavingsRate = previousIncome > 0
        ? (previousBalance / previousIncome) * 100
        : 0;

    renderComparison("incomeComparison", currentStatistics.income, previousIncome, "income");
    renderComparison("expenseComparison", currentStatistics.expense, previousExpense, "expense");
    renderComparison("balanceComparison", currentStatistics.balance, previousBalance, "balance");
    renderComparison("savingsComparison", currentStatistics.savingsRate, previousSavingsRate, "savings");
}

function populateCategoryFilter() {
    const select = document.getElementById("categoryFilter");
    const selected = select.value;
    const categories = [...new Set(allTransactions.map(item => item.category))]
        .sort((a, b) => a.localeCompare(b, "vi"));

    select.replaceChildren(new Option("Tất cả danh mục", "all"));
    categories.forEach(category => select.add(new Option(category, category)));
    select.value = categories.includes(selected) ? selected : "all";
}

function setPeriod(period) {
    const today = new Date();
    const start = document.getElementById("startDate");
    const end = document.getElementById("endDate");
    const firstOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    let from = null;
    let to = today;

    if (period === "month") {
        from = firstOfThisMonth;
    } else if (period === "last-month") {
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        to = new Date(today.getFullYear(), today.getMonth(), 0);
    } else if (period === "three-months") {
        from = new Date(today.getFullYear(), today.getMonth() - 2, 1);
    } else if (period === "year") {
        from = new Date(today.getFullYear(), 0, 1);
    } else if (period === "all") {
        to = null;
    }

    start.value = from ? localDateString(from) : "";
    end.value = to ? localDateString(to) : "";
    document.querySelectorAll(".period-button").forEach(button => {
        const active = button.dataset.period === period;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    });

    applyFilters();
}

function applyFilters() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    if (start && end && start > end) {
        showMessage("Ngày bắt đầu không được lớn hơn ngày kết thúc.", "error");
        document.getElementById("startDate").setAttribute("aria-invalid", "true");
        return;
    }
    document.getElementById("startDate").removeAttribute("aria-invalid");

    if (dataWarning) showMessage(dataWarning, "error");
    else clearMessage();
    const type = document.getElementById("typeFilter").value;
    const category = document.getElementById("categoryFilter").value;
    currentData = allTransactions.filter(item =>
        (!start || item.date >= start) &&
        (!end || item.date <= end) &&
        (type === "all" || item.type === type) &&
        (category === "all" || item.category === category)
    ).sort((a, b) => b.date.localeCompare(a.date));

    currentPage = 1;
    updateDashboard();
}

function normalizeSearch(value) {
    return value.toLocaleLowerCase("vi")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d");
}

function getSearchResults() {
    const keyword = normalizeSearch(document.getElementById("searchInput").value.trim());
    if (!keyword) return currentData;

    return currentData.filter(item => {
        const searchable = normalizeSearch([
            item.date,
            formatDate(item.date),
            item.category,
            item.description,
            item.type === "income" ? "thu nhập" : "chi tiêu"
        ].join(" "));
        return searchable.includes(keyword);
    });
}

function getSortedSearchResults() {
    const results = [...getSearchResults()];
    const sortBy = document.getElementById("sortBy").value;

    if (sortBy === "date-asc") {
        results.sort((a, b) => a.date.localeCompare(b.date));
    } else if (sortBy === "amount-desc") {
        results.sort((a, b) => b.amount - a.amount);
    } else if (sortBy === "amount-asc") {
        results.sort((a, b) => a.amount - b.amount);
    } else {
        results.sort((a, b) => b.date.localeCompare(a.date));
    }

    return results;
}

function updateDashboard() {
    renderStatistics(currentData);
    renderTransactions();
    updateCharts(currentData);

    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    const dateLabel = start || end
        ? `${start ? formatDate(start) : "Đầu kỳ"} – ${end ? formatDate(end) : "Hiện tại"}`
        : "Toàn thời gian";
    document.getElementById("trendCaption").textContent = dateLabel;
    document.getElementById("tableSummary").textContent = `${currentData.length} giao dịch · ${dateLabel}`;
}

function renderTransactions() {
    const table = document.getElementById("transactionTable");
    const emptyMessage = document.getElementById("emptyMessage");
    const results = getSortedSearchResults();
    visibleTransactions = results;

    const pageSize = Number(document.getElementById("pageSize").value);
    const pageCount = Math.ceil(results.length / pageSize);
    currentPage = Math.min(Math.max(currentPage, 1), Math.max(pageCount, 1));
    const startIndex = (currentPage - 1) * pageSize;
    const pageItems = results.slice(startIndex, startIndex + pageSize);

    table.replaceChildren();
    emptyMessage.classList.toggle("d-none", results.length > 0);

    pageItems.forEach(item => {
        const row = document.createElement("tr");
        const dateCell = document.createElement("td");
        const categoryCell = document.createElement("td");
        const descriptionCell = document.createElement("td");
        const typeCell = document.createElement("td");
        const amountCell = document.createElement("td");
        const badge = document.createElement("span");

        dateCell.textContent = formatDate(item.date);
        categoryCell.textContent = item.category;
        descriptionCell.textContent = item.description;
        badge.className = `transaction-badge ${item.type}`;
        badge.textContent = item.type === "income" ? "Thu nhập" : "Chi tiêu";
        typeCell.appendChild(badge);
        amountCell.className = `amount-cell text-end ${item.type === "income" ? "amount-income" : "amount-expense"}`;
        amountCell.textContent = `${item.type === "income" ? "+" : "−"}${formatMoney(item.amount)}`;
        row.append(dateCell, categoryCell, descriptionCell, typeCell, amountCell);
        table.appendChild(row);
    });

    const shownStart = results.length ? startIndex + 1 : 0;
    const shownEnd = Math.min(startIndex + pageSize, results.length);
    document.getElementById("paginationSummary").textContent =
        `Hiển thị ${shownStart}–${shownEnd} trong ${results.length} giao dịch`;
    document.getElementById("pageInfo").textContent = `${pageCount ? currentPage : 0} / ${pageCount}`;
    document.getElementById("previousPageBtn").disabled = currentPage <= 1;
    document.getElementById("nextPageBtn").disabled = currentPage >= pageCount;
}

function emptyChart(canvas, emptyElement, message) {
    canvas.classList.add("d-none");
    emptyElement.textContent = message;
    emptyElement.classList.remove("d-none");
}

function showChart(canvas, emptyElement) {
    canvas.classList.remove("d-none");
    emptyElement.classList.add("d-none");
}

function getTrendBuckets(data) {
    const startValue = document.getElementById("startDate").value;
    const endValue = document.getElementById("endDate").value;
    const dates = data.map(item => item.date).sort();
    const start = startValue || dates[0];
    const end = endValue || dates[dates.length - 1];
    const days = start && end
        ? Math.floor((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000) + 1
        : 0;
    const daily = days <= 45;
    const buckets = new Map();

    if (start && end) {
        let cursor = new Date(`${start}T00:00:00`);
        const finalDate = new Date(`${end}T00:00:00`);
        if (daily) {
            while (cursor <= finalDate) {
                const key = localDateString(cursor);
                buckets.set(key, { income: 0, expense: 0 });
                cursor.setDate(cursor.getDate() + 1);
            }
        } else {
            cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
            while (cursor <= finalDate) {
                const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
                buckets.set(key, { income: 0, expense: 0 });
                cursor.setMonth(cursor.getMonth() + 1);
            }
        }
    }

    data.forEach(item => {
        const key = daily ? item.date : item.date.slice(0, 7);
        if (!buckets.has(key)) buckets.set(key, { income: 0, expense: 0 });
        buckets.get(key)[item.type] += item.amount;
    });

    const labels = [...buckets.keys()].sort().map(key => {
        if (daily) return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
        const [year, month] = key.split("-");
        return `${month}/${year.slice(2)}`;
    });
    const values = [...buckets.keys()].sort().map(key => buckets.get(key));
    return { labels, income: values.map(item => item.income), expense: values.map(item => item.expense), daily };
}

function updateIncomeExpenseChart(data) {
    const canvas = document.getElementById("incomeExpenseChart");
    const emptyElement = document.getElementById("trendEmpty");
    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
        incomeExpenseChart = null;
    }

    if (!data.length) {
        emptyChart(canvas, emptyElement, "Chưa có dữ liệu trong khoảng thời gian này.");
        return;
    }
    if (typeof Chart === "undefined") {
        emptyChart(canvas, emptyElement, "Không thể tải thư viện biểu đồ. Hãy kiểm tra kết nối mạng.");
        return;
    }

    showChart(canvas, emptyElement);
    const trend = getTrendBuckets(data);
    incomeExpenseChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: trend.labels,
            datasets: [
                { label: "Thu nhập", data: trend.income, backgroundColor: "#48bd91", borderRadius: 4, maxBarThickness: 25 },
                { label: "Chi tiêu", data: trend.expense, backgroundColor: "#f07880", borderRadius: 4, maxBarThickness: 25 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: context => `${context.dataset.label}: ${formatMoney(context.raw)}` } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: "#8993a3", maxRotation: 0, autoSkip: true, maxTicksLimit: trend.daily ? 10 : 12 } },
                y: {
                    beginAtZero: true,
                    grid: { color: "#f0f2f6" },
                    border: { display: false },
                    ticks: {
                        color: "#8993a3",
                        callback: value => new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(value)
                    }
                }
            }
        }
    });
}

function updateCategoryChart(data) {
    const canvas = document.getElementById("categoryChart");
    const emptyElement = document.getElementById("categoryEmpty");
    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    const totals = new Map();
    data.filter(item => item.type === "expense").forEach(item => {
        totals.set(item.category, (totals.get(item.category) || 0) + item.amount);
    });
    const categories = [...totals.entries()].sort((a, b) => b[1] - a[1]);

    if (!categories.length) {
        emptyChart(canvas, emptyElement, "Chưa có khoản chi nào trong kỳ.");
        return;
    }
    if (typeof Chart === "undefined") {
        emptyChart(canvas, emptyElement, "Không thể tải thư viện biểu đồ. Hãy kiểm tra kết nối mạng.");
        return;
    }

    showChart(canvas, emptyElement);
    categoryChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: categories.map(item => item[0]),
            datasets: [{
                data: categories.map(item => item[1]),
                backgroundColor: categories.map((item, index) => CHART_COLORS[index % CHART_COLORS.length]),
                borderColor: "#ffffff",
                borderWidth: 3,
                hoverOffset: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "66%",
            plugins: {
                legend: { position: "bottom", labels: { color: "#69758a", boxWidth: 9, boxHeight: 9, padding: 13, usePointStyle: true, font: { size: 10 } } },
                tooltip: {
                    callbacks: {
                        label: context => {
                            const total = context.dataset.data.reduce((sum, value) => sum + value, 0);
                            const percentage = total ? (context.raw / total * 100).toFixed(1) : "0.0";
                            return `${context.label}: ${formatMoney(context.raw)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function updateCharts(data) {
    updateIncomeExpenseChart(data);
    updateCategoryChart(data);
}

function csvCell(value) {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
    const data = visibleTransactions;
    if (!data.length) {
        showMessage("Không có giao dịch phù hợp để xuất báo cáo.", "error");
        return;
    }

    const rows = [
        ["Ngày", "Danh mục", "Mô tả", "Loại giao dịch", "Số tiền"],
        ...data.map(item => [
            item.date,
            item.category,
            item.description,
            item.type === "income" ? "Thu nhập" : "Chi tiêu",
            item.amount
        ])
    ];
    const content = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = localDateString(new Date());
    link.href = url;
    link.download = `bao-cao-thu-chi-${date}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function resetFilters() {
    document.getElementById("typeFilter").value = "all";
    document.getElementById("categoryFilter").value = "all";
    document.getElementById("searchInput").value = "";
    setPeriod("month");
}

function setupEventListeners() {
    document.getElementById("filterBtn").addEventListener("click", applyFilters);
    document.getElementById("resetFiltersBtn").addEventListener("click", resetFilters);
    document.getElementById("exportBtn").addEventListener("click", exportCSV);
    document.getElementById("printBtn").addEventListener("click", () => window.print());
    document.getElementById("typeFilter").addEventListener("change", applyFilters);
    document.getElementById("categoryFilter").addEventListener("change", applyFilters);
    document.getElementById("searchInput").addEventListener("input", () => {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("pageSize").addEventListener("change", () => {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("sortBy").addEventListener("change", () => {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("previousPageBtn").addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage -= 1;
            renderTransactions();
        }
    });
    document.getElementById("nextPageBtn").addEventListener("click", () => {
        const pageCount = Math.ceil(getSearchResults().length / Number(document.getElementById("pageSize").value));
        if (currentPage < pageCount) {
            currentPage += 1;
            renderTransactions();
        }
    });
    document.querySelectorAll(".period-button").forEach(button => {
        button.addEventListener("click", () => setPeriod(button.dataset.period));
    });
    window.addEventListener("storage", event => {
        if (event.key !== null && event.key !== STORAGE_KEY) return;
        loadTransactions();
        populateCategoryFilter();
        applyFilters();
    });
    ["startDate", "endDate"].forEach(id => {
        document.getElementById(id).addEventListener("change", () => {
            document.querySelectorAll(".period-button").forEach(button => {
                button.classList.remove("active");
                button.setAttribute("aria-pressed", "false");
            });
        });
    });
}

function initializeReports() {
    loadTransactions();
    populateCategoryFilter();
    setupEventListeners();

    if (!document.getElementById("startDate").value && !document.getElementById("endDate").value) {
        setPeriod("month");
    } else {
        applyFilters();
    }
}

document.addEventListener("DOMContentLoaded", initializeReports);
