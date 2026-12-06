/* 评分引擎：纯函数，浏览器与 Node 均可运行（便于自测） */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ExamGrading = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PUNCT = /[\s\p{P}\p{S}]/gu;

  function normalizeText(value) {
    return String(value == null ? "" : value).toLowerCase().replace(PUNCT, "");
  }

  var TRUE_SET = ["√", "对", "正确", "是", "t", "true", "y", "yes", "1"];
  var FALSE_SET = ["×", "x", "错", "错误", "否", "f", "false", "n", "no", "0"];

  function normalizeJudge(value) {
    var raw = String(value == null ? "" : value).trim();
    var low = raw.toLowerCase();
    if (TRUE_SET.indexOf(low) > -1 || raw === "√") return "√";
    if (FALSE_SET.indexOf(low) > -1 || raw === "×") return "×";
    return "";
  }

  function normalizeChoice(value) {
    var raw = String(value == null ? "" : value).trim().toUpperCase();
    var m = raw.match(/[A-H]/);
    return m ? m[0] : raw;
  }

  /** 单题评分。返回 {score, max, status, answer, auto, hint}
   *  status: right | wrong | blank | review(填空未匹配，转人工)
   */
  function gradeQuestion(question, section, raw) {
    var max = section.score;
    var result = { qid: question.id, max: max, raw: raw == null ? "" : raw, auto: true, hint: "" };

    if (section.type === "fill") {
      var n = normalizeText(raw);
      if (!n) { result.score = 0; result.status = "blank"; return result; }
      var hit = (question.answers || []).some(function (a) { return normalizeText(a) === n; });
      if (hit) { result.score = max; result.status = "right"; return result; }

      // 疑似正确（包含关系）时给出提示，但仍计 0 分，等待人工确认
      var near = (question.answers || []).some(function (a) {
        var an = normalizeText(a);
        return an.length >= 2 && (n.indexOf(an) > -1 || an.indexOf(n) > -1);
      });
      result.score = 0;
      result.status = "review";
      result.auto = false;
      result.hint = near ? "与参考答案接近，建议人工确认" : "填空答案需人工复核";
      return result;
    }

    if (section.type === "judge") {
      var j = normalizeJudge(raw);
      if (!j) { result.score = 0; result.status = "blank"; return result; }
      var ok = j === question.answer;
      result.score = ok ? max : 0;
      result.status = ok ? "right" : "wrong";
      return result;
    }

    var c = normalizeChoice(raw);
    if (!c) { result.score = 0; result.status = "blank"; return result; }
    var okc = c === question.answer;
    result.score = okc ? max : 0;
    result.status = okc ? "right" : "wrong";
    return result;
  }

  /** 整卷自动评分 */
  function gradeAll(paper, answers) {
    answers = answers || {};
    var items = {};
    var sections = {};
    var total = 0;

    paper.sections.forEach(function (section) {
      var got = 0, full = 0, right = 0, review = 0;
      section.questions.forEach(function (q) {
        var r = gradeQuestion(q, section, answers[q.id]);
        items[q.id] = r;
        got += r.score;
        full += section.score;
        if (r.status === "right") right++;
        if (r.status === "review") review++;
      });
      sections[section.id] = { got: got, full: full, right: right, review: review, count: section.questions.length };
      total += got;
    });

    return { items: items, sections: sections, total: total };
  }

  /** 叠加人工评分后的总分（manual: {qid: 分数}） */
  function totalWithManual(paper, graded, manual) {
    manual = manual || {};
    var total = 0;
    paper.sections.forEach(function (section) {
      section.questions.forEach(function (q) {
        var m = manual[q.id];
        total += (m === undefined || m === null || m === "" || isNaN(Number(m)))
          ? graded.items[q.id].score
          : Number(m);
      });
    });
    return Math.round(total * 100) / 100;
  }

  function blankQuestions(paper, answers) {
    answers = answers || {};
    var list = [];
    paper.sections.forEach(function (section) {
      section.questions.forEach(function (q) {
        var v = answers[q.id];
        if (v == null || String(v).trim() === "") list.push(q);
      });
    });
    return list;
  }

  function reviewQuestions(paper, graded) {
    var list = [];
    paper.sections.forEach(function (section) {
      section.questions.forEach(function (q) {
        if (graded.items[q.id] && graded.items[q.id].status === "review") list.push(q);
      });
    });
    return list;
  }

  return {
    normalizeText: normalizeText,
    normalizeJudge: normalizeJudge,
    normalizeChoice: normalizeChoice,
    gradeQuestion: gradeQuestion,
    gradeAll: gradeAll,
    totalWithManual: totalWithManual,
    blankQuestions: blankQuestions,
    reviewQuestions: reviewQuestions
  };
});