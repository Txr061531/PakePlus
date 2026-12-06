/* 基础设施：工具函数、本地存储、服务端通信、监考与异常检测 */
(function () {
  "use strict";

  var PAPER = window.EXAM_PAPER;

  /* ---------------- 工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h > 0 ? pad2(h) + ":" : "") + pad2(m) + ":" + pad2(s);
  }
  function fmtDateTime(ts) {
    if (!ts) return "—";
    var d = new Date(ts);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " +
      pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }
  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }
  function download(filename, content, mime) {
    var text = (typeof content === "string") ? content : null;
    // 安卓 App：走原生桥，把文件写进系统“下载”目录
    if (text !== null && window.AndroidBridge && window.AndroidBridge.saveFile) {
      try {
        var b64 = btoa(unescape(encodeURIComponent(text)));
        window.AndroidBridge.saveFile(filename, mime || "text/plain", b64);
        toast("已保存到“下载”目录：" + filename, "ok");
        return;
      } catch (e) { console.warn("原生保存失败，改用浏览器下载", e); }
    }
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function round1(n) { return Math.round(Number(n) * 10) / 10; }

  /* ---------------- 配置与本地存储 ---------------- */
  var KEYS = {
    settings: "nrm.settings.v1",
    session: "nrm.session.v1",
    records: "nrm.records.v1",
    teacher: "nrm.teacher.v1"
  };

  var DEFAULT_SETTINGS = {
    teacherPassword: "exam2026",
    fullscreen: true,        // 开考强制全屏（桌面端生效）
    camera: true,            // 启用摄像头监考（抓拍）
    requireCamera: false,    // 必须开启摄像头才能开考
    snapshotSec: 45,         // 抓拍间隔（秒）
    autoSubmitRisk: 0,       // 风险分提醒阈值（只提示不交卷），0=关闭提醒
    showAnswerAfterSubmit: true, // 交卷后学生可见答案解析
    serverSync: true         // 部署到服务器时自动同步
  };

  function readJSON(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { console.warn("存储失败", e); return false; }
  }

  function loadSettings() {
    var s = readJSON(KEYS.settings, {});
    var out = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      out[k] = (s && s[k] !== undefined) ? s[k] : DEFAULT_SETTINGS[k];
    });
    return out;
  }
  function saveSettings(patch) {
    var s = loadSettings();
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    writeJSON(KEYS.settings, s);
    return s;
  }

  function loadSession() { return readJSON(KEYS.session, null); }
  function saveSession(s) { writeJSON(KEYS.session, s); }
  function clearSession() { localStorage.removeItem(KEYS.session); }

  function loadRecords() { return readJSON(KEYS.records, []); }
  function saveRecords(list) { writeJSON(KEYS.records, list); }
  function upsertRecord(rec) {
    var list = loadRecords();
    var i = list.findIndex(function (r) { return r.id === rec.id; });
    if (i > -1) list[i] = rec; else list.unshift(rec);
    saveRecords(list);
    return list;
  }
  function deleteRecord(id) {
    var list = loadRecords().filter(function (r) { return r.id !== id; });
    saveRecords(list);
    return list;
  }

  /* ---------------- 服务端通信（可选） ---------------- */
  var server = { checked: false, online: false };

  function apiURL(path) {
    if (location.protocol === "file:") return null;
    return path.replace(/^\//, "");
  }

  async function apiFetch(path, options) {
    var url = apiURL(path);
    if (!url) return null;
    try {
      var res = await fetch(url, Object.assign({ cache: "no-store" }, options || {}));
      if (!res.ok) return null;
      var ct = res.headers.get("content-type") || "";
      return ct.indexOf("application/json") > -1 ? await res.json() : await res.text();
    } catch (e) { return null; }
  }

  async function detectServer() {
    if (server.checked) return server.online;
    server.checked = true;
    var r = await apiFetch("api/health", { method: "GET" });
    server.online = !!(r && r.ok);
    return server.online;
  }

  function postJSON(path, body) {
    if (!server.online) return Promise.resolve(null);
    return apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  }

  /* ---------------- 界面反馈 ---------------- */
  var toastTimer = null;
  function toast(msg, type) {
    var box = $("#toast");
    if (!box) return;
    box.textContent = msg;
    box.className = "toast show" + (type ? " " + type : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.className = "toast"; }, 2600);
  }

  function modal(opts) {
    return new Promise(function (resolve) {
      var wrap = $("#modal");
      if (!wrap) { resolve(false); return; }
      var actions = (opts.actions || [{ key: "ok", label: "确定", primary: true }]);
      wrap.innerHTML =
        '<div class="modal-card">' +
        '<h3>' + esc(opts.title || "提示") + '</h3>' +
        '<div class="modal-body">' + (opts.html || esc(opts.text || "")) + '</div>' +
        '<div class="modal-actions">' +
        actions.map(function (a, i) {
          return '<button class="btn ' + (a.primary ? "primary" : a.danger ? "danger" : "ghost") + '" data-idx="' + i + '">' + esc(a.label) + "</button>";
        }).join("") +
        "</div></div>";
      wrap.classList.add("show");
      wrap.onclick = function (e) {
        var btn = e.target.closest("[data-idx]");
        if (btn) {
          var item = actions[Number(btn.dataset.idx)];
          wrap.classList.remove("show");
          resolve(item.value !== undefined ? item.value : item.key);
        } else if (e.target === wrap && opts.dismissible !== false) {
          wrap.classList.remove("show");
          resolve(null);
        }
      };
    });
  }

  function confirmBox(title, text, okLabel) {
    return modal({
      title: title,
      text: text,
      actions: [{ key: false, label: "取消" }, { key: true, label: okLabel || "确定", primary: true }]
    });
  }

  /* ---------------- 监考与异常检测 ---------------- */
  var EVENT_DEFS = {
    leave_page: { label: "切换到其他页面或应用", weight: 3 },
    blur: { label: "考试窗口失去焦点", weight: 2 },
    fullscreen_exit: { label: "退出全屏", weight: 2 },
    copy: { label: "尝试复制试题", weight: 2 },
    paste: { label: "尝试粘贴内容", weight: 2 },
    cut: { label: "尝试剪切内容", weight: 2 },
    contextmenu: { label: "打开右键菜单", weight: 1 },
    printscreen: { label: "按下截屏键", weight: 3 },
    devtools: { label: "疑似打开开发者工具", weight: 3 },
    camera_off: { label: "摄像头未开启或中断", weight: 2 },
    no_face: { label: "画面中未检测到人脸", weight: 1 },
    multi_face: { label: "画面中检测到多人", weight: 3 },
    offline: { label: "网络连接中断", weight: 1 },
    reload: { label: "刷新或重新进入考试", weight: 2 }
  };

  function riskOf(events) {
    return (events || []).reduce(function (sum, e) {
      return sum + (EVENT_DEFS[e.type] ? EVENT_DEFS[e.type].weight : 0);
    }, 0);
  }
  function riskLevel(score) {
    if (score >= 15) return { key: "high", label: "高风险" };
    if (score >= 5) return { key: "mid", label: "需关注" };
    return { key: "low", label: "正常" };
  }

  var Proctor = {
    active: false,
    session: null,
    settings: null,
    events: [],
    snapshots: [],
    lastAt: {},
    stream: null,
    video: null,
    snapTimer: null,
    detector: null,
    onEvent: null,
    faceMiss: 0,

    start: function (session, settings, onEvent) {
      if (this.active) return;
      this.active = true;
      this.session = session;
      this.settings = settings || loadSettings();
      this.events = session.events || [];
      this.snapshots = session.snapshots || [];
      this.onEvent = onEvent || function () {};
      this.bind();

      if (this.settings.camera) this.startCamera();
      if (typeof window.FaceDetector === "function") {
        try { this.detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 4 }); } catch (e) { this.detector = null; }
      }
      // 重新进入考试视为一次异常（刷新/杀进程）
      if (session._resumed) this.log("reload", "从本地缓存恢复考试进度", true);
    },

    stop: function () {
      this.active = false;
      this.unbind();
      clearInterval(this.snapTimer);
      if (this.stream) {
        this.stream.getTracks().forEach(function (t) { t.stop(); });
      }
      this.stream = null;
      this.video = null;
    },

    bind: function () {
      var self = this;
      this._onVis = function () {
        if (document.visibilityState === "hidden") {
          self._hiddenAt = Date.now();
          self.log("leave_page");
        } else self.syncBack();
      };
      this._onBlur = function () { if (document.visibilityState !== "hidden") self.log("blur"); };
      this._onFull = function () {
        var fs = document.fullscreenElement || document.webkitFullscreenElement;
        if (!fs && self.settings.fullscreen) self.log("fullscreen_exit");
      };
      this._onCopy = function () { self.log("copy"); };
      this._onPaste = function () { self.log("paste"); };
      this._onCut = function () { self.log("cut"); };
      this._onCtx = function (e) { e.preventDefault(); self.log("contextmenu"); };
      this._onKey = function (e) {
        if (e.key === "PrintScreen" || e.code === "PrintScreen") {
          self.log("printscreen");
          try { navigator.clipboard && navigator.clipboard.writeText(""); } catch (err) { }
        }
        var k = (e.key || "").toLowerCase();
        if (e.key === "F12" || (e.ctrlKey && e.shiftKey && (k === "i" || k === "j" || k === "c")) ||
          (e.ctrlKey && k === "u")) {
          self.log("devtools");
        }
      };
      this._onOnline = function () { self.syncBack(); };
      this._onOffline = function () { self.log("offline"); };
      this._onBeforeUnload = function (e) {
        if (!self.active) return;
        e.preventDefault();
        e.returnValue = "考试尚未交卷，确定离开吗？";
        return e.returnValue;
      };
      this._onResize = function () {
        if (window.outerWidth - window.innerWidth > 200 && window.innerWidth > 700) {
          self.log("devtools", "窗口与视口宽度差 " + (window.outerWidth - window.innerWidth) + "px");
        }
      };

      document.addEventListener("visibilitychange", this._onVis);
      window.addEventListener("blur", this._onBlur);
      document.addEventListener("fullscreenchange", this._onFull);
      document.addEventListener("webkitfullscreenchange", this._onFull);
      document.addEventListener("copy", this._onCopy);
      document.addEventListener("paste", this._onPaste);
      document.addEventListener("cut", this._onCut);
      document.addEventListener("contextmenu", this._onCtx);
      document.addEventListener("keydown", this._onKey);
      window.addEventListener("online", this._onOnline);
      window.addEventListener("offline", this._onOffline);
      window.addEventListener("beforeunload", this._onBeforeUnload);
      window.addEventListener("resize", this._onResize);
    },

    unbind: function () {
      if (!this._onVis) return;
      document.removeEventListener("visibilitychange", this._onVis);
      window.removeEventListener("blur", this._onBlur);
      document.removeEventListener("fullscreenchange", this._onFull);
      document.removeEventListener("webkitfullscreenchange", this._onFull);
      document.removeEventListener("copy", this._onCopy);
      document.removeEventListener("paste", this._onPaste);
      document.removeEventListener("cut", this._onCut);
      document.removeEventListener("contextmenu", this._onCtx);
      document.removeEventListener("keydown", this._onKey);
      window.removeEventListener("online", this._onOnline);
      window.removeEventListener("offline", this._onOffline);
      window.removeEventListener("beforeunload", this._onBeforeUnload);
      window.removeEventListener("resize", this._onResize);
    },

    log: function (type, detail, force) {
      if (!this.active) return;
      var now = Date.now();
      if (!force && this.lastAt[type] && now - this.lastAt[type] < 3000) return;
      this.lastAt[type] = now;
      var def = EVENT_DEFS[type] || { label: type, weight: 0 };
      var ev = { t: now, type: type, label: def.label, weight: def.weight, detail: detail || "" };
      this.events.push(ev);
      if (this.session) {
        this.session.events = this.events;
        if (!this.session.submitted) saveSession(this.session);
      }
      this.onEvent(ev, riskOf(this.events));
    },

    /** 从后台回到前台：把漏掉的失焦记录补上 */
    syncBack: function () {
      if (!this.active) return;
      var now = Date.now();
      if (this._hiddenAt) {
        var gap = Math.round((now - this._hiddenAt) / 1000);
        this._hiddenAt = 0;
        if (gap >= 2) this.log("leave_page", "离开时长约 " + gap + " 秒");
      }
    },

    getRisk: function () { return riskOf(this.events); },

    async startCamera() {
      var self = this;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        this.log("camera_off", "当前环境不支持摄像头调用（需 HTTPS 或 localhost）");
        return false;
      }
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: "user" },
          audio: false
        });
        var v = document.createElement("video");
        v.autoplay = true;
        v.muted = true;
        v.playsInline = true;
        v.setAttribute("playsinline", "");
        v.srcObject = this.stream;
        this.video = v;
        await v.play().catch(function () { });
        // 摄像头被外部关闭
        this.stream.getVideoTracks().forEach(function (track) {
          track.addEventListener("ended", function () { self.log("camera_off", "摄像头轨道结束"); });
        });
        var pill = $("#cameraPill");
        if (pill) { pill.classList.add("on"); pill.textContent = "摄像头已开启"; }
        clearInterval(this.snapTimer);
        this.snapTimer = setInterval(function () { self.snapshot(); }, Math.max(10, this.settings.snapshotSec || 45) * 1000);
        setTimeout(function () { self.snapshot(); }, 1200);
        return true;
      } catch (err) {
        var reason = err && err.name === "NotAllowedError" ? "用户拒绝授权" :
          err && err.name === "NotFoundError" ? "未找到摄像头设备" : (err && err.message) || "未知错误";
        this.log("camera_off", reason);
        var pill2 = $("#cameraPill");
        if (pill2) { pill2.classList.add("off"); pill2.textContent = "摄像头未开启"; }
        return false;
      }
    },

    snapshot: function () {
      if (!this.active || !this.video || !this.video.videoWidth) return;
      if (this.snapshots.length >= 30) return;
      var v = this.video;
      var w = 240, h = Math.round(v.videoHeight / v.videoWidth * 240) || 180;
      var cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      var ctx = cv.getContext("2d");
      ctx.drawImage(v, 0, 0, w, h);
      var data = cv.toDataURL("image/jpeg", 0.55);
      var shot = { t: Date.now(), src: data };
      this.snapshots.push(shot);
      if (this.session) {
        this.session.snapshots = this.snapshots;
        if (!this.session.submitted) saveSession(this.session);
      }
      var strip = $("#snapStrip");
      if (strip) {
        var img = document.createElement("img");
        img.src = data;
        img.title = fmtDateTime(shot.t);
        strip.appendChild(img);
        if (strip.children.length > 4) strip.removeChild(strip.firstChild);
      }
      this.detectFaces(cv);
      this.onEvent(null, riskOf(this.events));
    },

    detectFaces: function (canvas) {
      var self = this;
      if (!this.detector) return;
      this.detector.detect(canvas).then(function (faces) {
        if (!faces || !faces.length) {
          self.faceMiss++;
          if (self.faceMiss >= 2) self.log("no_face", "连续 " + self.faceMiss + " 次未检测到人脸");
        } else {
          self.faceMiss = 0;
          if (faces.length > 1) self.log("multi_face", "检测到 " + faces.length + " 张人脸");
        }
      }).catch(function () { });
    },

    enterFullscreen: function () {
      var el = document.documentElement;
      var fn = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!fn) return false;
      try {
        var p = fn.call(el);
        if (p && p.catch) p.catch(function () { });
        return true;
      } catch (e) { return false; }
    }
  };

  /* ---------------- 导出全局 ---------------- */
  window.App = {
    paper: PAPER,
    KEYS: KEYS,
    EVENT_DEFS: EVENT_DEFS,
    $: $, $$: $$, esc: esc, pad2: pad2, fmtClock: fmtClock, fmtDateTime: fmtDateTime,
    uid: uid, download: download, round1: round1,
    loadSettings: loadSettings, saveSettings: saveSettings,
    loadSession: loadSession, saveSession: saveSession, clearSession: clearSession,
    loadRecords: loadRecords, saveRecords: saveRecords, upsertRecord: upsertRecord, deleteRecord: deleteRecord,
    server: server, detectServer: detectServer, postJSON: postJSON, apiFetch: apiFetch,
    toast: toast, modal: modal, confirm: confirmBox,
    Proctor: Proctor, riskOf: riskOf, riskLevel: riskLevel
  };
})();