/* 教师端：登录、答卷列表、人工评分、导出、设置、实时监考入口 */
(function () {
  "use strict";

  var A = window.App, G = window.ExamGrading;
  var $ = A.$, $$ = A.$$;
  var paper = A.paper;

  var T = {
    tab: "list",
    keyword: "",
    currentId: null,
    records: [],
    sortBy: "score"
  };

  function authed() { return sessionStorage.getItem("nrm.teacher.ok") === "1"; }

  async function open() {
    if (!authed()) {
      var ok = await askPassword();
      if (!ok) return;
    }
    Student.show("teacher");
    T.tab = "list";
    T.currentId = null;
    render();
  }

  async function askPassword() {
    var s = A.loadSettings();
    var res = await A.modal({
      title: "教师身份验证",
      html: '<p class="muted">请输入教师端密码（默认 exam2026，可在设置中修改）。</p>' +
        '<input id="pwdInput" class="field" type="password" placeholder="教师密码" autocomplete="current-password">',
      actions: [{ key: false, label: "取消" }, { key: true, label: "进入", primary: true }]
    });
    if (!res) return false;
    var input = $("#pwdInput");
    var val = input ? input.value : "";
    if (val !== String(s.teacherPassword)) {
      A.toast("密码错误", "warn");
      return false;
    }
    sessionStorage.setItem("nrm.teacher.ok", "1");
    return true;
  }

  /* ---------------- 主渲染 ---------------- */
  function render() {
    T.records = A.loadRecords();
    var host = $("#teacherBody");

    var stats = buildStats();
    var html = '<div class="t-head">' +
      '<div><h2>教师工作台</h2><p class="muted">' + A.esc(paper.meta.course) + ' · ' + A.esc(paper.meta.subtitle) + '</p></div>' +
      '<div class="t-actions">' +
      (A.server.online ? '<a class="btn ghost small" href="monitor.html" target="_blank">实时监考大屏</a>' : "") +
      '<button class="btn ghost small" id="btnTClose">退出</button>' +
      '</div></div>';

    html += '<div class="stat-row">' +
      statCard("答卷数", stats.count, "份") +
      statCard("平均分", stats.avg, "分") +
      statCard("及格率", stats.passRate, "%") +
      statCard("待人工复核", stats.review, "题次") +
      statCard("高风险", stats.high, "人次") +
      '</div>';

    html += '<div class="tabs"><button class="tab ' + (T.tab === "list" ? "on" : "") + '" data-tab="list">答卷列表</button>' +
      '<button class="tab ' + (T.tab === "overview" ? "on" : "") + '" data-tab="overview">成绩总览</button>' +
      '<button class="tab ' + (T.tab === "set" ? "on" : "") + '" data-tab="set">考试设置</button></div>';

    if (T.currentId) {
      html += renderDetail(T.currentId);
    } else if (T.tab === "list") {
      html += renderList();
    } else if (T.tab === "overview") {
      html += renderOverview();
    } else {
      html += renderSettings();
    }

    host.innerHTML = html;
    bind();
  }

  function statCard(label, value, unit) {
    return '<div class="stat"><span>' + label + '</span><b>' + value + '<i>' + unit + '</i></b></div>';
  }

  function buildStats() {
    var list = T.records;
    if (!list.length) return { count: 0, avg: "—", passRate: "—", review: 0, high: 0, max: "—", min: "—", median: "—" };
    var sum = 0, pass = 0, review = 0, high = 0;
    var scores = [];
    list.forEach(function (r) {
      var t = Number(r.total || 0);
      sum += t;
      scores.push(t);
      if (t >= paper.meta.passScore) pass++;
      var g = r.graded || G.gradeAll(paper, r.answers);
      review += G.reviewQuestions(paper, { items: g.items || g }).length;
      if ((r.riskScore || 0) >= 15) high++;
    });
    scores.sort(function (a, b) { return a - b; });
    var mid = scores.length % 2
      ? scores[(scores.length - 1) / 2]
      : Math.round((scores[scores.length / 2 - 1] + scores[scores.length / 2]) / 2 * 10) / 10;
    return {
      count: list.length,
      avg: Math.round(sum / list.length * 10) / 10,
      passRate: Math.round(pass / list.length * 1000) / 10,
      review: review, high: high,
      max: scores[scores.length - 1],
      min: scores[0],
      median: mid
    };
  }

  function sectionScore(rec, g, sec) {
    var got = 0;
    sec.questions.forEach(function (q) {
      var m = (rec.manual || {})[q.id];
      var auto = g.items[q.id] ? g.items[q.id].score : 0;
      got += (m !== undefined ? Number(m) : auto);
    });
    return Math.round(got * 10) / 10;
  }

  /* ---------------- 成绩总览 ---------------- */
  function renderOverview() {
    var stats = buildStats();
    if (!T.records.length) {
      return '<div class="empty">暂无成绩。学生交卷后会自动汇总到这里，也可用「导入答卷」合并其他设备导出的 JSON。</div>';
    }

    var list = T.records.slice();
    list.sort(function (a, b) {
      if (T.sortBy === "sid") return String(a.sid).localeCompare(String(b.sid));
      if (T.sortBy === "time") return (b.submittedAt || 0) - (a.submittedAt || 0);
      if (T.sortBy === "risk") return (b.riskScore || 0) - (a.riskScore || 0);
      return Number(b.total || 0) - Number(a.total || 0);
    });

    var html = '<div class="t-toolbar">' +
      '<div class="t-tools">' +
      '<select id="sortSel" class="field search" style="width:190px;max-width:190px">' +
      '<option value="score"' + (T.sortBy === "score" ? " selected" : "") + '>按总分从高到低</option>' +
      '<option value="risk"' + (T.sortBy === "risk" ? " selected" : "") + '>按风险分从高到低</option>' +
      '<option value="time"' + (T.sortBy === "time" ? " selected" : "") + '>按交卷时间倒序</option>' +
      '<option value="sid"' + (T.sortBy === "sid" ? " selected" : "") + '>按学号顺序</option>' +
      '</select>' +
      '<button class="btn ghost small" id="btnExportSheet">导出成绩总览 CSV</button>' +
      '<button class="btn ghost small" id="btnPrintSheet">打印成绩单</button>' +
      '</div></div>';

    html += '<div class="stat-row slim">' +
      statCard("人数", stats.count, "人") +
      statCard("最高分", stats.max, "分") +
      statCard("最低分", stats.min, "分") +
      statCard("平均分", stats.avg, "分") +
      statCard("中位数", stats.median, "分") +
      statCard("及格率", stats.passRate, "%") +
      '</div>';

    html += renderDist(list);

    html += '<div class="table-wrap"><table class="t-table sheet-table"><thead><tr>' +
      '<th>排名</th><th>姓名</th><th>学号</th><th>班级</th><th>总分</th>' +
      paper.sections.map(function (sec) { return '<th class="tiny">' + A.esc(sec.title.split(" ")[0]) + '</th>'; }).join("") +
      '<th>用时</th><th>风险</th><th>状态</th><th></th>' +
      '</tr></thead><tbody>';

    var lastScore = null, rank = 0;
    list.forEach(function (r, i) {
      var score = Number(r.total != null ? r.total : 0);
      if (lastScore === null || score !== lastScore) { rank = i + 1; lastScore = score; }
      var g = G.gradeAll(paper, r.answers);
      var lv = A.riskLevel(r.riskScore || 0);
      var over = Number(r.overtimeSec || 0) > 0;
      var review = G.reviewQuestions(paper, g).length;
      var status = review ? '<span class="dot warn"></span>待复核 ' + review : '<span class="dot ok"></span>已评';
      if (over) status += ' · <span class="over-tag">超时</span>';

      html += '<tr data-id="' + r.id + '">' +
        '<td><b class="rank' + (rank <= 3 ? ' top' : '') + '">' + rank + '</b></td>' +
        '<td><b>' + A.esc(r.name) + '</b></td>' +
        '<td>' + A.esc(r.sid) + '</td>' +
        '<td class="tiny muted">' + A.esc(r.klass || "") + '</td>' +
        '<td><b class="score-cell">' + score + '</b></td>' +
        paper.sections.map(function (sec) { return '<td class="tiny">' + sectionScore(r, g, sec) + '</td>'; }).join("") +
        '<td class="tiny">' + A.fmtClock(r.durationSec || 0) + (over ? ' <span class="over-tag">+' + A.fmtClock(r.overtimeSec) + '</span>' : '') + '</td>' +
        '<td><span class="risk ' + lv.key + '">' + (r.riskScore || 0) + '</span></td>' +
        '<td class="tiny">' + status + '</td>' +
        '<td class="row-actions"><button class="btn small primary" data-act="grade">评分</button></td>' +
        '</tr>';
    });

    html += '</tbody></table></div>';
    return html;
  }

  function renderDist(list) {
    var buckets = [
      { label: "90–100", min: 90, max: 101 },
      { label: "80–89", min: 80, max: 90 },
      { label: "70–79", min: 70, max: 80 },
      { label: "60–69", min: 60, max: 70 },
      { label: "0–59", min: 0, max: 60 }
    ];
    var counts = buckets.map(function () { return 0; });
    list.forEach(function (r) {
      var t = Number(r.total || 0);
      for (var i = 0; i < buckets.length; i++) {
        if (t >= buckets[i].min && t < buckets[i].max) { counts[i]++; return; }
      }
    });
    var maxCount = Math.max.apply(null, counts.concat([1]));

    var html = '<div class="panel dist-panel"><h4>分数段分布</h4>';
    buckets.forEach(function (b, i) {
      var pct = Math.round(counts[i] / maxCount * 100);
      html += '<div class="dist-row"><span>' + b.label + '</span>' +
        '<div class="dist-bar"><i style="width:' + pct + '%"></i></div>' +
        '<b>' + counts[i] + ' 人</b></div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------------- 列表 ---------------- */
  function renderList() {
    var kw = T.keyword.trim();
    var list = T.records.filter(function (r) {
      if (!kw) return true;
      return (r.name + r.sid + (r.klass || "")).indexOf(kw) > -1;
    });

    var html = '<div class="t-toolbar">' +
      '<input id="kwInput" class="field search" placeholder="搜索姓名 / 学号，回车确认" value="' + A.esc(kw) + '">' +
      '<div class="t-tools">' +
      '<button class="btn ghost small" id="btnExportCsv">导出成绩 CSV</button>' +
      '<button class="btn ghost small" id="btnExportJson">备份 JSON</button>' +
      '<button class="btn ghost small" id="btnImport">导入答卷</button>' +
      '<button class="btn ghost small danger" id="btnClearAll">清空本机</button>' +
      '</div></div>';

    if (!list.length) {
      html += '<div class="empty">暂无答卷。学生在本机交卷后会自动出现在这里；也可导入其他设备导出的 JSON。</div>';
      return html;
    }

    html += '<div class="table-wrap"><table class="t-table"><thead><tr>' +
      '<th>姓名</th><th>学号</th><th>总分</th><th>用时</th><th>交卷时间</th><th>风险</th><th>状态</th><th></th>' +
      '</tr></thead><tbody>';

    list.forEach(function (r) {
      var lv = A.riskLevel(r.riskScore || 0);
      var g = G.gradeAll(paper, r.answers);
      var review = G.reviewQuestions(paper, g).length;
      var status = review ? '<span class="dot warn"></span>待复核 ' + review : '<span class="dot ok"></span>已评';
      if (Number(r.overtimeSec || 0) > 0) status += ' · <span class="over-tag">超时 +' + A.fmtClock(r.overtimeSec) + '</span>';
      html += '<tr data-id="' + r.id + '">' +
        '<td><b>' + A.esc(r.name) + '</b><div class="tiny muted">' + A.esc(r.klass || "") + '</div></td>' +
        '<td>' + A.esc(r.sid) + '</td>' +
        '<td><b class="score-cell">' + (r.total != null ? r.total : g.total) + '</b></td>' +
        '<td>' + A.fmtClock(r.durationSec || 0) + '</td>' +
        '<td class="tiny">' + A.fmtDateTime(r.submittedAt) + '</td>' +
        '<td><span class="risk ' + lv.key + '">' + lv.label + ' ' + (r.riskScore || 0) + '</span></td>' +
        '<td class="tiny">' + status + '</td>' +
        '<td class="row-actions"><button class="btn small primary" data-act="grade">评分</button>' +
        '<button class="btn small ghost" data-act="del">删除</button></td>' +
        '</tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  /* ---------------- 评分详情 ---------------- */
  function renderDetail(id) {
    var rec = T.records.filter(function (r) { return r.id === id; })[0];
    if (!rec) return '<div class="empty">答卷不存在</div>';
    var g = G.gradeAll(paper, rec.answers);
    var manual = rec.manual || {};
    var total = G.totalWithManual(paper, g, manual);

    var html = '<div class="detail-head">' +
      '<button class="btn ghost small" id="btnBackList">← 返回列表</button>' +
      '<div class="detail-title"><h3>' + A.esc(rec.name) + ' <small>' + A.esc(rec.sid) + '</small></h3>' +
      '<p class="muted tiny">交卷 ' + A.fmtDateTime(rec.submittedAt) + ' · 用时 ' + A.fmtClock(rec.durationSec || 0) +
      ' · 异常 ' + (rec.events || []).length + ' 次，风险 ' + (rec.riskScore || 0) + ' 分</p></div>' +
      '<div class="detail-total"><span>总分</span><b id="detailTotal">' + total + '</b><i>/ ' + paper.meta.fullScore + '</i></div>' +
      '</div>';

    html += '<div class="detail-grid">';

    paper.sections.forEach(function (sec) {
      html += '<div class="score-sec"><h4>' + A.esc(sec.title) + ' <em>' + sec.score + ' 分/题</em></h4>';
      sec.questions.forEach(function (q) {
        var auto = g.items[q.id];
        var mine = rec.answers[q.id];
        var cur = manual[q.id] !== undefined ? manual[q.id] : auto.score;
        var ref = q.answer || (q.answers || [])[0];
        var statusText = auto.status === "right" ? "自动判对" : auto.status === "blank" ? "未作答" :
          auto.status === "review" ? "待复核" : "自动判错";
        html += '<div class="score-row" data-qid="' + q.id + '">' +
          '<div class="score-info"><b>' + q.no + '.</b> ' + A.esc(q.stem) +
          '<div class="tiny muted">学生答案：<b>' + (mine ? A.esc(mine) : "—") + '</b> ｜ 参考答案：<b>' + A.esc(ref) + '</b> ｜ ' + statusText + '</div></div>' +
          '<div class="score-ctrl">' +
          '<button class="btn tiny ghost" data-quick="0">0</button>' +
          (sec.score >= 2 ? '<button class="btn tiny ghost" data-quick="half">' + (sec.score / 2) + '</button>' : '') +
          '<button class="btn tiny ghost" data-quick="full">' + sec.score + '</button>' +
          '<input class="score-input" type="number" min="0" max="' + sec.score + '" step="0.5" value="' + cur + '">' +
          '<span class="muted tiny">/ ' + sec.score + '</span>' +
          '</div></div>';
      });
      html += '</div>';
    });

    html += '</div>'; // grid

    html += '<div class="detail-foot"><label class="field-label">教师评语 / 备注</label>' +
      '<textarea id="remarkInput" class="field" rows="3" placeholder="可填写扣分说明、雷同卷提示等">' + A.esc(rec.remark || "") + '</textarea>' +
      '<div class="t-tools">' +
      '<button class="btn primary" id="btnSaveScore">保存评分</button>' +
      '<button class="btn ghost" id="btnPrintScore">打印评分表</button>' +
      '<span class="muted tiny" id="saveHint"></span>' +
      '</div></div>';

    if (rec.events && rec.events.length) {
      html += '<div class="panel"><h4>异常明细</h4><div class="event-list">' +
        rec.events.slice().reverse().map(function (e) {
          return '<div class="event-row"><span>' + A.fmtDateTime(e.t) + '</span><b>' + A.esc(e.label) + '</b><em>' + A.esc(e.detail || "") + '</em></div>';
        }).join("") + '</div></div>';
    }
    if (rec.snapshots && rec.snapshots.length) {
      html += '<div class="panel"><h4>考场抓拍（' + rec.snapshots.length + ' 张）</h4><div class="snap-grid">' +
        rec.snapshots.map(function (s) {
          return '<figure><img src="' + s.src + '"><figcaption>' + A.fmtDateTime(s.t).slice(11) + '</figcaption></figure>';
        }).join("") + '</div></div>';
    }

    return html;
  }

  function recalcDetailTotal() {
    var rec = T.records.filter(function (r) { return r.id === T.currentId; })[0];
    if (!rec) return 0;
    var manual = {};
    $$(".score-row").forEach(function (row) {
      var v = Number(row.querySelector(".score-input").value);
      manual[row.dataset.qid] = isNaN(v) ? 0 : v;
    });
    var g = G.gradeAll(paper, rec.answers);
    var total = G.totalWithManual(paper, g, manual);
    var el = $("#detailTotal");
    if (el) el.textContent = total;
    return total;
  }

  /* ---------------- 设置 ---------------- */
  function renderSettings() {
    var s = A.loadSettings();
    return '<div class="settings">' +
      row("教师端密码", '<input class="field" id="setPwd" value="' + A.esc(s.teacherPassword) + '">', "用于进入教师工作台与实时监考大屏") +
      row("开考强制全屏", toggle("setFull", s.fullscreen), "桌面端生效；退出全屏会被记录为异常") +
      row("摄像头抓拍", toggle("setCam", s.camera), "开考时请求摄像头，按间隔抓拍留证") +
      row("必须开启摄像头", toggle("setReqCam", s.requireCamera), "开启后，拒绝授权将无法进入考试") +
      row("抓拍间隔（秒）", '<input class="field narrow" type="number" id="setSnap" min="10" max="300" value="' + s.snapshotSec + '">', "建议 30～60 秒，单场最多保存 30 张") +
      row("风险提醒阈值", '<input class="field narrow" type="number" id="setAuto" min="0" max="200" value="' + s.autoSubmitRisk + '">', "风险分达到该值时提醒考生已记录；系统不会自动交卷，填 0 表示不提醒") +
      row("交卷后显示答案解析", toggle("setShowAns", s.showAnswerAfterSubmit), "关闭后学生只能看到分数") +
      row("部署到服务器时同步成绩", toggle("setSync", s.serverSync), "由 server.js 托管时生效，用于实时监考与集中收卷") +
      '<div class="t-tools" style="margin-top:18px"><button class="btn primary" id="btnSaveSettings">保存设置</button></div>' +
      '</div>';
  }

  function row(label, control, hint) {
    return '<div class="set-row"><div><b>' + label + '</b><p class="muted tiny">' + hint + '</p></div><div>' + control + '</div></div>';
  }
  function toggle(id, on) {
    return '<label class="switch"><input type="checkbox" id="' + id + '" ' + (on ? "checked" : "") + '><span></span></label>';
  }

  function saveSettingsFromForm() {
    var patch = {
      teacherPassword: $("#setPwd").value.trim() || "exam2026",
      fullscreen: $("#setFull").checked,
      camera: $("#setCam").checked,
      requireCamera: $("#setReqCam").checked,
      snapshotSec: Math.max(10, Number($("#setSnap").value) || 45),
      autoSubmitRisk: Math.max(0, Number($("#setAuto").value) || 0),
      showAnswerAfterSubmit: $("#setShowAns").checked,
      serverSync: $("#setSync").checked
    };
    A.saveSettings(patch);
    A.toast("设置已保存（对下一场考试生效）", "ok");
  }

  /* ---------------- 导出 / 导入 ---------------- */
  function exportCSV() {
    var list = T.records;
    if (!list.length) { A.toast("没有可导出的答卷", "warn"); return; }
    var head = ["姓名", "学号", "班级", "开始时间", "交卷时间", "用时", "总分"];
    paper.sections.forEach(function (sec) { head.push(sec.title.replace(/\s+/g, "")); });
    head = head.concat(["风险分", "风险等级", "异常次数", "超时", "备注"]);

    var rows = [head.join(",")];
    list.forEach(function (r) {
      var g = G.gradeAll(paper, r.answers);
      var line = [r.name, r.sid, r.klass || "", A.fmtDateTime(r.startedAt), A.fmtDateTime(r.submittedAt), A.fmtClock(r.durationSec || 0), r.total];
      paper.sections.forEach(function (sec) {
        var got = 0;
        sec.questions.forEach(function (q) {
          var m = (r.manual || {})[q.id];
          got += (m !== undefined ? Number(m) : g.items[q.id].score);
        });
        line.push(got);
      });
      line.push(r.riskScore || 0, A.riskLevel(r.riskScore || 0).label, (r.events || []).length, Number(r.overtimeSec || 0) > 0 ? "超时+" + A.fmtClock(r.overtimeSec) : "否", (r.remark || "").replace(/[\r\n,]/g, " "));
      rows.push(line.map(function (c) {
        var s = String(c == null ? "" : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(","));
    });
    A.download("网络运行与维护-A卷-成绩-" + new Date().toISOString().slice(0, 10) + ".csv", "\ufeff" + rows.join("\r\n"), "text/csv;charset=utf-8");
    A.toast("已导出 CSV，可直接用 Excel 打开", "ok");
  }

  /* 成绩总览 CSV：含排名、各题型得分、超时 */
  function exportScoreSheet() {
    var list = T.records.slice();
    if (!list.length) { A.toast("没有可导出的成绩", "warn"); return; }
    list.sort(function (a, b) { return Number(b.total || 0) - Number(a.total || 0); });

    var head = ["排名", "姓名", "学号", "班级", "总分"];
    paper.sections.forEach(function (sec) { head.push(sec.title.replace(/\s+/g, "")); });
    head = head.concat(["用时", "超时", "交卷时间", "风险分", "风险等级", "异常次数", "状态", "备注"]);

    var rows = [head.join(",")];
    var lastScore = null, rank = 0;
    list.forEach(function (r, i) {
      var score = Number(r.total || 0);
      if (lastScore === null || score !== lastScore) { rank = i + 1; lastScore = score; }
      var g = G.gradeAll(paper, r.answers);
      var review = G.reviewQuestions(paper, g).length;
      var over = Number(r.overtimeSec || 0);
      var line = [rank, r.name, r.sid, r.klass || "", score];
      paper.sections.forEach(function (sec) { line.push(sectionScore(r, g, sec)); });
      line.push(A.fmtClock(r.durationSec || 0),
        over > 0 ? "超时+" + A.fmtClock(over) : "否",
        A.fmtDateTime(r.submittedAt),
        r.riskScore || 0,
        A.riskLevel(r.riskScore || 0).label,
        (r.events || []).length,
        review ? "待复核" + review : "已评",
        (r.remark || "").replace(/[\r\n,]/g, " "));
      rows.push(line.map(function (c) {
        var s = String(c == null ? "" : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(","));
    });
    A.download("网络运行与维护-A卷-成绩总览-" + new Date().toISOString().slice(0, 10) + ".csv", "\ufeff" + rows.join("\r\n"), "text/csv;charset=utf-8");
    A.toast("已导出成绩总览（含排名）", "ok");
  }

  function exportJSON() {
    if (!T.records.length) { A.toast("没有可导出的答卷", "warn"); return; }
    A.download("答卷备份-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(T.records, null, 2), "application/json");
    A.toast("已导出 JSON 备份（含异常记录与抓拍）", "ok");
  }

  function importJSON(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var list = Array.isArray(data) ? data : [data];
        var added = 0;
        list.forEach(function (rec) {
          if (!rec || !rec.id) return;
          var exist = A.loadRecords().some(function (r) { return r.id === rec.id; });
          if (!exist) { A.upsertRecord(rec); added++; }
        });
        A.toast("导入完成，新增 " + added + " 份答卷", "ok");
        render();
      } catch (e) {
        A.toast("文件格式不正确", "warn");
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    var close = $("#btnTClose");
    if (close) close.onclick = function () {
      sessionStorage.removeItem("nrm.teacher.ok");
      Student.show("login");
    };

    $$("[data-tab]").forEach(function (b) {
      b.onclick = function () {
        T.tab = b.dataset.tab;
        T.currentId = null;
        render();
      };
    });

    var kw = $("#kwInput");
    if (kw) {
      kw.onkeydown = function (e) { if (e.key === "Enter") { T.keyword = kw.value; render(); } };
      kw.oninput = function () { T.keyword = kw.value; };
    }

    var btnCsv = $("#btnExportCsv");
    if (btnCsv) btnCsv.onclick = exportCSV;
    var btnJson = $("#btnExportJson");
    if (btnJson) btnJson.onclick = exportJSON;

    var btnImport = $("#btnImport");
    if (btnImport) btnImport.onclick = function () {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = ".json,application/json";
      input.onchange = function () { if (input.files[0]) importJSON(input.files[0]); };
      input.click();
    };

    var btnSheet = $("#btnExportSheet");
    if (btnSheet) btnSheet.onclick = exportScoreSheet;
    var btnPrint = $("#btnPrintSheet");
    if (btnPrint) btnPrint.onclick = function () { window.print(); };
    var sortSel = $("#sortSel");
    if (sortSel) sortSel.onchange = function () { T.sortBy = sortSel.value; render(); };

    var btnClear = $("#btnClearAll");
    if (btnClear) btnClear.onclick = async function () {
      if (await A.confirm("清空本机答卷", "将删除本机保存的全部答卷与抓拍，建议先导出备份。确定清空？", "确定清空")) {
        A.saveRecords([]);
        A.toast("已清空本机答卷");
        render();
      }
    };

    $$("[data-act]").forEach(function (b) {
      b.onclick = async function (e) {
        e.stopPropagation();
        var id = b.closest("tr").dataset.id;
        if (b.dataset.act === "grade") {
          T.currentId = id;
          render();
        } else {
          if (await A.confirm("删除答卷", "确定删除这份答卷吗？此操作不可恢复。", "删除")) {
            A.deleteRecord(id);
            T.records = A.loadRecords();
            render();
          }
        }
      };
    });

    var back = $("#btnBackList");
    if (back) back.onclick = function () { T.currentId = null; render(); };

    $$(".score-row").forEach(function (row) {
      var input = row.querySelector(".score-input");
      var max = Number(input.max);
      input.oninput = function () {
        var v = Math.max(0, Math.min(max, Number(input.value) || 0));
        recalcDetailTotal();
      };
      $$("[data-quick]", row).forEach(function (q) {
        q.onclick = function () {
          var v = q.dataset.quick === "full" ? max : q.dataset.quick === "half" ? max / 2 : 0;
          input.value = v;
          recalcDetailTotal();
        };
      });
    });

    var save = $("#btnSaveScore");
    if (save) save.onclick = function () {
      var rec = T.records.filter(function (r) { return r.id === T.currentId; })[0];
      if (!rec) return;
      var manual = {};
      $$(".score-row").forEach(function (row) {
        var v = Number(row.querySelector(".score-input").value);
        manual[row.dataset.qid] = isNaN(v) ? 0 : Math.max(0, Math.min(v, Number(row.querySelector(".score-input").max)));
      });
      rec.manual = manual;
      var g = G.gradeAll(paper, rec.answers);
      rec.total = G.totalWithManual(paper, g, manual);
      rec.remark = $("#remarkInput").value;
      rec.reviewedAt = Date.now();
      A.upsertRecord(rec);
      A.toast("评分已保存，总分 " + rec.total, "ok");
      var hint = $("#saveHint");
      if (hint) hint.textContent = "已于 " + A.fmtDateTime(rec.reviewedAt) + " 保存";
    };

    var printBtn = $("#btnPrintScore");
    if (printBtn) printBtn.onclick = function () { window.print(); };

    var saveSet = $("#btnSaveSettings");
    if (saveSet) saveSet.onclick = saveSettingsFromForm;
  }

  window.Teacher = { open: open, render: render };
})();