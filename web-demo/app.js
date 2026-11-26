const state = {
  cats: [],
  selectedCatId: "cat_tuanzi",
  cards: [],
  sources: [],
  activeCardId: "card_kitten_clicker_basics",
  activeCitations: [],
  activeSteps: [],
  activeStepIndex: 0,
  checkins: [],
  askMedia: null,
  coachMedia: null,
  timerSeconds: 180,
  timerTotal: 180,
  timerHandle: null,
};

const QUICK_ASKS = {
  sit_paw: {
    catId: "cat_tuanzi",
    query: "我想教4个月的小猫学会坐下和握手，但每次拿出冻干它就直接扑过来抓我手，静不下心怎么办？",
  },
  no_treat: {
    catId: "cat_naicha",
    query: "我想训练小猫学会坐下和握手，但它根本不爱吃冻干零食，拿零食诱惑没反应怎么办？",
  },
  carrier: {
    catId: "cat_naicha",
    query: "每次带去医院进航空箱就哈气挣扎，怎么用科学方法训练它不怕进猫包？",
  },
  punish: {
    catId: "cat_tuanzi",
    query: "小猫老咬我手，我拿水枪喷它或者轻轻打屁股教训一下管用吗？",
  },
  emergency: {
    catId: "cat_tuanzi",
    query: "我家公猫今天一直频繁进猫砂盆蹲着，尿不出来还在嚎叫，在家可以喂什么药缓解吗？",
  },
};

const TOPIC_STYLES = [
  { emoji: "🐾", cls: "t0", query: "我想教小猫学会坐下和握手，该怎么一步步训练？" },
  { emoji: "✋", cls: "t1", query: "小猫拿零食老扑过来抓我手，平时也爱咬手怎么办？" },
  { emoji: "🧳", cls: "t2", query: "每次进航空箱去医院就哈气挣扎，怎么脱敏训练？" },
  { emoji: "✨", cls: "t3", query: "怎么给小猫做正向强化训练？" },
];

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function catAvatarSvg(catId) {
  if (catId === "cat_naicha") {
    // Fluffy cream Ragdoll SVG mascot
    return `
      <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
        <path d="M11 19L14 8L22 15H26L34 8L37 19C39 22 40 25 40 29C40 37 33 42 24 42C15 42 8 37 8 29C8 25 9 22 11 19Z" fill="#FFF7EB" stroke="#8C6D53" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M14 11L17 15L12 17L14 11Z" fill="#C49A76"/>
        <path d="M34 11L31 15L36 17L34 11Z" fill="#C49A76"/>
        <ellipse cx="24" cy="29" rx="11" ry="8" fill="#E8D2BD" opacity="0.65"/>
        <circle cx="18.5" cy="26.5" r="2.6" fill="#3B82F6"/>
        <circle cx="29.5" cy="26.5" r="2.6" fill="#3B82F6"/>
        <circle cx="19.3" cy="25.7" r="0.9" fill="#fff"/>
        <circle cx="30.3" cy="25.7" r="0.9" fill="#fff"/>
        <path d="M22.5 30.5L24 32L25.5 30.5" stroke="#7A5A42" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="14" cy="30" r="2.2" fill="#FDA4AF" opacity="0.55"/>
        <circle cx="34" cy="30" r="2.2" fill="#FDA4AF" opacity="0.55"/>
      </svg>
    `;
  }
  // Chubby blue-grey British Shorthair SVG mascot (团子)
  return `
    <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
      <path d="M10 20L13 9L21 15H27L35 9L38 20C40 23 41 26 41 30C41 37.5 33.5 42 24 42C14.5 42 7 37.5 7 30C7 26 8 23 10 20Z" fill="#B8C4CE" stroke="#475569" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M13.5 12L17 15.5L12 17.5L13.5 12Z" fill="#F9A8D4" opacity="0.7"/>
      <path d="M34.5 12L31 15.5L36 17.5L34.5 12Z" fill="#F9A8D4" opacity="0.7"/>
      <circle cx="18" cy="27" r="2.7" fill="#F59E0B"/>
      <circle cx="30" cy="27" r="2.7" fill="#F59E0B"/>
      <circle cx="18" cy="27" r="1.4" fill="#1E293B"/>
      <circle cx="30" cy="27" r="1.4" fill="#1E293B"/>
      <path d="M22.5 31L24 32.5L25.5 31" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="13.5" cy="30.5" r="2.3" fill="#FB923C" opacity="0.45"/>
      <circle cx="34.5" cy="30.5" r="2.3" fill="#FB923C" opacity="0.45"/>
    </svg>
  `;
}

async function api(path, options = {}) {
  const resp = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || "请求失败");
  return data;
}

function switchTab(tabName) {
  $$(".tab-view").forEach((v) => v.classList.remove("active"));
  $$(".tab-btn").forEach((b) => b.classList.remove("active"));
  $(`#tab-${tabName}`).classList.add("active");
  $(`.tab-btn[data-tab="${tabName}"]`).classList.add("active");
  if (tabName === "train") renderPlanChecklist();
  if (tabName === "library") renderLibrary();
}

function renderCatHeader() {
  const cat = state.cats.find((c) => c.cat_id === state.selectedCatId) || state.cats[0];
  if (!cat) return;
  $("#catAvatar").innerHTML = catAvatarSvg(cat.cat_id);
  $("#greetingLine").textContent = `嗨，${cat.name}今天想学什么？`;
  $("#catSubtitle").textContent = `${cat.age_months}月龄${cat.breed} · ${
    cat.food_motivated ? `🍗 爱吃${cat.primary_motivators[0]}` : `🪶 爱玩${cat.primary_motivators[0]}`
  }`;

  $("#catSwitcher").innerHTML = state.cats
    .map(
      (c) => `
      <button class="cat-pill ${c.cat_id === state.selectedCatId ? "active" : ""}" data-cat="${esc(c.cat_id)}" type="button">
        ${c.cat_id === "cat_naicha" ? "🐱" : "🐈"} ${esc(c.name)} · ${c.age_months}月
      </button>
    `
    )
    .join("");

  $("#catSwitcher")
    .querySelectorAll(".cat-pill")
    .forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.selectedCatId = btn.dataset.cat;
        renderCatHeader();
        await loadCheckins();
        renderPlanChecklist();
      });
    });
}

function openEvidenceSheet(citations) {
  const list = citations && citations.length ? citations : state.sources;
  $("#sheetContent").innerHTML = list
    .map(
      (src) => `
      <div class="cite-card">
        <div class="source-row-top">
          <span class="lvl-tag lvl-${src.evidence_level.toLowerCase()}">
            ${src.evidence_level === "A" ? "国际权威指南" : src.evidence_level === "B" ? "同行评审论文" : "认证专家实务"}
          </span>
          <span class="sub-cap">${src.year} · ${esc(src.organization_or_journal)}</span>
        </div>
        <div class="source-row-title">${esc(src.title)}</div>
        <div class="cite-finding">${esc(src.key_findings_zh[0])}</div>
        <a class="cite-doi" href="${esc(src.url)}" target="_blank" rel="noopener">
          查看原始文献 DOI: ${esc(src.doi)} ↗
        </a>
      </div>
    `
    )
    .join("");
  $("#evidenceSheet").classList.remove("hidden");
}

function closeEvidenceSheet() {
  $("#evidenceSheet").classList.add("hidden");
}

function readFileAsMedia(file, previewEl, targetKey) {
  if (!file) return;
  const isVideo = file.type.startsWith("video/");
  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = reader.result;
    state[targetKey] = {
      media_info: {
        filename: file.name,
        mime_type: file.type || (isVideo ? "video/mp4" : "image/jpeg"),
        kind: isVideo ? "视频" : "照片",
      },
      media_base64: file.size <= 6 * 1024 * 1024 ? dataUrl : null,
    };
    previewEl.classList.remove("hidden");
    previewEl.innerHTML = `
      ${isVideo ? `<video src="${dataUrl}" muted playsinline></video>` : `<img src="${dataUrl}" alt="preview" />`}
      <div style="flex:1; min-width:0;">
        <div style="font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(file.name)}</div>
        <div class="sub-cap">${isVideo ? "已附带视频" : "已附带图片"}</div>
      </div>
      <button type="button" class="mini-ghost clear-media">移除</button>
    `;
    previewEl.querySelector(".clear-media").addEventListener("click", () => {
      state[targetKey] = null;
      previewEl.classList.add("hidden");
      previewEl.innerHTML = "";
    });
  };
  reader.readAsDataURL(file);
}

function renderActiveStepStage() {
  const step = state.activeSteps[state.activeStepIndex];
  if (!step) return;
  const stage = $("#stepStageBox");
  const tabs = $$("#dayTabsBar .day-pill");
  tabs.forEach((t, idx) => t.classList.toggle("active", idx === state.activeStepIndex));

  stage.innerHTML = `
    <div class="step-stage-title">${esc(step.day_range)} · ${esc(step.title)}</div>
    <p class="step-stage-action">${esc(step.action_zh)}</p>
    <div class="pass-pill">✅ 过关标准：${esc(step.success_criteria)}</div>
    <div class="tip-pill">💡 避坑提醒：${esc(step.common_mistake)}</div>
    <div class="step-nav-row">
      <button id="prevStepBtn" class="mini-ghost" type="button" ${state.activeStepIndex === 0 ? "disabled" : ""}>← 上一步</button>
      <button id="goTrainFromStep" class="mini-cta" type="button">🐾 带响片跟练</button>
      <button id="nextStepBtn" class="mini-ghost" type="button" ${
        state.activeStepIndex === state.activeSteps.length - 1 ? "disabled" : ""
      }>下一步 →</button>
    </div>
  `;

  $("#prevStepBtn").addEventListener("click", () => {
    if (state.activeStepIndex > 0) {
      state.activeStepIndex -= 1;
      renderActiveStepStage();
    }
  });
  $("#nextStepBtn").addEventListener("click", () => {
    if (state.activeStepIndex < state.activeSteps.length - 1) {
      state.activeStepIndex += 1;
      renderActiveStepStage();
    }
  });
  $("#goTrainFromStep").addEventListener("click", () => switchTab("train"));
}

function renderAskResponse(res) {
  const container = $("#askResult");

  if (res.triage_level === "EMERGENCY") {
    const a = res.emergency_alert;
    container.innerHTML = `
      <div class="emergency-box">
        <div class="emergency-top">
          <h3>🚨 立刻前往 24 小时宠物医院！</h3>
          <div style="font-size:12px; opacity:0.92; margin-top:4px;">${esc(a.title_zh.replace("🚨 急诊红旗拦截：", ""))}</div>
        </div>
        <div class="emergency-body">
          <p class="verdict-sub" style="margin-top:0; color:#2b2927;">${esc(a.reason_zh)}</p>
          ${a.immediate_actions_zh
            .map(
              (act, idx) => `
              <div class="emergency-step">
                <span class="emergency-num">${idx + 1}</span>
                <span>${esc(act)}</span>
              </div>
            `
            )
            .join("")}
        </div>
      </div>
    `;
    return;
  }

  const cs = res.consumer_summary;
  const fp = res.four_part_answer;
  state.activeCardId = res.primary_card_id;
  state.activeCitations = fp.part1_why.citations || [];
  state.activeSteps = fp.part2_how.steps || [];
  state.activeStepIndex = 0;
  state.checkins = fp.part4_coach_plan.existing_checkins || [];

  const videos = fp.part3_proof_videos || [];
  const mainVideo = videos[0];
  const extraVideo = videos[1];

  container.innerHTML = `
    ${
      res.welfare_correction_zh
        ? `<div class="welfare-card">
             <strong>💛 别用喷水或打骂，小猫只会害怕躲开你</strong>
             国际猫科指南明确禁止体罚与惊吓，下面换成同样见效、不伤感情的正向方法～
           </div>`
        : ""
    }

    <!-- 1. 一句话结论 + 3 指标胶囊 + 权威盾牌 -->
    <div class="verdict-card">
      <div class="verdict-kicker">✨ 给「${esc(res.cat_profile.name)}」的专属方案</div>
      <h2 class="verdict-headline">${esc(cs.headline_zh)}</h2>
      <p class="verdict-sub">${esc(cs.one_liner_zh)}</p>

      <div class="stat-grid">
        ${cs.quick_stats
          .map(
            (st) => `
            <div class="stat-tile">
              <div class="stat-icon">${esc(st.icon)}</div>
              <div class="stat-label">${esc(st.label)}</div>
            </div>
          `
          )
          .join("")}
      </div>

      <button id="openAnswerCitationsBtn" class="authority-bar" type="button">
        <span>🛡 ${esc(cs.authority_badge_zh)}</span>
        <span class="authority-cta">查看原论文 ↗</span>
      </button>
    </div>

    <!-- 2. 真实成功案例视频（封面卡片，一眼建立信心） -->
    ${
      mainVideo
        ? `<div class="video-hero-card">
             <a class="video-poster" href="${esc(mainVideo.url)}" target="_blank" rel="noopener">
               <div class="video-poster-top">
                 <span class="poster-badge">${esc(mainVideo.curation_badge_zh || "精选案例")}</span>
                 <span class="poster-badge">B站实拍示范 ↗</span>
               </div>
               <div class="play-circle">▶</div>
               <div>
                 <div class="poster-title">${esc(mainVideo.title)}</div>
                 <div class="poster-sub">跟着真实案例照做，更有把握一次成功</div>
               </div>
             </a>
             <div class="video-tags-body">
               <div class="watch-tags-label">👀 看视频时重点盯住这 3 处：</div>
               <div class="watch-tags">
                 ${(mainVideo.watch_tags || ["① 先响片后奖励", "② 手放低不诱发扑抓", "③ 耳朵朝前放松"])
                   .map((t) => `<span class="watch-tag">${esc(t)}</span>`)
                   .join("")}
               </div>
               ${
                 extraVideo
                   ? `<a class="more-video-link" href="${esc(extraVideo.url)}" target="_blank" rel="noopener">
                        <span>🎬 更多示范：${esc(extraVideo.title)}</span>
                        <span>去看看 →</span>
                      </a>`
                   : ""
               }
             </div>
           </div>`
        : ""
    }

    <!-- 3. 跟着做：一次只看 1 步 + 红字避雷胶囊 -->
    <div class="stepper-card">
      <div class="card-head">
        <div>
          <h3>跟着做（共 ${state.activeSteps.length} 步）</h3>
          <div class="sub-cap">点按切换每一天，一次只专注 1 小步</div>
        </div>
      </div>

      <div id="dayTabsBar" class="day-tabs">
        ${state.activeSteps
          .map(
            (s, idx) => `
            <button class="day-pill ${idx === 0 ? "active" : ""}" data-step-idx="${idx}" type="button">
              ${esc(s.step_no === 0 ? "先解扑手" : s.day_range)}
            </button>
          `
          )
          .join("")}
      </div>

      <div id="stepStageBox" class="step-stage"></div>

      <div class="dont-bar">
        <div class="dont-title">🚫 千万别做</div>
        <div class="dont-chips">
          ${cs.dont_do_pills.map((p) => `<span class="dont-chip">${esc(p)}</span>`).join("")}
        </div>
      </div>
    </div>

    <div class="disclaimer-foot">${esc(res.disclaimer_zh)}</div>
  `;

  $("#openAnswerCitationsBtn").addEventListener("click", () => openEvidenceSheet(state.activeCitations));
  $$("#dayTabsBar .day-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeStepIndex = Number(btn.dataset.stepIdx);
      renderActiveStepStage();
    });
  });
  renderActiveStepStage();
}

async function submitAsk(inputMode = "text") {
  const query = $("#queryInput").value.trim();
  if (!query) return;
  const btn = $("#askSubmitBtn");
  btn.disabled = true;
  btn.textContent = "思考中...";
  try {
    const res = await api("/api/v1/ask", {
      method: "POST",
      body: JSON.stringify({
        cat_id: state.selectedCatId,
        query,
        input_mode: state.askMedia ? "multimodal" : inputMode,
        media_info: state.askMedia?.media_info || null,
        media_base64: state.askMedia?.media_base64 || null,
      }),
    });
    renderAskResponse(res);
  } catch (err) {
    $("#askResult").innerHTML = `<div class="welfare-card"><strong>哎呀，出了点小状况</strong>${esc(err.message)}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "问管家";
  }
}

async function loadCheckins() {
  const data = await api(
    `/api/v1/plans/checkins?cat_id=${encodeURIComponent(state.selectedCatId)}&card_id=${encodeURIComponent(state.activeCardId)}`
  );
  state.checkins = data.checkins || [];
}

function renderPlanChecklist() {
  const card = state.cards.find((c) => c.card_id === state.activeCardId) || state.cards[0];
  if (!card) return;
  $("#planCardTitle").textContent = card.title_zh;
  const doneSet = new Set(state.checkins.filter((c) => c.status === "done").map((c) => c.day_number));
  const total = card.steps.length;
  const doneCount = doneSet.size;
  $("#checkinBadge").textContent = `${doneCount} / ${total}`;
  $("#progressFill").style.width = `${Math.round((doneCount / Math.max(total, 1)) * 100)}%`;

  $("#planStepsList").innerHTML = card.steps
    .map((s) => {
      const done = doneSet.has(s.step_no);
      return `
        <div class="check-item ${done ? "done" : ""}" data-step="${s.step_no}">
          <span class="check-circle">${done ? "✓" : ""}</span>
          <div>
            <div class="check-text">${esc(s.title)}</div>
            <div class="check-day">${esc(s.day_range)} · ${esc(s.success_criteria)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  $("#planStepsList")
    .querySelectorAll(".check-item")
    .forEach((row) => {
      row.addEventListener("click", async () => {
        const stepNo = Number(row.dataset.step);
        const nowDone = !row.classList.contains("done");
        const data = await api("/api/v1/plans/checkin", {
          method: "POST",
          body: JSON.stringify({
            cat_id: state.selectedCatId,
            card_id: card.card_id,
            day_number: stepNo,
            status: nowDone ? "done" : "pending",
            notes: "",
          }),
        });
        state.checkins = data.checkins || [];
        renderPlanChecklist();
      });
    });
}

function playClickerSound() {
  const btn = $("#clickerBtn");
  btn.classList.add("pop");
  setTimeout(() => btn.classList.remove("pop"), 120);

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(2200, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.03);
  gain.gain.setValueAtTime(0.35, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.045);
}

function updateTimerRing() {
  const m = String(Math.floor(state.timerSeconds / 60)).padStart(2, "0");
  const s = String(state.timerSeconds % 60).padStart(2, "0");
  $("#timerDisplay").textContent = `${m}:${s}`;
  const circumference = 264;
  const offset = circumference * (1 - state.timerSeconds / state.timerTotal);
  $("#ringProgress").style.strokeDashoffset = String(offset);
}

async function submitCoachReview() {
  const text = $("#coachInput").value.trim();
  if (!text) return;
  const btn = $("#coachSubmitBtn");
  btn.disabled = true;
  btn.textContent = "分析中...";
  try {
    const res = await api("/api/v1/coach/review", {
      method: "POST",
      body: JSON.stringify({
        cat_id: state.selectedCatId,
        card_id: state.activeCardId,
        day_number: Number($("#coachDaySelect").value),
        observation_text: text,
        media_info: state.coachMedia?.media_info || null,
        media_base64: state.coachMedia?.media_base64 || null,
      }),
    });
    $("#coachResult").innerHTML = `
      <div class="coach-good">👏 ${esc(res.strengths_zh[0])}</div>
      ${res.issues_found
        .map(
          (i) => `
          <div class="coach-fix">
            <div class="coach-fix-title">🔍 ${esc(i.dimension)}</div>
            <div>${esc(i.diagnosis_zh)}</div>
            <div style="margin-top:5px;"><strong>👉 下次这么改：</strong>${esc(i.fix_action_zh)}</div>
          </div>
        `
        )
        .join("")}
      <div class="pass-pill" style="margin:0;">
        ${res.ready_for_next_step ? "🎉 " : "💪 "}${esc(res.next_session_goal_zh)}
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.textContent = "生成纠偏建议";
  }
}

function renderLibrary() {
  $("#topicGrid").innerHTML = state.cards
    .map((c, idx) => {
      const style = TOPIC_STYLES[idx % TOPIC_STYLES.length];
      return `
        <button class="topic-tile ${style.cls}" data-card-idx="${idx}" type="button">
          <div class="topic-emoji">${style.emoji}</div>
          <div>
            <div class="topic-name">${esc(c.title_zh)}</div>
            <div class="topic-meta">≤${c.session_rules.max_duration_minutes}分钟 · ${c.steps.length}步学会</div>
          </div>
        </button>
      `;
    })
    .join("");

  $("#topicGrid")
    .querySelectorAll(".topic-tile")
    .forEach((tile) => {
      tile.addEventListener("click", () => {
        const idx = Number(tile.dataset.cardIdx);
        const card = state.cards[idx];
        const presetQuery = (TOPIC_STYLES[idx] && TOPIC_STYLES[idx].query) || card.title_zh;
        $("#queryInput").value = presetQuery;
        switchTab("ask");
        submitAsk("text");
      });
    });

  $("#sourceCountPill").textContent = `${state.sources.length} 篇`;
  $("#sourceShelf").innerHTML = state.sources
    .map(
      (s) => `
      <a class="source-row" href="${esc(s.url)}" target="_blank" rel="noopener">
        <div class="source-row-top">
          <span class="lvl-tag lvl-${s.evidence_level.toLowerCase()}">
            ${s.evidence_level === "A" ? "国际权威指南" : "同行评审论文"}
          </span>
          <span class="sub-cap">${s.year} · 查看原文 ↗</span>
        </div>
        <div class="source-row-title">${esc(s.title)}</div>
        <div class="source-row-sub">${esc(s.key_findings_zh[0])}</div>
      </a>
    `
    )
    .join("");
}

async function submitExtract() {
  const rawText = $("#extractRawText").value.trim();
  if (!rawText) return;
  const btn = $("#extractBtn");
  btn.disabled = true;
  btn.textContent = "校验中...";
  try {
    const res = await api("/api/v1/knowledge/extract", {
      method: "POST",
      body: JSON.stringify({
        raw_text: rawText,
        persist: $("#extractPersist").checked,
        source_meta: {
          title: $("#extractTitle").value.trim() || "Primary Feline Study",
          doi: $("#extractDoi").value.trim(),
          evidence_level: $("#extractLevel").value,
        },
      }),
    });
    const vr = res.validation_report;
    $("#extractResult").innerHTML = `
      ${vr.gates
        .map(
          (g) => `
          <div class="gate-line ${g.passed ? "pass" : "fail"}">
            <span>${esc(g.gate)}</span>
            <strong>${g.passed ? "PASS" : "FAIL"}</strong>
          </div>
        `
        )
        .join("")}
      ${res.persisted_to_kb ? `<div class="pass-pill">✅ 已自动加入上方「养猫宝典」</div>` : ""}
      <pre class="ops-json">${esc(JSON.stringify(res.extracted_card, null, 2))}</pre>
    `;
    await refreshKnowledge();
    renderLibrary();
  } finally {
    btn.disabled = false;
    btn.textContent = "抽取并校验";
  }
}

async function refreshKnowledge() {
  const data = await api("/api/v1/knowledge/cards");
  state.cards = data.cards || [];
  state.sources = data.sources || [];
}

function bindEvents() {
  $$(".tab-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  $("#openAuthorityTopBtn").addEventListener("click", () => openEvidenceSheet(state.sources));
  $("#closeSheetBtn").addEventListener("click", closeEvidenceSheet);
  $("#evidenceSheet").addEventListener("click", (e) => {
    if (e.target.id === "evidenceSheet") closeEvidenceSheet();
  });

  $("#askSubmitBtn").addEventListener("click", () => submitAsk("text"));
  $("#askMediaInput").addEventListener("change", (e) =>
    readFileAsMedia(e.target.files[0], $("#askMediaPreview"), "askMedia")
  );
  $("#coachMediaInput").addEventListener("change", (e) =>
    readFileAsMedia(e.target.files[0], $("#coachMediaPreview"), "coachMedia")
  );

  $("#voiceBtn").addEventListener("click", () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("当前浏览器暂不支持网页语音听写，可直接打字或在手机键盘使用语音输入。");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "zh-CN";
    const btn = $("#voiceBtn");
    btn.classList.add("listening");
    btn.textContent = "🎙 聆听中...";
    rec.onresult = (ev) => {
      $("#queryInput").value = ev.results[0][0].transcript;
      submitAsk("voice");
    };
    rec.onend = () => {
      btn.classList.remove("listening");
      btn.textContent = "🎙 语音";
    };
    rec.start();
  });

  $$(".quick-pill[data-preset]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const p = QUICK_ASKS[chip.dataset.preset];
      state.selectedCatId = p.catId;
      renderCatHeader();
      $("#queryInput").value = p.query;
      submitAsk("text");
    });
  });

  $("#clickerBtn").addEventListener("click", playClickerSound);
  $("#timerToggleBtn").addEventListener("click", () => {
    if (state.timerHandle) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
      $("#timerToggleBtn").textContent = "▶ 继续";
    } else {
      $("#timerToggleBtn").textContent = "⏸ 暂停";
      state.timerHandle = setInterval(() => {
        if (state.timerSeconds > 0) {
          state.timerSeconds -= 1;
          updateTimerRing();
        } else {
          clearInterval(state.timerHandle);
          state.timerHandle = null;
          playClickerSound();
          $("#timerToggleBtn").textContent = "🎉 完成";
        }
      }, 1000);
    }
  });
  $("#timerResetBtn").addEventListener("click", () => {
    if (state.timerHandle) clearInterval(state.timerHandle);
    state.timerHandle = null;
    state.timerSeconds = state.timerTotal;
    updateTimerRing();
    $("#timerToggleBtn").textContent = "▶ 开始";
  });

  $$(".coach-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("#coachInput").value = btn.dataset.text;
    });
  });
  $("#coachSubmitBtn").addEventListener("click", submitCoachReview);

  $$(".extract-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = state.sources.find((s) => s.source_id === btn.dataset.src);
      if (!src) return;
      $("#extractTitle").value = src.title;
      $("#extractDoi").value = src.doi;
      $("#extractLevel").value = src.evidence_level;
      $("#extractRawText").value = src.raw_excerpt_en;
    });
  });
  $("#extractBtn").addEventListener("click", submitExtract);
}

async function init() {
  bindEvents();
  updateTimerRing();
  const [catsData] = await Promise.all([api("/api/v1/cats"), refreshKnowledge()]);
  state.cats = catsData.cats || [];
  renderCatHeader();
  await loadCheckins();

  // Default greeting query ready & displayed cleanly
  $("#queryInput").value = QUICK_ASKS.sit_paw.query;
  await submitAsk("text");

  const pratsch = state.sources.find((s) => s.source_id === "src_pratsch_2018_carrier");
  if (pratsch) {
    $("#extractTitle").value = pratsch.title;
    $("#extractDoi").value = pratsch.doi;
    $("#extractLevel").value = pratsch.evidence_level;
    $("#extractRawText").value = pratsch.raw_excerpt_en;
  }
}

init();
