/**
 * Серверless тест — только HTML/CSS/JS
 * Запуск: открыть index.html в браузере
 */

(function () {
  "use strict";

  const TEST_COUNT = 20;
  const TEST_SECONDS = 30 * 60;
  const WARN_SECONDS = 5 * 60;
  const STORAGE_KEY = "college_test_completed";

  const i18n = {
    ru: {
      platform: "платформа тестирования",
      badgeCourse: "Программное обеспечение — 2 курс — онлайн-тест",
      titleMain: "Онлайн-тестирование",
      subtitle: "Программное обеспечение · 2 курс",
      questionsWord: "вопросов",
      minutesWord: "минут",
      labelName: "ФИО студента",
      labelGroup: "Группа",
      labelSubject: "Предмет",
      noRetake: "⚠️ Повторное прохождение теста недоступно",
      btnStart: "Начать тест",
      rulesTitle: "Правила прохождения теста",
      rule1: "20 случайных вопросов без повторов",
      rule2: "30 минут на выполнение",
      rule3: "После выбора ответа — переход к следующему вопросу",
      rule4: "Тест нельзя пройти повторно",
      btnBack: "Назад",
      btnConfirmStart: "Начать",
      timerWarn: "Осталось мало времени!",
      labelTime: "Время",
      statCorrect: "Правильных",
      statWrong: "Ошибок",
      statPercent: "Процент",
      gradeLegend: "90–100% Отлично · 75–89% Хорошо · 50–74% Удовлетворительно · <50% Неудовлетворительно",
      btnHome: "Вернуться на главную",
      blockedTitle: "Вы уже проходили этот тест",
      blockedText: "Повторное прохождение для вашей группы и предмета недоступно.",
      timeoutTitle: "Время вышло!",
      timeoutText: "Тест завершён автоматически. Ваши ответы сохранены.",
      btnSeeResult: "Посмотреть результат",
      toastDone: "Тест завершён!",
      topic: "Тема",
      questionOf: "Вопрос",
      of: "из",
    },
    kz: {
      platform: "тестілеу платформасы",
      badgeCourse: "Бағдарламалық қамтамасыз ету — 2 курс — онлайн-тест",
      titleMain: "Онлайн-тестілеу",
      subtitle: "Бағдарламалық қамтамасыз ету · 2 курс",
      questionsWord: "сұрақ",
      minutesWord: "минут",
      labelName: "Студенттің аты-жөні",
      labelGroup: "Топ",
      labelSubject: "Пән",
      noRetake: "⚠️ Тестті қайта тапсыруға болмайды",
      btnStart: "Тестті бастау",
      rulesTitle: "Тест ережелері",
      rule1: "20 кездейсоқ сұрақ",
      rule2: "30 минут уақыт",
      rule3: "Жауап таңдағаннан кейін келесі сұрақ",
      rule4: "Тестті қайта тапсыруға болмайды",
      btnBack: "Артқа",
      btnConfirmStart: "Бастау",
      timerWarn: "Уақыт аз қалды!",
      labelTime: "Уақыт",
      statCorrect: "Дұрыс",
      statWrong: "Қате",
      statPercent: "Пайыз",
      gradeLegend: "90–100% Өте жақсы · 75–89% Жақсы · 50–74% Қанағаттанарлық",
      btnHome: "Басты бетке",
      blockedTitle: "Сіз бұл тестті бұрын тапсырғансыз",
      blockedText: "Қайта тапсыру мүмкін емес.",
      timeoutTitle: "Уақыт аяқталды!",
      timeoutText: "Тест автоматты түрде аяқталды.",
      btnSeeResult: "Нәтижені көру",
      toastDone: "Тест аяқталды!",
      topic: "Тақырып",
      questionOf: "Сұрақ",
      of: "/",
    },
  };

  let lang = "ru";
  let bank = null;
  let state = {
    fullName: "",
    group: "",
    subject: "",
    questions: [],
    index: 0,
    answers: {},
    startedAt: 0,
    timerId: null,
    secondsLeft: TEST_SECONDS,
    finished: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  function showScreen(id) {
    $$(".screen").forEach((s) => s.classList.remove("active"));
    $(id).classList.add("active");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function completionKey() {
    return `${state.fullName.trim().toLowerCase()}|${state.group}|${state.subject}`;
  }

  function isCompleted() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return list.includes(completionKey());
    } catch {
      return false;
    }
  }

  function markCompleted() {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const key = completionKey();
    if (!list.includes(key)) {
      list.push(key);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
  }

  function calcGrade(pct) {
    if (pct >= 90) return { text: lang === "kz" ? "Өте жақсы" : "Отлично", cls: "excellent" };
    if (pct >= 75) return { text: lang === "kz" ? "Жақсы" : "Хорошо", cls: "good" };
    if (pct >= 50) return { text: lang === "kz" ? "Қанағаттанарлық" : "Удовлетворительно", cls: "satisfactory" };
    return { text: lang === "kz" ? "Қанағаттанарлықсыз" : "Неудовлетворительно", cls: "fail" };
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function applyLang() {
    const t = i18n[lang];
    $$("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (t[key]) el.textContent = t[key];
    });
    document.documentElement.lang = lang === "kz" ? "kk" : "ru";
  }

  function showToast(msg) {
    const toast = $("#toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 3000);
  }

  async function loadBank() {
    if (window.QUESTIONS_BANK) return window.QUESTIONS_BANK;
    try {
      const res = await fetch("data/questions.json");
      if (res.ok) return res.json();
    } catch (_) {}
    throw new Error("Не загружен файл с вопросами. Подключите js/questions-data.js");
  }

  function renderChips(container, items, selected, onSelect) {
    container.innerHTML = "";
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip-btn" + (item === selected ? " selected" : "");
      btn.textContent = item;
      btn.addEventListener("click", () => onSelect(item));
      container.appendChild(btn);
    });
  }

  function selectGroup(g) {
    state.group = g;
    $("#selectGroup").value = g;
    renderChips($("#groupChips"), bank.groups, state.group, selectGroup);
    validateForm();
  }

  function selectSubject(s) {
    state.subject = s;
    renderChips($("#subjectChips"), bank.subjects, state.subject, selectSubject);
    validateForm();
  }

  function initForm() {
    state.group = bank.groups[0];
    state.subject = bank.subjects[0];
    $("#selectGroup").innerHTML = bank.groups.map((g) => `<option value="${g}">${g}</option>`).join("");
    renderChips($("#groupChips"), bank.groups, state.group, selectGroup);
    renderChips($("#subjectChips"), bank.subjects, state.subject, selectSubject);
    validateForm();
  }

  function validateForm() {
    const ok = $("#inputName").value.trim().length >= 2 && state.group && state.subject;
    $("#btnToRules").disabled = !ok;
  }

  function startTest() {
    state.questions = shuffle(bank.questions).slice(0, TEST_COUNT).map((q) => ({
      ...q,
      answers: shuffle(q.answers.map((a, i) => ({ ...a, id: i }))),
    }));
    state.index = 0;
    state.answers = {};
    state.startedAt = Date.now();
    state.secondsLeft = TEST_SECONDS;
    state.finished = false;
    showScreen("#screen-test");
    renderQuestion();
    startTimer();
  }

  function startTimer() {
    clearInterval(state.timerId);
    updateTimerUI();
    state.timerId = setInterval(() => {
      state.secondsLeft--;
      updateTimerUI();
      if (state.secondsLeft <= 0) {
        clearInterval(state.timerId);
        finishTest(true);
      }
    }, 1000);
  }

  function updateTimerUI() {
    const el = $("#timer");
    el.textContent = formatTime(state.secondsLeft);
    const warn = state.secondsLeft <= WARN_SECONDS;
    el.classList.toggle("danger", warn);
    $("#timerWarn").classList.toggle("hidden", !warn);
  }

  function renderQuestion() {
    const t = i18n[lang];
    const q = state.questions[state.index];
    const total = state.questions.length;
    const n = state.index + 1;

    $("#progressLabel").textContent = `${t.questionOf} ${n} ${t.of} ${total}`;
    $("#progressBar").style.width = `${(n / total) * 100}%`;
    $("#questionTopic").textContent = `${t.topic}: ${q.topic}`;
    $("#questionText").textContent = q.text;

    const list = $("#answersList");
    list.innerHTML = "";
    q.answers.forEach((a, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "answer-btn";
      btn.innerHTML = `<span class="answer-letter">${String.fromCharCode(65 + i)}.</span><span>${a.text}</span>`;
      btn.addEventListener("click", () => selectAnswer(q, a, btn));
      list.appendChild(btn);
    });

    $("#questionCard").classList.remove("animate-in");
    void $("#questionCard").offsetWidth;
    $("#questionCard").classList.add("animate-in");
  }

  function selectAnswer(q, answer, btnEl) {
    if (state.finished || state.answers[q.id]) return;
    $$(".answer-btn").forEach((b) => (b.disabled = true));
    btnEl.classList.add("selected");
    state.answers[q.id] = answer;

    setTimeout(() => {
      if (state.index + 1 >= state.questions.length) {
        finishTest(false);
      } else {
        state.index++;
        renderQuestion();
      }
    }, 400);
  }

  function finishTest(timedOut) {
    if (state.finished) return;
    state.finished = true;
    clearInterval(state.timerId);

    let correct = 0;
    state.questions.forEach((q) => {
      const a = state.answers[q.id];
      if (a && a.correct) correct++;
    });

    const total = state.questions.length;
    const wrong = total - correct;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const grade = calcGrade(pct);
    const elapsed = Math.floor((Date.now() - state.startedAt) / 1000);

    markCompleted();

    $("#scorePct").textContent = pct + "%";
    $("#gradeBadge").textContent = grade.text;
    $("#gradeBadge").className = "grade-badge " + grade.cls;
    $("#resName").textContent = state.fullName;
    $("#resGroup").textContent = state.group;
    $("#resSubject").textContent = state.subject;
    $("#resCorrect").textContent = correct;
    $("#resWrong").textContent = wrong;
    $("#resPercent").textContent = pct + "%";
    $("#resTime").textContent = `${formatTime(elapsed)} / 30:00`;

    if (timedOut) {
      $("#modalTimeout").classList.remove("hidden");
    } else {
      showScreen("#screen-result");
      showToast(i18n[lang].toastDone);
    }
  }

  function bindEvents() {
    $("#year").textContent = new Date().getFullYear();
    $("#inputName").addEventListener("input", validateForm);

    $("#btnToRules").addEventListener("click", () => {
      state.fullName = $("#inputName").value.trim();
      if (isCompleted()) {
        showScreen("#screen-blocked");
        return;
      }
      showScreen("#screen-rules");
    });

    $("#btnRulesBack").addEventListener("click", () => showScreen("#screen-home"));
    $("#btnRulesStart").addEventListener("click", startTest);

    $("#btnHome").addEventListener("click", resetHome);
    $("#btnBlockedHome").addEventListener("click", resetHome);
    $("#btnTimeoutResult").addEventListener("click", () => {
      $("#modalTimeout").classList.add("hidden");
      showScreen("#screen-result");
      showToast(i18n[lang].toastDone);
    });

    $("#themeBtn").addEventListener("click", () => {
      document.documentElement.classList.toggle("dark");
      const dark = document.documentElement.classList.contains("dark");
      $("#themeBtn").textContent = dark ? "☀️" : "🌙";
      localStorage.setItem("theme", dark ? "dark" : "light");
    });

    $$(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        lang = btn.dataset.lang;
        $$(".lang-btn").forEach((b) => b.classList.toggle("active", b === btn));
        applyLang();
      });
    });
  }

  function resetHome() {
    $("#inputName").value = "";
    state.fullName = "";
    validateForm();
    showScreen("#screen-home");
  }

  async function init() {
    bindEvents();
    if (localStorage.getItem("theme") === "dark") {
      document.documentElement.classList.add("dark");
      $("#themeBtn").textContent = "☀️";
    }
    applyLang();

    try {
      bank = await loadBank();
      initForm();
    } catch (e) {
      alert(e.message);
    }
  }

  init();
})();
