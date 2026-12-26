"use strict";

/*
  The practice page of every step and both mocks (step-01.html to step-24.html,
  mock-a.html and mock-b.html). It holds no questions: it reads them from the
  step's README.md, or from a mock's questions.md and answers.md, each time a
  page opens. So change a question there, and never here.

  A page says what it shows on its <body>:
    data-step="step-12-queues"                  a step's practice questions
    data-mock="step-24-timed-practice/mock/"    a mock, as a timed sitting
    data-answers="step-24-timed-practice/..."   where the learner keeps a mock's answers

  GitHub Pages serves the pages. On github.com itself, and as a file on your
  own computer, a browser can't load the questions.
*/

const REPO = "https://github.com/panaversity/learn-mcp/blob/main/";
const MOCK_MINUTES = 120;

const app = document.getElementById("app");
const ROOT = new URL("../", document.currentScript.src).href;

// ---- Reading the questions ----

async function read(path) {
  const answer = await fetch(ROOT + path, { cache: "no-cache" });
  if (!answer.ok) throw new Error(`${path} could not be read (${answer.status}).`);
  return (await answer.text()).replace(/\r\n/g, "\n");
}

/** The text with every fenced block blanked, so that a log in a question is never read as a heading. */
const withoutCode = (text) => text.replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, " "));

/** The questions in order: { n, text, options, many, group }, where group says which case, if any, they share. */
function readQuestions(text) {
  const bare = withoutCode(text);
  const marks = [...bare.matchAll(/^(?:#{2,4} (.*)|\*\*(\d+)\.\*\* |<details>|---$)/gm)];
  const questions = [];
  let group = null;
  marks.forEach((mark, i) => {
    const block = text.slice(mark.index, marks[i + 1]?.index ?? text.length).trim();
    if (mark[1] !== undefined) {
      const isCase = /^Case \d+\b/.test(mark[1]);
      group = isCase ? { title: mark[1], text: block.slice(block.indexOf("\n")).replace(/^> ?/gm, "").trim() } : null;
    } else if (mark[2]) {
      const options = [...block.matchAll(/^- \*\*([A-F])\.\*\* (.*)$/gm)].map((o) => ({ letter: o[1], text: o[2] }));
      const stem = block.slice(mark[0].length, block.search(/^- \*\*A\.\*\* /m)).trim();
      questions.push({ n: Number(mark[2]), text: stem, options, many: /Choose two/.test(stem) ? 2 : 1, group });
    }
  });
  return questions;
}

/** The key: question number to { letters, why, domain }. */
function readKey(text) {
  const key = new Map();
  for (const m of text.matchAll(/^\*\*(\d+)\. ([A-F](?:, [A-F])*)\.\*\*\s*(.*)$/gm)) {
    const domain = m[3].match(/Domain \d[,:] [^(.*]+/);
    key.set(Number(m[1]), { letters: m[2].split(", "), why: m[3], domain: domain ? domain[0].trim() : "No domain" });
  }
  return key;
}

/** A step's Practice questions section, in two parts: the questions and the answers. */
function sections(readme) {
  const bare = withoutCode(readme);
  const start = bare.indexOf("\n## Practice questions");
  if (start < 0) return null;
  const next = bare.indexOf("\n## ", start + 5);
  const end = next < 0 ? readme.length : next;
  const answers = bare.indexOf("### Answers", start);
  return answers < 0 || answers > end ? null : [readme.slice(start, answers), readme.slice(answers, end)];
}

// ---- Showing Markdown: only what the questions use ----

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function inline(text, from) {
  const code = [];
  return escape(text)
    .replace(/`([^`]+)`/g, (_, c) => `\u0000${code.push(c) - 1}\u0000`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, words, to) => {
      const url = new URL(to.replace(/&amp;/g, "&"), REPO + from);
      return url.protocol === "https:" ? `<a href="${escape(url.href)}" target="_blank" rel="noopener">${words}</a>` : words;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${code[i]}</code>`);
}

function markdown(text, from) {
  return text
    .split(/(^```[\s\S]*?^```)/m)
    .map((part) => {
      if (part.startsWith("```")) return `<pre>${escape(part.replace(/^```.*\n/, "").replace(/\n?```$/, ""))}</pre>`;
      return part.split(/\n{2,}/).map((block) => {
        const b = block.trim();
        if (!b) return "";
        if (/^\*\*[^*]+\*\*$/.test(b)) return `<h3>${inline(b.slice(2, -2), from)}</h3>`;
        const list = b.match(/^(\d+\.|-) /);
        if (list) {
          const tag = list[1] === "-" ? "ul" : "ol";
          return `<${tag}>${b.split(/\n(?=(?:\d+\.|-) )/).map((l) => `<li>${inline(l.replace(/^(\d+\.|-) /, ""), from)}</li>`).join("")}</${tag}>`;
        }
        return `<p>${inline(b, from)}</p>`;
      }).join("");
    })
    .join("");
}

// ---- The pages ----

async function openStep(folder) {
  const readme = await read(`${folder}/README.md`);
  const parts = sections(readme);
  if (!parts) throw new Error(`${folder} has no practice questions.`);
  const key = readKey(parts[1]);
  const title = readme.match(/^# (.*)$/m)[1];
  run({ id: folder, title, from: `${folder}/README.md`, questions: readQuestions(parts[0]), key: async () => key });
}

async function openMock(folder, answers) {
  const text = await read(`${folder}questions.md`);
  const title = text.match(/^# (.*)$/m)[1];
  run({
    id: folder, title, from: `${folder}answers.md`, mock: { answers }, questions: readQuestions(text),
    // The answers are fetched only when the sitting is over.
    key: async () => readKey(await read(`${folder}answers.md`)),
  });
}

// ---- A set of questions ----

function run(set) {
  const { questions, mock } = set;
  const words = questions.map((q) => q.text).join("").length + questions.length;
  // The place in the browser's storage changes when the questions do, so old answers are never put on new questions.
  const slot = `practice:${REPO}${set.id}:${words}`;
  const fresh = () => ({ at: 0, given: {}, checked: {}, flagged: {}, started: null, finished: null });
  let state = fresh();
  try { state = { ...state, ...JSON.parse(localStorage.getItem(slot)) }; } catch { /* a private window keeps nothing */ }
  let key = new Map();
  let clock = null;

  const save = () => { try { localStorage.setItem(slot, JSON.stringify(state)); } catch { /* the test goes on without it */ } };
  const given = (q) => state.given[q.n] ?? [];
  const isRight = (q) => given(q).slice().sort().join() === (key.get(q.n)?.letters.join() ?? "-");
  const shown = (q) => Boolean(state.finished || state.checked[q.n]);
  const left = () => MOCK_MINUTES * 60 - Math.floor((Date.now() - state.started) / 1000);
  const time = (s) => `${Math.floor(Math.max(s, 0) / 60)}:${String(Math.max(s, 0) % 60).padStart(2, "0")}`;
  document.title = set.title;

  function start() {
    const cases = new Set(questions.map((q) => q.group).filter(Boolean)).size;
    app.innerHTML = `<div class="page"><h1 tabindex="-1">${escape(set.title)}</h1>
      <p>${questions.length} questions${cases ? `, some of them on ${cases} shared cases. A case stays on the screen while you answer its questions.` : "."}</p>
      ${mock ? `<ul><li>You have ${MOCK_MINUTES} minutes, in one go. The clock runs on if you close the page.</li>
        <li>Close every AI app and your code. You sit a mock once.</li>
        <li>You see no answer before the end. You can flag a question and come back to it.</li></ul>`
      : "<p>Answer on your own first, in about two minutes for each question. Then you see the answer and the reasons.</p>"}
      <p><button class="main" id="go">${mock ? "Start the clock" : "Start"}</button></p>
      <p><a href="./">All steps and mocks</a></p></div>`;
    document.getElementById("go").onclick = () => { state.started = Date.now(); save(); show(0); };
  }

  function show(at) {
    state.at = at; save();
    const q = questions[at];
    const answer = shown(q) ? key.get(q.n) : null;
    // "(constraint 2)" and "(constraints 2 and 3)" in the explanation light up those lines of the case.
    const decides = answer ? [...answer.why.matchAll(/constraints? (\d+)(?: and (\d+))?/gi)].flatMap((m) => [m[1], m[2]]).filter(Boolean).map(Number) : [];
    const old = app.querySelector(".case");
    const place = old && old.dataset.title === q.group?.title ? old.scrollTop : 0;
    const mapPlace = app.querySelector(".map")?.scrollLeft ?? 0;
    app.innerHTML = `<div class="test">
      <header class="bar"><h1>${escape(set.title)}</h1><span>${at + 1} of ${questions.length}</span>${mock ? '<span id="clock"></span>' : ""}</header>
      <nav class="map" aria-label="Questions">${questions.map((x, i) => {
        const s = shown(x) ? (isRight(x) ? "right" : "missed") : given(x).length ? "answered" : "open";
        const flag = state.flagged[x.n] && !shown(x);
        const say = { right: "right", missed: "missed", answered: "answered", open: "not answered" }[s];
        const gap = i && x.group !== questions[i - 1].group ? '<span class="gap"></span>' : "";
        return `${gap}<button data-go="${i}" data-s="${s}" ${i === at ? 'aria-current="true"' : ""} aria-label="Question ${x.n}, ${say}${flag ? ", flagged" : ""}">${x.n}${{ right: " ✓", missed: " ✗" }[s] ?? (flag ? " ⚑" : "")}</button>`;
      }).join("")}</nav>
      <div class="panes ${q.group ? "" : "alone"}">
        ${q.group ? `<section class="case" aria-label="The case" tabindex="0"><h2>${escape(q.group.title)}</h2>${markdown(q.group.text, set.from)}</section>` : ""}
        <section class="question" aria-label="The question" tabindex="0">
          <h2 tabindex="-1">Question ${q.n}</h2>
          <fieldset ${answer || state.finished ? "disabled" : ""}><legend>${markdown(q.text, set.from)}</legend>
          ${q.options.map((o) => {
            const mine = given(q).includes(o.letter);
            const good = answer?.letters.includes(o.letter);
            const note = !answer ? "" : good ? `<small>Right answer${mine ? ", and yours" : ""}</small>` : mine ? "<small>Your answer</small>" : "";
            return `<label class="option ${good ? "right" : answer && mine ? "missed" : ""}"><input type="${q.many > 1 ? "checkbox" : "radio"}" name="answer" value="${o.letter}" ${mine ? "checked" : ""}><span><b>${o.letter}.</b> ${inline(o.text, set.from)}${note}</span></label>`;
          }).join("")}</fieldset>
          <div class="why" id="why" tabindex="-1" ${answer ? "" : "hidden"}>${answer ? `<h3 class="${isRight(q) ? "yes" : "no"}">${isRight(q) ? "Right" : given(q).length ? "Not right" : "Not answered"}. The answer is ${answer.letters.join(" and ")}.</h3>${markdown(answer.why, set.from)}` : ""}</div>
        </section></div>
      <footer class="foot">
        <button id="back" ${at ? "" : "disabled"}>Back</button>
        ${shown(q) ? "" : `<button id="flag" aria-pressed="${Boolean(state.flagged[q.n])}">${state.flagged[q.n] ? "Remove flag" : "Flag"}</button>`}
        ${mock || shown(q) ? "" : `<button id="check" class="push main" ${given(q).length === q.many ? "" : "disabled"}>Check</button>`}
        <button id="next" class="${mock || shown(q) ? "push main" : ""}">${at === questions.length - 1 ? (state.finished ? "Results" : "Finish") : "Next"}</button>
        ${mock && !state.finished && at < questions.length - 1 ? '<button id="end">Finish</button>' : ""}
      </footer></div>`;

    app.querySelectorAll(".case ol li").forEach((li, i) => li.classList.toggle("decides", decides.includes(i + 1)));
    const pane = app.querySelector(".case");
    if (pane) {
      pane.dataset.title = q.group.title;
      pane.scrollTop = place;
      const line = pane.querySelector(".decides");
      if (line) {
        const box = pane.getBoundingClientRect(), at = line.getBoundingClientRect();
        if (at.top < box.top || at.bottom > box.bottom) pane.scrollTop += at.top - box.top - 24;
      }
    }
    const map = app.querySelector(".map"), here = map.querySelector("[aria-current]");
    map.scrollLeft = mapPlace;
    if (here.offsetLeft < map.scrollLeft || here.offsetLeft + 48 > map.scrollLeft + map.clientWidth) map.scrollLeft = here.offsetLeft - map.clientWidth / 2;

    app.querySelectorAll("[data-go]").forEach((b) => { b.onclick = () => move(Number(b.dataset.go)); });
    app.querySelectorAll("fieldset input").forEach((input) => {
      input.onchange = () => {
        const chosen = [...app.querySelectorAll("fieldset input:checked")].map((x) => x.value);
        if (chosen.length > q.many) { input.checked = false; return; }
        if (chosen.length) state.given[q.n] = chosen; else delete state.given[q.n];
        save();
        const check = document.getElementById("check");
        if (check) check.disabled = chosen.length !== q.many;
        const spot = app.querySelector("[aria-current]");
        spot.dataset.s = chosen.length ? "answered" : "open";
        spot.setAttribute("aria-label", `Question ${q.n}, ${chosen.length ? "answered" : "not answered"}`);
      };
    });
    on("back", () => move(at - 1));
    on("next", () => (at === questions.length - 1 ? finish() : move(at + 1)));
    on("end", finish);
    on("flag", () => { state.flagged[q.n] = !state.flagged[q.n]; show(at); document.getElementById("flag").focus(); });
    on("check", () => { state.checked[q.n] = true; show(at); const why = document.getElementById("why"); why.focus({ preventScroll: true }); why.scrollIntoView({ block: "nearest" }); });
    tick();
  }

  const on = (id, act) => { const b = document.getElementById(id); if (b) b.onclick = act; };
  const move = (at) => { show(at); app.querySelector(".question h2").focus({ preventScroll: true }); };

  function tick() {
    if (!mock || state.finished) return clearInterval(clock);
    if (!clock) clock = setInterval(tick, 1000);
    const spot = document.getElementById("clock");
    if (left() <= 0) return end(state.started + MOCK_MINUTES * 60000);
    if (spot) { spot.textContent = `${time(left())} left`; spot.classList.toggle("late", left() < 600); }
  }

  function finish() {
    if (state.finished) return results();
    const open = questions.filter((q) => (mock ? !given(q).length : !state.checked[q.n])).length;
    const old = app.querySelector("#sure");
    if (open && !old) {
      const note = document.createElement("p");
      note.id = "sure"; note.setAttribute("role", "alert"); note.className = "why";
      note.textContent = `${open} ${open === 1 ? "question is" : "questions are"} still open. Press Finish again to end now.`;
      app.querySelector(".question").append(note);
      note.scrollIntoView({ block: "nearest" });
      return;
    }
    end(Date.now());
  }

  async function end(when) {
    clearInterval(clock); clock = null;
    state.finished = when; save();
    if (!key.size) {
      app.innerHTML = '<p class="page">Marking your answers…</p>';
      try { key = await set.key(); } catch (error) { return fail(error); }
    }
    results();
  }

  function results() {
    const right = questions.filter(isRight);
    const domains = new Map();
    for (const q of questions) {
      const d = key.get(q.n).domain;
      const row = domains.get(d) ?? [0, 0];
      domains.set(d, [row[0] + isRight(q), row[1] + 1]);
    }
    const lines = mock
      ? questions.filter((q) => given(q).length).map((q) => `${q.n}. ${given(q).slice().sort().join(", ")}`).join("\n")
      : `Practice: ${questions.filter((q) => given(q).length).map((q) => `${q.n} ${given(q).slice().sort().join(" ")}`).join(", ")}`;
    const missed = questions.map((q, i) => [q, i]).filter(([q]) => !isRight(q));
    app.innerHTML = `<div class="page"><h1 tabindex="-1">${right.length} of ${questions.length} right, ${Math.round((100 * right.length) / questions.length)} percent</h1>
      <p>${escape(set.title)}${mock ? `, finished after ${Math.min(MOCK_MINUTES, Math.round((state.finished - state.started) / 60000))} minutes` : ""}.</p>
      <div class="scroll"><table><thead><tr><th>Exam domain</th><th>Right</th></tr></thead><tbody>${[...domains].sort().map(([d, [a, b]]) => `<tr><td>${escape(d)}</td><td>${a} of ${b}</td></tr>`).join("")}</tbody></table></div>
      ${missed.length ? `<h2>Go through what you missed</h2><p>${missed.map(([q, i]) => `<button data-go="${i}">Question ${q.n}</button>`).join(" ")}</p>` : ""}
      <h2>Keep your answers</h2>
      <p>${mock ? `Copy these lines into <code>${mock.answers}</code> in your fork, and run your scorer.` : "Copy this line into the step's <code>NOTES.md</code>."} This page keeps your answers only in this browser.</p>
      <textarea id="lines" readonly rows="${mock ? 8 : 3}" aria-label="Your answers">${escape(lines)}</textarea>
      <p><button id="copy" class="main">Copy</button> <button id="again">${mock ? "Clear this sitting" : "Start again"}</button></p>
      <p><a href="./">All steps and mocks</a></p></div>`;
    app.querySelectorAll("[data-go]").forEach((b) => { b.onclick = () => move(Number(b.dataset.go)); });
    on("copy", async () => {
      const box = document.getElementById("lines"), button = document.getElementById("copy");
      try { await navigator.clipboard.writeText(box.value); button.textContent = "Copied"; } catch { box.select(); }
    });
    on("again", () => {
      const button = document.getElementById("again");
      if (!button.dataset.sure) { button.dataset.sure = "1"; button.textContent = "Press again to clear your answers"; return; }
      state = fresh(); save(); if (mock) key = new Map(); start();
    });
    app.querySelector("h1").focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  (async () => {
    if (!mock || state.finished) key = await set.key();
    if (state.finished) results();
    else if (state.started && mock && left() <= 0) end(state.started + MOCK_MINUTES * 60000);
    else if (state.started) show(Math.min(state.at, questions.length - 1));
    else start();
  })().catch(fail);
}

function fail(error) {
  const local = location.protocol === "file:";
  app.innerHTML = `<div class="page"><h1>The questions could not be loaded</h1>
    <p>${local ? "A browser can't read the questions when this page is opened as a file. Open it on the bootcamp's website instead." : escape(String(error.message ?? error))}</p>
    <p><a href="${REPO}README.md">The bootcamp on GitHub</a></p></div>`;
}

const { step, mock, answers } = document.body.dataset;
(mock ? openMock(mock, answers) : openStep(step)).catch(fail);
