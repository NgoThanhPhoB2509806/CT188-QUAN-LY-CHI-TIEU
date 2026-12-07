const SETTINGS_KEY = "finmate_settings_v1";
const THEME_KEY = "finmateTheme";
const LANGUAGE_KEY = "finmateLanguage";
const NAME_KEY = "finmateUserName";

const form = document.getElementById("settingsForm");
const toast = document.getElementById("toast");
const errorBox = document.getElementById("settingsError");

const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const phoneInput = document.getElementById("phone");
const bioInput = document.getElementById("profileNote");
const currencySelect = document.getElementById("currency");
const balanceInput = document.getElementById("balance");
const budgetInput = document.getElementById("budget");
const notifyBudgetInput = document.getElementById("notifyBudget");
const notifyExpensesInput = document.getElementById("notifyExpenses");
const notifyBillsInput = document.getElementById("notifyBills");
const notifyIncomeInput = document.getElementById("notifyIncome");
const languageSelect = document.getElementById("language");
const avatarPreview = document.getElementById("avatarPreview");
const avatarUpload = document.getElementById("avatarUpload");

let currentAvatarDataUrl = "";
let toastTimer = null;

const translations = {
    vi: {
        docTitle: "Cài đặt | Quản lý chi tiêu",
        navGoals: "Mục tiêu tiết kiệm",
        navHistory: "Lịch sử giao dịch",
        navReports: "Báo cáo thống kê",
        navSettings: "Cài đặt",
        pageTitle: "Cài đặt",
        pageSubtitle: "Quản lý thông tin cá nhân và tùy chỉnh ứng dụng.",
        saveBtn: "Lưu thay đổi",
        profileTitle: "Hồ sơ cá nhân",
        profileSub: "Thông tin cá nhân được lưu trên trình duyệt của bạn.",
        changeAvatar: "Đổi ảnh",
        removeAvatar: "Xóa ảnh",
        avatarNote: "JPG, PNG tối đa 2 MB",
        fullNameLabel: "Họ và tên",
        fullNamePlaceholder: "Ví dụ: Nguyễn Văn An",
        emailLabel: "Email",
        emailPlaceholder: "Ví dụ: an.nguyen@email.com",
        phoneLabel: "Số điện thoại",
        phonePlaceholder: "Ví dụ: 0901234567",
        bioLabel: "Giới thiệu",
        bioPlaceholder: "Ghi chú ngắn về bạn",
        financeTitle: "Thiết lập tài chính",
        financeSub: "Cài đặt đơn vị tiền tệ, số dư ban đầu và ngân sách mặc định.",
        currencyLabel: "Đơn vị tiền tệ",
        balanceLabel: "Số dư ban đầu",
        balancePlaceholder: "Ví dụ: 5 000 000",
        budgetLabel: "Ngân sách mặc định mỗi tháng",
        budgetPlaceholder: "Ví dụ: 10 000 000",
        notifyTitle: "Thông báo",
        notifySub: "Lưu tùy chọn nhắc nhở trên thiết bị này.",
        notifyBudgetTitle: "Thông báo vượt ngân sách",
        notifyBudgetDesc: "Nhắc khi chi tiêu gần hoặc vượt giới hạn đã đặt.",
        notifyExpensesTitle: "Nhắc ghi chép chi tiêu",
        notifyExpensesDesc: "Nhắc cập nhật các khoản thu chi mỗi ngày.",
        notifyBillsTitle: "Nhắc thanh toán hóa đơn",
        notifyBillsDesc: "Nhận nhắc nhở trước ngày đến hạn thanh toán.",
        notifyIncomeTitle: "Thông báo thu nhập",
        notifyIncomeDesc: "Cập nhật khi có khoản thu nhập mới được ghi nhận.",
        appearanceTitle: "Giao diện và ngôn ngữ",
        appearanceSub: "Thay đổi màu nền cho toàn bộ các trang.",
        themeLabel: "Chế độ hiển thị",
        themeLight: "Chế độ sáng",
        themeLightDesc: "Nền sáng, dễ nhìn ban ngày",
        themeDark: "Chế độ tối",
        themeDarkDesc: "Dịu mắt khi thiếu sáng",
        languageLabel: "Ngôn ngữ trang cài đặt",
        dataTitle: "Quản lý dữ liệu",
        dataSub: "Xuất hoặc xóa dữ liệu thu chi và mục tiêu lưu trên trình duyệt.",
        exportCsvTitle: "Xuất dữ liệu giao dịch",
        exportCsvDesc: "Tải toàn bộ giao dịch hiện có dưới dạng tệp CSV.",
        exportCsvBtn: "Xuất CSV",
        clearDataTitle: "Xóa toàn bộ dữ liệu",
        clearDataDesc: "Xóa vĩnh viễn lịch sử giao dịch và mục tiêu tiết kiệm trên máy này.",
        clearDataBtn: "Xóa dữ liệu",
        savedToast: "Đã lưu thay đổi vào bộ nhớ trình duyệt.",
        invalidImageToast: "Vui lòng chọn ảnh hợp lệ có dung lượng tối đa 2 MB.",
        readImageError: "Không thể đọc tệp ảnh đã chọn.",
        noTransactionsToast: "Chưa có giao dịch nào để xuất CSV.",
        exportedToast: "Đã xuất tệp CSV giao dịch.",
        clearConfirm: "Bạn có chắc chắn muốn xóa toàn bộ lịch sử giao dịch và mục tiêu tiết kiệm không?",
        clearedToast: "Đã xóa dữ liệu giao dịch và mục tiêu tiết kiệm.",
        saveError: "Không thể lưu cài đặt vào localStorage (dung lượng có thể đã đầy)."
    },
    en: {
        docTitle: "Settings | Quản lý chi tiêu",
        navGoals: "Savings Goals",
        navHistory: "Transaction History",
        navReports: "Reports",
        navSettings: "Settings",
        pageTitle: "Settings",
        pageSubtitle: "Manage your personal profile and app preferences.",
        saveBtn: "Save changes",
        profileTitle: "Personal profile",
        profileSub: "Your profile details are stored locally in your browser.",
        changeAvatar: "Change photo",
        removeAvatar: "Remove photo",
        avatarNote: "JPG or PNG up to 2 MB",
        fullNameLabel: "Full name",
        fullNamePlaceholder: "e.g. Nguyen Van An",
        emailLabel: "Email",
        emailPlaceholder: "e.g. an.nguyen@email.com",
        phoneLabel: "Phone number",
        phonePlaceholder: "e.g. 0901234567",
        bioLabel: "About",
        bioPlaceholder: "A short note about you",
        financeTitle: "Financial settings",
        financeSub: "Configure currency, opening balance, and monthly budget.",
        currencyLabel: "Currency",
        balanceLabel: "Opening balance",
        balancePlaceholder: "e.g. 5 000 000",
        budgetLabel: "Default monthly budget",
        budgetPlaceholder: "e.g. 10 000 000",
        notifyTitle: "Notifications",
        notifySub: "Save reminder preferences on this device.",
        notifyBudgetTitle: "Budget limit alerts",
        notifyBudgetDesc: "Remind when spending approaches or exceeds your limit.",
        notifyExpensesTitle: "Daily expense reminder",
        notifyExpensesDesc: "Remind you to record daily income and expenses.",
        notifyBillsTitle: "Bill due reminders",
        notifyBillsDesc: "Get reminded before upcoming bill due dates.",
        notifyIncomeTitle: "Income notifications",
        notifyIncomeDesc: "Notify when new income is recorded.",
        appearanceTitle: "Appearance and language",
        appearanceSub: "Switch light or dark theme across all pages.",
        themeLabel: "Display mode",
        themeLight: "Light mode",
        themeLightDesc: "Bright surface for daytime reading",
        themeDark: "Dark mode",
        themeDarkDesc: "Reduced glare in low light",
        languageLabel: "Settings page language",
        dataTitle: "Data management",
        dataSub: "Export or clear saved transactions and savings goals in this browser.",
        exportCsvTitle: "Export transactions",
        exportCsvDesc: "Download all saved transactions as a CSV file.",
        exportCsvBtn: "Export CSV",
        clearDataTitle: "Delete all data",
        clearDataDesc: "Permanently remove all saved transactions and savings goals on this device.",
        clearDataBtn: "Delete data",
        savedToast: "Changes saved to browser storage.",
        invalidImageToast: "Please select a valid image up to 2 MB.",
        readImageError: "Could not read the selected image file.",
        noTransactionsToast: "No transactions available to export.",
        exportedToast: "Transactions exported to CSV.",
        clearConfirm: "Are you sure you want to delete all saved transactions and savings goals?",
        clearedToast: "All transactions and savings goals have been deleted.",
        saveError: "Failed to save settings to localStorage (storage may be full)."
    }
};

function getCurrentLang() {
    return languageSelect.value === "en" ? "en" : "vi";
}

function t(key) {
    const lang = getCurrentLang();
    return (translations[lang] && translations[lang][key]) || translations.vi[key] || key;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
        toast.classList.remove("visible");
    }, 2800);
}

function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.remove("hidden");
}

function clearError() {
    errorBox.textContent = "";
    errorBox.classList.add("hidden");
}

function applyLanguage(lang) {
    const selected = lang === "en" ? "en" : "vi";
    document.documentElement.lang = selected;
    languageSelect.value = selected;
    document.title = translations[selected].docTitle;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
        const key = el.dataset.i18n;
        if (translations[selected][key]) {
            el.textContent = translations[selected][key];
        }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
        const key = el.dataset.i18nPlaceholder;
        if (translations[selected][key]) {
            el.placeholder = translations[selected][key];
        }
    });
}

function renderAvatarPreview() {
    const name = fullNameInput.value.trim();
    const initials = name
        ? name.split(/\s+/).map(function (p) { return p[0]; }).join("").slice(0, 2).toUpperCase()
        : (getCurrentLang() === "en" ? "AC" : "TK");

    if (currentAvatarDataUrl) {
        avatarPreview.textContent = "";
        const img = document.createElement("img");
        img.src = currentAvatarDataUrl;
        img.alt = "Ảnh đại diện";
        avatarPreview.appendChild(img);
    } else {
        avatarPreview.textContent = initials;
    }
}

function formatNumberSpacing(value) {
    const digits = String(value || "").replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function attachAmountFormatting(input) {
    input.addEventListener("input", function () {
        const digitsBefore = input.value.slice(0, input.selectionStart).replace(/\D/g, "").length;
        const formatted = formatNumberSpacing(input.value);
        let caret = 0;
        let count = 0;
        input.value = formatted;
        while (caret < formatted.length && count < digitsBefore) {
            if (/\d/.test(formatted[caret])) count++;
            caret++;
        }
        input.setSelectionRange(caret, caret);
    });
}

function collectSettingsFromForm() {
    const checkedTheme = document.querySelector('input[name="theme"]:checked');
    return {
        fullName: fullNameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput.value.trim(),
        profileNote: bioInput.value.trim(),
        currency: currencySelect.value,
        balance: balanceInput.value.replace(/\D/g, ""),
        budget: budgetInput.value.replace(/\D/g, ""),
        notifyBudget: notifyBudgetInput.checked,
        notifyExpenses: notifyExpensesInput.checked,
        notifyBills: notifyBillsInput.checked,
        notifyIncome: notifyIncomeInput.checked,
        theme: checkedTheme ? checkedTheme.value : "light",
        language: getCurrentLang(),
        avatarDataUrl: currentAvatarDataUrl
    };
}

function saveSettingsToStorage(settings) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        if (settings.fullName) {
            localStorage.setItem(NAME_KEY, settings.fullName);
        } else {
            localStorage.removeItem(NAME_KEY);
        }
        localStorage.setItem(THEME_KEY, settings.theme);
        localStorage.setItem(LANGUAGE_KEY, settings.language);
        clearError();
        if (window.FinMateCommon) {
            window.FinMateCommon.applyTheme(settings.theme);
            window.FinMateCommon.updateSidebarUser();
        }
        return true;
    } catch (err) {
        showError(t("saveError"));
        return false;
    }
}

function loadSettingsIntoForm() {
    let saved = {};
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) saved = JSON.parse(raw) || {};
    } catch (err) {
        showError("Không thể đọc cấu hình đã lưu trong trình duyệt.");
    }

    const storedName = saved.fullName !== undefined ? saved.fullName : (localStorage.getItem(NAME_KEY) || "");
    const storedTheme = saved.theme || localStorage.getItem(THEME_KEY) || "light";
    const storedLang = saved.language || localStorage.getItem(LANGUAGE_KEY) || "vi";

    fullNameInput.value = storedName;
    emailInput.value = saved.email || "";
    phoneInput.value = saved.phone || "";
    bioInput.value = saved.profileNote || "";
    currencySelect.value = (saved.currency === "USD" || saved.currency === "EUR") ? saved.currency : "VND";
    balanceInput.value = formatNumberSpacing(saved.balance || "");
    budgetInput.value = formatNumberSpacing(saved.budget || "");
    notifyBudgetInput.checked = saved.notifyBudget !== undefined ? Boolean(saved.notifyBudget) : true;
    notifyExpensesInput.checked = saved.notifyExpenses !== undefined ? Boolean(saved.notifyExpenses) : true;
    notifyBillsInput.checked = saved.notifyBills !== undefined ? Boolean(saved.notifyBills) : true;
    notifyIncomeInput.checked = Boolean(saved.notifyIncome);
    currentAvatarDataUrl = saved.avatarDataUrl || "";

    document.querySelectorAll('input[name="theme"]').forEach(function (radio) {
        radio.checked = radio.value === (storedTheme === "dark" ? "dark" : "light");
    });

    if (window.FinMateCommon) {
        window.FinMateCommon.applyTheme(storedTheme);
    }
    applyLanguage(storedLang);
    renderAvatarPreview();
}

function csvCell(value) {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
}

function exportTransactionsCsv() {
    let list = [];
    try {
        const raw = localStorage.getItem("transactions");
        list = raw ? JSON.parse(raw) : [];
    } catch (err) {
        list = [];
    }

    if (!Array.isArray(list) || list.length === 0) {
        showToast(t("noTransactionsToast"));
        return;
    }

    const rows = [
        ["Ngày", "Danh mục", "Mô tả", "Loại", "Số tiền"],
        ...list.map(function (item) {
            return [
                item.date || "",
                item.category || "",
                item.description || "",
                item.type === "income" ? "Thu nhập" : "Chi tiêu",
                item.amount || 0
            ];
        })
    ];
    const content = "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "quan-ly-chi-tieu-giao-dich.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast(t("exportedToast"));
}

attachAmountFormatting(balanceInput);
attachAmountFormatting(budgetInput);

form.addEventListener("submit", function (event) {
    event.preventDefault();
    const settings = collectSettingsFromForm();
    if (saveSettingsToStorage(settings)) {
        renderAvatarPreview();
        showToast(t("savedToast"));
    }
});

document.querySelectorAll('input[name="theme"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
        if (!radio.checked) return;
        const settings = collectSettingsFromForm();
        saveSettingsToStorage(settings);
    });
});

languageSelect.addEventListener("change", function () {
    applyLanguage(getCurrentLang());
    renderAvatarPreview();
    const settings = collectSettingsFromForm();
    saveSettingsToStorage(settings);
});

avatarUpload.addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
        showToast(t("invalidImageToast"));
        event.target.value = "";
        return;
    }
    const reader = new FileReader();
    reader.onload = function () {
        currentAvatarDataUrl = reader.result;
        renderAvatarPreview();
        const settings = collectSettingsFromForm();
        if (saveSettingsToStorage(settings)) {
            showToast(t("savedToast"));
        }
    };
    reader.onerror = function () {
        showToast(t("readImageError"));
    };
    reader.readAsDataURL(file);
});

document.getElementById("removeAvatarBtn").addEventListener("click", function () {
    currentAvatarDataUrl = "";
    avatarUpload.value = "";
    renderAvatarPreview();
    const settings = collectSettingsFromForm();
    if (saveSettingsToStorage(settings)) {
        showToast(t("savedToast"));
    }
});

document.getElementById("exportCsvBtn").addEventListener("click", exportTransactionsCsv);

document.getElementById("clearDataBtn").addEventListener("click", function () {
    if (!window.confirm(t("clearConfirm"))) return;
    localStorage.removeItem("transactions");
    localStorage.removeItem("finmate_savings_goals_v1");
    showToast(t("clearedToast"));
});

window.addEventListener("storage", function (event) {
    if (event.key === SETTINGS_KEY || event.key === THEME_KEY || event.key === LANGUAGE_KEY || event.key === NAME_KEY) {
        loadSettingsIntoForm();
    }
});

loadSettingsIntoForm();
