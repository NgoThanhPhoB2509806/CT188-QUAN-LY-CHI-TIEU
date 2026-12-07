(function () {
    const THEME_KEY = "finmateTheme";
    const NAME_KEY = "finmateUserName";
    const SETTINGS_KEY = "finmate_settings_v1";

    function getSavedSettings() {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (err) {
            return {};
        }
    }

    function applyTheme(theme) {
        const isDark = theme === "dark";
        document.body.classList.toggle("dark", isDark);
    }

    function updateSidebarUser() {
        const settings = getSavedSettings();
        const savedName = (settings.fullName || localStorage.getItem(NAME_KEY) || "").trim();
        const displayName = savedName || "Tài khoản";
        const initials = savedName
            ? savedName.split(/\s+/).map(function (p) { return p[0]; }).join("").slice(0, 2).toUpperCase()
            : "TK";

        const nameEl = document.getElementById("sidebarUserName");
        const avatarEl = document.getElementById("sidebarUserAvatar");
        if (nameEl) nameEl.textContent = displayName;
        if (avatarEl) {
            if (settings.avatarDataUrl) {
                avatarEl.textContent = "";
                const img = document.createElement("img");
                img.src = settings.avatarDataUrl;
                img.alt = "Ảnh đại diện";
                avatarEl.appendChild(img);
            } else {
                avatarEl.textContent = initials;
            }
        }
    }

    function getCurrencyCode() {
        const settings = getSavedSettings();
        const currency = settings.currency;
        if (currency === "USD" || currency === "EUR" || currency === "VND") {
            return currency;
        }
        return "VND";
    }

    function formatAppMoney(amount) {
        const num = Number(amount) || 0;
        const currency = getCurrencyCode();
        if (currency === "USD") {
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 2
            }).format(num);
        }
        if (currency === "EUR") {
            return new Intl.NumberFormat("de-DE", {
                style: "currency",
                currency: "EUR",
                maximumFractionDigits: 2
            }).format(num);
        }
        return new Intl.NumberFormat("vi-VN").format(Math.round(num)) + " đ";
    }

    function initCommon() {
        applyTheme(localStorage.getItem(THEME_KEY));
        updateSidebarUser();
    }

    window.addEventListener("storage", function (event) {
        if (event.key === THEME_KEY) {
            applyTheme(event.newValue);
        }
        if (event.key === NAME_KEY || event.key === SETTINGS_KEY) {
            updateSidebarUser();
        }
    });

    window.FinMateCommon = {
        THEME_KEY: THEME_KEY,
        NAME_KEY: NAME_KEY,
        SETTINGS_KEY: SETTINGS_KEY,
        getSavedSettings: getSavedSettings,
        applyTheme: applyTheme,
        updateSidebarUser: updateSidebarUser,
        getCurrencyCode: getCurrencyCode,
        formatMoney: formatAppMoney
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initCommon);
    } else {
        initCommon();
    }
})();
