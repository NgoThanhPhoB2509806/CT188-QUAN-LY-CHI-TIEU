const STORAGE_KEY = "transactions";
const CHART_COLORS = [
    "#1d4ed8", "#d97706", "#b91c1c", "#15803d",
    "#6d28d9", "#0f766e", "#0369a1", "#4d7c0f",
    "#475569", "#c2410c", "#4338ca", "#0e7490"
];

let allTransactions = [];
let currentData = [];
let visibleTransactions = [];
let currentPage = 1;
let incomeExpenseChart = null;
let categoryChart = null;
let dataWarning = "";

function formatMoney(amount) {
    if (window.FinMateCommon) {
        return window.FinMateCommon.formatMoney(amount);
    }
    return Number(amount || 0).toLocaleString("vi-VN") + " đ";
}

function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
}

function formatDate(value) {
    if (!value) return "-";
    const parts = String(value).split("-");
    return parts.length === 3 ? parts[2] + "/" + parts[1] + "/" + parts[0] : value;
}

function showMessage(message, type) {
    const element = document.getElementById("reportMessage");
    if (!element) return;
    element.textContent = message;
    element.classList.remove("hidden", "error");
    if (type === "error") element.classList.add("error");
}

function clearMessage() {
    const element = document.getElementById("reportMessage");
    if (element) element.classList.add("hidden");
}

function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(value + "T00:00:00");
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
        description: String(item.description || item.note || "Không có"),
        type: item.type,
        amount: amount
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
        const invalidCount = normalized.filter(function (item) {
            return item === null;
        }).length;
        allTransactions = normalized.filter(function (item) {
            return item !== null;
        });

        if (invalidCount > 0) {
            dataWarning = "Có " + invalidCount + " giao dịch không hợp lệ nên đã được bỏ qua khỏi báo cáo.";
        }
    } catch (error) {
        allTransactions = [];
        dataWarning = "Không thể đọc dữ liệu giao dịch trên thiết bị.";
    }
}

function totalForType(data, type) {
    return data.reduce(function (total, item) {
        return total + (item.type === type ? item.amount : 0);
    }, 0);
}

function getSelectedDayCount(data) {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    const source = data.length ? data : allTransactions;

    let first = start ? new Date(start + "T00:00:00") : null;
    let last = end ? new Date(end + "T00:00:00") : null;

    if (!first && source.length) {
        const earliest = source.reduce(function (min, item) {
            return item.date < min ? item.date : min;
        }, source[0].date);
        first = new Date(earliest + "T00:00:00");
    }
    if (!last && source.length) {
        const latest = source.reduce(function (max, item) {
            return item.date > max ? item.date : max;
        }, source[0].date);
        last = new Date(latest + "T00:00:00");
    }
    if (!first || !last) return 0;

    return Math.max(1, Math.floor((last.getTime() - first.getTime()) / 86400000) + 1);
}

function calculateStatistics(data) {
    const income = totalForType(data, "income");
    const expense = totalForType(data, "expense");
    const balance = income - expense;
    const savingsRate = income > 0 ? (balance / income) * 100 : 0;
    const categoryTotals = new Map();

    data.forEach(function (item) {
        if (item.type === "expense") {
            categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + item.amount);
        }
    });

    const topCategory = [...categoryTotals.entries()].sort(function (a, b) {
        return b[1] - a[1];
    })[0];
    const dateSpan = getSelectedDayCount(data);

    return {
        income: income,
        expense: expense,
        balance: balance,
        savingsRate: savingsRate,
        topCategory: topCategory ? topCategory[0] : "Chưa có dữ liệu",
        averageDailyExpense: dateSpan > 0 ? expense / dateSpan : 0
    };
}

function renderStatistics(data) {
    const statistics = calculateStatistics(data);
    document.getElementById("totalIncome").textContent = formatMoney(statistics.income);
    document.getElementById("totalExpense").textContent = formatMoney(statistics.expense);

    const balance = document.getElementById("balance");
    balance.textContent = formatMoney(statistics.balance);
    balance.className = "summary-value " + (statistics.balance < 0 ? "expense-text" : "balance-text");

    document.getElementById("savingsRate").textContent = statistics.savingsRate.toFixed(1) + "%";
    document.getElementById("transactionCount").textContent = new Intl.NumberFormat("vi-VN").format(data.length);
    document.getElementById("topExpenseCategory").textContent = statistics.topCategory;
    document.getElementById("averageDailyExpense").textContent = formatMoney(statistics.averageDailyExpense);
    renderPeriodComparisons(statistics);
}

function getPreviousPeriodRange() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    if (!start || !end) return null;

    const dayMs = 86400000;
    const startTime = Date.parse(start + "T00:00:00Z");
    const endTime = Date.parse(end + "T00:00:00Z");
    const periodLength = Math.floor((endTime - startTime) / dayMs) + 1;
    const previousEndTime = startTime - dayMs;
    const previousStartTime = previousEndTime - (periodLength - 1) * dayMs;

    return {
        start: new Date(previousStartTime).toISOString().slice(0, 10),
        end: new Date(previousEndTime).toISOString().slice(0, 10)
    };
}

function renderComparison(elementId, currentValue, previousValue, metric) {
    const element = document.getElementById(elementId);
    element.className = "summary-sub";

    if (!document.getElementById("startDate").value && !document.getElementById("endDate").value) {
        element.textContent = "Toàn thời gian";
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
    element.classList.add(isPositive ? "income-text" : "expense-text");

    if (metric === "savings") {
        if (previousValue === 0) {
            element.textContent = "Kỳ này: " + currentValue.toFixed(1) + "% (kỳ trước 0%)";
            return;
        }
        const diffSign = difference > 0 ? "+" : "-";
        element.textContent = diffSign + Math.abs(difference).toFixed(1) + " điểm % so với kỳ trước";
        return;
    }

    if (previousValue === 0) {
        element.textContent = "Mới phát sinh: " + formatMoney(Math.abs(difference));
        return;
    }

    const percentage = Math.round((Math.abs(difference) / Math.abs(previousValue)) * 100);
    const sign = difference > 0 ? "+" : "-";
    element.textContent = sign + percentage + "% (" + sign + formatMoney(Math.abs(difference)) + ") so với kỳ trước";
}

function renderPeriodComparisons(currentStatistics) {
    const previousPeriod = getPreviousPeriodRange();
    if (!previousPeriod) {
        ["incomeComparison", "expenseComparison", "balanceComparison", "savingsComparison"]
            .forEach(function (id) {
                renderComparison(id, 0, 0, "neutral");
            });
        return;
    }

    const type = document.getElementById("typeFilter").value;
    const category = document.getElementById("categoryFilter").value;
    const previousData = allTransactions.filter(function (item) {
        return (
            item.date >= previousPeriod.start &&
            item.date <= previousPeriod.end &&
            (type === "all" || item.type === type) &&
            (category === "all" || item.category === category)
        );
    });

    const previousIncome = totalForType(previousData, "income");
    const previousExpense = totalForType(previousData, "expense");
    const previousBalance = previousIncome - previousExpense;
    const previousSavingsRate = previousIncome > 0 ? (previousBalance / previousIncome) * 100 : 0;

    renderComparison("incomeComparison", currentStatistics.income, previousIncome, "income");
    renderComparison("expenseComparison", currentStatistics.expense, previousExpense, "expense");
    renderComparison("balanceComparison", currentStatistics.balance, previousBalance, "balance");
    renderComparison("savingsComparison", currentStatistics.savingsRate, previousSavingsRate, "savings");
}

function populateCategoryFilter() {
    const select = document.getElementById("categoryFilter");
    const selected = select.value;
    const categories = [...new Set(allTransactions.map(function (item) {
        return item.category;
    }))].sort(function (a, b) {
        return a.localeCompare(b, "vi");
    });

    select.replaceChildren(new Option("Tất cả danh mục", "all"));
    categories.forEach(function (category) {
        select.add(new Option(category, category));
    });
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
    document.querySelectorAll(".period-button").forEach(function (button) {
        button.classList.toggle("active", button.dataset.period === period);
    });

    applyFilters();
}

function applyFilters() {
    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;
    if (start && end && start > end) {
        showMessage("Ngày bắt đầu không được lớn hơn ngày kết thúc.", "error");
        return;
    }

    if (dataWarning) showMessage(dataWarning, "error");
    else clearMessage();

    const type = document.getElementById("typeFilter").value;
    const category = document.getElementById("categoryFilter").value;
    currentData = allTransactions
        .filter(function (item) {
            return (
                (!start || item.date >= start) &&
                (!end || item.date <= end) &&
                (type === "all" || item.type === type) &&
                (category === "all" || item.category === category)
            );
        })
        .sort(function (a, b) {
            return b.date.localeCompare(a.date);
        });

    currentPage = 1;
    updateDashboard();
}

function normalizeSearch(value) {
    return value
        .toLocaleLowerCase("vi")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d");
}

function getSearchResults() {
    const keyword = normalizeSearch(document.getElementById("searchInput").value.trim());
    if (!keyword) return currentData;

    return currentData.filter(function (item) {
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
    const results = getSearchResults().slice();
    const sortBy = document.getElementById("sortBy").value;

    if (sortBy === "date-asc") {
        results.sort(function (a, b) { return a.date.localeCompare(b.date); });
    } else if (sortBy === "amount-desc") {
        results.sort(function (a, b) { return b.amount - a.amount; });
    } else if (sortBy === "amount-asc") {
        results.sort(function (a, b) { return a.amount - b.amount; });
    } else {
        results.sort(function (a, b) { return b.date.localeCompare(a.date); });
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
        ? (start ? formatDate(start) : "Đầu kỳ") + " - " + (end ? formatDate(end) : "Hiện tại")
        : "Toàn thời gian";
    document.getElementById("trendCaption").textContent = dateLabel;
    document.getElementById("tableSummary").textContent = currentData.length + " giao dịch (" + dateLabel + ")";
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
    emptyMessage.classList.toggle("hidden", results.length > 0);

    pageItems.forEach(function (item) {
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
        badge.className = "type-badge " + item.type;
        badge.textContent = item.type === "income" ? "Thu nhập" : "Chi tiêu";
        typeCell.appendChild(badge);
        amountCell.className = "text-right " + (item.type === "income" ? "income-text" : "expense-text");
        amountCell.textContent = (item.type === "income" ? "+ " : "- ") + formatMoney(item.amount);
        row.append(dateCell, categoryCell, descriptionCell, typeCell, amountCell);
        table.appendChild(row);
    });

    const shownStart = results.length ? startIndex + 1 : 0;
    const shownEnd = Math.min(startIndex + pageSize, results.length);
    document.getElementById("paginationSummary").textContent =
        "Hiển thị " + shownStart + "-" + shownEnd + " trong " + results.length + " giao dịch";
    document.getElementById("pageInfo").textContent = (pageCount ? currentPage : 0) + " / " + pageCount;
    document.getElementById("previousPageBtn").disabled = currentPage <= 1;
    document.getElementById("nextPageBtn").disabled = currentPage >= pageCount;
}

function buildFallbackBars(container, items) {
    container.replaceChildren();
    const maxValue = Math.max.apply(null, items.map(function (item) { return item.value; }).concat([1]));

    items.forEach(function (item) {
        const row = document.createElement("div");
        row.className = "fallback-row";

        const labelRow = document.createElement("div");
        labelRow.className = "fallback-label";

        const nameSpan = document.createElement("span");
        nameSpan.textContent = item.label;
        const valSpan = document.createElement("strong");
        valSpan.textContent = item.displayValue;

        labelRow.appendChild(nameSpan);
        labelRow.appendChild(valSpan);

        const bg = document.createElement("div");
        bg.className = "fallback-bar-bg";
        const fill = document.createElement("div");
        fill.className = "fallback-bar-fill";
        fill.style.width = Math.round((item.value / maxValue) * 100) + "%";
        if (item.color) fill.style.backgroundColor = item.color;
        bg.appendChild(fill);

        row.appendChild(labelRow);
        row.appendChild(bg);
        container.appendChild(row);
    });
}

function getTrendBuckets(data) {
    const startValue = document.getElementById("startDate").value;
    const endValue = document.getElementById("endDate").value;
    const dates = data.map(function (item) { return item.date; }).sort();
    const start = startValue || dates[0];
    const end = endValue || dates[dates.length - 1];
    const days = start && end
        ? Math.floor((new Date(end + "T00:00:00") - new Date(start + "T00:00:00")) / 86400000) + 1
        : 0;
    const daily = days <= 45;
    const buckets = new Map();

    if (start && end) {
        let cursor = new Date(start + "T00:00:00");
        const finalDate = new Date(end + "T00:00:00");
        if (daily) {
            while (cursor <= finalDate) {
                buckets.set(localDateString(cursor), { income: 0, expense: 0 });
                cursor.setDate(cursor.getDate() + 1);
            }
        } else {
            cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
            while (cursor <= finalDate) {
                const key = cursor.getFullYear() + "-" + String(cursor.getMonth() + 1).padStart(2, "0");
                buckets.set(key, { income: 0, expense: 0 });
                cursor.setMonth(cursor.getMonth() + 1);
            }
        }
    }

    data.forEach(function (item) {
        const key = daily ? item.date : item.date.slice(0, 7);
        if (!buckets.has(key)) buckets.set(key, { income: 0, expense: 0 });
        buckets.get(key)[item.type] += item.amount;
    });

    const keys = [...buckets.keys()].sort();
    const labels = keys.map(function (key) {
        if (daily) return key.slice(8, 10) + "/" + key.slice(5, 7);
        const parts = key.split("-");
        return parts[1] + "/" + parts[0].slice(2);
    });
    const values = keys.map(function (key) { return buckets.get(key); });
    return {
        labels: labels,
        income: values.map(function (item) { return item.income; }),
        expense: values.map(function (item) { return item.expense; }),
        daily: daily
    };
}

function updateIncomeExpenseChart(data) {
    const canvas = document.getElementById("incomeExpenseChart");
    const emptyElement = document.getElementById("trendEmpty");
    const fallbackElement = document.getElementById("trendFallback");

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
        incomeExpenseChart = null;
    }

    if (!data.length) {
        canvas.classList.add("hidden");
        fallbackElement.classList.add("hidden");
        emptyElement.classList.remove("hidden");
        return;
    }

    emptyElement.classList.add("hidden");

    if (typeof Chart === "undefined") {
        canvas.classList.add("hidden");
        fallbackElement.classList.remove("hidden");
        const totalIncome = totalForType(data, "income");
        const totalExpense = totalForType(data, "expense");
        buildFallbackBars(fallbackElement, [
            { label: "Tổng thu nhập", value: totalIncome, displayValue: formatMoney(totalIncome), color: "#15803d" },
            { label: "Tổng chi tiêu", value: totalExpense, displayValue: formatMoney(totalExpense), color: "#b91c1c" }
        ]);
        return;
    }

    fallbackElement.classList.add("hidden");
    canvas.classList.remove("hidden");

    const isDark = document.body.classList.contains("dark");
    const tickColor = isDark ? "#cbd5e1" : "#475569";
    const gridColor = isDark ? "#334155" : "#e2e8f0";
    const trend = getTrendBuckets(data);

    incomeExpenseChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: trend.labels,
            datasets: [
                { label: "Thu nhập", data: trend.income, backgroundColor: isDark ? "#4ade80" : "#15803d", borderRadius: 4, maxBarThickness: 24 },
                { label: "Chi tiêu", data: trend.expense, backgroundColor: isDark ? "#f87171" : "#b91c1c", borderRadius: 4, maxBarThickness: 24 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { labels: { color: tickColor } },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.dataset.label + ": " + formatMoney(context.raw);
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: tickColor, maxRotation: 0, autoSkip: true, maxTicksLimit: trend.daily ? 10 : 12 }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    ticks: {
                        color: tickColor,
                        callback: function (value) {
                            return new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
                        }
                    }
                }
            }
        }
    });
}

function updateCategoryChart(data) {
    const canvas = document.getElementById("categoryChart");
    const emptyElement = document.getElementById("categoryEmpty");
    const fallbackElement = document.getElementById("categoryFallback");

    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }

    const totals = new Map();
    data.filter(function (item) { return item.type === "expense"; }).forEach(function (item) {
        totals.set(item.category, (totals.get(item.category) || 0) + item.amount);
    });
    const categories = [...totals.entries()].sort(function (a, b) { return b[1] - a[1]; });

    if (!categories.length) {
        canvas.classList.add("hidden");
        fallbackElement.classList.add("hidden");
        emptyElement.classList.remove("hidden");
        return;
    }

    emptyElement.classList.add("hidden");

    if (typeof Chart === "undefined") {
        canvas.classList.add("hidden");
        fallbackElement.classList.remove("hidden");
        const sum = categories.reduce(function (acc, item) { return acc + item[1]; }, 0);
        buildFallbackBars(fallbackElement, categories.map(function (item, idx) {
            const pct = sum > 0 ? ((item[1] / sum) * 100).toFixed(1) : "0.0";
            return {
                label: item[0] + " (" + pct + "%)",
                value: item[1],
                displayValue: formatMoney(item[1]),
                color: CHART_COLORS[idx % CHART_COLORS.length]
            };
        }));
        return;
    }

    fallbackElement.classList.add("hidden");
    canvas.classList.remove("hidden");

    const isDark = document.body.classList.contains("dark");
    categoryChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: categories.map(function (item) { return item[0]; }),
            datasets: [{
                data: categories.map(function (item) { return item[1]; }),
                backgroundColor: categories.map(function (item, index) { return CHART_COLORS[index % CHART_COLORS.length]; }),
                borderColor: isDark ? "#1e293b" : "#ffffff",
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "60%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: { color: isDark ? "#cbd5e1" : "#475569", boxWidth: 10, padding: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const total = context.dataset.data.reduce(function (sum, value) { return sum + value; }, 0);
                            const percentage = total ? ((context.raw / total) * 100).toFixed(1) : "0.0";
                            return context.label + ": " + formatMoney(context.raw) + " (" + percentage + "%)";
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
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}

function exportCSV() {
    const data = visibleTransactions;
    if (!data.length) {
        showMessage("Không có giao dịch phù hợp để xuất báo cáo.", "error");
        return;
    }

    const rows = [
        ["Ngày", "Danh mục", "Mô tả", "Loại giao dịch", "Số tiền"],
        ...data.map(function (item) {
            return [
                item.date,
                item.category,
                item.description,
                item.type === "income" ? "Thu nhập" : "Chi tiêu",
                item.amount
            ];
        })
    ];
    const content = "\uFEFF" + rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bao-cao-thu-chi-" + localDateString(new Date()) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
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
    document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
    document.getElementById("typeFilter").addEventListener("change", applyFilters);
    document.getElementById("categoryFilter").addEventListener("change", applyFilters);
    document.getElementById("searchInput").addEventListener("input", function () {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("pageSize").addEventListener("change", function () {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("sortBy").addEventListener("change", function () {
        currentPage = 1;
        renderTransactions();
    });
    document.getElementById("previousPageBtn").addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage -= 1;
            renderTransactions();
        }
    });
    document.getElementById("nextPageBtn").addEventListener("click", function () {
        const pageCount = Math.ceil(getSearchResults().length / Number(document.getElementById("pageSize").value));
        if (currentPage < pageCount) {
            currentPage += 1;
            renderTransactions();
        }
    });
    document.querySelectorAll(".period-button").forEach(function (button) {
        button.addEventListener("click", function () {
            setPeriod(button.dataset.period);
        });
    });
    window.addEventListener("storage", function (event) {
        if (event.key !== null && event.key !== STORAGE_KEY && event.key !== "finmateTheme" && event.key !== "finmate_settings_v1") {
            return;
        }
        loadTransactions();
        populateCategoryFilter();
        applyFilters();
    });
    ["startDate", "endDate"].forEach(function (id) {
        document.getElementById(id).addEventListener("change", function () {
            document.querySelectorAll(".period-button").forEach(function (button) {
                button.classList.remove("active");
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
