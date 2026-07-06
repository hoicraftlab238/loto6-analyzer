// ボタンと画面上の要素を取得しておく
const runBtn = document.getElementById("runBtn");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const ballGridEl = document.getElementById("ballGrid");
const metaInfoEl = document.getElementById("metaInfo");
const rangeSelectEl = document.getElementById("rangeSelect");
const pickSectionEl = document.getElementById("pickSection");
const pickMethodEl = document.getElementById("pickMethod");
const pickBtn = document.getElementById("pickBtn");
const pickListEl = document.getElementById("pickList");

// CSVから読み込んだ全データと、直近の集計結果を保持しておく
let allDataLines = null;
let lastCounts = null;

runBtn.addEventListener("click", loadAndAnalyze);
rangeSelectEl.addEventListener("change", () => {
  if (allDataLines) {
    analyzeAndRender(allDataLines);
  }
});
pickBtn.addEventListener("click", () => {
  if (!lastCounts) return;
  const method = pickMethodEl.value;
  const sets = generateSets(method, lastCounts, 5);
  renderPicks(sets);
});

async function loadAndAnalyze() {
  runBtn.disabled = true;
  statusEl.textContent = "CSVを読み込み中…";

  try {
    const response = await fetch("LOTO6_ALL.csv");
    const csvText = await response.text();
    const lines = csvText.trim().split("\n");
    allDataLines = lines.slice(1);
    analyzeAndRender(allDataLines);
  } catch (err) {
    statusEl.textContent = "読み込みに失敗しました。LOTO6_ALL.csvが同じフォルダにあるか確認してください。";
    console.error(err);
    runBtn.disabled = false;
  }
}

function analyzeAndRender(dataLines) {
  const rangeValue = rangeSelectEl.value;
  const targetLines =
    rangeValue === "all" ? dataLines : dataLines.slice(-Number(rangeValue));

  const counts = tallyCounts(targetLines);
  lastCounts = counts; // 候補提案でもこの集計結果を使い回す
  renderResult(counts, targetLines.length);
}

function tallyCounts(dataLines) {
  const counts = new Array(44).fill(0);
  for (const line of dataLines) {
    const cols = line.split(",");
    const mainNumbers = cols.slice(2, 8);
    for (const numStr of mainNumbers) {
      const num = parseInt(numStr, 10);
      if (num >= 1 && num <= 43) {
        counts[num] += 1;
      }
    }
  }
  return counts;
}

function renderResult(counts, totalDraws) {
  const ranked = [];
  for (let num = 1; num <= 43; num++) {
    ranked.push({ num, count: counts[num] });
  }
  ranked.sort((a, b) => b.count - a.count);

  ballGridEl.innerHTML = "";
  ranked.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "ball" + (index < 6 ? " top" : "");

    const numEl = document.createElement("div");
    numEl.className = "num";
    numEl.textContent = item.num;

    const countEl = document.createElement("div");
    countEl.className = "count";
    countEl.textContent = item.count + "回";

    card.appendChild(numEl);
    card.appendChild(countEl);
    ballGridEl.appendChild(card);
  });

  metaInfoEl.textContent = `${totalDraws}回のデータを集計 / 縁が光っている6個は出現回数トップ6`;
  statusEl.textContent = "";
  resultEl.hidden = false;
  pickSectionEl.hidden = false;
  runBtn.disabled = false;
  runBtn.textContent = "再集計する";
}

// --- ここから候補提案のロジック ---

function pickRandomSet() {
  const pool = [];
  for (let n = 1; n <= 43; n++) pool.push(n);

  // フィッシャー–イェーツ・シャッフル:
  // 後ろから順に、まだ確定していない範囲の中からランダムな相手と入れ替える
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, 6).sort((a, b) => a - b);
}

function pickWeightedSet(counts) {
  // 出現回数+1を「重み」として使う(0回の数字にも選ばれる可能性を残すため)
  let pool = [];
  for (let n = 1; n <= 43; n++) {
    pool.push({ num: n, weight: counts[n] + 1 });
  }

  const picked = [];
  for (let i = 0; i < 6; i++) {
    const totalWeight = pool.reduce((sum, p) => sum + p.weight, 0);
    let r = Math.random() * totalWeight;
    let chosenIndex = 0;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].weight;
      if (r <= 0) {
        chosenIndex = j;
        break;
      }
    }
    picked.push(pool[chosenIndex].num);
    pool.splice(chosenIndex, 1); // 選んだ数字は次の抽選から除く(重複防止)
  }

  return picked.sort((a, b) => a - b);
}

function generateSets(method, counts, howMany) {
  const sets = [];
  for (let i = 0; i < howMany; i++) {
    sets.push(method === "weighted" ? pickWeightedSet(counts) : pickRandomSet());
  }
  return sets;
}

function renderPicks(sets) {
  pickListEl.innerHTML = "";
  sets.forEach((set, idx) => {
    const row = document.createElement("div");
    row.className = "pick-row";

    const label = document.createElement("span");
    label.className = "pick-label";
    label.textContent = `候補${idx + 1}`;
    row.appendChild(label);

    set.forEach((num) => {
      const ball = document.createElement("span");
      ball.className = "pick-ball";
      ball.textContent = num;
      row.appendChild(ball);
    });

    pickListEl.appendChild(row);
  });
}
