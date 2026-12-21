(() => {
  const STORAGE_KEY = "you_visitor_v1";
  const currentScript = document.currentScript;
  const shouldShowModal = currentScript && currentScript.dataset.modal === "true";

  // テスト用：URLに ?reset=1 を付けて開くと保存データを消去して再入力できる
  const params = new URLSearchParams(window.location.search);
  if (params.get("reset") === "1") {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    params.delete("reset");
    const qs = params.toString();
    const cleanUrl = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    window.history.replaceState({}, "", cleanUrl);
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.name !== "string" || typeof parsed.birth !== "string") {
        return null;
      }
      if (!parsed.name.trim() || !isValidBirth(parsed.birth)) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function clearData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
  }

  function getTodayLocal() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getTodayIso() {
    const now = getTodayLocal();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("-");
  }

  function isValidBirth(birthStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthStr || "");
    if (!match) return false;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (y < 1900) return false;
    const check = new Date(y, m - 1, d);
    if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) {
      return false;
    }
    return check.getTime() <= getTodayLocal().getTime();
  }

  function formatBirth(birthStr) {
    if (!birthStr) return "";
    return birthStr.replace(/-/g, "/");
  }

  function calcAge(birthStr) {
    if (!isValidBirth(birthStr)) return null;
    const [y, m, d] = birthStr.split("-").map(Number);
    const now = getTodayLocal();
    let age = now.getFullYear() - y;
    const beforeBirthday = now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d);
    if (beforeBirthday) age -= 1;
    return age >= 0 ? age : null;
  }

  function fillVisitorData(data) {
    document.querySelectorAll("[data-visitor-only]").forEach((el) => {
      el.style.display = data ? "" : "none";
    });
    if (!data) return;

    const age = calcAge(data.birth);

    document.querySelectorAll("[data-visitor-name]").forEach((el) => {
      el.textContent = data.name;
    });
    document.querySelectorAll("[data-visitor-birth]").forEach((el) => {
      el.textContent = formatBirth(data.birth);
    });
    document.querySelectorAll("[data-visitor-age]").forEach((el) => {
      el.textContent = age !== null ? `${age}歳` : "";
    });
    document.querySelectorAll("[data-visitor-entered]").forEach((el) => {
      el.textContent = data.enteredAt || "";
    });
  }

  function injectModalStyle() {
    if (document.getElementById("yvStyle")) return;
    const style = document.createElement("style");
    style.id = "yvStyle";
    style.textContent = `
      .yv-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(46, 41, 36, 0.72);
        backdrop-filter: blur(4px);
        opacity: 1;
        transition: opacity 0.25s ease;
      }
      .yv-overlay.yv-closing {
        opacity: 0;
        pointer-events: none;
      }
      .yv-dialog {
        width: 100%;
        max-width: 440px;
        background: var(--card, #fffdf7);
        color: var(--text, #2e2924);
        border: 1px solid var(--border, #e5dcc8);
        border-radius: 8px;
        padding: 28px 24px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.22);
        box-sizing: border-box;
      }
      .yv-title {
        margin: 0 0 12px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--border, #e5dcc8);
        font-size: 1.12rem;
        font-weight: 700;
        letter-spacing: 0.02em;
      }
      .yv-desc {
        margin: 0 0 18px;
        font-size: 0.88rem;
        line-height: 1.7;
        color: var(--text, #2e2924);
      }
      .yv-field {
        margin-bottom: 14px;
      }
      .yv-label {
        display: block;
        margin-bottom: 6px;
        font-size: 0.84rem;
        font-weight: 500;
      }
      .yv-input {
        width: 100%;
        padding: 10px 12px;
        border: 1px solid var(--border, #e5dcc8);
        border-radius: 6px;
        background: var(--bg, #faf4e6);
        color: var(--text, #2e2924);
        font-family: inherit;
        font-size: 0.95rem;
        box-sizing: border-box;
        color-scheme: light;
      }
      .yv-input:focus {
        outline: none;
        border-color: var(--accent, #3d352e);
      }
      .yv-error {
        min-height: 1.2em;
        margin: 4px 0 10px;
        font-size: 0.8rem;
        color: #a64b4b;
      }
      .yv-submit {
        width: 100%;
        padding: 12px;
        border: none;
        border-radius: 6px;
        background: var(--accent, #3d352e);
        color: #fffdf7;
        font-family: inherit;
        font-size: 0.92rem;
        font-weight: 500;
        cursor: pointer;
        transition: opacity 0.2s;
      }
      .yv-submit:hover {
        opacity: 0.88;
      }
      .yv-notes {
        margin: 14px 0 0;
        padding-top: 12px;
        border-top: 1px solid var(--border, #e5dcc8);
        font-size: 0.76rem;
        line-height: 1.6;
        color: var(--muted, #6e655b);
      }
    `;
    document.head.appendChild(style);
  }

  function openModal() {
    injectModalStyle();
    const prevOverflow = document.body.style.overflow || "";
    document.body.style.overflow = "hidden";

    const overlay = document.createElement("div");
    overlay.className = "yv-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "yvTitle");

    overlay.innerHTML = `
      <div class="yv-dialog">
        <h2 id="yvTitle" class="yv-title">閲覧者の確認</h2>
        <p class="yv-desc">
          本サイトにはクライアント限定資料を含みます。<br>
          閲覧時の表示名と生年月日を入力してください。
        </p>
        <form id="yvForm" autocomplete="off" novalidate>
          <div class="yv-field">
            <label for="yvName" class="yv-label">表示名（ニックネーム可）</label>
            <input type="text" id="yvName" class="yv-input" maxlength="30" placeholder="例：佐藤" autocomplete="off">
          </div>
          <div class="yv-field">
            <label for="yvBirth" class="yv-label">生年月日</label>
            <input type="date" id="yvBirth" class="yv-input" min="1900-01-01" max="${getTodayIso()}" autocomplete="off">
          </div>
          <p id="yvError" class="yv-error" aria-live="polite"></p>
          <button type="submit" class="yv-submit">確認して閲覧する</button>
        </form>
        <div class="yv-notes">
          ※ニックネーム・仮の日付でも構いません。<br>
          ※入力情報はブラウザ内のみで処理され、外部へ送信されません。
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const form = overlay.querySelector("#yvForm");
    const nameInput = overlay.querySelector("#yvName");
    const birthInput = overlay.querySelector("#yvBirth");
    const errorEl = overlay.querySelector("#yvError");

    setTimeout(() => nameInput.focus(), 50);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      const birth = birthInput.value.trim();

      if (!name) {
        errorEl.textContent = "表示名を入力してください。";
        nameInput.focus();
        return;
      }
      if (!isValidBirth(birth)) {
        errorEl.textContent = "正しい生年月日を入力してください。";
        birthInput.focus();
        return;
      }

      const data = {
        name,
        birth,
        enteredAt: new Date().toLocaleString("ja-JP")
      };
      saveData(data);
      fillVisitorData(data);

      overlay.classList.add("yv-closing");
      document.body.style.overflow = prevOverflow;
      setTimeout(() => overlay.remove(), 260);
    });
  }

  function init() {
    const data = loadData();
    fillVisitorData(data);
    if (shouldShowModal && !data) {
      openModal();
    }
  }

  window.YouVisitor = {
    get: loadData,
    reset: clearData,
    formatBirth,
    calcAge
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
