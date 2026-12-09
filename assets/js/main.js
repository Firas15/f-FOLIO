/* =========================================================
   F/FOLIO — логика и анимации.
   Весь контент берётся из data/portfolio.js (window.PORTFOLIO).
   ========================================================= */
(() => {
  "use strict";

  // ?preview — предпросмотр из админки: данные берутся из черновика в localStorage
  // (несохранённые правки), а не из data/portfolio.js
  const PREVIEW_KEY = "fx-preview";
  const PREVIEW = new URLSearchParams(location.search).has("preview");

  /* ---------- Язык: ru (по умолчанию) / en ----------
     ?lang=en в адресе, кнопка в шапке или «lang en» в терминале — выбор запоминается.
     Статичный текст переводится по атрибутам data-en* в index.html, строки скрипта — tr(ru, en),
     содержимое из админки — полями en у каждой записи (пустое поле — остаётся русский). */
  const LANG = (() => {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "ru") {
      try { localStorage.setItem("lang", q); } catch {}
      return q;
    }
    try { return localStorage.getItem("lang") === "en" ? "en" : "ru"; } catch { return "ru"; }
  })();
  const EN = LANG === "en";
  const tr = (ru, en) => (EN ? en : ru);
  const LOCALE = tr("ru-RU", "en-US");

  // накладывает непустые английские поля поверх русских: строки, списки (теги) и вложенные объекты (учёба, работа)
  function overlay(base, en) {
    const out = { ...base };
    for (const [k, v] of Object.entries(en || {})) {
      if (Array.isArray(v)) { if (v.length) out[k] = v; }
      else if (v && typeof v === "object") out[k] = overlay(base[k] || {}, v);
      else if (String(v ?? "").trim()) out[k] = v;
    }
    return out;
  }
  const localize = (x) => (EN && x && typeof x === "object" && x.en ? overlay(x, x.en) : x);
  const localizeAll = (d) => ({
    ...d,
    profile: localize(d.profile || {}),
    contacts: (d.contacts || []).map(localize),
    projects: (d.projects || []).map(localize),
    achievementTypes: (d.achievementTypes || []).map(localize),
    achievements: (d.achievements || []).map(localize),
    hero: d.hero ? { ...d.hero, facts: (d.hero.facts || []).map(localize) } : d.hero,
  });

  const D = localizeAll((() => {
    if (PREVIEW) {
      try {
        const draft = JSON.parse(localStorage.getItem(PREVIEW_KEY) || "null");
        if (draft && typeof draft === "object") return draft;
      } catch {}
    }
    return window.PORTFOLIO || {};
  })());
  const P = D.profile || {};
  // скрытые записи не показываем; images[0] — обложка (старое поле image тоже понимаем)
  const withImages = (x) => ({ ...x, images: x.images && x.images.length ? x.images : x.image ? [x.image] : [] });
  const projects = (D.projects || []).filter((p) => !p.hidden).map(withImages);
  const achievements = (D.achievements || []).filter((a) => !a.hidden).map(withImages);
  const contacts = D.contacts || [];
  const cover = (x) => x.images[0] || "";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqReduce = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => mqReduce.matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isExternal = (url) => /^https?:/i.test(url || "");
  // форма слова после числа: plural(3, ["проект", "проекта", "проектов"]) → «проекта»;
  // по-английски форм две: [one, many, many] — «1 project» / «3 projects»
  const plural = (n, [one, few, many]) => {
    if (EN) return n === 1 ? one : many;
    const a = n % 10;
    const b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };

  const ICONS = {
    telegram: '<svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    email: '<svg viewBox="0 0 24 24"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>',
    vk: '<svg viewBox="0 0 24 24"><path style="fill:currentColor;stroke:none" d="M12.8 17.5C6.6 17.5 3 13.2 2.8 6.5h3.1c.1 4.9 2.3 7 4 7.4V6.5h2.9v4.2c1.7-.2 3.5-2.1 4.1-4.2h2.9c-.5 2.6-2.4 4.5-3.8 5.3 1.4.6 3.6 2.3 4.4 5.7h-3.2c-.7-2.1-2.4-3.8-4.4-4v4z"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    arrowUR: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    zoom: '<svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 0c.6 6.5 5.5 11.4 12 12-6.5.6-11.4 5.5-12 12C11.4 17.5 6.5 12.6 0 12 6.5 11.4 11.4 6.5 12 0Z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
  };
  const iconFor = (type) => ICONS[type] || ICONS.link;

  /* ---------- Вид работы: сайт / приложение / бот / база данных / модуль ----------
     От вида зависят заголовок карточки (окно браузера, окно программы, чат,
     клиент БД, терминал) и автоматическая обложка, если фото нет. */
  const KINDS = {
    site: { label: tr("Сайт", "Website"), icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>' },
    app: { label: tr("Приложение", "App"), icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/></svg>' },
    bot: { label: tr("Бот", "Bot"), icon: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v1M15 13v1M9.5 17h5"/><circle cx="12" cy="3.5" r=".5"/></svg>' },
    db: { label: tr("База данных", "Database"), icon: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5.5" rx="8" ry="2.5"/><path d="M4 5.5v13c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-13M4 12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5"/></svg>' },
    module: { label: tr("Модуль", "Module"), icon: '<svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/></svg>' },
  };
  const kindOf = (p) => (KINDS[p.kind] ? p.kind : "site");
  const slugOf = (t) => String(t || "project").toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-|-$/g, "") || "project";

  // подпись и иконка кнопки — по ссылке: GitHub → «Код на GitHub», Telegram → «Открыть бота»…
  function linkInfo(p) {
    const u = String(p.url || "").toLowerCase();
    if (/github\.com/.test(u)) return { label: tr("Код на GitHub", "Code on GitHub"), icon: ICONS.github };
    if (/gitlab\.com/.test(u)) return { label: tr("Код на GitLab", "Code on GitLab"), icon: ICONS.arrowUR };
    if (/(^|\/\/)(t\.me|telegram\.me)\//.test(u)) return { label: kindOf(p) === "bot" ? tr("Открыть бота", "Open the bot") : tr("Открыть в Telegram", "Open in Telegram"), icon: ICONS.telegram };
    if (/(drive\.google|disk\.yandex|yadi\.sk)/.test(u)) return { label: tr("Открыть материалы", "Open materials"), icon: ICONS.arrowUR };
    return { label: kindOf(p) === "site" ? tr("Открыть сайт", "Visit website") : tr("Открыть проект", "Open project"), icon: ICONS.arrowUR };
  }
  const linkButton = (p) => {
    if (!p.url) return "";
    const l = linkInfo(p);
    return `<a class="btn btn--accent btn--sm" href="${esc(p.url)}" target="_blank" rel="noopener" data-magnetic>${l.label} <span class="btn__icon">${l.icon}</span></a>`;
  };

  // заголовок карточки работы — «окно» под вид
  function cardBar(p) {
    const k = kindOf(p);
    const where = esc(p.domain || p.url || p.category);
    if (k === "app") return `<div class="mini-bar mini-bar--app"><span class="mini-bar__title">${KINDS.app.icon}${esc(p.title)}</span><span class="mini-bar__win" aria-hidden="true"><i></i><i></i><i></i></span></div>`;
    if (k === "bot") return `<div class="mini-bar mini-bar--bot"><span class="mini-bar__avatar">${KINDS.bot.icon}</span><span class="mini-bar__title">${esc(p.title)}<small>${tr("бот · онлайн", "bot · online")}</small></span></div>`;
    if (k === "db") return `<div class="mini-bar mini-bar--db"><span class="mini-bar__title">${KINDS.db.icon}${esc(slugOf(p.title))}.db</span><span class="mini-bar__tag">SQL</span></div>`;
    if (k === "module") return `<div class="mini-bar mini-bar--term"><span class="browser__dots"><i></i><i></i><i></i></span><span class="mini-bar__title">~/${esc(slugOf(p.title))} $ ./run</span></div>`;
    return `<div class="mini-bar"><span class="browser__dots"><i></i><i></i><i></i></span><span>${where}</span></div>`;
  }

  // обложка, если фото нет: схема под вид работы (страница, окно, чат, таблицы, код) + название
  function autoCover(p) {
    const k = kindOf(p);
    const art = {
      site: '<i class="ac-nav"></i><i class="ac-hero"></i><span class="ac-cols"><i></i><i></i><i></i></span>',
      app: '<span class="ac-win"><i class="ac-side"></i><span class="ac-panes"><i></i><i></i><i></i><i></i></span></span>',
      bot: '<span class="ac-chat"><i class="in"></i><i class="out"></i><i class="in short"></i><i class="out short"></i></span>',
      db: '<span class="ac-er"><span class="ac-tbl"><b></b><i></i><i></i><i></i></span><span class="ac-tbl"><b></b><i></i><i></i></span><span class="ac-tbl"><b></b><i></i><i></i><i></i></span></span>',
      module: '<span class="ac-code"><i style="--w:44%"></i><i style="--w:62%;--x:1"></i><i style="--w:38%;--x:2"></i><i style="--w:55%;--x:2"></i><i style="--w:30%;--x:1"></i><i style="--w:20%"></i></span>',
    }[k];
    return `
      <span class="auto-cover auto-cover--${k}">
        <span class="auto-cover__art" aria-hidden="true">${art}</span>
        <span class="auto-cover__meta"><span class="auto-cover__icon">${KINDS[k].icon}</span><span><b>${esc(p.title)}</b><small>${esc([KINDS[k].label, p.category].filter(Boolean).join(" · "))}</small></span></span>
      </span>`;
  }

  const featured = (() => {
    // порядок — как в списке работ (его задаёт админка)
    const f = projects.filter((p) => p.featured);
    return (f.length ? f : projects).slice(0, 3);
  })();

  /* ---------- Тост ----------
     «Скопировано: …» со стрелкой; клик по нему ведёт к карточке контактов */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.innerHTML = `<span>${esc(msg)}</span><i class="toast__go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></i>`;
    toastEl.title = tr("К контактам", "Go to contacts");
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 3200);
  }
  toastEl.addEventListener("click", () => {
    clearTimeout(toastTimer);
    toastEl.classList.remove("is-show");
    closeMailBubble();
    // к верху карточки под шапкой; пока едем, выше догружаются картинки и страница растёт — после остановки доводим
    const card = $("#contactCard");
    if (!card) return;
    const go = () => scrollTo({ top: card.getBoundingClientRect().top + scrollY - nav.offsetHeight - 16, behavior: reduced() ? "auto" : "smooth" });
    go();
    addEventListener("scrollend", go, { once: true });
  });
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(tr("Скопировано: ", "Copied: ") + text);
  }

  /* ---------- Разбивка текста ---------- */
  function splitChars(el) {
    let i = 0;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w) => `<span class="word">${[...w].map((c) => `<span class="char" style="--i:${i++}">${esc(c)}</span>`).join("")}</span>`)
      .join(" ");
  }

  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          // делим только по обычным пробелам — &nbsp; склеивает слова
          n.textContent.split(/([ \n\t\r]+)/).forEach((part) => {
            if (!part) return;
            if (/^[ \n\t\r]+$/.test(part)) return frag.append(" ");
            const w = document.createElement("span");
            w.className = "split-w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.append(inner);
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(el);
  }

  /* ---------- Рендер из данных ---------- */
  function renderProfile() {
    if (P.photo) $("#heroImg").src = P.photo;

    const socials = contacts
      .map((c) => `<a class="social" href="${esc(c.url)}" data-type="${esc(c.type)}" ${isExternal(c.url) ? 'target="_blank" rel="noopener"' : ""} aria-label="${esc(c.label)}: ${esc(c.value)}" title="${esc(c.value)}">${iconFor(c.type)}</a>`)
      .join("");
    $("#heroSocials").innerHTML = socials;
    $("#mobileContacts").innerHTML = contacts
      .map((c) => `<a class="chip" href="${esc(c.url)}" ${isExternal(c.url) ? 'target="_blank" rel="noopener"' : ""}>${iconFor(c.type)} ${esc(c.value)}</a>`)
      .join("");
  }

  /* ---------- Под именем: цифры ----------
     Задаются в админке («Профиль → Первый экран»). «Авто»-цифры
     считаются по видимым работам и достижениям, подпись без текста
     подбирается сама. */
  const HERO = D.hero || {};
  const FACT_WORDS = {
    projects: EN ? ["project", "projects", "projects"] : ["проект", "проекта", "проектов"],
    live: EN ? ["website live", "websites live", "websites live"] : ["сайт работает", "сайта работают", "сайтов работают"],
    achievements: EN ? ["achievement", "achievements", "achievements"] : ["достижение", "достижения", "достижений"],
  };

  function factShown(f) {
    const n = { projects: projects.length, live: projects.filter((p) => statusOf(p) === "live").length, achievements: achievements.length }[f.kind];
    if (n == null) return { value: String(f.value || ""), label: f.label || "" };
    return { value: String(n).padStart(2, "0"), label: f.label || plural(n, FACT_WORDS[f.kind]) };
  }

  function renderHeroMid() {
    const facts = (Array.isArray(HERO.facts) ? HERO.facts : []).slice(0, 4).map(factShown).filter((f) => f.value);
    if (facts.length) {
      $("#heroFactsList").innerHTML = facts
        .map((f) => {
          const num = `<b class="hero-fact__num">${esc(f.value)}</b>`;
          // текст в скобках не разрываем переносом: «(3 курс)» остаётся одним куском
          const label = esc(f.label).replace(/\([^)]*\)/g, (m) => m.replace(/ /g, " "));
          return `<li class="hero-fact">${num}<span class="hero-fact__label">${label}</span></li>`;
        })
        .join("");
      $("#heroFacts").hidden = false;
    }
  }

  function renderContacts() {
    $("#contactLinks").innerHTML = contacts
      .map(
        (c) => `
      <div class="contact-row">
        <span class="contact-row__label">${esc(c.label)}</span>
        <span class="contact-row__value">${esc(c.value)}</span>
        <a class="contact-row__link" href="${esc(c.url)}" ${isExternal(c.url) ? 'target="_blank" rel="noopener"' : ""} aria-label="${esc(c.label)}: ${esc(c.value)}" data-cursor="${tr("Написать", "Write")}"></a>
        <span class="contact-row__actions">
          <button class="contact-row__btn" type="button" data-copy="${esc(c.value)}" aria-label="${tr("Скопировать", "Copy")} ${esc(c.value)}" title="${tr("Скопировать", "Copy")}">${ICONS.copy}</button>
          <span class="contact-row__btn" aria-hidden="true">${ICONS.arrowUR}</span>
        </span>
      </div>`
      )
      .join("");
  }

  /* ---------- Все работы ---------- */
  const worksGrid = $("#worksGrid");
  const worksFilters = $("#worksFilters");
  let worksFilter = "all";
  const STATUS = { live: tr("Уже работает", "Live"), dev: tr("В разработке", "In progress") };
  const statusOf = (p) => (p.status === "dev" ? "dev" : "live");
  // карточки «Скоро здесь» тоже считаются «в разработке»
  const soonSlots = () => Math.max(0, D.upcomingSlots ?? 2);

  function renderWorkFilters() {
    const count = (s) => projects.filter((p) => statusOf(p) === s).length;
    const items = [
      ["all", projects.length + soonSlots(), tr("Все", "All")],
      ["live", count("live"), STATUS.live],
      ["dev", count("dev") + soonSlots(), STATUS.dev],
    ];
    worksFilters.innerHTML = items
      .map(([key, n, label]) => `<button class="filter${key === worksFilter ? " is-active" : ""}" type="button" data-filter="${esc(key)}" aria-pressed="${key === worksFilter}">${esc(label)}<sup>${n}</sup></button>`)
      .join("");
  }

  function workCard(p, i) {
    const num = String(projects.indexOf(p) + 1).padStart(2, "0");
    return `
      <article class="work-card is-entering" style="--i:${i}" data-tilt>
        <button class="work-card__link" type="button" data-project="${esc(p.id)}" data-cursor="${tr("Смотреть", "View")}" aria-label="${tr("Подробнее о проекте", "More about")} ${esc(p.title)}">
          <div class="work-card__media">
            ${cardBar(p)}
            ${cover(p)
              ? `<div class="work-card__shot" style="background-image:url('${esc(cover(p))}')" role="img" aria-label="${tr("Обложка проекта", "Project cover:")} ${esc(p.title)}"></div>`
              : `<div class="work-card__shot work-card__shot--auto" role="img" aria-label="${tr("Обложка проекта", "Project cover:")} ${esc(p.title)}">${autoCover(p)}</div>`}
            <span class="work-card__status is-${statusOf(p)}"><i class="pulse"></i>${STATUS[statusOf(p)]}</span>
            ${p.images.length > 1 ? `<span class="photo-count">${ICONS.image}${p.images.length}</span>` : ""}
          </div>
          <div class="work-card__body">
            <div class="work-card__top"><span class="work-card__num">${num}</span><span class="work-card__cat">${esc(p.category)}</span></div>
            <h3 class="work-card__title">${esc(p.title)}</h3>
            <p class="work-card__text">${esc(p.short)}</p>
            <span class="work-card__more">${tr("Подробнее", "Read more")} ${ICONS.arrowUR}</span>
            <ul class="tags">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          </div>
          <span class="work-card__arrow" aria-hidden="true">${ICONS.arrowUR}</span>
        </button>
      </article>`;
  }

  function soonCard(i) {
    return `
      <article class="work-card work-card--soon is-entering" style="--i:${i}">
        <div class="soon">
          <div class="soon__code" aria-hidden="true"><span class="tok-k">const</span> project = <span class="tok-k">new</span> Idea();<br>project.design();<br>project.build();<br>project.test();<br>// ${tr("скоро в продакшене", "shipping soon")}<span class="caret"></span></div>
          <div>
            <span class="soon__badge"><i class="pulse"></i>${tr("В разработке", "In progress")}</span>
            <h3 style="margin-top:14px">${tr("Новый проект", "New project")}</h3>
            <p>${tr("Скоро здесь появится ещё одна работа.", "Another project is coming here soon.")}</p>
          </div>
        </div>
      </article>`;
  }

  function renderWorks() {
    const list = worksFilter === "all" ? projects : projects.filter((p) => statusOf(p) === worksFilter);
    let html = list.map(workCard).join("");
    if (worksFilter !== "live") for (let k = 0; k < soonSlots(); k++) html += soonCard(list.length + k);
    worksGrid.innerHTML = html;
    bindTilt(worksGrid);
    markClamped();
  }

  // карточки одной высоты: название — до 2 строк, описание — до 3, теги — в одну строку.
  // Если что-то не влезло, у карточки появляется «Подробнее»: клик открывает окно работы с полным текстом
  function markClamped() {
    $$(".work-card", worksGrid).forEach((card) => {
      const cut = $$(".work-card__title, .work-card__text", card).some((el) => el.scrollHeight > el.clientHeight + 1);
      card.classList.toggle("is-clamped", cut);
      const tags = $(".tags", card);
      card.classList.toggle("is-tags-cut", !!tags && tags.scrollWidth > tags.clientWidth + 1);
    });
  }

  worksFilters.addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b || b.dataset.filter === worksFilter) return;
    worksFilter = b.dataset.filter;
    renderWorkFilters();
    renderWorks();
  });

  /* ---------- Достижения ----------
     Типы (вкладки) задаются в админке; { id: [«Дипломы», «Диплом»] }.
     Вкладка типа, в котором нет ни одного видимого достижения, не показывается. */
  const ACH_TYPES_DEFAULT = [
    { id: "diploma", plural: tr("Дипломы", "Diplomas"), single: tr("Диплом", "Diploma") },
    { id: "certificate", plural: tr("Сертификаты", "Certificates"), single: tr("Сертификат", "Certificate") },
    { id: "conference", plural: tr("Конференции", "Conferences"), single: tr("Конференция", "Conference") },
    { id: "showcase", plural: tr("Шоукейсы", "Showcases"), single: tr("Шоукейс", "Showcase") },
  ];
  const ACH_TYPES = Object.fromEntries(
    (Array.isArray(D.achievementTypes) && D.achievementTypes.length ? D.achievementTypes : ACH_TYPES_DEFAULT).map((t) => [t.id, [t.plural || t.single, t.single || t.plural]])
  );
  let achFilter = "all";

  function renderAchTabs() {
    const types = Object.entries(ACH_TYPES)
      .map(([k, v]) => [k, v[0], achievements.filter((a) => a.type === k).length])
      .filter(([, , n]) => n > 0);
    const tabs = [["all", tr("Все", "All"), achievements.length], ...types];
    $("#achTabs").innerHTML = tabs
      .map(([k, label, n]) => `<button class="ach-tab${k === achFilter ? " is-active" : ""}" type="button" data-type="${k}" aria-pressed="${k === achFilter}"><b>${n}</b><span>${label}</span>${n ? "" : `<small>${tr("скоро", "soon")}</small>`}</button>`)
      .join("");
  }

  function renderAch() {
    const list = achFilter === "all" ? achievements : achievements.filter((a) => a.type === achFilter);
    let html = list
      .map((a, i) => {
        const meta = [a.org, a.date].filter(Boolean).join(" · ");
        return `
        <article class="ach is-entering" style="--i:${i}">
          <button class="ach__media" type="button" data-ach="${esc(a.id)}" aria-label="${tr("Открыть фото:", "Open photos:")} ${esc(a.title)}" data-cursor="${tr("Смотреть", "View")}">
            <span class="ach__type">${esc((ACH_TYPES[a.type] || ["", tr("Событие", "Event")])[1])}</span>
            ${a.images.length > 1 ? `<span class="photo-count">${ICONS.image}${a.images.length}</span>` : ""}
            <img src="${esc(cover(a))}" alt="${esc(a.title)}" loading="lazy">
            <span class="ach__zoom" aria-hidden="true">${ICONS.zoom}</span>
          </button>
          <div class="ach__body"><h3>${esc(a.title)}</h3>${meta ? `<p>${esc(meta)}</p>` : ""}</div>
        </article>`;
      })
      .join("");
    const what = achFilter === "all" || !ACH_TYPES[achFilter] ? tr("новые достижения", "achievements") : ACH_TYPES[achFilter][0].toLowerCase();
    html += `
      <article class="ach ach--soon is-entering" style="--i:${list.length}">
        <span class="ach__plus">${ICONS.plus}</span>
        <h3>${tr("Скоро здесь", "Coming soon")}</h3>
        <p>${tr(`Добавлю ${esc(what)} — следите за обновлениями`, `More ${esc(what)} on the way — stay tuned`)}</p>
      </article>`;
    $("#achGrid").innerHTML = html;
  }

  $("#achTabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-type]");
    if (!b || b.dataset.type === achFilter) return;
    achFilter = b.dataset.type;
    renderAchTabs();
    renderAch();
  });

  /* ---------- Окно проекта / достижения с галереей ---------- */
  const mm = {
    el: $("#mediaModal"),
    stage: $("#mmStage"),
    thumbs: $("#mmThumbs"),
    counter: $("#mmCounter"),
    info: $("#mmInfo"),
    images: [],
    title: "",
    i: 0,
  };

  function openMedia(item, kind) {
    if (!item || typeof mm.el.showModal !== "function") return;
    mm.images = item.images;
    mm.title = item.title;
    mm.i = -1;
    mm.el.classList.toggle("is-single", mm.images.length < 2);
    mm.el.classList.toggle("is-photos", kind !== "project");
    mm.stage.innerHTML = mm.images.length
      ? mm.images
          // в --src нужен полный адрес: относительный путь из CSS-переменной браузер считает от style.css (assets/css/) и не находит фото
          .map((src, k) => `<div class="mm__slide" style="--src:url('${esc(new URL(src, document.baseURI).href)}')"><img src="${esc(src)}" alt="${esc(item.title)} — ${tr("фото", "photo")} ${k + 1}" decoding="async"></div>`)
          .join("")
      : kind === "project"
        ? `<div class="mm__slide is-active mm__slide--auto">${autoCover(item)}</div>`
        : `<div class="mm__slide is-active mm__empty">${tr("Фото скоро появятся", "Photos coming soon")}</div>`;
    mm.thumbs.innerHTML = mm.images.length > 1
      ? mm.images.map((src, k) => `<button class="mm__thumb" type="button" data-k="${k}" aria-label="${tr("Фото", "Photo")} ${k + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("")
      : "";
    $$(".mm__slide img", mm.stage).forEach((img) => {
      const fit = () => img.parentElement.classList.toggle("is-long", img.naturalHeight / img.naturalWidth > 1.9);
      img.complete ? fit() : img.addEventListener("load", fit, { once: true });
    });
    const tags = (item.tags || []).map((t) => `<li>${esc(t)}</li>`).join("");
    if (kind === "project") {
      mm.info.innerHTML = `
        <p class="sc-detail__cat">${esc(item.category)}</p>
        <h3 id="mmTitle">${esc(item.title)}</h3>
        ${item.domain ? `<p class="mm__domain">${esc(item.domain)}</p>` : ""}
        <p class="mm__desc">${esc(item.description || item.short)}</p>
        ${tags ? `<ul class="tags">${tags}</ul>` : ""}
        ${linkButton(item)}`;
    } else {
      const meta = [item.org, item.date].filter(Boolean).join(" · ");
      mm.info.innerHTML = `
        <p class="sc-detail__cat">${esc((ACH_TYPES[item.type] || ["", tr("Событие", "Event")])[1])}</p>
        <h3 id="mmTitle">${esc(item.title)}</h3>
        ${meta ? `<p class="mm__desc">${esc(meta)}</p>` : ""}`;
    }
    // строка состояния «iPad»: время и дата как в iPadOS — «14:05 пт, 24 окт.»
    const now = new Date();
    $("#ipadClock").textContent = `${now.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })}  ${now.toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short" })}`;
    mm.el.showModal();
    showMedia(0);
  }

  function showMedia(k) {
    const n = mm.images.length;
    if (!n) return;
    k = (k + n) % n;
    const dir = k > mm.i ? 1 : -1;
    mm.i = k;
    $$(".mm__slide", mm.stage).forEach((s, j) => {
      s.style.setProperty("--dir", dir);
      s.classList.toggle("is-active", j === k);
      if (j === k) s.scrollTop = 0;
    });
    $$(".mm__thumb", mm.thumbs).forEach((t, j) => {
      t.classList.toggle("is-active", j === k);
      if (j === k) t.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    mm.counter.textContent = `${k + 1} / ${n}`;
  }

  mm.el.addEventListener("click", (e) => {
    if (e.target === mm.el || e.target.closest(".mm__close")) return mm.el.close();
    if (e.target.closest(".mm__nav--prev")) return showMedia(mm.i - 1);
    if (e.target.closest(".mm__nav--next")) return showMedia(mm.i + 1);
    const t = e.target.closest(".mm__thumb");
    if (t) showMedia(+t.dataset.k);
  });
  mm.el.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showMedia(mm.i - 1);
    if (e.key === "ArrowRight") showMedia(mm.i + 1);
  });
  // свайп на телефоне
  let swipeX = null;
  mm.stage.addEventListener("pointerdown", (e) => (swipeX = e.clientX));
  mm.stage.addEventListener("pointerup", (e) => {
    if (swipeX === null) return;
    const dx = e.clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 50) showMedia(mm.i + (dx < 0 ? 1 : -1));
  });

  document.addEventListener("click", (e) => {
    const p = e.target.closest("[data-project]");
    if (p) return openMedia(projects.find((x) => x.id === p.dataset.project), "project");
    const a = e.target.closest("[data-ach]");
    if (a) openMedia(achievements.find((x) => x.id === a.dataset.ach), "ach");
  });

  /* ---------- Код «обо мне» с печатью ---------- */
  const codeLines = () => {
    const s = P.study || {};
    const w = P.work || {};
    const q = (t) => `"${t}"`;
    return [
      [["c", tr("// обо мне в двух словах", "// about me in a nutshell")]],
      [["k", "const "], ["v", "firas"], ["x", " = {"]],
      [["p", "  name"], ["x", ": "], ["s", q(`${P.firstName} ${P.lastName}`)], ["x", ","]],
      [["p", "  role"], ["x", ": "], ["s", q((P.role || "").toLowerCase())], ["x", ","]],
      [["p", "  study"], ["x", ": "], ["s", q(`${s.place} · ${s.short || s.program}`)], ["x", ","]],
      [["p", "  work"], ["x", ": "], ["s", q(`${w.company} · ${w.city}`)], ["x", ","]],
      [["p", "  projects"], ["x", ": "], ["n", String(projects.length)], ["x", ", "], ["c", tr("// и это только начало", "// and this is just the beginning")]],
      [["p", "  coffee"], ["x", ": "], ["n", "Infinity"], ["x", ","]],
      [["p", "  status"], ["x", ": "], ["s", q((P.status || "").toLowerCase())]],
      [["x", "};"]],
      [],
      [["v", "firas"], ["x", "."], ["p", "build"], ["x", "("], ["s", tr('"что-то крутое"', '"something awesome"')], ["x", ");"]],
    ];
  };

  function typeCode() {
    const body = $("#codeBody");
    const lines = codeLines();
    const caret = Object.assign(document.createElement("span"), { className: "caret" });
    const rows = lines.map(() => {
      const d = document.createElement("div");
      d.className = "code-line";
      body.append(d);
      return d;
    });
    if (reduced()) {
      lines.forEach((l, i) => (rows[i].innerHTML = l.map(([c, t]) => `<span class="tok-${c}">${esc(t)}</span>`).join("")));
      rows.at(-1).append(caret);
      return;
    }
    let li = 0, ti = 0, ci = 0, span = null;
    const step = () => {
      if (li >= lines.length) return;
      const row = rows[li];
      row.classList.add("is-current");
      const tok = lines[li][ti];
      if (!tok) {
        row.classList.remove("is-current");
        li++; ti = 0; ci = 0; span = null;
        if (li < lines.length) rows[li].append(caret);
        return setTimeout(step, 90);
      }
      if (!span) {
        span = document.createElement("span");
        span.className = "tok-" + tok[0];
        row.insertBefore(span, caret.parentNode === row ? caret : null);
        if (caret.parentNode !== row) row.append(caret);
      }
      span.textContent += tok[1][ci++];
      if (ci >= tok[1].length) { ti++; ci = 0; span = null; }
      setTimeout(step, 16 + Math.random() * 30);
    };
    rows[0].append(caret);
    step();
  }


  /* ---------- Ноутбук ---------- */
  const sc = {
    sec: $("#showcase"),
    laptop: $("#laptop"),
    screen: $("#screen"),
    view: $("#screenView"),
    url: $("#screenUrl"),
    tabs: $("#scTabs"),
    detail: $("#scDetail"),
    active: -1,
    on: false,
    bootTimer: 0,
    slides: [],
    anims: [],
  };

  function buildKeyboard() {
    const rows = [
      { fn: true, keys: Array(14).fill(1) },
      { keys: [...Array(13).fill(1), 1.6] },
      { keys: [1.6, ...Array(12).fill(1), 1] },
      { keys: [1.9, ...Array(11).fill(1), 1.9] },
      { keys: [2.4, ...Array(10).fill(1), 2.4] },
      { keys: [1, 1, 1, 1.3, 5.6, 1.3, 1, 1, 1, 1] },
    ];
    $("#keyboard").innerHTML = rows
      .map((r) => `<div class="kb-row${r.fn ? " kb-row--fn" : ""}">${r.keys.map((g) => `<i class="key" style="flex-grow:${g}"></i>`).join("")}</div>`)
      .join("");
  }

  function renderShowcase() {
    sc.view.innerHTML = featured
      .map((p) => (cover(p) ? `<div class="slide"><img src="${esc(cover(p))}" alt="${tr("Сайт", "Website")} ${esc(p.title)}" decoding="async"></div>` : `<div class="slide slide--auto">${autoCover(p)}</div>`))
      .join("");
    sc.slides = $$(".slide", sc.view);
    sc.tabs.innerHTML = featured
      .map(
        (p, i) => `<li><button class="sc-tab" type="button" data-i="${i}"><span class="sc-tab__num">${String(i + 1).padStart(2, "0")}</span><span class="sc-tab__title">${esc(p.title)}</span><span class="sc-tab__domain">${esc(p.domain)}</span><span class="sc-tab__bar"></span></button></li>`
      )
      .join("");
    sc.tabBtns = $$(".sc-tab", sc.tabs);
    renderDetail(0);
    sc.slides.forEach((s) => $("img", s)?.addEventListener("load", () => sc.active >= 0 && startSlideScroll(sc.active)));
  }

  // длинный скриншот сам едет вниз и обратно; полоска под вкладкой — прогресс первого прохода
  function startSlideScroll(i) {
    sc.anims.forEach((a) => a.cancel());
    sc.anims = [];
    const bar = $(".sc-tab__bar", sc.tabBtns[i]);
    const img = $("img", sc.slides[i]);
    const d = img && !reduced() ? img.offsetHeight - sc.view.offsetHeight : 0;
    if (d <= 10) return bar?.style.setProperty("--p", 1);
    const timing = { duration: Math.max(7000, d * 7), delay: 1400, easing: "cubic-bezier(.45,0,.55,1)" };
    sc.anims.push(img.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-d}px)` }], { ...timing, direction: "alternate", iterations: Infinity }));
    if (bar) sc.anims.push(bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { ...timing, fill: "forwards" }));
  }

  let urlTimer;
  function typeUrl(text) {
    clearInterval(urlTimer);
    sc.url.textContent = "";
    if (reduced()) return (sc.url.textContent = text);
    let k = 0;
    urlTimer = setInterval(() => {
      sc.url.textContent = text.slice(0, ++k);
      if (k >= text.length) clearInterval(urlTimer);
    }, 45);
  }

  function setActive(i) {
    if (i === sc.active || !featured[i]) return;
    const prev = sc.active;
    sc.active = i;
    sc.slides.forEach((s, k) => {
      s.classList.toggle("is-active", k === i);
      s.classList.toggle("is-prev", k === prev);
    });
    setTimeout(() => sc.slides[prev] && sc.active !== prev && sc.slides[prev].classList.remove("is-prev"), 950);
    sc.tabBtns.forEach((b, k) => {
      b.classList.toggle("is-active", k === i);
      b.style.setProperty("--p", 0);
    });
    typeUrl(featured[i].domain || featured[i].url || featured[i].category || featured[i].title);
    renderDetail(i);
    if (sc.on) startSlideScroll(i);
  }

  function renderDetail(i) {
    const p = featured[i];
    if (!p) return;
    sc.detail.innerHTML = `
      <p class="sc-detail__cat">${esc(p.category)}</p>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.description)}</p>
      <ul class="tags">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <div class="sc-detail__actions">
        ${linkButton(p)}
        <button class="btn btn--ghost btn--sm" type="button" data-project="${esc(p.id)}" data-magnetic>${tr("Подробнее", "Details")}${p.images.length > 1 ? ` · ${p.images.length} ${tr("фото", "photos")}` : ""}</button>
      </div>`;
  }

  function screenOn() {
    if (sc.on || sc.bootTimer) return;
    sc.screen.classList.add("is-booting");
    sc.bootTimer = setTimeout(() => {
      sc.bootTimer = 0;
      sc.on = true;
      sc.screen.classList.remove("is-booting");
      sc.screen.classList.add("is-on");
      if (sc.active < 0) setActive(0);
      else startSlideScroll(sc.active);
    }, reduced() ? 0 : 1150);
  }
  // ноутбук всегда открыт; экран включается, когда попадает в кадр,
  // дальше работы переключаются только вкладками (прокрутка страницы на экран не влияет)
  new IntersectionObserver((en) => en[0].isIntersecting && screenOn(), { threshold: 0.35 }).observe(sc.laptop);

  sc.tabs.addEventListener("click", (e) => {
    const b = e.target.closest(".sc-tab");
    if (!b) return;
    setActive(+b.dataset.i); // пока экран загружается — покажется сразу после загрузки
    screenOn();
  });

  // «печатающие» клавиши, пока экран включён
  setInterval(() => {
    if (!sc.on || document.hidden || reduced()) return;
    const keys = $$("#keyboard .key");
    const k = keys[(Math.random() * keys.length) | 0];
    k.classList.add("is-glow");
    setTimeout(() => k.classList.remove("is-glow"), 260);
  }, 420);

  /* ---------- Курсор-клякса ----------
     Свободно: капля, которая тянется по движению и слегка «дышит» краями.
     Над кнопкой: перетекает в её форму и подсвечивает, кнопку слегка тянет к мыши.
     Над крупным блоком (карточка, строка): обрисовывает его мягким контуром.
     Всё на пружинах, поэтому движение мягкое, с небольшим «желе». */
  const cursor = $(".cursor");
  const blob = $(".cursor__blob");
  const label = $(".cursor__label");
  const useCursor = finePointer && !reduced();
  const SNAP = "a, button, [data-cursor], select, summary, label[for]";
  const FREE = 14;
  // капля перетекает только в маленькие кнопки; над крупными блоками остаётся каплей
  const SMALL_W = 240;
  const SMALL_H = 64;

  const spring = (x) => ({ x, v: 0 });
  // k — жёсткость, d — затухание: d < 1 даёт лёгкий перелёт, как у жидкости
  const stepSpring = (s, to, k, d) => { s.v = (s.v + (to - s.x) * k) * d; s.x += s.v; };

  const cur = {
    x: innerWidth / 2, y: innerHeight / 2, // указатель
    cx: spring(innerWidth / 2), cy: spring(innerHeight / 2), // центр капли
    w: spring(FREE), h: spring(FREE), r: spring(FREE / 2),
    free: spring(1), // 1 — свободная капля, 0 — форма кнопки
    lx: spring(innerWidth / 2), ly: spring(innerHeight / 2), // ярлык
    mag: { x: spring(0), y: spring(0) },
    target: null, mode: "free", radius: 0, down: false, last: performance.now(), t: 0,
    lastScroll: scrollY,
  };

  function radiusOf(el, r) {
    let node = el;
    // у кнопки-обёртки радиуса может не быть — берём у родителя (карточка)
    for (let i = 0; i < 2 && node; i++, node = node.parentElement) {
      const v = getComputedStyle(node).borderTopLeftRadius;
      const n = parseFloat(v) || 0;
      if (n) return Math.min(v.endsWith("%") ? (n / 100) * Math.min(r.width, r.height) : n, Math.min(r.width, r.height) / 2);
    }
    return 10;
  }

  function setTarget(t) {
    if (t === cur.target) return;
    releaseMagnet();
    cur.target = t;
    if (!t) {
      cur.mode = "free";
    } else {
      const r = t.getBoundingClientRect();
      cur.mode = r.width <= SMALL_W && r.height <= SMALL_H ? "control" : "free";
      cur.radius = Math.max(radiusOf(t, r), 8);
    }
    cursor.classList.toggle("is-control", cur.mode === "control");
    const lab = t && t.closest("[data-cursor]");
    cursor.classList.toggle("is-label", !!lab);
    if (lab) label.textContent = lab.dataset.cursor;
  }

  function pickTarget(el) {
    if (!el || !el.closest) return setTarget(null);
    const typing = el.closest("input, textarea, [contenteditable]");
    cursor.classList.toggle("is-text", !!typing);
    setTarget(typing ? null : el.closest(SNAP));
  }

  // кнопка возвращается на место с пружинкой
  function releaseMagnet() {
    const el = cur.target;
    if (!el || !el.style.translate) return;
    const from = el.style.translate;
    el.style.translate = "";
    el.animate([{ translate: from }, { translate: "0px 0px" }], { duration: 650, easing: "cubic-bezier(.34,1.56,.64,1)" });
    cur.mag.x.x = cur.mag.y.x = cur.mag.x.v = cur.mag.y.v = 0;
  }

  function splash(x, y) {
    for (let i = 0; i < 7; i++) {
      const d = document.createElement("i");
      d.className = "cursor__drop";
      const size = 3 + Math.random() * 4;
      Object.assign(d.style, { width: size + "px", height: size + "px", left: x - size / 2 + "px", top: y - size / 2 + "px" });
      cursor.append(d);
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 16 + Math.random() * 20;
      d.animate(
        [{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist}px) scale(0)`, opacity: 0 }],
        { duration: 420 + Math.random() * 200, easing: "cubic-bezier(.2,.8,.3,1)" }
      ).onfinish = () => d.remove();
    }
  }

  // <dialog> открывается в «верхнем слое» и перекрывает любой z-index.
  // Курсор тоже живёт в верхнем слое (popover) и поднимается над каждым открытым окном.
  const canPopover = typeof HTMLElement.prototype.showPopover === "function";
  function raiseCursor() {
    const layers = [useCursor ? cursor : null].filter(Boolean);
    if (canPopover) {
      layers.forEach((el) => {
        if (!el.hasAttribute("popover")) el.setAttribute("popover", "manual");
        if (el.matches(":popover-open")) el.hidePopover();
        el.showPopover();
      });
    } else {
      const host = $("dialog[open]") || document.body;
      layers.forEach((el) => host.append(el));
    }
  }
  raiseCursor();
  $$("dialog").forEach((dlg) => new MutationObserver(() => raiseCursor()).observe(dlg, { attributes: true, attributeFilter: ["open"] }));

  if (useCursor) {
    root.classList.add("has-cursor");

    addEventListener("pointermove", (e) => {
      cur.x = e.clientX;
      cur.y = e.clientY;
      cursor.classList.remove("is-hidden");
    }, { passive: true });
    document.addEventListener("pointerover", (e) => pickTarget(e.target));
    addEventListener("pointerdown", (e) => {
      cur.down = true;
      splash(e.clientX, e.clientY);
    });
    addEventListener("pointerup", () => (cur.down = false));
    document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
    addEventListener("blur", () => cursor.classList.add("is-hidden"));
  }

  function updateCursor() {
    if (!useCursor) return;
    const now = performance.now();
    const steps = Math.min(4, Math.max(1, Math.round((now - cur.last) / 16.7)));
    cur.last = now;
    cur.t += steps * 0.016;

    // при прокрутке под неподвижной мышью оказывается другой элемент
    if (scrollY !== cur.lastScroll) {
      cur.lastScroll = scrollY;
      pickTarget(document.elementFromPoint(cur.x, cur.y));
    }

    const t = cur.target && cur.target.isConnected ? cur.target : null;
    if (!t && cur.target) setTarget(null);
    let tx = cur.x, ty = cur.y, tw = FREE, th = FREE, tr = FREE / 2;
    if (t && cur.mode === "control") {
      // кнопку тянет к мыши, капля облегает её уже сдвинутой
      if (cur.mode === "control") {
        const r0 = t.getBoundingClientRect();
        const mx = (cur.x - (r0.left + r0.width / 2)) * 0.22;
        const my = (cur.y - (r0.top + r0.height / 2)) * 0.32;
        for (let i = 0; i < steps; i++) {
          stepSpring(cur.mag.x, mx, 0.2, 0.7);
          stepSpring(cur.mag.y, my, 0.2, 0.7);
        }
        t.style.translate = `${cur.mag.x.x.toFixed(2)}px ${cur.mag.y.x.toFixed(2)}px`;
      }
      const r = t.getBoundingClientRect();
      const pad = 7;
      tw = r.width + pad * 2;
      th = r.height + pad * 2;
      tr = cur.radius + pad;
      // центр капли чуть смещается к указателю — будто она тянется за мышью
      const pull = 0.12;
      tx = r.left + r.width / 2 + (cur.x - (r.left + r.width / 2)) * pull;
      ty = r.top + r.height / 2 + (cur.y - (r.top + r.height / 2)) * pull;
      if (cur.down) { tw -= 6; th -= 6; }
    } else if (cur.down) {
      tw = th = FREE * 0.7;
      tr = tw / 2;
    }

    const free = cur.mode === "free";
    for (let i = 0; i < steps; i++) {
      stepSpring(cur.cx, tx, free ? 0.3 : 0.2, free ? 0.6 : 0.68);
      stepSpring(cur.cy, ty, free ? 0.3 : 0.2, free ? 0.6 : 0.68);
      stepSpring(cur.w, tw, 0.17, 0.68);
      stepSpring(cur.h, th, 0.17, 0.68);
      stepSpring(cur.r, tr, 0.17, 0.68);
      stepSpring(cur.free, free ? 1 : 0, 0.12, 0.75);
      stepSpring(cur.lx, cur.x + 18, 0.22, 0.62);
      stepSpring(cur.ly, cur.y + 22, 0.22, 0.62);
    }

    const f = clamp(cur.free.x);
    const w = Math.max(2, cur.w.x);
    const h = Math.max(2, cur.h.x);
    // растяжение по скорости — только у свободной капли
    const vx = cur.cx.v, vy = cur.cy.v;
    const speed = Math.hypot(vx, vy);
    const stretch = Math.min(speed * 0.05, 0.7) * f;
    const angle = speed > 0.1 ? Math.atan2(vy, vx) : 0;
    // «дыхание» краёв: каждый угол колышется в своём ритме
    const wob = (0.16 + Math.min(speed * 0.02, 0.2)) * f;
    const rr = cur.r.x;
    const c = (ph, sp) => (rr * (1 + wob * Math.sin(cur.t * sp + ph))).toFixed(1) + "px";
    const s = blob.style;
    s.width = w.toFixed(1) + "px";
    s.height = h.toFixed(1) + "px";
    s.borderRadius = `${c(0, 3.1)} ${c(1.7, 2.6)} ${c(3.4, 3.5)} ${c(5.1, 2.9)} / ${c(2.2, 2.8)} ${c(4, 3.3)} ${c(0.8, 2.4)} ${c(2.9, 3.7)}`;
    s.transform = `translate3d(${(cur.cx.x - w / 2).toFixed(1)}px, ${(cur.cy.x - h / 2).toFixed(1)}px, 0) rotate(${angle * f}rad) scale(${1 + stretch}, ${1 - stretch * 0.45})`;
    label.style.transform = `translate3d(${cur.lx.x.toFixed(1)}px, ${cur.ly.x.toFixed(1)}px, 0)`;
  }

  /* ---------- Заливка кнопок из точки входа курсора ---------- */
  document.addEventListener("pointerover", (e) => {
    const b = e.target.closest(".btn");
    if (!b || b.contains(e.relatedTarget)) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--fx", ((e.clientX - r.left) / r.width) * 100 + "%");
    b.style.setProperty("--fy", ((e.clientY - r.top) / r.height) * 100 + "%");
  });

  /* ---------- 3D-наклон карточек ---------- */
  function bindTilt(scope) {
    if (!finePointer || reduced()) return;
    $$("[data-tilt]", scope).forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((nx - 0.5) * 8).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - ny) * 6).toFixed(2) + "deg");
        card.style.setProperty("--mx", nx * 100 + "%");
        card.style.setProperty("--my", ny * 100 + "%");
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- Параллакс первого экрана ---------- */
  const hero = $(".hero");
  const heroPhoto = $("#heroPhoto");
  if (heroPhoto && finePointer && !reduced()) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      const s = heroPhoto.style;
      s.setProperty("--ry", (nx * 10).toFixed(2) + "deg");
      s.setProperty("--rx", (-ny * 8).toFixed(2) + "deg");
      s.setProperty("--px", (-nx * 14).toFixed(1) + "px");
      s.setProperty("--py", (-ny * 10).toFixed(1) + "px");
      s.setProperty("--lx", (nx * 22).toFixed(1) + "px");
      s.setProperty("--ly", (ny * 16).toFixed(1) + "px");
    });
    hero.addEventListener("pointerleave", () => {
      ["--rx", "--ry", "--px", "--py", "--lx", "--ly"].forEach((v) => heroPhoto.style.removeProperty(v));
    });
  }

  /* ---------- Подсветка карточки контактов ---------- */
  const contactCard = $("#contactCard");
  contactCard.addEventListener("pointermove", (e) => {
    const r = contactCard.getBoundingClientRect();
    contactCard.style.setProperty("--mx", e.clientX - r.left + "px");
    contactCard.style.setProperty("--my", e.clientY - r.top + "px");
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (b) copyText(b.dataset.copy);
  });

  /* ---------- «Облачко» у кнопки почты на первом экране ----------
     mailto без почтового клиента ничего не открывает, поэтому по клику
     над кнопкой всплывает сообщение: «печатает…», затем почта для
     сотрудничества, «Скопировать» и ссылки на новое письмо в Gmail и
     Яндекс Почте (открываются в браузере, адрес и тема уже вписаны). */
  const MAIL_SUBJECT = tr("Сотрудничество", "Collaboration");
  const webmail = (to) => [
    ["Gmail", `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(MAIL_SUBJECT)}`],
    [tr("Яндекс Почта", "Yandex Mail"), `https://mail.yandex.ru/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(MAIL_SUBJECT)}`],
  ];
  const heroSocials = $("#heroSocials");
  let mailBubble = null;

  function closeMailBubble() {
    if (!mailBubble) return;
    const b = mailBubble;
    mailBubble = null;
    $('.social[data-type="email"]', heroSocials)?.classList.remove("is-active");
    b.classList.remove("is-open");
    b.classList.add("is-closing");
    setTimeout(() => b.remove(), 260);
  }

  function openMailBubble(btn) {
    const c = contacts.find((x) => x.type === "email");
    if (!c) return;
    const b = document.createElement("div");
    b.className = "mail-bubble";
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-label", tr("Почта для сотрудничества", "Email for collaboration"));
    b.innerHTML = `
      <span class="mail-bubble__typing" aria-hidden="true"><i></i><i></i><i></i></span>
      <div class="mail-bubble__msg">
        <p>${tr("Пишите мне на почту — открыт к сотрудничеству:", "Email me — I’m open to collaboration:")}</p>
        <b class="mail-bubble__mail">${esc(c.value)}</b>
        <div class="mail-bubble__actions">
          <button class="mail-bubble__btn mail-bubble__btn--accent" type="button" data-copy="${esc(c.value)}">${ICONS.copy}${tr("Скопировать", "Copy")}</button>
          ${webmail(c.value).map(([name, url]) => `<a class="mail-bubble__btn" href="${esc(url)}" target="_blank" rel="noopener">${name}${ICONS.arrowUR}</a>`).join("")}
        </div>
      </div>
      <button class="mail-bubble__close" type="button" aria-label="${tr("Закрыть", "Close")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    heroSocials.append(b);
    // хвостик — над кнопкой, само облачко не вылезает за края экрана
    const box = heroSocials.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    const center = r.left + r.width / 2;
    const left = clamp(center - 34, 12, innerWidth - b.offsetWidth - 12);
    b.style.left = left - box.left + "px";
    b.style.setProperty("--tail", center - left + "px");
    if (!reduced()) {
      b.classList.add("is-typing");
      setTimeout(() => b.classList.remove("is-typing"), 700);
    }
    requestAnimationFrame(() => b.classList.add("is-open"));
    btn.classList.add("is-active");
    mailBubble = b;
  }

  heroSocials.addEventListener("click", (e) => {
    const a = e.target.closest('.social[data-type="email"]');
    if (!a) return;
    e.preventDefault();
    mailBubble ? closeMailBubble() : openMailBubble(a);
  });
  // закрывается крестиком, кликом мимо и клавишей Esc
  document.addEventListener("click", (e) => {
    if (!mailBubble) return;
    if (e.target.closest(".mail-bubble__close") || !e.target.closest('.mail-bubble, .social[data-type="email"]')) closeMailBubble();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeMailBubble());

  /* ---------- Шапка: состояние и активный раздел ---------- */
  const nav = $("#nav");
  const pill = $(".nav__pill");
  const navLinks = $$(".nav__links a");
  let activeLink = navLinks[0];
  function movePill(a) {
    if (!a || !a.offsetWidth) return;
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = `translateX(${a.offsetLeft - 4}px)`;
    pill.style.opacity = 1;
  }
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const link = navLinks.find((a) => a.dataset.spy === en.target.id);
        if (!link) return;
        navLinks.forEach((a) => a.classList.toggle("is-active", a === link));
        activeLink = link;
        movePill(link);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  ["top", "showcase", "about", "works", "achievements", "contact"].forEach((id) => $("#" + id) && spy.observe($("#" + id)));

  /* ---------- Мобильное меню ---------- */
  const burger = $("#burger");
  const menu = $("#mobileMenu");
  $$("nav a", menu).forEach((a, i) => a.style.setProperty("--i", i));
  function setMenu(open) {
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? tr("Закрыть меню", "Close menu") : tr("Открыть меню", "Open menu"));
    root.style.overflow = open ? "hidden" : "";
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
    } else {
      menu.classList.remove("is-open");
      setTimeout(() => !menu.classList.contains("is-open") && (menu.hidden = true), 700);
    }
  }
  burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));

  /* ---------- Тема ---------- */
  const metaTheme = $('meta[name="theme-color"]');
  const syncMeta = () => (metaTheme.content = root.dataset.theme === "light" ? "#f3efe6" : "#0c0c0d");
  syncMeta();
  function setTheme(next, x, y) {
    const apply = () => {
      root.dataset.theme = next;
      syncMeta();
      try { localStorage.setItem("theme", next); } catch {}
    };
    if (!document.startViewTransition || reduced()) return apply();
    root.classList.add("no-trans");
    const tr = document.startViewTransition(apply);
    tr.ready.then(() => {
      const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(.7,0,.3,1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
    tr.finished.finally(() => root.classList.remove("no-trans"));
  }
  $("#themeBtn").addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTheme(root.dataset.theme === "dark" ? "light" : "dark", r.left + r.width / 2, r.top + r.height / 2);
  });

  /* ---------- Появление при скролле ---------- */
  const revealIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.classList.add("in");
        if (el.id === "codeWin") typeCode();
        if (el.id === "footerGiant") lightFooter();
        revealIO.unobserve(el);
      });
    },
    { threshold: 0.2 }
  );

  function lightFooter() {
    $$("span", $("#footerGiant")).forEach((s, i) => setTimeout(() => s.classList.add("is-lit"), reduced() ? 0 : i * 70));
  }

  /* ---------- Подвал ---------- */
  function renderFooter() {
    const about = $("#footerAbout");
    if (about) about.textContent = `${[P.role, P.city].filter(Boolean).join(" · ")}. ${tr("Делаю сайты, веб-платформы и информационные системы — от идеи до продакшена.", "I build websites, web platforms and information systems — from idea to production.")}`;
    const st = $("#footerStatus");
    if (st && P.status) st.textContent = P.status;
    const tg = contacts.find((c) => c.type === "telegram") || contacts[0];
    const cta = $("#footerCta");
    if (cta && tg) {
      cta.href = tg.url;
      if (isExternal(tg.url)) Object.assign(cta, { target: "_blank", rel: "noopener" });
      $(".footer__cta-label", cta).textContent = tr("Написать в ", "Message me on ") + tg.label;
    }
    $("#footerProjects").innerHTML =
      projects
        .slice(0, 6)
        .map((p) =>
          p.url
            ? `<li><a href="${esc(p.url)}" target="_blank" rel="noopener"><span>${esc(p.title)}<small>${esc(p.domain || p.category)}</small></span>${ICONS.arrowUR}</a></li>`
            : `<li><button type="button" data-project="${esc(p.id)}"><span>${esc(p.title)}<small>${esc(p.category)}</small></span></button></li>`
        )
        .join("") + `<li><a href="#works" class="footer__more">${tr("Все работы →", "All work →")}</a></li>`;
    $("#footerContacts").innerHTML = contacts
      .map((c) => `<li><a href="${esc(c.url)}" ${isExternal(c.url) ? 'target="_blank" rel="noopener"' : ""}><i class="footer__ic">${iconFor(c.type)}</i><span>${esc(c.label)}<small>${esc(c.value)}</small></span></a></li>`)
      .join("");
  }

  /* ---------- Часы в подвале ---------- */
  function startClock() {
    const fmt = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: P.timezone || "Europe/Moscow" });
    const el = $("#clock");
    const tick = () => (el.textContent = `${P.city || ""}, ${fmt.format(new Date())}`);
    tick();
    setInterval(tick, 1000);
    $("#year").textContent = new Date().getFullYear();
  }

  // гигантское имя в подвале ровно по ширине экрана
  function fitGiant() {
    const g = $("#footerGiant");
    g.style.fontSize = "100px";
    const w = g.scrollWidth;
    if (w) g.style.fontSize = Math.min(220, (100 * (g.clientWidth * 0.94)) / w) + "px";
  }

  /* ---------- Бейдж на первом экране ----------
     Висит на ленте и чуть покачивается. Можно потянуть мышью или пальцем —
     раскачается и вернётся на пружине. Клик/тап/Enter — перевернуть:
     на обороте QR-код на Telegram и «чем я занят сейчас». */
  function initIdCard() {
    const card = $("#idcard");
    const flip = $("#idFlip");
    if (!card || !flip) return;

    const w = P.work || {};
    const s = P.study || {};
    $("#idName").textContent = [P.firstName, P.lastName].filter(Boolean).join(" ") || tr("Фирас Хашаб", "Firas Khashab");
    $("#idRole").textContent = [P.role, w.company].filter(Boolean).join(" · ");
    $("#nowWorkLabel").textContent = w.city ? `${tr("Работаю", "Working")} · ${w.city}` : tr("Работаю", "Working");
    $("#nowWork").innerHTML = w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.company)}</a>` : esc(w.company || "—");
    $("#nowStudy").textContent = [s.place, s.short || s.program].filter(Boolean).join(" · ") || "—";
    $("#nowStatus").textContent = P.status || tr("Открыт к новым проектам", "Open to new projects");
    if (P.qr) $("#idQr").src = P.qr;
    const tg = contacts.find((c) => c.type === "telegram") || contacts[0];
    const qrLink = $("#idQrLink");
    if (tg) {
      qrLink.href = tg.url;
      $("#idQr").alt = `${tr("QR-код", "QR code")}: ${tg.label} ${tg.value}`;
      if (isExternal(tg.url)) Object.assign(qrLink, { target: "_blank", rel: "noopener" });
    }
    const fmt = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", timeZone: P.timezone || "Europe/Moscow" });
    const clock = () => ($("#nowTime").textContent = `${P.city || tr("Местное время", "Local time")}, ${fmt.format(new Date())}`);
    clock();
    setInterval(clock, 15000);

    // переворот
    const setFlip = (on) => {
      card.classList.toggle("is-flipped", on);
      flip.setAttribute("aria-pressed", on);
      st.v += on ? -1.6 : 1.6; // переворот слегка раскачивает бейдж
    };
    flip.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setFlip(!card.classList.contains("is-flipped"));
      }
    });

    // маятник: угол a, скорость v; сам слегка покачивается, мышь над бейджем его чуть толкает
    const st = { a: 0, v: 0 };
    let visible = true;
    new IntersectionObserver((en) => (visible = en[0].isIntersecting)).observe(card);
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (!visible) return;
      const idle = reduced() ? 0 : Math.sin(now / 1500) * 1.4;
      st.v += (idle - st.a) * 0.018;
      st.v *= 0.965;
      st.a += st.v;
      card.style.setProperty("--swing", st.a.toFixed(2) + "deg");
    };
    requestAnimationFrame(tick);

    // тянуть бейдж нельзя — только нажать, чтобы перевернуть
    flip.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      setFlip(!card.classList.contains("is-flipped"));
    });
    flip.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && (st.v += 0.5 * (Math.random() < 0.5 ? -1 : 1)));
    flip.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") st.v += clamp(e.movementX * 0.012, -0.4, 0.4);
    });
  }

  // первый экран: каретка после имени,
  // а фон — настоящий код этого сайта, который подсвечивается вокруг курсора
  function initCodeHero() {
    $$(".hero__name .word").at(-1)?.insertAdjacentHTML("beforeend", '<i class="hero__caret" aria-hidden="true"></i>');
    const src = [initHeroAtmosphere, startSlideScroll, renderShowcase, openMedia, updateCursor, typeCode, setTheme]
      .map((f) => f.toString())
      .join("\n\n");
    let text = src;
    while (text.length < 16000) text += "\n\n" + src;
    $$(".hero__src").forEach((p) => (p.textContent = text));
  }

  /* ---------- Первый экран: жидкий свет и глитч имени ---------- */
  function initHeroAtmosphere() {
    initCodeHero();
    const cv = $("#heroLiquid");

    // свет: несколько тёплых пятен медленно плывут, одно тянется за курсором.
    // Рисуем на крошечном canvas — при растяжении он сам становится мягким.
    const ctx = cv.getContext("2d");
    const SCALE = 0.12;
    let w = 0, h = 0;
    const resize = () => {
      w = cv.width = Math.max(40, Math.round(hero.clientWidth * SCALE));
      h = cv.height = Math.max(40, Math.round(hero.clientHeight * SCALE));
    };
    resize();
    addEventListener("resize", resize);
    // x, y — опорная точка (доли экрана), r — радиус, fx/fy — скорость дрейфа
    const blobs = [
      { x: 0.5, y: 0.74, r: 0.34, c: [255, 140, 20], a: 0.5, fx: 0.07, fy: 0.05, ph: 0 },
      { x: 0.3, y: 0.62, r: 0.26, c: [255, 84, 30], a: 0.34, fx: 0.05, fy: 0.08, ph: 2.1 },
      { x: 0.72, y: 0.6, r: 0.25, c: [255, 196, 80], a: 0.28, fx: 0.06, fy: 0.04, ph: 4.2 },
      { x: 0.58, y: 0.95, r: 0.3, c: [230, 70, 40], a: 0.3, fx: 0.04, fy: 0.06, ph: 1.3 },
    ];
    const m = { x: 0.5, y: 0.7, tx: 0.5, ty: 0.7 };
    const lit = $(".hero__src--lit");
    const L = { x: null, y: null, ptr: false };
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      m.tx = (e.clientX - r.left) / r.width;
      m.ty = (e.clientY - r.top) / r.height;
      L.ptr = e.pointerType === "mouse";
    });
    hero.addEventListener("pointerleave", () => (L.ptr = false));
    let visible = true;
    new IntersectionObserver((en) => (visible = en[0].isIntersecting)).observe(hero);

    let last = 0;
    const draw = (now) => {
      requestAnimationFrame(draw);
      if (!visible || document.hidden || now - last < 33) return; // ~30 кадров хватает
      last = now;
      const t = now / 1000;
      const dark = root.dataset.theme !== "light";
      const k = dark ? 1 : 0.6;
      m.x = lerp(m.x, m.tx, 0.03);
      m.y = lerp(m.y, m.ty, 0.03);
      if (lit) {
        // «фонарик»: за мышью, а без мыши — медленно бродит сам
        const W = hero.clientWidth;
        const H = hero.clientHeight;
        const tx = L.ptr ? m.tx * W : W * (0.5 + 0.34 * Math.sin(t * 0.33));
        const ty = L.ptr ? m.ty * H : H * (0.48 + 0.24 * Math.sin(t * 0.51));
        L.x = L.x === null ? tx : lerp(L.x, tx, 0.22);
        L.y = L.y === null ? ty : lerp(L.y, ty, 0.22);
        lit.style.setProperty("--lx-src", L.x.toFixed(0) + "px");
        lit.style.setProperty("--ly-src", L.y.toFixed(0) + "px");
      }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
      const big = Math.max(w, h);
      const spot = (x, y, r, [cr, cg, cb], a) => {
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
        gr.addColorStop(0.55, `rgba(${cr},${cg},${cb},${a * 0.35})`);
        gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, w, h);
      };
      blobs.forEach((b) => {
        const x = (b.x + Math.sin(t * b.fx * 6.28 + b.ph) * 0.14 + (m.x - 0.5) * 0.08) * w;
        const y = (b.y + Math.cos(t * b.fy * 6.28 + b.ph) * 0.1 + (m.y - 0.5) * 0.06) * h;
        const r = b.r * big * (1 + Math.sin(t * 0.4 + b.ph) * 0.12);
        spot(x, y, r, b.c, b.a * k);
      });
      spot(m.x * w, m.y * h, 0.17 * big, [255, 150, 40], 0.26 * k);
    };
    if (reduced()) {
      visible = true;
      draw(1000);
    } else requestAnimationFrame(draw);

    // глитч имени: при наведении и изредка сам по себе
    const name = $("#heroName");
    const scramble = () => {
      if (reduced() || name.dataset.busy) return;
      name.dataset.busy = "1";
      const GL = "<>/{}[]=;:01#*";
      const cs = $$(".char", name);
      let left = cs.length;
      cs.forEach((c, i) => {
        const real = c.textContent;
        c.style.width = c.getBoundingClientRect().width + "px";
        c.style.textAlign = "center";
        let n = 0;
        const max = 3 + (i % 3) + ((Math.random() * 4) | 0);
        const id = setInterval(() => {
          if (++n <= max) return (c.textContent = GL[(Math.random() * GL.length) | 0]);
          clearInterval(id);
          c.textContent = real;
          c.style.width = c.style.textAlign = "";
          if (--left === 0) delete name.dataset.busy;
        }, 55);
      });
    };
    // только сам по себе, раз в 20 секунд: на наведение не реагирует, чтобы не отвлекать
    const schedule = () => setTimeout(() => { if (visible && !document.hidden) scramble(); schedule(); }, 20000);
    schedule();
  }

  /* ---------- Главный цикл ---------- */
  const progressBar = $("#scrollProgress");
  function loop() {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
    nav.classList.toggle("is-scrolled", y > 30);
    updateCursor();
    requestAnimationFrame(loop);
  }

  /* ---------- Язык страницы ----------
     Русский текст лежит в разметке, английский — в атрибутах data-en (текст),
     data-en-html (текст с разметкой), data-en-aria / -title / -alt / -cursor. */
  function applyStatic() {
    if (!EN) return;
    $$("[data-en]").forEach((el) => (el.textContent = el.dataset.en));
    $$("[data-en-html]").forEach((el) => (el.innerHTML = el.dataset.enHtml));
    $$("[data-en-aria]").forEach((el) => el.setAttribute("aria-label", el.dataset.enAria));
    $$("[data-en-title]").forEach((el) => (el.title = el.dataset.enTitle));
    $$("[data-en-alt]").forEach((el) => (el.alt = el.dataset.enAlt));
    $$("[data-en-cursor]").forEach((el) => (el.dataset.cursor = el.dataset.enCursor));
    $("#langBtn")?.setAttribute("lang", "ru");
    const title = "F/FOLIO · Firas Khashab, software developer";
    document.title = title;
    const meta = (sel, v) => document.querySelector(sel)?.setAttribute("content", v);
    meta('meta[name="description"]', "Portfolio of software developer Firas Khashab: websites, platforms and information systems. GameCode, Lib.Rusobr, Help-Lib.");
    meta('meta[property="og:title"]', title);
    meta('meta[property="og:description"]', "Websites, platforms and information systems.");
  }

  // смена языка — перезагрузка страницы
  function setLang(v) {
    try {
      localStorage.setItem("lang", v);
    } catch {}
    const u = new URL(location.href);
    u.searchParams.delete("lang");
    location.replace(u.href);
  }
  $("#langBtn")?.addEventListener("click", () => setLang(EN ? "ru" : "en"));

  /* ---------- Старт ---------- */
  function init() {
    applyStatic();
    root.classList.remove("i18n-wait");
    renderProfile();
    renderHeroMid();
    renderContacts();
    renderFooter();
    initIdCard();
    renderWorkFilters();
    renderWorks();
    renderAchTabs();
    renderAch();
    buildKeyboard();
    renderShowcase();
    splitChars($("#heroName"));
    $$("[data-split-words]").forEach(splitWords);

    const giant = $("#footerGiant");
    giant.innerHTML = [...giant.textContent].map((c) => (c === " " ? " " : `<span>${esc(c)}</span>`)).join("");

    $$(".reveal, [data-split-words], #codeWin, #footerGiant").forEach((el) => revealIO.observe(el));

    startClock();
    fitGiant();
    document.fonts && document.fonts.ready.then(() => {
      fitGiant();
      markClamped();
    });
    addEventListener("resize", () => {
      fitGiant();
      markClamped();
      movePill(activeLink);
      if (sc.on && sc.active >= 0) startSlideScroll(sc.active);
    });

    initHeroAtmosphere();
    requestAnimationFrame(() => movePill(activeLink));
    if (PREVIEW) initPreview();
    requestAnimationFrame(loop);
  }

  /* ---------- Предпросмотр из админки ----------
     Плашка внизу; ?open=<id> — сразу открыть окно этой работы/достижения
     (даже скрытой); админка переписывает черновик — страница обновляется сама. */
  function initPreview() {
    const bar = document.createElement("div");
    bar.className = "preview-bar";
    bar.innerHTML = `<i class="pulse"></i><span>${tr("Предпросмотр<em> — несохранённые правки из админки, обновляется сам</em>", "Preview<em> — unsaved changes from the admin panel, updates automatically</em>")}</span><button type="button">${tr("Закрыть", "Close")}</button>`;
    $("button", bar).addEventListener("click", () => (window.close(), bar.remove()));
    document.body.append(bar);

    const id = new URLSearchParams(location.search).get("open");
    const found = id && [
      ...(D.projects || []).map((p) => [withImages(p), "project"]),
      ...(D.achievements || []).map((a) => [withImages(a), "ach"]),
    ].find(([x]) => x.id === id);
    if (found) setTimeout(() => openMedia(found[0], found[1]), 400);

    let reloadTimer;
    addEventListener("storage", (e) => {
      if (e.key !== PREVIEW_KEY) return;
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => location.reload(), 300);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
