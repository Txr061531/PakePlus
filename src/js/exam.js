/* 学生端：登录、答题、答题卡、计时、交卷、成绩与解析 */
(function () {
  "use strict";

  var A = window.App, G = window.ExamGrading;
  var $ = A.$, $$ = A.$$;
  var paper = A.paper;

  var S = {
    settings: A.loadSettings(),
    session: null,
    flat: [],
    idx: 0,
    timer: null,
    graded: null,
    heartbeat: null,
    lastStudent: null
  };

  paper.sections.forEach(function (sec) {
    sec.questions.forEach(function (q) { S.flat.push({ q: q, section: sec }); });
  });

  /* ---------------- 视图切换 ---------------- */
  function show(view) {
    ["login", "exam", "result", "teacher"].forEach(function (v) {
      var el = document.getElementById("view" + v.charAt(0).toUpperCase() + v.slice(1));
      if (el) el.classList.toggle("active", v === view);
    });
    document.body.dataset.view = view;
    window.scrollTo(0, 0);
  }

  /* ---------------- 登录 ---------------- */
  function initLogin() {
    var last = null;
    try { last = JSON.parse(localStorage.getItem("nrm.student.v1") || "null"); } catch (e) { }
    if (last) {
      $("#inpName").value = last.name || "";
      $("#inpSid").value = last.sid || "";
      $("#inpClass").value = last.klass || "";
    } else {
      $("#inpClass").value = paper.meta.major;
    }

    var pending = A.loadSession();
    var box = $("#resumeBox");
    if (pending && !pending.submitted) {
      var left = Math.round((pending.deadline - Date.now()) / 1000);
      if (left > 0) {
        box.classList.add("show");
        box.innerHTML = '检测到未交卷的考试：<b>' + A.esc(pending.name) + '</b>（' + A.esc(pending.sid) + '），剩余 ' +
          A.fmtClock(left) + '。 <button class="btn small primary" id="btnResume">继续考试</button>' +
          ' <button class="btn small ghost" id="btnDiscard">放弃并重考</button>';
        $("#btnResume").onclick = function () { resume(pending); };
        $("#btnDiscard").onclick = async function () {
          if (await A.confirm("放弃本次考试", "已作答内容将被清除，且视为一次重新开考（会记录一次异常）。确定吗？", "确定放弃")) {
            A.clearSession();
            box.classList.remove("show");
            A.toast("已清除未完成的答卷");
          }
        };
      } else {
        A.clearSession();
      }
    }

    $("#loginForm").onsubmit = function (e) {
      e.preventDefault();
      startExam();
    };

    $("#btnTeacherEntry").onclick = function () { window.Teacher.open(); };

    // 入口页展示信息
    $("#metaCard").innerHTML =
      '<div class="meta-row"><span>考试科目</span><b>' + A.esc(paper.meta.course) + '</b></div>' +
      '<div class="meta-row"><span>试卷</span><b>' + A.esc(paper.meta.subtitle) + '</b></div>' +
      '<div class="meta-row"><span>适用班级</span><b>' + A.esc(paper.meta.major) + '</b></div>' +
      '<div class="meta-row"><span>满分 / 时长</span><b>' + paper.meta.fullScore + ' 分 / ' + paper.meta.durationMin + ' 分钟</b></div>' +
      '<div class="meta-row"><span>考试方式</span><b>' + A.esc(paper.meta.examType) + '</b></div>' +
      '<div class="meta-row"><span>出卷人</span><b>' + A.esc(paper.meta.author) + '</b></div>';
  }

  async function startExam() {
    var name = $("#inpName").value.trim();
    var sid = $("#inpSid").value.trim();
    var klass = $("#inpClass").value.trim();
    if (name.length < 2) { A.toast("请填写真实姓名", "warn"); $("#inpName").focus(); return; }
    if (!/^[0-9A-Za-z]{4,20}$/.test(sid)) { A.toast("请填写4-20位学号（数字或字母）", "warn"); $("#inpSid").focus(); return; }

    if (S.settings.fullscreen) A.Proctor.enterFullscreen();

    localStorage.setItem("nrm.student.v1", JSON.stringify({ name: name, sid: sid, klass: klass }));

    var now = Date.now();
    S.session = {
      id: A.uid("exam"),
      paperId: paper.meta.id,
      name: name, sid: sid, klass: klass,
      startedAt: now,
      deadline: now + paper.meta.durationMin * 60 * 1000,
      answers: {}, flags: [],
      events: [], snapshots: [],
      submitted: false,
      manual: {}, remark: "",
      _resumed: false
    };
    A.saveSession(S.session);
    beginExam();
    A.toast("考试开始，请遵守考试纪律", "ok");
  }

  function resume(session) {
    S.session = session;
    session._resumed = true;
    A.saveSession(session);
    beginExam();
    if (session.deadline - Date.now() <= 0) {
      A.toast("考试时间已结束，可继续作答，请尽快手动交卷", "warn");
    }
  }

  function beginExam() {
    show("exam");
    S.idx = 0;
    renderQuestion();
    renderSheet();
    startTimer();
    A.Proctor.start(S.session, S.settings, onProctorEvent);
    startHeartbeat();
    if (A.server.online) {
      A.postJSON("api/session", livePayload("exam"));
    }
    // 手机端返回键拦截
    history.pushState({ exam: true }, "");
    window.onpopstate = function () {
      if (S.session && !S.session.submitted) {
        history.pushState({ exam: true }, "");
        A.toast("考试进行中，请点击“交卷”结束考试", "warn");
      }
    };
  }

  /* ---------------- 计时 ---------------- */
  function startTimer() {
    clearInterval(S.timer);
    tick();
    S.timer = setInterval(tick, 1000);
  }

  function tick() {
    if (!S.session || S.session.submitted) return;
    var left = Math.round((S.session.deadline - Date.now()) / 1000);
    var el = $("#timerText");
    if (el) {
      el.textContent = left > 0 ? A.fmtClock(left) : "+" + A.fmtClock(-left);
      el.parentElement.classList.toggle("warn", left <= 300);
      el.parentElement.classList.toggle("over", left <= 0);
    }
    updateOvertime(left);
  }

  /* ---------------- 超时提示（不自动交卷） ---------------- */
  function updateOvertime(left) {
    var bar = $("#overtimeBar");
    if (left > 0) {
      if (bar) bar.remove();
      S.overdueNotified = false;
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "overtimeBar";
      bar.className = "overtime-bar";
      var host = $("#viewExam");
      if (host) host.insertBefore(bar, host.firstChild);
    }
    bar.innerHTML = '<b>考试时间已结束</b><span>已超时 ' + A.fmtClock(-left) +
      '，系统不会自动交卷，请立即点击「交卷」提交答卷</span>';
    if (!S.overdueNotified) {
      S.overdueNotified = true;
      A.toast("考试时间已结束，请尽快手动交卷", "warn");
    }
  }

  /* ---------------- 渲染题目 ---------------- */
  function current() { return S.flat[S.idx]; }

  function sectionCount() {
    var sec = current().section;
    return sec.questions.length;
  }

  function renderQuestion() {
    var item = current(), q = item.q, sec = item.section;
    var html = "";

    if (sec.materials) {
      var mat = sec.materials.filter(function (m) { return m.id === q.materialId; })[0];
      if (mat) html += renderMaterial(mat);
    }

    html += '<div class="q-card">';
    html += '<div class="q-head"><span class="q-badge">第 ' + (S.idx + 1) + " / " + S.flat.length + ' 题</span>' +
      '<span class="q-sec">' + A.esc(sec.title) + '</span>' +
      '<span class="q-score">' + sec.score + ' 分</span></div>';
    html += '<div class="q-stem">' + A.esc(q.stem) + '</div>';

    var val = S.session.answers[q.id];

    if (sec.type === "fill") {
      html += '<div class="fill-wrap"><input id="fillInput" class="fill-input" type="text" autocomplete="off" ' +
        'placeholder="在此填写答案，注意专业术语的准确写法"' + (val ? ' value="' + A.esc(val) + '"' : "") + '></div>' +
        '<div class="q-tip">填空题按标准答案自动比对，写法不同但意思正确的，教师可在后台人工改分。</div>';
    } else if (sec.type === "judge") {
      html += '<div class="judge-wrap">' +
        ['√', '×'].map(function (v) {
          return '<button class="judge-btn' + (val === v ? " sel" : "") + '" data-judge="' + v + '">' +
            '<span class="j-mark">' + v + '</span><span class="j-text">' + (v === "√" ? "正确" : "错误") + '</span></button>';
        }).join("") + '</div>';
    } else {
      html += '<div class="opt-list">' + q.options.map(function (text, i) {
        var letter = String.fromCharCode(65 + i);
        var sel = String(val || "").toUpperCase() === letter;
        return '<button class="opt' + (sel ? " sel" : "") + '" data-opt="' + letter + '">' +
          '<span class="opt-letter">' + letter + '</span><span class="opt-text">' + A.esc(text) + '</span></button>';
      }).join("") + '</div>';
    }

    html += '<div class="q-foot">' +
      '<button class="btn ghost small" id="btnFlag">' + (S.session.flags.indexOf(q.id) > -1 ? "★ 已标记" : "☆ 标记本题") + '</button>' +
      '<span class="q-pos">本节第 ' + (sec.questions.indexOf(q) + 1) + ' 题 · 共 ' + sectionCount() + ' 题</span>' +
      '</div></div>';

    $("#qArea").innerHTML = html;
    $("#btnPrev").disabled = S.idx === 0;
    $("#btnNext").textContent = S.idx === S.flat.length - 1 ? "已是最后一题" : "下一题 →";
    $("#btnNext").disabled = S.idx === S.flat.length - 1;

    if (sec.type === "fill") {
      var input = $("#fillInput");
      input.addEventListener("input", function () {
        setAnswer(q.id, input.value);
      });
      input.addEventListener("compositionend", function () { setAnswer(q.id, input.value); });
    }

    $("#btnFlag").onclick = function () {
      var i = S.session.flags.indexOf(q.id);
      if (i > -1) S.session.flags.splice(i, 1);
      else S.session.flags.push(q.id);
      A.saveSession(S.session);
      renderQuestion();
      renderSheet();
    };

    A.$$(".opt", $("#qArea")).forEach(function (btn) {
      btn.onclick = function () {
        setAnswer(q.id, btn.dataset.opt);
        A.$$(".opt", $("#qArea")).forEach(function (b) { b.classList.toggle("sel", b === btn); });
      };
    });
    A.$$(".judge-btn", $("#qArea")).forEach(function (btn) {
      btn.onclick = function () {
        setAnswer(q.id, btn.dataset.judge);
        A.$$(".judge-btn", $("#qArea")).forEach(function (b) { b.classList.toggle("sel", b === btn); });
      };
    });

    updateProgress();
  }

  function renderMaterial(mat) {
    return '<div class="material">' +
      '<div class="material-head"><b>' + A.esc(mat.title) + '</b><span>点击图片可查看大图</span></div>' +
      '<p class="material-desc">' + A.esc(mat.desc) + '</p>' +
      '<div class="thumb-row">' + mat.images.map(function (img, i) {
        return '<figure class="thumb" data-src="' + img.src + '" data-cap="' + A.esc(img.caption) + '">' +
          '<img src="' + img.src + '" alt="' + A.esc(img.caption) + '" loading="lazy">' +
          '<figcaption>' + A.esc(img.caption.split("  ")[0]) + '</figcaption></figure>';
      }).join("") + '</div></div>';
  }

  function setAnswer(qid, value) {
    S.session.answers[qid] = value;
    A.saveSession(S.session);
    updateProgress();
    renderSheet();
  }

  function answeredCount() {
    if (!S.session) return 0;
    return S.flat.filter(function (item) {
      var v = S.session.answers[item.q.id];
      return v != null && String(v).trim() !== "";
    }).length;
  }

  function updateProgress() {
    var done = answeredCount();
    $("#progressText").textContent = "已答 " + done + " / " + S.flat.length;
    $("#progressFill").style.width = (done / S.flat.length * 100) + "%";
  }

  /* ---------------- 答题卡 ---------------- */
  function renderSheet() {
    if (!S.session) return;
    var html = "";
    paper.sections.forEach(function (sec) {
      html += '<div class="sheet-sec"><h4>' + A.esc(sec.title) + '<em>' + sec.score + '分/题</em></h4><div class="sheet-grid">';
      sec.questions.forEach(function (q) {
        var item = S.flat.findIndex(function (f) { return f.q.id === q.id; });
        var v = S.session.answers[q.id];
        var done = v != null && String(v).trim() !== "";
        var cls = done ? "done" : "";
        if (item === S.idx) cls += " cur";
        if (S.session.flags.indexOf(q.id) > -1) cls += " flag";
        html += '<button class="sheet-item ' + cls + '" data-jump="' + item + '">' + q.no + '</button>';
      });
      html += '</div></div>';
    });
    $("#sheetGrid").innerHTML = html;
    A.$$("[data-jump]", $("#sheetGrid")).forEach(function (b) {
      b.onclick = function () {
        S.idx = Number(b.dataset.jump);
        renderQuestion();
        renderSheet();
        closeSheet();
      };
    });
  }

  function openSheet() { $("#sheetMask").classList.add("show"); }
  function closeSheet() { $("#sheetMask").classList.remove("show"); }

  /* ---------------- 交卷与评分 ---------------- */
  async function submitExam(auto, reason) {
    if (!S.session || S.session.submitted) return;
    if (!auto) {
      var blanks = G.blankQuestions(paper, S.session.answers);
      var msg = blanks.length
        ? "还有 " + blanks.length + " 道题未作答（第 " + blanks.slice(0, 8).map(function (q) { return q.no; }).join("、") +
        (blanks.length > 8 ? "…" : "") + " 题）。交卷后不可修改，确定交卷吗？"
        : "全部 " + S.flat.length + " 道题已作答，交卷后不可修改，确定交卷吗？";
      var ok = await A.confirm("确认交卷", msg, "确认交卷");
      if (!ok) return;
    }

    clearInterval(S.timer);
    clearInterval(S.heartbeat);
    S.session.submitted = true;
    S.session.submittedAt = Date.now();
    S.session.durationSec = Math.round((S.session.submittedAt - S.session.startedAt) / 1000);
    S.session.overtimeSec = Math.max(0, Math.round((S.session.submittedAt - S.session.deadline) / 1000));
    S.session.autoSubmitted = !!auto;
    S.session.submitReason = reason || "";
    S.session.events = A.Proctor.events;
    S.session.snapshots = A.Proctor.snapshots;
    S.session.riskScore = A.riskOf(S.session.events);
    S.session.riskLevel = A.riskLevel(S.session.riskScore).key;

    var graded = G.gradeAll(paper, S.session.answers);
    S.graded = graded;
    S.session.autoTotal = graded.total;
    S.session.sectionScores = graded.sections;
    S.session.manual = S.session.manual || {};
    S.session.total = G.totalWithManual(paper, graded, S.session.manual);
    S.session.graded = graded.items;

    A.Proctor.stop();
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (e) { }
    window.onpopstate = null;

    A.upsertRecord(S.session);
    A.saveSession(S.session);
    if (A.server.online && S.settings.serverSync) {
      A.postJSON("api/submit", S.session);
    }

    renderResult();
    show("result");
    A.toast(auto ? (reason || "已自动交卷") : "交卷成功，已完成自动评分", auto ? "warn" : "ok");
  }

  function renderResult() {
    var s = S.session, g = S.graded || G.gradeAll(paper, s.answers);
    var pass = s.total >= paper.meta.passScore;
    var level = A.riskLevel(s.riskScore || 0);

    var html = '<div class="result-card">' +
      '<div class="result-top">' +
      '<div class="score-ring ' + (pass ? "pass" : "fail") + '"><b>' + s.total + '</b><span>/ ' + paper.meta.fullScore + '</span></div>' +
      '<div class="result-meta">' +
      '<h2>' + A.esc(s.name) + ' <small>' + A.esc(s.sid) + '</small></h2>' +
      '<p>' + A.esc(paper.meta.course) + ' · ' + A.esc(paper.meta.subtitle) + '</p>' +
      '<p>用时 ' + A.fmtClock(s.durationSec) + (s.overtimeSec > 0 ? '（超时 +' + A.fmtClock(s.overtimeSec) + '）' : '') + ' · 交卷 ' + A.fmtDateTime(s.submittedAt) + '</p>' +
      '<p class="tagline">' + (pass ? "已及格" : "未及格") + ' · 风险等级：<span class="risk ' + level.key + '">' + level.label + '（' + (s.riskScore || 0) + '分）</span></p>' +
      '</div></div>';

    html += '<div class="section-scores">';
    paper.sections.forEach(function (sec) {
      var sc = (s.sectionScores && s.sectionScores[sec.id]) || { got: 0, full: sec.score * sec.questions.length, right: 0, review: 0 };
      html += '<div class="sec-score"><span>' + A.esc(sec.title.replace(/\s+/g, " ")) + '</span>' +
        '<b>' + sc.got + "<i>/" + sc.full + '</i></b>' +
        '<em>对 ' + sc.right + ' 题' + (sc.review ? " · 待复核 " + sc.review : "") + '</em></div>';
    });
    html += '</div>';

    // 异常记录
    html += '<div class="panel"><h3>监考记录</h3>';
    if (!s.events || !s.events.length) {
      html += '<p class="muted">本次考试未记录到异常行为。</p>';
    } else {
      var counts = {};
      s.events.forEach(function (e) { counts[e.type] = (counts[e.type] || 0) + 1; });
      html += '<div class="event-chips">' + Object.keys(counts).map(function (k) {
        var def = A.EVENT_DEFS[k] || { label: k };
        return '<span class="chip">' + A.esc(def.label) + ' × ' + counts[k] + '</span>';
      }).join("") + '</div>';
    }
    if (s.snapshots && s.snapshots.length) {
      html += '<div class="snap-row">' + s.snapshots.slice(-8).map(function (shot) {
        return '<img src="' + shot.src + '" title="' + A.fmtDateTime(shot.t) + '">';
      }).join("") + '</div><p class="muted tiny">考场抓拍（共 ' + s.snapshots.length + ' 张，仅教师可见）</p>';
    }
    html += '</div>';

    if (S.settings.showAnswerAfterSubmit) {
      html += '<div class="panel"><h3>逐题解析</h3><div class="review-list">';
      paper.sections.forEach(function (sec) {
        sec.questions.forEach(function (q) {
          var r = g.items[q.id];
          var mine = s.answers[q.id];
          var statusText = r.status === "right" ? "正确" : r.status === "blank" ? "未作答" : r.status === "review" ? "待教师复核" : "错误";
          var cls = r.status === "right" ? "ok" : r.status === "review" ? "review" : "bad";
          html += '<div class="review-item ' + cls + '">' +
            '<div class="review-head"><b>' + q.no + '.</b> ' + A.esc(q.stem) +
            '<span class="pill ' + cls + '">' + statusText + ' · ' + r.score + '/' + r.max + '分</span></div>' +
            '<div class="review-ans"><span>你的答案：<b>' + (mine ? A.esc(mine) : "—") + '</b></span>' +
            '<span>参考答案：<b>' + A.esc(q.answer || (q.answers || [])[0]) + '</b></span></div>' +
            '<div class="review-exp">' + A.esc(q.explanation) + '</div></div>';
        });
      });
      html += '</div></div>';
    }

    html += '<div class="result-actions">' +
      '<button class="btn primary" id="btnPrint">打印 / 导出成绩单</button>' +
      '<button class="btn ghost" id="btnBackHome">返回首页</button>' +
      '</div></div>';

    $("#resultBody").innerHTML = html;
    $("#btnPrint").onclick = function () { window.print(); };
    $("#btnBackHome").onclick = function () {
      A.clearSession();
      S.session = null;
      location.reload();
    };
  }

  /* ---------------- 监考回调 ---------------- */
  function onProctorEvent(ev, risk) {
    var badge = $("#riskBadge");
    if (badge) {
      var lv = A.riskLevel(risk);
      badge.className = "risk-badge " + lv.key;
      badge.textContent = "风险 " + risk + " · " + lv.label;
    }
    if (ev && ev.type !== "no_face") showWarn(ev);

    // 风险分只提示与记录，不再强制交卷
    var limit = Number(S.settings.autoSubmitRisk) || 0;
    if (limit > 0 && risk >= limit && !S.riskNotified && S.session && !S.session.submitted) {
      S.riskNotified = true;
      A.toast("风险分已达 " + risk + "，相关行为已记录，将随答卷提交给监考教师", "warn");
    }
  }

  var warnTimer = null;
  function showWarn(ev) {
    var mask = $("#warnMask");
    if (!mask) return;
    $("#warnText").textContent = ev.label;
    $("#warnDetail").textContent = "已记录第 " + A.Proctor.events.length + " 次异常 · " + A.fmtDateTime(ev.t);
    mask.classList.add("show");
    clearTimeout(warnTimer);
    warnTimer = setTimeout(function () { mask.classList.remove("show"); }, 2200);
  }

  /* ---------------- 心跳（服务端实时监考） ---------------- */
  function livePayload(status) {
    return {
      id: S.session.id,
      name: S.session.name,
      sid: S.session.sid,
      klass: S.session.klass,
      status: status,
      startedAt: S.session.startedAt,
      deadline: S.session.deadline,
      answered: answeredCount(),
      total: S.flat.length,
      risk: A.Proctor.getRisk(),
      lastEvent: (A.Proctor.events.slice(-1)[0] || {}).label || "",
      total_: S.session.total
    };
  }

  function startHeartbeat() {
    clearInterval(S.heartbeat);
    S.heartbeat = setInterval(function () {
      if (!S.session || S.session.submitted) return;
      A.postJSON("api/heartbeat", livePayload("exam"));
    }, 15000);
  }

  /* ---------------- 全局事件 ---------------- */
  function bind() {
    $("#btnPrev").onclick = function () {
      if (S.idx > 0) { S.idx--; renderQuestion(); renderSheet(); }
    };
    $("#btnNext").onclick = function () {
      if (S.idx < S.flat.length - 1) { S.idx++; renderQuestion(); renderSheet(); }
    };
    $("#btnSheet").onclick = openSheet;
    $("#btnSheetClose").onclick = closeSheet;
    $("#sheetMask").onclick = function (e) { if (e.target.id === "sheetMask") closeSheet(); };
    $("#btnSubmit").onclick = function () { submitExam(false); };
    $("#sheetSubmit").onclick = function () { closeSheet(); submitExam(false); };

    $("#qArea").addEventListener("click", function (e) {
      var fig = e.target.closest(".thumb");
      if (fig) openLightbox(fig.dataset.src, fig.dataset.cap);
    });

    $("#lightbox").onclick = function (e) {
      if (e.target.id === "lightbox" || e.target.classList.contains("lb-close")) {
        $("#lightbox").classList.remove("show");
      }
    };

    // 键盘快捷键：←→ 翻页（输入框内不响应）
    document.addEventListener("keydown", function (e) {
      if (document.body.dataset.view !== "exam") return;
      if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (e.key === "ArrowLeft" && S.idx > 0) { S.idx--; renderQuestion(); renderSheet(); }
      if (e.key === "ArrowRight" && S.idx < S.flat.length - 1) { S.idx++; renderQuestion(); renderSheet(); }
    });

    window.addEventListener("beforeunload", function () {
      if (S.session && !S.session.submitted) A.saveSession(S.session);
    });
  }

  function openLightbox(src, cap) {
    var lb = $("#lightbox");
    lb.innerHTML = '<div class="lb-inner"><img src="' + src + '" alt=""><div class="lb-cap">' + A.esc(cap || "") +
      '</div><button class="lb-close">关闭 ✕</button></div>';
    lb.classList.add("show");
  }

  /* ---------------- 启动 ---------------- */
  async function init() {
    bind();
    initLogin();
    await A.detectServer();
    if (A.server.online) {
      var dot = $("#serverDot");
      if (dot) { dot.classList.add("on"); dot.textContent = "已连接监考服务器"; }
    }
    show("login");

    // 演示模式：index.html?demo=1 用“演示考生”身份直接进入答题页，便于教师预览界面
    var params = new URLSearchParams(location.search);
    if (params.get("demo") === "1") {
      $("#inpName").value = "演示考生";
      $("#inpSid").value = "DEMO0001";
      $("#inpClass").value = paper.meta.major;
      var jump = Number(params.get("q") || 0);
      setTimeout(function () { startExam(); }, 300);
      if (jump > 0) {
        setTimeout(function () {
          S.idx = Math.max(0, Math.min(S.flat.length - 1, jump - 1));
          renderQuestion();
          renderSheet();
        }, 900);
      }
    }
  }

  window.Student = {
    S: S,
    show: show,
    submit: submitExam,
    renderResult: renderResult,
    livePayload: livePayload
  };

  document.addEventListener("DOMContentLoaded", init);
})();