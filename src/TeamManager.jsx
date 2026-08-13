import React, { useState, useEffect, useRef } from "react";

// ---- Brand tokens ---------------------------------------------------------
const C = {
  ink: "#15243F",
  inkSoft: "#41506B",
  field: "#1F6E43",
  clay: "#B85C38",
  gold: "#E7A93B",
  paper: "#F3F4F1",
  card: "#FFFFFF",
  line: "#DADED6",
  red: "#C0392B",
};

const POSITIONS = [
  { code: "P", name: "Pitcher" },
  { code: "C", name: "Catcher" },
  { code: "1B", name: "First Base" },
  { code: "2B", name: "Second Base" },
  { code: "3B", name: "Third Base" },
  { code: "SS", name: "Shortstop" },
  { code: "LF", name: "Left Field" },
  { code: "CF", name: "Center Field" },
  { code: "RF", name: "Right Field" },
];

const RATING_CATS = ["Hitting", "Fielding", "Throwing", "Speed"];

// Position profiles used by the suggester.
// w = how much each rating matters. lefty: 'no' (steer away), 'plus' (great fit), 'ok'.
const POS_PROFILES = {
  P: { w: { Throwing: 3, Fielding: 1 }, lefty: "ok", kw: { calm: 2, composed: 2, focused: 2, competitive: 2, control: 2, strike: 1, confident: 1, poise: 2 } },
  C: { w: { Throwing: 3, Fielding: 1.5 }, lefty: "no", kw: { tough: 2, leader: 3, vocal: 2, durable: 2, fearless: 2, gritty: 2, blocks: 2, loud: 1 } },
  "1B": { w: { Fielding: 2.5, Hitting: 1.5, Throwing: 0.5 }, lefty: "plus", kw: { tall: 2, reach: 2, scoop: 2, target: 1, hands: 1, hitter: 1, big: 1 } },
  "2B": { w: { Fielding: 2.5, Speed: 1.5, Throwing: 1 }, lefty: "no", kw: { quick: 2, hands: 2, reliable: 2, steady: 2, smart: 1 } },
  "3B": { w: { Throwing: 3, Fielding: 1.5, Speed: 0.5 }, lefty: "no", kw: { arm: 2, aggressive: 2, fearless: 2, quick: 1, reactions: 2, tough: 1 } },
  SS: { w: { Fielding: 3, Throwing: 2.5, Speed: 2 }, lefty: "no", kw: { athletic: 3, range: 2, leader: 2, arm: 2, quick: 2, smart: 1 } },
  LF: { w: { Fielding: 1.5, Speed: 1.5, Hitting: 1, Throwing: 0.5 }, lefty: "ok", kw: { hustle: 2, reliable: 1, hitter: 1 } },
  CF: { w: { Speed: 3, Fielding: 2, Throwing: 1, Hitting: 0.5 }, lefty: "ok", kw: { fast: 3, speed: 3, range: 2, tracks: 2, reads: 2, fly: 1, quick: 1 } },
  RF: { w: { Throwing: 2.5, Fielding: 1.5, Hitting: 1, Speed: 1 }, lefty: "ok", kw: { arm: 3, cannon: 3, hitter: 1, strong: 1 } },
};

const CAT_REASON = {
  Throwing: "Strong arm",
  Fielding: "Good glove",
  Speed: "Speed",
  Hitting: "Bat",
};

// Little League pitch-count rest guideline (ages 7-12).
function restDays(pitches) {
  if (pitches <= 0) return 0;
  if (pitches <= 20) return 0;
  if (pitches <= 35) return 1;
  if (pitches <= 50) return 2;
  if (pitches <= 65) return 3;
  return 4;
}

// ---- Practice: drills, locations, generator ------------------------------
const FOCUS_AREAS = ["Hitting", "Fielding", "Throwing", "Baserunning", "Pitching", "Situational"];
const PRACTICE_LOCATIONS = [
  ["Field", "Field"],
  ["Cage", "Batting cage"],
  ["Open", "Open space"],
];
function locLabel(code) {
  const f = PRACTICE_LOCATIONS.find((l) => l[0] === code);
  return f ? f[1] : code;
}
const FOCUS_CLASS = {
  Hitting: "f-hit", Fielding: "f-field", Throwing: "f-throw",
  Baserunning: "f-base", Pitching: "f-pitch", Situational: "f-sit",
  Warmup: "f-warm", Team: "f-warm",
};
function focusClass(f) { return FOCUS_CLASS[f] || "f-warm"; }

const DRILLS = [
  { name: "Dynamic warm-up & stretch", focus: "Warmup", slot: "warmup", locations: ["Field", "Cage", "Open"], minutes: 10, group: "Team", desc: "Jog, high knees, lunges, arm circles, band work." },
  { name: "Catch play & long toss", focus: "Throwing", locations: ["Field", "Open"], minutes: 10, group: "Pairs", desc: "Progressive throwing, clean footwork, build to long toss." },
  { name: "Tee work", focus: "Hitting", locations: ["Cage", "Open", "Field"], minutes: 10, group: "Stations", desc: "Contact point and a level path off the tee." },
  { name: "Soft toss", focus: "Hitting", locations: ["Cage", "Open"], minutes: 10, group: "Pairs", desc: "Quick hands, drive line drives." },
  { name: "Front toss / live BP", focus: "Hitting", locations: ["Cage", "Field"], minutes: 15, group: "Stations", desc: "Timing and pitch recognition." },
  { name: "Bunting", focus: "Hitting", locations: ["Cage", "Field", "Open"], minutes: 8, group: "Stations", desc: "Sacrifice and drag-bunt technique." },
  { name: "Ground ball fundamentals", focus: "Fielding", locations: ["Field", "Open"], minutes: 12, group: "Stations", desc: "Field through the ball, glove-side footwork." },
  { name: "Fly balls & pop-ups", focus: "Fielding", locations: ["Field", "Open"], minutes: 10, group: "Stations", desc: "Drop step, get behind it, two hands." },
  { name: "Infield / outfield reps", focus: "Fielding", locations: ["Field"], minutes: 15, group: "Team", desc: "Full-speed reps to each base." },
  { name: "Backhand & short-hop reactions", focus: "Fielding", locations: ["Field", "Open"], minutes: 8, group: "Stations", desc: "React to short hops and stay low." },
  { name: "Catcher framing & blocking", focus: "Fielding", locations: ["Field", "Cage"], minutes: 8, group: "Individual", desc: "Receiving, blocking, throw-downs to second." },
  { name: "Throwing accuracy", focus: "Throwing", locations: ["Field", "Open"], minutes: 10, group: "Pairs", desc: "Four-seam grip, hit the chest every throw." },
  { name: "Relays & cutoffs", focus: "Throwing", locations: ["Field", "Open"], minutes: 10, group: "Groups", desc: "Line up relays with quick, clean exchanges." },
  { name: "Home-to-first & base turns", focus: "Baserunning", locations: ["Field", "Open"], minutes: 8, group: "Team", desc: "Run through the bag, proper turns." },
  { name: "Leads & reads", focus: "Baserunning", locations: ["Field"], minutes: 8, group: "Groups", desc: "Secondary leads, react to the ball in the dirt." },
  { name: "Sliding technique", focus: "Baserunning", locations: ["Open", "Field"], minutes: 8, group: "Team", desc: "Bent-leg and pop-up slides." },
  { name: "Agility ladder & footwork", focus: "Baserunning", locations: ["Open", "Cage"], minutes: 8, group: "Stations", desc: "Quick feet and change of direction." },
  { name: "Bullpen & pitching mechanics", focus: "Pitching", locations: ["Field", "Cage"], minutes: 12, group: "Individual", desc: "Balance, stride, release; track strikes." },
  { name: "Pitcher fielding (PFP)", focus: "Pitching", locations: ["Field"], minutes: 8, group: "Groups", desc: "Comebackers, cover first, field bunts." },
  { name: "Situational defense", focus: "Situational", locations: ["Field"], minutes: 12, group: "Team", desc: "Cutoffs, bases loaded, first-and-third." },
  { name: "Rundowns", focus: "Situational", locations: ["Field", "Open"], minutes: 8, group: "Groups", desc: "Minimize throws and run them back." },
  { name: "Intrasquad scrimmage", focus: "Situational", slot: "scrimmage", locations: ["Field"], minutes: 20, group: "Team", desc: "Live game reps to apply what you drilled." },
  { name: "Cool down & recap", focus: "Warmup", slot: "cooldown", locations: ["Field", "Cage", "Open"], minutes: 5, group: "Team", desc: "Stretch, recap, and end on a positive." },
];

function genId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function shuffle(a) { const arr = [...a]; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
function parseTime(t) { if (!t) return 17 * 60; const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); }
function fmtTime(mins) { let h = Math.floor(mins / 60) % 24; const m = mins % 60; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + String(m).padStart(2, "0") + " " + ap; }

function teamWeaknesses(players) {
  const map = { Hitting: "Hitting", Fielding: "Fielding", Throwing: "Throwing", Speed: "Baserunning" };
  const avgs = RATING_CATS.map((c) => {
    const vals = players.map((p) => p.ratings?.[c] || 0).filter((v) => v > 0);
    return { c, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
  }).filter((x) => x.avg !== null);
  avgs.sort((a, b) => a.avg - b.avg);
  return avgs.slice(0, 2).map((x) => map[x.c]);
}

function pickLocation(drill, locations) {
  return drill.locations.find((l) => locations.includes(l)) || drill.locations[0];
}

function generateBlocks({ totalMin, locations, focusAreas, warmup, scrimmage }) {
  const mk = (drill, minutes) => ({ id: genId("bk"), minutes, drill: drill.name, focus: drill.focus, location: pickLocation(drill, locations), group: drill.group, notes: drill.desc });
  const blocks = [];
  const warmDrill = DRILLS.find((d) => d.slot === "warmup");
  const coolDrill = DRILLS.find((d) => d.slot === "cooldown");
  const scrimDrill = DRILLS.find((d) => d.slot === "scrimmage");
  const fieldAvailable = locations.includes("Field");
  const warmMin = warmup ? 10 : 0;
  const coolMin = totalMin > 25 ? 5 : 0;
  let scrimMin = scrimmage && fieldAvailable ? Math.min(20, Math.max(12, Math.round(totalMin * 0.22))) : 0;
  let workMin = totalMin - warmMin - coolMin - scrimMin;
  if (workMin < 0) { scrimMin = Math.max(0, scrimMin + workMin); workMin = 0; }

  if (warmMin) blocks.push(mk(warmDrill, warmMin));

  const pool = {};
  focusAreas.forEach((f) => { pool[f] = shuffle(DRILLS.filter((d) => !d.slot && d.focus === f && d.locations.some((l) => locations.includes(l)))); });
  const activeFocus = focusAreas.filter((f) => pool[f] && pool[f].length);
  const used = new Set();
  let fi = 0;
  while (workMin >= 6 && activeFocus.length) {
    let placed = false, tries = 0;
    while (tries < activeFocus.length) {
      const f = activeFocus[fi % activeFocus.length]; fi++; tries++;
      const drill = pool[f].find((d) => !used.has(d.name));
      if (drill) { used.add(drill.name); const m = Math.min(drill.minutes, workMin); blocks.push(mk(drill, m)); workMin -= m; placed = true; break; }
    }
    if (!placed) break;
  }
  if (workMin >= 6) {
    blocks.push({ id: genId("bk"), minutes: workMin, drill: "Coach's choice / water break", focus: activeFocus[0] || "Team", location: locations[0] || "Field", group: "Team", notes: "Open time — add a drill or hit a specific weakness." });
    workMin = 0;
  } else if (workMin > 0 && blocks.length) {
    blocks[blocks.length - 1].minutes += workMin;
  }
  if (scrimMin) blocks.push(mk(scrimDrill, scrimMin));
  if (coolMin) blocks.push(mk(coolDrill, coolMin));
  return blocks;
}

const INITIAL_PLAYERS = [
  { name: "Ayzen Tanaka", number: "13" },
  { name: "Ben Tyler", number: "3" },
  { name: "Elias Sim", number: "53" },
  { name: "Haruki Hirai", number: "55" },
  { name: "Kaniau Tavares", number: "50" },
  { name: "Kina Aki", number: "9" },
  { name: "Logan Takemoto", number: "22" },
  { name: "Mason Chan", number: "1" },
  { name: "Miller Hashizume", number: "7" },
  { name: "Raider Vanderford", number: "17" },
  { name: "Tihati Thompson", number: "5" },
  { name: "Vinn Miura", number: "8" },
].map((p, i) => ({
  id: "p" + (i + 1),
  name: p.name,
  number: p.number,
  throws: "",
  bats: "",
  positions: [],
  ratings: { Hitting: 0, Fielding: 0, Throwing: 0, Speed: 0 },
  pitchLimit: "",
  strengths: "",
  personality: "",
  notes: "",
}));

const STORE_KEY = "mustangs-team-v2";
const OLD_KEY = "mustangs-team-v1";

// ---- Helpers --------------------------------------------------------------
function overall(p) {
  const vals = RATING_CATS.map((c) => p.ratings?.[c] || 0).filter((v) => v > 0);
  if (!vals.length) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function normalizePlayer(p, i) {
  return {
    id: p.id || "p" + (i + 1),
    name: p.name || "",
    number: p.number || "",
    throws: p.throws || "",
    bats: p.bats || "",
    positions: p.positions || [],
    ratings: { Hitting: 0, Fielding: 0, Throwing: 0, Speed: 0, ...(p.ratings || {}) },
    pitchLimit: p.pitchLimit ?? "",
    strengths: p.strengths || "",
    personality: p.personality || "",
    notes: p.notes || "",
  };
}

function suggestPositions(p) {
  const txt = ((p.strengths || "") + " " + (p.personality || "")).toLowerCase();
  const lefty = p.throws === "L";
  const hasRatings = RATING_CATS.some((c) => (p.ratings?.[c] || 0) > 0);
  const hasText = !!txt.trim();
  if (!hasRatings && !hasText && !lefty) return [];

  const out = [];
  for (const [code, prof] of Object.entries(POS_PROFILES)) {
    let score = 0;
    let wsum = 0;
    for (const cat of RATING_CATS) {
      const w = prof.w[cat] || 0;
      wsum += w;
      score += (p.ratings?.[cat] || 0) * w;
    }
    if (wsum > 0) score = score / wsum; // 0-5 weighted avg

    const kwHits = [];
    for (const [k, pts] of Object.entries(prof.kw || {})) {
      if (txt.includes(k)) {
        score += pts * 0.45;
        kwHits.push(k);
      }
    }

    const reasons = [];
    if (lefty) {
      if (prof.lefty === "no") score -= 1000;
      else if (prof.lefty === "plus") {
        score += 1.3;
        reasons.push("Left-handed — natural fit");
      }
    }

    for (const cat of RATING_CATS) {
      if ((prof.w[cat] || 0) >= 2 && (p.ratings?.[cat] || 0) >= 4) {
        reasons.push(CAT_REASON[cat]);
      }
    }
    for (const k of kwHits.slice(0, 2)) {
      reasons.push(k.charAt(0).toUpperCase() + k.slice(1));
    }

    out.push({ code, score, reasons: [...new Set(reasons)].slice(0, 3) });
  }
  return out.filter((r) => r.score > -500).sort((a, b) => b.score - a.score);
}

// ---- Stars ----------------------------------------------------------------
function Stars({ value, onChange, size = 20 }) {
  return (
    <div className="stars" role="group">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className="star-btn"
          aria-label={n + " of 5"}
          onClick={() => onChange(value === n ? 0 : n)}
          style={{ width: size + 6, height: size + 6 }}
        >
          <svg viewBox="0 0 24 24" width={size} height={size}>
            <path
              d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.9 6.1 20.9l1.2-6.5L2.5 9.8l6.6-.9z"
              fill={n <= value ? C.gold : "none"}
              stroke={n <= value ? C.gold : "#C4C9C0"}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}

// ---- Player card ----------------------------------------------------------
function PlayerCard({ player, expanded, onToggle, onChange }) {
  const set = (patch) => onChange({ ...player, ...patch });
  const togglePos = (code) => {
    const has = player.positions.includes(code);
    set({
      positions: has
        ? player.positions.filter((c) => c !== code)
        : [...player.positions, code],
    });
  };
  const ov = overall(player);
  const suggestions = suggestPositions(player).slice(0, 3);

  return (
    <div className={"card" + (expanded ? " card-open" : "")}>
      <button className="card-head" onClick={onToggle} aria-expanded={expanded}>
        <span className="jersey">
          <span className="jersey-num">{player.number || "–"}</span>
        </span>
        <span className="card-id">
          <span className="card-name">
            {player.name}
            {player.throws && <span className="hand-tag">T:{player.throws}</span>}
            {player.bats && <span className="hand-tag bats-tag">B:{player.bats}</span>}
          </span>
          <span className="card-sub">
            {player.positions.length
              ? player.positions.join(" · ")
              : "No positions set"}
          </span>
        </span>
        <span className="card-ov">
          {ov ? (
            <>
              <span className="ov-num">{ov.toFixed(1)}</span>
              <span className="ov-lbl">OVR</span>
            </>
          ) : (
            <span className="ov-lbl">—</span>
          )}
          <span className={"chev" + (expanded ? " chev-up" : "")}>›</span>
        </span>
      </button>

      {expanded && (
        <div className="card-body">
          <div className="field-block">
            <div className="block-label">Throwing hand</div>
            <div className="hand-row">
              {[
                ["R", "Right"],
                ["L", "Left"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  className={"hand-btn" + (player.throws === val ? " hand-on" : "")}
                  onClick={() => set({ throws: player.throws === val ? "" : val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-block">
            <div className="block-label">Batting side</div>
            <div className="hand-row">
              {[
                ["R", "Right"],
                ["L", "Left"],
                ["S", "Switch"],
              ].map(([val, label]) => (
                <button
                  key={val}
                  className={"hand-btn" + (player.bats === val ? " hand-on" : "")}
                  onClick={() => set({ bats: player.bats === val ? "" : val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-block">
            <div className="block-label">Positions</div>
            <div className="pos-grid">
              {POSITIONS.map((pos) => (
                <button
                  key={pos.code}
                  type="button"
                  className={
                    "pos-chip" +
                    (player.positions.includes(pos.code) ? " pos-on" : "")
                  }
                  onClick={() => togglePos(pos.code)}
                  title={pos.name}
                >
                  {pos.code}
                </button>
              ))}
            </div>
          </div>

          <div className="field-block">
            <div className="block-label">Suggested positions</div>
            {suggestions.length ? (
              <>
                <div className="sugg-row">
                  {suggestions.map((s, i) => {
                    const on = player.positions.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        className={"sugg-chip" + (on ? " sugg-on" : "")}
                        onClick={() => togglePos(s.code)}
                        title={on ? "Already assigned" : "Tap to add"}
                      >
                        <span className="sugg-rank">{i + 1}</span>
                        <span className="sugg-code">{s.code}</span>
                        {s.reasons[0] && (
                          <span className="sugg-why">{s.reasons.join(", ")}</span>
                        )}
                        <span className="sugg-add">{on ? "✓" : "+"}</span>
                      </button>
                    );
                  })}
                </div>
                {player.throws === "L" && (
                  <p className="sugg-note">
                    Lefties are best kept off C, 2B, 3B and SS — the throw across
                    the diamond needs an extra turn.
                  </p>
                )}
              </>
            ) : (
              <p className="sugg-note muted">
                Set a throwing hand, add star ratings, or jot down strengths to
                get suggestions.
              </p>
            )}
          </div>

          <div className="field-block">
            <div className="block-label">Skill ratings</div>
            <div className="rating-rows">
              {RATING_CATS.map((cat) => (
                <div className="rating-row" key={cat}>
                  <span className="rating-lbl">{cat}</span>
                  <Stars
                    value={player.ratings[cat] || 0}
                    onChange={(v) =>
                      set({ ratings: { ...player.ratings, [cat]: v } })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="field-block">
            <label className="block-label" htmlFor={player.id + "-str"}>
              Strengths
            </label>
            <textarea
              id={player.id + "-str"}
              className="input"
              rows={2}
              placeholder="e.g. strong arm, contact hitter, fast, reads fly balls"
              value={player.strengths}
              onChange={(e) => set({ strengths: e.target.value })}
            />
          </div>

          <div className="field-block">
            <label className="block-label" htmlFor={player.id + "-per"}>
              Personality
            </label>
            <textarea
              id={player.id + "-per"}
              className="input"
              rows={2}
              placeholder="e.g. vocal leader, calm, aggressive, coachable, high energy"
              value={player.personality}
              onChange={(e) => set({ personality: e.target.value })}
            />
          </div>

          <div className="field-block">
            <label className="block-label" htmlFor={player.id + "-note"}>
              Coach notes
            </label>
            <textarea
              id={player.id + "-note"}
              className="input"
              rows={2}
              placeholder="Injuries, parent notes, focus areas"
              value={player.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </div>

          <div className="field-block edit-row">
            <label className="mini-lbl">
              Name
              <input
                className="input"
                value={player.name}
                onChange={(e) => set({ name: e.target.value })}
              />
            </label>
            <label className="mini-lbl num-lbl">
              #
              <input
                className="input"
                value={player.number}
                onChange={(e) => set({ number: e.target.value })}
              />
            </label>
            <label className="mini-lbl num-lbl">
              Pitch cap
              <input
                className="input"
                inputMode="numeric"
                value={player.pitchLimit}
                onChange={(e) =>
                  set({ pitchLimit: e.target.value.replace(/[^0-9]/g, "") })
                }
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- Rankings -------------------------------------------------------------
function Rankings({ players, sortKey, setSortKey }) {
  const sorted = [...players].sort((a, b) => {
    const av = sortKey === "Overall" ? overall(a) : a.ratings[sortKey] || 0;
    const bv = sortKey === "Overall" ? overall(b) : b.ratings[sortKey] || 0;
    return bv - av;
  });
  return (
    <div className="tab-pad">
      <p className="hint">
        Ranked by rating. Tap a category to re-sort. Set ratings on the Roster
        tab.
      </p>
      <div className="sort-bar">
        {["Overall", ...RATING_CATS].map((k) => (
          <button
            key={k}
            className={"sort-chip" + (sortKey === k ? " sort-on" : "")}
            onClick={() => setSortKey(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <ol className="rank-list">
        {sorted.map((p, i) => {
          const v = sortKey === "Overall" ? overall(p) : p.ratings[sortKey] || 0;
          return (
            <li className="rank-row" key={p.id}>
              <span className="rank-pos">{i + 1}</span>
              <span className="rank-num">{p.number}</span>
              <span className="rank-name">
                {p.name}
                {p.positions.length ? (
                  <span className="rank-sub">{p.positions.join(" · ")}</span>
                ) : null}
              </span>
              <span className="rank-val">{v ? v.toFixed(1) : "—"}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---- Diamond --------------------------------------------------------------
const DIAMOND = {
  P: [150, 158],
  C: [150, 248],
  "1B": [214, 150],
  "2B": [186, 100],
  "3B": [86, 150],
  SS: [114, 100],
  LF: [66, 58],
  CF: [150, 32],
  RF: [234, 58],
};

function Diamond({ assignments, players }) {
  const numFor = (code) => {
    const p = players.find((x) => x.id === assignments[code]);
    return p ? p.number : "";
  };
  return (
    <svg viewBox="0 0 300 280" className="diamond">
      <path d="M150 250 L20 120 A160 160 0 0 1 280 120 Z" fill="#E4EFE3" />
      <path d="M150 250 L92 192 L150 134 L208 192 Z" fill="#EAD9CB" />
      <path
        d="M150 250 L92 192 L150 134 L208 192 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      {Object.entries(DIAMOND).map(([code, [x, y]]) => {
        const filled = numFor(code);
        return (
          <g key={code}>
            <circle
              cx={x}
              cy={y}
              r="17"
              fill={filled ? C.ink : "#FFFFFF"}
              stroke={C.ink}
              strokeWidth="2"
            />
            <text
              x={x}
              y={y - 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="12"
              fontWeight="700"
              fill={filled ? "#FFFFFF" : C.inkSoft}
              fontFamily="Oswald, sans-serif"
            >
              {filled || code}
            </text>
            {filled && (
              <text
                x={x}
                y={y + 26}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="600"
                fill={C.inkSoft}
                fontFamily="Oswald, sans-serif"
              >
                {code}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ---- Lineups (multiple, per opponent) ------------------------------------
function Lineups({ players, lineups, setLineups, activeId, setActiveId }) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const active = lineups.find((l) => l.id === activeId) || lineups[0];

  // Ensure batting order includes every current player.
  const order = (() => {
    if (!active) return [];
    const known = new Set(players.map((p) => p.id));
    const kept = active.battingOrder.filter((id) => known.has(id));
    const missing = players.map((p) => p.id).filter((id) => !kept.includes(id));
    return [...kept, ...missing];
  })();

  const patchActive = (patch) =>
    setLineups(lineups.map((l) => (l.id === active.id ? { ...l, ...patch } : l)));

  const byId = (id) => players.find((p) => p.id === id);

  const move = (idx, dir) => {
    const next = [...order];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    patchActive({ battingOrder: next });
  };

  const autoBat = () =>
    patchActive({
      battingOrder: [...players]
        .sort((a, b) => overall(b) - overall(a))
        .map((p) => p.id),
    });

  const autoField = () => {
    const next = {};
    const used = new Set();
    POSITIONS.forEach((pos) => {
      const cand = players
        .filter((p) => p.positions.includes(pos.code) && !used.has(p.id))
        .sort((a, b) => overall(b) - overall(a))[0];
      if (cand) {
        next[pos.code] = cand.id;
        used.add(cand.id);
      }
    });
    patchActive({ assignments: next });
  };

  const assign = (code, id) => {
    const next = { ...active.assignments };
    Object.keys(next).forEach((k) => {
      if (next[k] === id) delete next[k];
    });
    if (id) next[code] = id;
    else delete next[code];
    patchActive({ assignments: next });
  };

  const addLineup = () => {
    const name = newName.trim() || `Lineup ${lineups.length + 1}`;
    const id = "l" + Date.now();
    setLineups([
      ...lineups,
      { id, name, battingOrder: players.map((p) => p.id), assignments: {} },
    ]);
    setActiveId(id);
    setNewName("");
    setAdding(false);
  };

  const duplicate = () => {
    const id = "l" + Date.now();
    setLineups([
      ...lineups,
      {
        id,
        name: active.name + " copy",
        battingOrder: [...order],
        assignments: { ...active.assignments },
      },
    ]);
    setActiveId(id);
  };

  const remove = () => {
    if (lineups.length <= 1) return;
    const rest = lineups.filter((l) => l.id !== active.id);
    setLineups(rest);
    setActiveId(rest[0].id);
  };

  if (!active) return null;

  return (
    <div className="tab-pad">
      <div className="lineup-pills">
        {lineups.map((l) => (
          <button
            key={l.id}
            className={"pill" + (l.id === active.id ? " pill-on" : "")}
            onClick={() => setActiveId(l.id)}
          >
            {l.name}
          </button>
        ))}
        <button className="pill pill-add" onClick={() => setAdding((a) => !a)}>
          + New
        </button>
      </div>

      {adding && (
        <div className="add-form">
          <input
            className="input"
            placeholder="Opponent or label, e.g. vs Kailua"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button className="solid-btn" onClick={addLineup}>
            Create
          </button>
        </div>
      )}

      <div className="lineup-tools">
        <input
          className="input name-input"
          value={active.name}
          onChange={(e) => patchActive({ name: e.target.value })}
        />
        <button className="ghost-btn" onClick={duplicate}>
          Duplicate
        </button>
        <button
          className="ghost-btn danger"
          onClick={remove}
          disabled={lineups.length <= 1}
        >
          Delete
        </button>
      </div>

      <div className="section-head">
        <h3>Field positions</h3>
        <button className="ghost-btn" onClick={autoField}>
          Auto-fill
        </button>
      </div>
      <Diamond assignments={active.assignments} players={players} />
      <div className="assign-list">
        {POSITIONS.map((pos) => {
          const eligible = players.filter((p) => p.positions.includes(pos.code));
          return (
            <div className="assign-row" key={pos.code}>
              <span className="assign-code">{pos.code}</span>
              <span className="assign-name">{pos.name}</span>
              <select
                className="assign-sel"
                value={active.assignments[pos.code] || ""}
                onChange={(e) => assign(pos.code, e.target.value)}
              >
                <option value="">—</option>
                {eligible.length > 0 && (
                  <optgroup label="Marked for this spot">
                    {eligible.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="All players">
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.number} {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          );
        })}
      </div>

      <div className="section-head mt">
        <h3>Batting order</h3>
        <button className="ghost-btn" onClick={autoBat}>
          Auto by rating
        </button>
      </div>
      <ol className="bat-list">
        {order.map((id, i) => {
          const p = byId(id);
          if (!p) return null;
          const fieldPos = Object.keys(active.assignments).find(
            (k) => active.assignments[k] === id
          );
          return (
            <li className="bat-row" key={id}>
              <span className="bat-idx">{i + 1}</span>
              <span className="bat-num">{p.number}</span>
              <span className="bat-name">
                {p.name}
                {fieldPos && <span className="bat-tag">{fieldPos}</span>}
              </span>
              <span className="bat-move">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Up">
                  ▲
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === order.length - 1}
                  aria-label="Down"
                >
                  ▼
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---- Games: attendance + pitch counts ------------------------------------
const ATT_CYCLE = ["", "present", "absent", "maybe"];
const ATT_LABEL = { "": "—", present: "In", absent: "Out", maybe: "?" };

function GameCard({ game, players, expanded, onToggle, onChange, onDelete }) {
  const present = players.filter(
    (p) => game.attendance?.[p.id] === "present"
  ).length;
  const pitchers = players.filter((p) => (game.pitches?.[p.id] || 0) > 0);

  const cycleAtt = (pid) => {
    const cur = game.attendance?.[pid] || "";
    const next = ATT_CYCLE[(ATT_CYCLE.indexOf(cur) + 1) % ATT_CYCLE.length];
    onChange({ ...game, attendance: { ...game.attendance, [pid]: next } });
  };
  const setPitch = (pid, val) => {
    const n = parseInt(val || "0", 10) || 0;
    onChange({ ...game, pitches: { ...game.pitches, [pid]: n } });
  };

  return (
    <div className={"card" + (expanded ? " card-open" : "")}>
      <button className="card-head game-head" onClick={onToggle}>
        <span className="game-cal">
          <span className="game-mon">
            {game.date
              ? new Date(game.date + "T00:00").toLocaleDateString(undefined, {
                  month: "short",
                })
              : "—"}
          </span>
          <span className="game-day">
            {game.date ? new Date(game.date + "T00:00").getDate() : ""}
          </span>
        </span>
        <span className="card-id">
          <span className="card-name">vs {game.opponent || "TBD"}</span>
          <span className="card-sub">
            {present} present{pitchers.length ? ` · ${pitchers.length} pitched` : ""}
          </span>
        </span>
        <span className={"chev" + (expanded ? " chev-up" : "")}>›</span>
      </button>

      {expanded && (
        <div className="card-body">
          <div className="field-block edit-row">
            <label className="mini-lbl">
              Opponent
              <input
                className="input"
                value={game.opponent}
                onChange={(e) => onChange({ ...game, opponent: e.target.value })}
              />
            </label>
            <label className="mini-lbl">
              Date
              <input
                type="date"
                className="input"
                value={game.date}
                onChange={(e) => onChange({ ...game, date: e.target.value })}
              />
            </label>
          </div>

          <div className="field-block">
            <div className="block-label">Attendance — tap to cycle</div>
            <div className="att-grid">
              {players.map((p) => {
                const st = game.attendance?.[p.id] || "";
                return (
                  <button
                    key={p.id}
                    className={"att-chip att-" + (st || "none")}
                    onClick={() => cycleAtt(p.id)}
                  >
                    <span className="att-num">{p.number}</span>
                    <span className="att-nm">{p.name.split(" ")[0]}</span>
                    <span className="att-st">{ATT_LABEL[st]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field-block">
            <div className="block-label">Pitch counts</div>
            <div className="pitch-list">
              {players.map((p) => {
                const n = game.pitches?.[p.id] || 0;
                const cap = parseInt(p.pitchLimit || "0", 10) || 0;
                const over = cap > 0 && n > cap;
                const near = cap > 0 && !over && n >= cap * 0.85;
                const rest = restDays(n);
                if (n === 0) {
                  return (
                    <div className="pitch-row idle" key={p.id}>
                      <span className="pitch-nm">
                        #{p.number} {p.name.split(" ")[0]}
                      </span>
                      <input
                        className="pitch-in"
                        inputMode="numeric"
                        placeholder="0"
                        value=""
                        onChange={(e) => setPitch(p.id, e.target.value)}
                      />
                    </div>
                  );
                }
                return (
                  <div
                    className={
                      "pitch-row" + (over ? " over" : near ? " near" : " logged")
                    }
                    key={p.id}
                  >
                    <span className="pitch-nm">
                      #{p.number} {p.name.split(" ")[0]}
                    </span>
                    <input
                      className="pitch-in"
                      inputMode="numeric"
                      value={n}
                      onChange={(e) => setPitch(p.id, e.target.value)}
                    />
                    <span className="pitch-meta">
                      {cap > 0 && <span className="pitch-cap">/ {cap}</span>}
                      <span className="pitch-rest">
                        {rest === 0 ? "no rest" : `${rest}d rest`}
                      </span>
                      {over && <span className="pitch-flag">OVER CAP</span>}
                      {near && <span className="pitch-flag near-flag">near cap</span>}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="sugg-note muted">
              Rest follows the Little League 7–12 guideline; set each player's cap
              on the Roster tab.
            </p>
          </div>

          <button className="ghost-btn danger full" onClick={onDelete}>
            Delete game
          </button>
        </div>
      )}
    </div>
  );
}

function Games({ players, games, setGames }) {
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [opp, setOpp] = useState("");
  const [date, setDate] = useState("");

  const sorted = [...games].sort((a, b) => (a.date < b.date ? 1 : -1));

  const addGame = () => {
    const id = "g" + Date.now();
    setGames([
      ...games,
      { id, opponent: opp.trim(), date, attendance: {}, pitches: {} },
    ]);
    setOpp("");
    setDate("");
    setAdding(false);
    setOpenId(id);
  };

  const update = (g) => setGames(games.map((x) => (x.id === g.id ? g : x)));
  const del = (id) => {
    setGames(games.filter((g) => g.id !== id));
    setOpenId(null);
  };

  return (
    <div className="tab-pad">
      <div className="section-head">
        <h3>Games</h3>
        <button className="solid-btn" onClick={() => setAdding((a) => !a)}>
          + Add game
        </button>
      </div>

      {adding && (
        <div className="add-form col">
          <input
            className="input"
            placeholder="Opponent"
            value={opp}
            onChange={(e) => setOpp(e.target.value)}
          />
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <button className="solid-btn" onClick={addGame}>
            Create game
          </button>
        </div>
      )}

      {sorted.length === 0 && !adding && (
        <p className="hint">
          No games yet. Add one to track who shows up and log pitch counts.
        </p>
      )}

      {sorted.map((g) => (
        <GameCard
          key={g.id}
          game={g}
          players={players}
          expanded={openId === g.id}
          onToggle={() => setOpenId(openId === g.id ? null : g.id)}
          onChange={update}
          onDelete={() => del(g.id)}
        />
      ))}
    </div>
  );
}

// ---- Practice block (editable timeline row) ------------------------------
function PracticeBlock({ block, startMin, index, count, onChange, onMove, onDelete }) {
  const [edit, setEdit] = useState(false);
  const set = (patch) => onChange({ ...block, ...patch });
  const stepMin = (d) => set({ minutes: Math.max(1, (Number(block.minutes) || 0) + d) });
  return (
    <div className="pblock">
      <div className="pb-rail">
        <span className="pb-start">{fmtTime(startMin)}</span>
        <span className="pb-bar" />
        <span className="pb-len">{block.minutes}m</span>
      </div>
      <div className="pb-body">
        <div className="pb-top">
          <span className="pb-drill">{block.drill}</span>
          <span className="pb-move">
            <button onClick={() => onMove(index, -1)} disabled={index === 0} aria-label="Up">▲</button>
            <button onClick={() => onMove(index, 1)} disabled={index === count - 1} aria-label="Down">▼</button>
          </span>
        </div>
        <div className="pb-chips">
          <span className={"fchip " + focusClass(block.focus)}>{block.focus}</span>
          <span className="lchip">{locLabel(block.location)}</span>
          <span className="gchip">{block.group}</span>
          <span className="pb-mins">
            <button onClick={() => stepMin(-5)} aria-label="Less time">–</button>
            <span>{block.minutes}m</span>
            <button onClick={() => stepMin(5)} aria-label="More time">+</button>
          </span>
        </div>
        {block.notes && !edit && <div className="pb-notes">{block.notes}</div>}
        {edit && (
          <div className="pb-edit">
            <input className="input" value={block.drill} onChange={(e) => set({ drill: e.target.value })} placeholder="Drill name" />
            <div className="pb-edit-grid">
              <label className="mini-lbl">Focus
                <select className="input" value={block.focus} onChange={(e) => set({ focus: e.target.value })}>
                  {[...FOCUS_AREAS, "Warmup", "Team"].map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </label>
              <label className="mini-lbl">Location
                <select className="input" value={block.location} onChange={(e) => set({ location: e.target.value })}>
                  {PRACTICE_LOCATIONS.map(([c, l]) => <option key={c} value={c}>{l}</option>)}
                </select>
              </label>
              <label className="mini-lbl">Group
                <select className="input" value={block.group} onChange={(e) => set({ group: e.target.value })}>
                  {["Team", "Stations", "Groups", "Pairs", "Individual"].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              <label className="mini-lbl">Minutes
                <input className="input" inputMode="numeric" value={block.minutes} onChange={(e) => set({ minutes: e.target.value.replace(/[^0-9]/g, "") })} />
              </label>
            </div>
            <textarea className="input" rows={2} value={block.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Coaching notes / setup" />
          </div>
        )}
        <div className="pb-actions">
          <button className="link-btn" onClick={() => setEdit((v) => !v)}>{edit ? "Done" : "Edit"}</button>
          <button className="link-btn danger" onClick={() => onDelete(block.id)}>Remove</button>
        </div>
      </div>
    </div>
  );
}

// ---- Practice card --------------------------------------------------------
function PracticeCard({ practice, expanded, onToggle, onChange, onDelete }) {
  const set = (patch) => onChange({ ...practice, ...patch });
  const total = practice.blocks.reduce((s, b) => s + (Number(b.minutes) || 0), 0);
  const startM = parseTime(practice.startTime);
  const updateBlock = (nb) => set({ blocks: practice.blocks.map((b) => (b.id === nb.id ? nb : b)) });
  const moveBlock = (i, dir) => { const arr = [...practice.blocks]; const j = i + dir; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; set({ blocks: arr }); };
  const delBlock = (id) => set({ blocks: practice.blocks.filter((b) => b.id !== id) });
  const addBlock = () => set({ blocks: [...practice.blocks, { id: genId("bk"), minutes: 10, drill: "New drill", focus: "Hitting", location: (practice.locations && practice.locations[0]) || "Field", group: "Team", notes: "" }] });

  const rows = [];
  let acc = startM;
  practice.blocks.forEach((b, i) => {
    rows.push(
      <PracticeBlock key={b.id} block={b} startMin={acc} index={i} count={practice.blocks.length} onChange={updateBlock} onMove={moveBlock} onDelete={delBlock} />
    );
    acc += Number(b.minutes) || 0;
  });

  const d = practice.date ? new Date(practice.date + "T00:00") : null;
  return (
    <div className={"card" + (expanded ? " card-open" : "")}>
      <button className="card-head game-head" onClick={onToggle}>
        <span className="game-cal">
          <span className="game-mon">{d ? d.toLocaleDateString(undefined, { month: "short" }) : "—"}</span>
          <span className="game-day">{d ? d.getDate() : ""}</span>
        </span>
        <span className="card-id">
          <span className="card-name">{practice.title || "Practice"}</span>
          <span className="card-sub">
            {total} min · {fmtTime(startM)}–{fmtTime(startM + total)} · {practice.blocks.length} blocks
          </span>
        </span>
        <span className={"chev" + (expanded ? " chev-up" : "")}>›</span>
      </button>
      {expanded && (
        <div className="card-body">
          <div className="field-block edit-row">
            <label className="mini-lbl">Title
              <input className="input" value={practice.title} onChange={(e) => set({ title: e.target.value })} placeholder="Practice" />
            </label>
          </div>
          <div className="field-block edit-row">
            <label className="mini-lbl">Date
              <input type="date" className="input" value={practice.date} onChange={(e) => set({ date: e.target.value })} />
            </label>
            <label className="mini-lbl num-lbl">Start
              <input type="time" className="input" value={practice.startTime} onChange={(e) => set({ startTime: e.target.value })} />
            </label>
          </div>
          {((practice.focusAreas && practice.focusAreas.length) || (practice.locations && practice.locations.length)) ? (
            <div className="field-block">
              <div className="block-label">Focus & location</div>
              <div className="chip-wrap">
                {(practice.focusAreas || []).map((f) => <span key={f} className={"fchip " + focusClass(f)}>{f}</span>)}
                {(practice.locations || []).map((l) => <span key={l} className="lchip">{locLabel(l)}</span>)}
              </div>
            </div>
          ) : null}
          <div className="field-block">
            <div className="block-label">Schedule</div>
            <div className="ptimeline">{rows}</div>
            <button className="ghost-btn full" onClick={addBlock}>+ Add block</button>
          </div>
          <button className="ghost-btn danger full" onClick={onDelete}>Delete practice</button>
        </div>
      )}
    </div>
  );
}

// ---- Practices tab (list + builder) --------------------------------------
function Practices({ players, practices, setPractices }) {
  const [openId, setOpenId] = useState(null);
  const [building, setBuilding] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("17:00");
  const [totalMin, setTotalMin] = useState(90);
  const [locSel, setLocSel] = useState(["Field"]);
  const [focusSel, setFocusSel] = useState([]);
  const [autoWeak, setAutoWeak] = useState(true);
  const [warmup, setWarmup] = useState(true);
  const [scrimmage, setScrimmage] = useState(true);

  const weaknesses = teamWeaknesses(players);
  const toggle = (arr, setter, v) => setter(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const resolveFocus = () => {
    let f = [...focusSel];
    if (autoWeak) f = [...new Set([...weaknesses, ...f])];
    if (!f.length) f = ["Hitting", "Fielding", "Throwing"];
    return f;
  };

  const create = (blank) => {
    const locs = locSel.length ? locSel : ["Field"];
    const resolved = resolveFocus();
    const blocks = blank
      ? []
      : generateBlocks({ totalMin: Number(totalMin) || 90, locations: locs, focusAreas: resolved, warmup, scrimmage });
    const id = genId("pr");
    setPractices([
      ...practices,
      { id, title: title.trim(), date, startTime, totalMin: Number(totalMin) || 90, locations: locs, focusAreas: blank ? [] : resolved, blocks },
    ]);
    setBuilding(false);
    setTitle("");
    setDate("");
    setOpenId(id);
  };

  const update = (p) => setPractices(practices.map((x) => (x.id === p.id ? p : x)));
  const del = (id) => { setPractices(practices.filter((p) => p.id !== id)); setOpenId(null); };
  const sorted = [...practices].sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1));

  return (
    <div className="tab-pad">
      <div className="section-head">
        <h3>Practices</h3>
        <button className="solid-btn" onClick={() => setBuilding((b) => !b)}>+ New practice</button>
      </div>

      {building && (
        <div className="builder">
          <div className="b-row">
            <label className="mini-lbl">Title
              <input className="input" placeholder="e.g. Tuesday practice" value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
          </div>
          <div className="b-row two">
            <label className="mini-lbl">Date
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="mini-lbl">Start time
              <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </label>
          </div>
          <div className="b-row">
            <div className="block-label">Length</div>
            <div className="chip-wrap">
              {[60, 75, 90, 105, 120].map((m) => (
                <button key={m} className={"opt-chip" + (Number(totalMin) === m ? " opt-on" : "")} onClick={() => setTotalMin(m)}>{m}m</button>
              ))}
            </div>
          </div>
          <div className="b-row">
            <div className="block-label">Location available</div>
            <div className="chip-wrap">
              {PRACTICE_LOCATIONS.map(([c, l]) => (
                <button key={c} className={"opt-chip" + (locSel.includes(c) ? " opt-on" : "")} onClick={() => toggle(locSel, setLocSel, c)}>{l}</button>
              ))}
            </div>
          </div>
          <div className="b-row">
            <div className="block-label">Focus areas</div>
            <div className="chip-wrap">
              {FOCUS_AREAS.map((f) => (
                <button key={f} className={"opt-chip" + (focusSel.includes(f) ? " opt-on" : "")} onClick={() => toggle(focusSel, setFocusSel, f)}>{f}</button>
              ))}
            </div>
          </div>
          <div className="b-row">
            <button className={"toggle-line" + (autoWeak ? " on" : "")} onClick={() => setAutoWeak((v) => !v)}>
              <span className="tog-box">{autoWeak ? "✓" : ""}</span>
              <span>Target team weaknesses{weaknesses.length ? ` — ${weaknesses.join(", ")}` : " (rate players to detect)"}</span>
            </button>
            <button className={"toggle-line" + (warmup ? " on" : "")} onClick={() => setWarmup((v) => !v)}>
              <span className="tog-box">{warmup ? "✓" : ""}</span><span>Include warm-up</span>
            </button>
            <button className={"toggle-line" + (scrimmage ? " on" : "")} onClick={() => setScrimmage((v) => !v)}>
              <span className="tog-box">{scrimmage ? "✓" : ""}</span><span>End with scrimmage (needs field)</span>
            </button>
          </div>
          <div className="b-actions">
            <button className="solid-btn" onClick={() => create(false)}>Generate schedule</button>
            <button className="ghost-btn" onClick={() => create(true)}>Blank practice</button>
          </div>
        </div>
      )}

      {sorted.length === 0 && !building && (
        <p className="hint">
          No practices yet. Build one — set your location and focus and let it
          target the team's weak spots, or start blank and add blocks yourself.
        </p>
      )}

      {sorted.map((p) => (
        <PracticeCard
          key={p.id}
          practice={p}
          expanded={openId === p.id}
          onToggle={() => setOpenId(openId === p.id ? null : p.id)}
          onChange={update}
          onDelete={() => del(p.id)}
        />
      ))}
    </div>
  );
}

// ---- Root -----------------------------------------------------------------
export default function TeamManager() {
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [lineups, setLineups] = useState([
    {
      id: "l1",
      name: "Starters",
      battingOrder: INITIAL_PLAYERS.map((p) => p.id),
      assignments: {},
    },
  ]);
  const [activeLineupId, setActiveLineupId] = useState("l1");
  const [games, setGames] = useState([]);
  const [practices, setPractices] = useState([]);
  const [tab, setTab] = useState("roster");
  const [openId, setOpenId] = useState(null);
  const [sortKey, setSortKey] = useState("Overall");
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState("idle");
  const skipSave = useRef(true);

  useEffect(() => {
    (async () => {
      let data = null;
      try {
        const r = await window.storage.get(STORE_KEY);
        if (r && r.value) data = JSON.parse(r.value);
      } catch (e) {}
      if (!data) {
        try {
          const r = await window.storage.get(OLD_KEY);
          if (r && r.value) {
            const old = JSON.parse(r.value);
            data = {
              players: old.players,
              lineups: [
                {
                  id: "l1",
                  name: "Starters",
                  battingOrder: old.battingOrder || [],
                  assignments: old.assignments || {},
                },
              ],
              activeLineupId: "l1",
              games: [],
              practices: [],
            };
          }
        } catch (e) {}
      }
      if (data) {
        if (data.players)
          setPlayers(data.players.map((p, i) => normalizePlayer(p, i)));
        if (data.lineups && data.lineups.length) {
          setLineups(data.lineups);
          setActiveLineupId(data.activeLineupId || data.lineups[0].id);
        }
        if (data.games) setGames(data.games);
        if (data.practices) setPractices(data.practices);
      }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    setSaveState("saving");
    const t = setTimeout(async () => {
      try {
        await window.storage.set(
          STORE_KEY,
          JSON.stringify({ players, lineups, activeLineupId, games, practices })
        );
        setSaveState("saved");
        setTimeout(() => setSaveState("idle"), 1200);
      } catch (e) {
        setSaveState("error");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [players, lineups, activeLineupId, games, practices, loaded]);

  const updatePlayer = (next) =>
    setPlayers((ps) => ps.map((p) => (p.id === next.id ? next : p)));

  return (
    <div className="app">
      <style>{CSS}</style>

      <header className="topbar">
        <div className="crest" aria-hidden>
          <svg viewBox="0 0 40 40" width="34" height="34">
            <path
              d="M20 3 L34 20 L20 37 L6 20 Z"
              fill="none"
              stroke={C.gold}
              strokeWidth="2.5"
            />
            <path d="M20 12 L28 20 L20 28 L12 20 Z" fill={C.gold} />
          </svg>
        </div>
        <div className="title-wrap">
          <div className="eyebrow">Coach's Clipboard</div>
          <h1>Hawaii Kai Diamondbacks</h1>
        </div>
        <div className={"save-pill save-" + saveState}>
          {saveState === "saving"
            ? "Saving…"
            : saveState === "saved"
            ? "Saved"
            : saveState === "error"
            ? "Save failed"
            : `${players.length} players`}
        </div>
      </header>

      <nav className="tabs">
        {[
          ["roster", "Roster"],
          ["rankings", "Rankings"],
          ["lineup", "Lineups"],
          ["games", "Games"],
          ["practice", "Practice"],
        ].map(([k, label]) => (
          <button
            key={k}
            className={"tab" + (tab === k ? " tab-on" : "")}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </nav>

      <main>
        {tab === "roster" && (
          <div className="tab-pad">
            <p className="hint">
              Tap a player to set their throwing hand, positions, ratings, and
              notes. Suggested positions update as you go. Everything saves
              automatically.
            </p>
            {players.map((p) => (
              <PlayerCard
                key={p.id}
                player={p}
                expanded={openId === p.id}
                onToggle={() => setOpenId(openId === p.id ? null : p.id)}
                onChange={updatePlayer}
              />
            ))}
          </div>
        )}

        {tab === "rankings" && (
          <Rankings players={players} sortKey={sortKey} setSortKey={setSortKey} />
        )}

        {tab === "lineup" && (
          <Lineups
            players={players}
            lineups={lineups}
            setLineups={setLineups}
            activeId={activeLineupId}
            setActiveId={setActiveLineupId}
          />
        )}

        {tab === "games" && (
          <Games players={players} games={games} setGames={setGames} />
        )}

        {tab === "practice" && (
          <Practices
            players={players}
            practices={practices}
            setPractices={setPractices}
          />
        )}
      </main>
    </div>
  );
}

// ---- Styles ---------------------------------------------------------------
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');

* { box-sizing: border-box; }
.app {
  max-width: 640px; margin: 0 auto; min-height: 100%;
  background: ${C.paper};
  font-family: 'Inter', -apple-system, system-ui, sans-serif;
  color: ${C.ink}; -webkit-font-smoothing: antialiased;
}

.topbar {
  display: flex; align-items: center; gap: 12px;
  padding: 16px 16px 14px; background: ${C.ink}; color: #fff;
  position: sticky; top: 0; z-index: 20;
}
.crest { flex: none; }
.title-wrap { flex: 1; min-width: 0; }
.eyebrow {
  font-size: 10px; letter-spacing: 2px; text-transform: uppercase;
  color: ${C.gold}; font-weight: 600;
}
.topbar h1 {
  font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 22px;
  line-height: 1.1; margin: 2px 0 0; letter-spacing: .3px;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.save-pill {
  flex: none; font-size: 11px; font-weight: 600; padding: 5px 9px;
  border-radius: 999px; background: rgba(255,255,255,.12); color: #E7ECF5;
  min-width: 68px; text-align: center;
}
.save-saved { background: ${C.field}; color: #fff; }
.save-error { background: ${C.clay}; color: #fff; }

.tabs {
  display: flex; gap: 4px; padding: 8px 12px; background: ${C.ink};
  position: sticky; top: 62px; z-index: 19;
}
.tab {
  flex: 1; border: none; cursor: pointer; font-family: 'Oswald', sans-serif;
  font-size: 13px; font-weight: 500; letter-spacing: .5px; text-transform: uppercase;
  padding: 9px 0; border-radius: 8px; background: transparent; color: #9DAAC2;
}
.tab-on { background: ${C.paper}; color: ${C.ink}; }

.tab-pad { padding: 14px 12px 44px; }
.hint { font-size: 12.5px; color: ${C.inkSoft}; line-height: 1.5; margin: 0 4px 14px; }

/* Cards */
.card {
  background: ${C.card}; border: 1px solid ${C.line}; border-radius: 12px;
  margin-bottom: 10px; overflow: hidden;
}
.card-open { border-color: ${C.ink}; box-shadow: 0 6px 20px rgba(21,36,63,.09); }
.card-head {
  width: 100%; border: none; background: none; cursor: pointer;
  display: flex; align-items: center; gap: 12px; padding: 12px 14px; text-align: left;
}
.jersey {
  flex: none; width: 46px; height: 46px; border-radius: 10px; background: ${C.ink};
  display: flex; align-items: center; justify-content: center; position: relative;
}
.jersey::after {
  content: ''; position: absolute; inset: 4px; border-radius: 7px;
  border: 1.5px solid rgba(255,255,255,.18);
}
.jersey-num { font-family: 'Oswald', sans-serif; font-weight: 700; font-size: 20px; color: #fff; }
.card-id { flex: 1; min-width: 0; }
.card-name {
  display: flex; align-items: center; gap: 7px;
  font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 17px; letter-spacing: .2px;
}
.hand-tag {
  font-family: 'Inter'; font-size: 9px; font-weight: 700; letter-spacing: .5px;
  background: #EDEFEA; color: ${C.inkSoft}; padding: 2px 5px; border-radius: 4px;
}
.bats-tag { background: #E7EEF6; }
.card-sub { display: block; font-size: 11.5px; color: ${C.inkSoft}; font-weight: 500; margin-top: 1px; }
.card-ov { flex: none; display: flex; align-items: center; gap: 8px; }
.ov-num { font-family: 'Oswald', sans-serif; font-weight: 700; font-size: 18px; color: ${C.field}; }
.ov-lbl { font-size: 9px; color: #A6AEA0; font-weight: 700; letter-spacing: 1px; }
.chev { font-size: 22px; color: ${C.inkSoft}; transform: rotate(90deg); transition: transform .18s; line-height: 1; }
.chev-up { transform: rotate(-90deg); }

.card-body { padding: 4px 14px 16px; border-top: 1px solid ${C.line}; }
.field-block { margin-top: 14px; }
.block-label {
  display: block; font-size: 11px; font-weight: 700; letter-spacing: .8px;
  text-transform: uppercase; color: ${C.inkSoft}; margin-bottom: 7px;
}

.hand-row { display: flex; gap: 8px; }
.hand-btn {
  flex: 1; border: 1.5px solid ${C.line}; background: #fff; cursor: pointer;
  font-weight: 600; font-size: 13px; padding: 9px 0; border-radius: 8px; color: ${C.inkSoft};
}
.hand-on { background: ${C.ink}; border-color: ${C.ink}; color: #fff; }

.pos-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.pos-chip {
  border: 1.5px solid ${C.line}; background: #fff; cursor: pointer;
  font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 13px;
  padding: 9px 0; border-radius: 8px; color: ${C.inkSoft};
}
.pos-on { background: ${C.field}; border-color: ${C.field}; color: #fff; }

.sugg-row { display: flex; flex-direction: column; gap: 6px; }
.sugg-chip {
  display: flex; align-items: center; gap: 9px; cursor: pointer;
  border: 1.5px solid #E4D8B8; background: #FBF6E9; border-radius: 9px;
  padding: 8px 11px; text-align: left; width: 100%;
}
.sugg-on { border-color: ${C.field}; background: #E9F3EA; }
.sugg-rank {
  flex: none; font-family: 'Oswald'; font-weight: 700; font-size: 12px;
  color: ${C.clay}; width: 12px;
}
.sugg-code { flex: none; font-family: 'Oswald'; font-weight: 700; font-size: 15px; color: ${C.ink}; width: 28px; }
.sugg-why { flex: 1; font-size: 11.5px; color: ${C.inkSoft}; }
.sugg-add { flex: none; font-weight: 700; color: ${C.field}; font-size: 15px; }
.sugg-note { font-size: 11px; color: ${C.inkSoft}; line-height: 1.45; margin: 8px 2px 0; }
.sugg-note.muted { color: #98A091; }

.rating-rows { display: flex; flex-direction: column; gap: 4px; }
.rating-row { display: flex; align-items: center; justify-content: space-between; padding: 2px 0; }
.rating-lbl { font-size: 13px; font-weight: 500; }
.stars { display: flex; gap: 1px; }
.star-btn { border: none; background: none; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; }

.input {
  width: 100%; border: 1.5px solid ${C.line}; border-radius: 9px; padding: 9px 11px;
  font-size: 14px; font-family: inherit; color: ${C.ink}; background: #fff; resize: vertical;
}
.input:focus { outline: none; border-color: ${C.ink}; }
.edit-row { display: flex; gap: 10px; }
.mini-lbl {
  flex: 1; font-size: 11px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase;
  color: ${C.inkSoft}; display: flex; flex-direction: column; gap: 5px;
}
.mini-lbl .input { text-transform: none; font-weight: 400; letter-spacing: 0; }
.num-lbl { flex: 0 0 78px; }

/* Rankings */
.sort-bar { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 2px 12px; }
.sort-chip {
  border: 1.5px solid ${C.line}; background: #fff; cursor: pointer; font-size: 12px;
  font-weight: 600; padding: 7px 12px; border-radius: 999px; color: ${C.inkSoft};
}
.sort-on { background: ${C.ink}; border-color: ${C.ink}; color: #fff; }
.rank-list { list-style: none; margin: 0; padding: 0; }
.rank-row {
  display: flex; align-items: center; gap: 12px; background: #fff;
  border: 1px solid ${C.line}; border-radius: 10px; padding: 10px 12px; margin-bottom: 7px;
}
.rank-pos { flex: none; width: 24px; font-family: 'Oswald'; font-weight: 700; font-size: 17px; color: ${C.clay}; text-align: center; }
.rank-num {
  flex: none; width: 34px; height: 34px; border-radius: 8px; background: ${C.ink}; color: #fff;
  font-family: 'Oswald'; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center;
}
.rank-name { flex: 1; font-weight: 600; font-size: 14.5px; }
.rank-sub { display: block; font-size: 11px; color: ${C.inkSoft}; font-weight: 500; }
.rank-val { flex: none; font-family: 'Oswald'; font-weight: 700; font-size: 18px; color: ${C.field}; }

/* Lineups */
.lineup-pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 2px 12px; }
.pill {
  border: 1.5px solid ${C.line}; background: #fff; cursor: pointer; font-size: 12.5px;
  font-weight: 600; padding: 7px 12px; border-radius: 999px; color: ${C.inkSoft};
}
.pill-on { background: ${C.ink}; border-color: ${C.ink}; color: #fff; }
.pill-add { border-style: dashed; color: ${C.field}; border-color: ${C.field}; }
.add-form { display: flex; gap: 8px; margin: 0 2px 12px; }
.add-form.col { flex-direction: column; }
.lineup-tools { display: flex; gap: 8px; margin: 0 2px 16px; align-items: center; }
.name-input { flex: 1; font-family: 'Oswald'; font-weight: 600; }
.solid-btn {
  border: none; background: ${C.field}; color: #fff; font-size: 13px; font-weight: 700;
  padding: 9px 14px; border-radius: 9px; cursor: pointer; white-space: nowrap;
}
.ghost-btn {
  border: 1.5px solid ${C.ink}; background: #fff; color: ${C.ink}; font-size: 12px;
  font-weight: 700; padding: 7px 12px; border-radius: 8px; cursor: pointer; white-space: nowrap;
}
.ghost-btn:active { background: ${C.ink}; color: #fff; }
.ghost-btn.danger { border-color: ${C.clay}; color: ${C.clay}; }
.ghost-btn.danger:active { background: ${C.clay}; color: #fff; }
.ghost-btn:disabled { opacity: .4; }
.ghost-btn.full { width: 100%; margin-top: 16px; }

.section-head { display: flex; align-items: center; justify-content: space-between; margin: 2px 2px 10px; }
.section-head.mt { margin-top: 24px; }
.section-head h3 { font-family: 'Oswald'; font-weight: 600; font-size: 17px; margin: 0; letter-spacing: .3px; }
.diamond { width: 100%; max-width: 300px; display: block; margin: 0 auto 16px; }
.assign-list { display: flex; flex-direction: column; gap: 6px; }
.assign-row {
  display: flex; align-items: center; gap: 10px; background: #fff;
  border: 1px solid ${C.line}; border-radius: 10px; padding: 8px 12px;
}
.assign-code { flex: none; width: 34px; font-family: 'Oswald'; font-weight: 700; font-size: 14px; color: ${C.ink}; }
.assign-name { flex: 1; font-size: 13px; color: ${C.inkSoft}; }
.assign-sel {
  flex: none; max-width: 52%; border: 1.5px solid ${C.line}; border-radius: 8px;
  padding: 7px 8px; font-size: 13px; font-family: inherit; background: #fff; color: ${C.ink};
}
.bat-list { list-style: none; margin: 0; padding: 0; }
.bat-row {
  display: flex; align-items: center; gap: 11px; background: #fff;
  border: 1px solid ${C.line}; border-radius: 10px; padding: 8px 12px; margin-bottom: 7px;
}
.bat-idx { flex: none; width: 22px; font-family: 'Oswald'; font-weight: 700; font-size: 16px; color: ${C.clay}; text-align: center; }
.bat-num {
  flex: none; width: 32px; height: 32px; border-radius: 7px; background: ${C.ink}; color: #fff;
  font-family: 'Oswald'; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center;
}
.bat-name { flex: 1; font-weight: 600; font-size: 14px; display: flex; align-items: center; gap: 8px; }
.bat-tag {
  font-family: 'Oswald'; font-size: 10px; font-weight: 700; background: #E4EFE3; color: ${C.field};
  padding: 2px 6px; border-radius: 5px; letter-spacing: .5px;
}
.bat-move { flex: none; display: flex; flex-direction: column; gap: 2px; }
.bat-move button {
  border: 1px solid ${C.line}; background: #fff; cursor: pointer; width: 26px; height: 18px;
  font-size: 9px; color: ${C.inkSoft}; border-radius: 5px; display: flex; align-items: center; justify-content: center;
}
.bat-move button:disabled { opacity: .3; cursor: default; }

/* Games */
.game-head { gap: 12px; }
.game-cal {
  flex: none; width: 46px; height: 46px; border-radius: 10px; background: #fff;
  border: 1.5px solid ${C.ink}; display: flex; flex-direction: column;
  align-items: center; justify-content: center; overflow: hidden;
}
.game-mon {
  font-family: 'Oswald'; font-size: 9px; font-weight: 700; text-transform: uppercase;
  background: ${C.ink}; color: #fff; width: 100%; text-align: center; letter-spacing: 1px; padding: 1px 0;
}
.game-day { font-family: 'Oswald'; font-weight: 700; font-size: 18px; color: ${C.ink}; line-height: 1.3; }
.att-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.att-chip {
  display: flex; flex-direction: column; align-items: flex-start; gap: 1px;
  border: 1.5px solid ${C.line}; background: #fff; border-radius: 9px; padding: 7px 9px;
  cursor: pointer; position: relative; text-align: left;
}
.att-num { font-family: 'Oswald'; font-weight: 700; font-size: 12px; color: ${C.inkSoft}; }
.att-nm { font-size: 12px; font-weight: 600; color: ${C.ink}; }
.att-st { position: absolute; top: 6px; right: 8px; font-size: 11px; font-weight: 700; }
.att-present { background: #E7F3EA; border-color: ${C.field}; }
.att-present .att-st { color: ${C.field}; }
.att-absent { background: #FBEBE7; border-color: ${C.clay}; }
.att-absent .att-st { color: ${C.clay}; }
.att-maybe { background: #FBF4E3; border-color: ${C.gold}; }
.att-maybe .att-st { color: #B8891F; }

.pitch-list { display: flex; flex-direction: column; gap: 6px; }
.pitch-row {
  display: flex; align-items: center; gap: 10px; border: 1px solid ${C.line};
  border-radius: 9px; padding: 7px 11px; background: #fff;
}
.pitch-row.idle { opacity: .78; }
.pitch-row.logged { border-color: ${C.field}; background: #F1F8F2; }
.pitch-row.near { border-color: ${C.gold}; background: #FBF4E3; }
.pitch-row.over { border-color: ${C.red}; background: #FBE9E7; }
.pitch-nm { flex: 1; font-size: 13px; font-weight: 600; }
.pitch-in {
  flex: none; width: 56px; border: 1.5px solid ${C.line}; border-radius: 7px;
  padding: 6px 8px; font-size: 14px; font-family: 'Oswald'; font-weight: 700;
  text-align: center; color: ${C.ink};
}
.pitch-in:focus { outline: none; border-color: ${C.ink}; }
.pitch-meta { flex: none; display: flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 600; color: ${C.inkSoft}; }
.pitch-cap { color: #98A091; }
.pitch-rest { color: ${C.field}; }
.pitch-flag {
  font-size: 9px; font-weight: 700; letter-spacing: .5px; background: ${C.red}; color: #fff;
  padding: 2px 5px; border-radius: 4px;
}
.pitch-flag.near-flag { background: ${C.gold}; color: #5A4410; }

/* Practice builder */
.builder { background: #fff; border: 1px solid ${C.line}; border-radius: 12px; padding: 12px 14px 14px; margin: 0 2px 14px; }
.b-row { margin-top: 13px; }
.b-row:first-child { margin-top: 0; }
.b-row.two { display: flex; gap: 10px; }
.b-row.two .mini-lbl { flex: 1; }
.chip-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
.opt-chip { border: 1.5px solid ${C.line}; background: #fff; cursor: pointer; font-size: 12.5px; font-weight: 600; padding: 7px 12px; border-radius: 999px; color: ${C.inkSoft}; }
.opt-on { background: ${C.field}; border-color: ${C.field}; color: #fff; }
.toggle-line { display: flex; align-items: center; gap: 9px; width: 100%; text-align: left; background: none; border: none; cursor: pointer; padding: 7px 0; font-size: 13px; color: ${C.ink}; }
.tog-box { flex: none; width: 20px; height: 20px; border: 1.5px solid ${C.line}; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; color: #fff; }
.toggle-line.on .tog-box { background: ${C.field}; border-color: ${C.field}; }
.b-actions { display: flex; gap: 10px; margin-top: 16px; }

/* Practice timeline */
.ptimeline { display: flex; flex-direction: column; gap: 8px; }
.pblock { display: flex; gap: 10px; border: 1px solid ${C.line}; border-radius: 10px; padding: 9px 10px; background: #fff; }
.pb-rail { flex: none; width: 60px; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pb-start { font-family: 'Oswald'; font-weight: 700; font-size: 12px; color: ${C.ink}; }
.pb-bar { flex: 1; width: 2px; background: ${C.line}; border-radius: 2px; min-height: 12px; }
.pb-len { font-size: 10px; font-weight: 700; color: #98A091; }
.pb-body { flex: 1; min-width: 0; }
.pb-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.pb-drill { font-family: 'Oswald'; font-weight: 600; font-size: 15px; letter-spacing: .2px; }
.pb-move { flex: none; display: flex; flex-direction: column; gap: 2px; }
.pb-move button { border: 1px solid ${C.line}; background: #fff; cursor: pointer; width: 24px; height: 16px; font-size: 8px; color: ${C.inkSoft}; border-radius: 4px; }
.pb-move button:disabled { opacity: .3; }
.pb-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 6px; }
.fchip { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; letter-spacing: .3px; }
.lchip { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #EDEFEA; color: ${C.inkSoft}; }
.gchip { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: #EAF0F6; color: #3C567A; }
.pb-mins { display: flex; align-items: center; gap: 4px; margin-left: auto; font-size: 11px; font-weight: 700; color: ${C.inkSoft}; }
.pb-mins button { border: 1px solid ${C.line}; background: #fff; width: 20px; height: 20px; border-radius: 5px; cursor: pointer; font-weight: 700; color: ${C.inkSoft}; line-height: 1; }
.pb-notes { font-size: 12px; color: ${C.inkSoft}; line-height: 1.45; margin-top: 6px; }
.pb-edit { margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
.pb-edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pb-actions { display: flex; gap: 14px; margin-top: 8px; }
.link-btn { border: none; background: none; cursor: pointer; font-size: 12px; font-weight: 700; color: ${C.field}; padding: 0; }
.link-btn.danger { color: ${C.clay}; }

.f-hit { background: #F6E7DE; color: #9C4A26; }
.f-field { background: #E3F1E7; color: ${C.field}; }
.f-throw { background: #E7EEF7; color: #31517C; }
.f-base { background: #FBF1DA; color: #8A6410; }
.f-pitch { background: #EFE7F5; color: #6A4B8C; }
.f-sit { background: #DFF0F0; color: #1F6E6E; }
.f-warm { background: #EDEFEA; color: ${C.inkSoft}; }`;
