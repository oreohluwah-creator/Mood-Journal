import { useState, useEffect } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const MOODS = [
  { score:5, emoji:"😄", label:"Great",   color:"#4ade80", bg:"rgba(74,222,128,0.12)" },
  { score:4, emoji:"🙂", label:"Good",    color:"#a3e635", bg:"rgba(163,230,53,0.12)" },
  { score:3, emoji:"😐", label:"Okay",    color:"#facc15", bg:"rgba(250,204,21,0.12)" },
  { score:2, emoji:"😕", label:"Low",     color:"#fb923c", bg:"rgba(251,146,60,0.12)" },
  { score:1, emoji:"😞", label:"Rough",   color:"#f87171", bg:"rgba(248,113,113,0.12)" },
];

const FACTOR_GROUPS = [
  { group:"Academic", icon:"📚", factors:[
    {id:"assignments",label:"Too many assignments",icon:"📝"},
    {id:"exams",label:"Upcoming exams",icon:"📋"},
    {id:"grades",label:"Grades / performance",icon:"📊"},
    {id:"focus",label:"Can't focus",icon:"🧠"},
    {id:"behind",label:"Feeling behind",icon:"⏳"},
    {id:"procrastinate",label:"Procrastinating",icon:"🔁"},
    {id:"group_work",label:"Group project stress",icon:"🫂"},
    {id:"major_doubt",label:"Doubting my major",icon:"🎓"},
  ]},
  { group:"Physical", icon:"🌿", factors:[
    {id:"energy",label:"Low energy",icon:"🔋"},
    {id:"exercise",label:"Not moving enough",icon:"🏃"},
    {id:"eating",label:"Skipping meals / junk",icon:"🍕"},
    {id:"sick",label:"Feeling unwell",icon:"🤒"},
    {id:"hangover",label:"Hangover / recovery",icon:"🥴"},
    {id:"screentime",label:"Too much screen time",icon:"📲"},
  ]},
  { group:"Social", icon:"👥", factors:[
    {id:"lonely",label:"Feeling lonely",icon:"🕊️"},
    {id:"conflict",label:"Conflict with someone",icon:"💬"},
    {id:"fomo",label:"Missing out (FOMO)",icon:"📱"},
    {id:"family",label:"Family stress",icon:"🏠"},
    {id:"belonging",label:"Feeling out of place",icon:"🌀"},
    {id:"homesick",label:"Homesick",icon:"🏡"},
    {id:"roommate",label:"Roommate issues",icon:"🚪"},
    {id:"relationship",label:"Relationship problems",icon:"💔"},
    {id:"social_media",label:"Social media comparison",icon:"📸"},
  ]},
  { group:"Life & Mind", icon:"⚡", factors:[
    {id:"overwhelm",label:"Overwhelmed",icon:"🌊"},
    {id:"anxiety",label:"Anxious / worried",icon:"😰"},
    {id:"burnout",label:"Burnout",icon:"🕯️"},
    {id:"motivation",label:"No motivation",icon:"🪫"},
    {id:"purpose",label:"Questioning my purpose",icon:"🔍"},
    {id:"finance",label:"Money / financial stress",icon:"💸"},
    {id:"future",label:"Worried about the future",icon:"🌫️"},
    {id:"identity",label:"Figuring out who I am",icon:"🪞"},
    {id:"news",label:"Stressed by world events",icon:"🌐"},
  ]},
  { group:"Wins", icon:"🌟", factors:[
    {id:"accomplished",label:"Felt accomplished",icon:"🏆"},
    {id:"connection",label:"Good connection",icon:"🤝"},
    {id:"creative",label:"Creative flow",icon:"🎨"},
    {id:"grateful",label:"Feeling grateful",icon:"💛"},
    {id:"progress",label:"Made real progress",icon:"📈"},
    {id:"rested",label:"Finally rested",icon:"🌙"},
    {id:"excited",label:"Excited about something",icon:"✨"},
  ]},
];

const ALL_FACTORS = FACTOR_GROUPS.flatMap(g => g.factors);

const SAMPLE_DATA = [];

const RESEARCH = "Sleep(Walker2017): bad nights tank focus/mood. Burnout(Maslach2016): workload-recovery mismatch, not weakness. Overwhelm(Amabile2011): small wins drive motivation. Anxiety(Gross2002): box breathing 4-4-4-4 calms nerves in 90s. Loneliness(Holt-Lunstad2015): as harmful as smoking. Exercise(Blumenthal2007): 10min walk raises mood measurably. Gratitude(Emmons2003): 3 specific things daily for 3 weeks works. Finance(Gutter2011): writing worries down reduces cognitive load. SocialMedia(Twenge2018): cap passive scrolling. Procrastination(Sirois2013): emotion avoidance not laziness. SelfCompassion(Neff2011): kindness after failure speeds recovery.";

const avgNum = arr => arr.length ? arr.reduce((a,b) => a+b, 0) / arr.length : null;
const avgStr = arr => arr.length ? (arr.reduce((a,b) => a+b, 0) / arr.length).toFixed(1) : "—";
const scoreColor = s => !s ? "#3a3630" : s>=4.5 ? "#4ade80" : s>=3.5 ? "#a3e635" : s>=2.5 ? "#facc15" : s>=1.5 ? "#fb923c" : "#f87171";

const parseJSON = raw => {
  try { return JSON.parse(raw); } catch {}
  const s = raw.replace(/^```[\w]*\n?/gm,"").replace(/```$/gm,"").trim();
  try { return JSON.parse(s); } catch {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) try { return JSON.parse(m[0]); } catch {}
  throw new Error("Parse failed");
};

const computeTrends = entries => {
  const now = new Date();
  const weeks = [];
  for (let w = 0; w < 4; w++) {
    const wEnd = new Date(now); wEnd.setDate(now.getDate() - w * 7);
    const wStart = new Date(now); wStart.setDate(now.getDate() - w * 7 - 6);
    const we = entries.filter(e => { const d = new Date(e.fullDate); return d >= wStart && d <= wEnd; });
    if (we.length) weeks.unshift({ label: w===0?"This week":w===1?"Last week":w+"w ago", avg: +avgNum(we.map(e=>e.score)).toFixed(2), count: we.length });
  }
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const byDay = DAYS.map((day,i) => {
    const de = entries.filter(e => new Date(e.fullDate).getDay() === i);
    return { day, avg: de.length ? +avgNum(de.map(e=>e.score)).toFixed(2) : null, count: de.length };
  });
  const fc = {};
  entries.forEach(e => (e.factors||[]).forEach(id => { fc[id] = (fc[id]||0)+1; }));
  const topFactors = Object.entries(fc).sort((a,b) => b[1]-a[1]).slice(0,6).map(([id,count]) => {
    const f = ALL_FACTORS.find(f => f.id===id);
    return { id, label: f?.label||id, icon: f?.icon||"•", count };
  });
  const tw = entries.filter(e => { const d=new Date(e.fullDate), s=new Date(now); s.setDate(now.getDate()-6); return d>=s; });
  const lw = entries.filter(e => { const d=new Date(e.fullDate), s=new Date(now), en=new Date(now); s.setDate(now.getDate()-13); en.setDate(now.getDate()-7); return d>=s && d<=en; });
  return { weeks, byDay, topFactors, thisWeek:tw, thisAvg: tw.length ? avgNum(tw.map(e=>e.score)) : null, lastAvg: lw.length ? avgNum(lw.map(e=>e.score)) : null };
};

const callAI = async (prompt, maxTokens=1024) => {
  const res = await fetch("/api/feedback", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt, maxTokens }),
  });
  const txt = await res.text();
  if (!res.ok) { let m = "Error "+res.status; try { m = JSON.parse(txt)?.error?.message||m; } catch {} throw new Error(m); }
  const d = JSON.parse(txt);
  return d.text || "";
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,700&family=Lora:ital,wght@1,500&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
  ::-webkit-scrollbar{display:none;}
  .bnav{display:flex;position:fixed;bottom:0;left:0;right:0;background:#161310;border-top:1px solid #252220;z-index:50;}
  .nb{flex:1;border:none;background:none;color:#5c5649;font-family:inherit;font-size:10px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;padding:12px 0 calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;transition:color 0.15s;}
  .nb.on{color:#c9a96e;} .nb svg{width:20px;height:20px;}
  .mb{flex:1;min-width:0;cursor:pointer;border:2px solid #2a2720;background:#1c1a17;border-radius:16px;padding:14px 4px 12px;display:flex;flex-direction:column;align-items:center;gap:6px;transition:all 0.18s;}
  .mb.sel{transform:translateY(-4px) scale(1.05);} .mb:active{transform:scale(0.96);}
  .chip{cursor:pointer;border:1.5px solid #2a2720;background:#1c1a17;color:#9a9590;font-family:inherit;font-size:13px;padding:11px 12px;border-radius:12px;display:flex;align-items:center;gap:8px;width:100%;min-height:48px;transition:all 0.15s;}
  .chip.sel{border-color:#c9a96e;color:#c9a96e;background:rgba(201,169,110,0.08);}
  .cta{cursor:pointer;border:none;font-family:inherit;font-size:16px;font-weight:700;padding:17px;border-radius:14px;background:linear-gradient(135deg,#c9a96e,#e8c98a);color:#110f0c;width:100%;min-height:54px;}
  .cta:disabled{opacity:0.35;cursor:not-allowed;} .cta:active:not(:disabled){transform:scale(0.98);}
  .bk{cursor:pointer;border:1.5px solid #2a2720;background:none;font-family:inherit;font-size:14px;color:#5c5649;padding:14px 20px;border-radius:12px;min-height:54px;flex-shrink:0;}
  .ta{width:100%;background:#1c1a17;border:1.5px solid #2a2720;border-radius:14px;color:#e8e2d9;font-family:inherit;font-size:15px;padding:14px 15px;resize:none;outline:none;line-height:1.7;transition:border-color 0.2s;}
  .ta:focus{border-color:#5c5649;} .ta::placeholder{color:#3a3630;}
  .sl{font-size:11px;color:#5c5649;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:10px;display:flex;align-items:center;gap:6px;}
  @keyframes fu{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}} .fu{animation:fu 0.28s ease forwards;}
  @keyframes pop{0%{opacity:0;transform:scale(0.75)}60%{transform:scale(1.08)}100%{opacity:1;transform:scale(1)}} .pop{animation:pop 0.44s ease forwards;}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}} .pulse{animation:pulse 1.6s ease-in-out infinite;}
`;

function ProgressBar({ step, total }) {
  return (
    <div style={{ display:"flex", gap:5, marginBottom:24 }}>
      {Array.from({length:total}).map((_,i) => (
        <div key={i} style={{ flex:1, height:3, borderRadius:99, background: i<step ? "#c9a96e" : "#2a2720", transition:"background 0.35s" }} />
      ))}
    </div>
  );
}

function Slider({ factor, value, onChange }) {
  const f = ALL_FACTORS.find(f => f.id===factor);
  const pct = ((value-1)/9)*100;
  const col = value<=3 ? "#4ade80" : value<=6 ? "#facc15" : "#f87171";
  return (
    <div style={{ marginBottom:20 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:7 }}>
        <span style={{ fontSize:14, color:"#d4cfc8" }}>{f?.icon} {f?.label}</span>
        <span style={{ fontSize:18, fontWeight:700, color:col }}>{value}</span>
      </div>
      <div style={{ position:"relative", height:8, background:"#2a2720", borderRadius:99 }}>
        <div style={{ position:"absolute", left:0, top:0, height:"100%", width:pct+"%", background:"linear-gradient(90deg,#4ade80,#facc15,#f87171)", borderRadius:99 }} />
        <input type="range" min={1} max={10} value={value}
          onChange={e => onChange(factor, +e.target.value)}
          style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0, cursor:"pointer", touchAction:"none" }} />
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", marginTop:3 }}>
        <span style={{ fontSize:10, color:"#3a3630" }}>mild</span>
        <span style={{ fontSize:10, color:"#3a3630" }}>overwhelming</span>
      </div>
    </div>
  );
}

function FeedbackCard({ data }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
      <div style={{ background:"linear-gradient(135deg,#1e1a14,#191610)", border:"1px solid #3a3630", borderRadius:14, padding:"16px 18px" }}>
        <div style={{ fontSize:11, color:"#c9a96e", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:8, fontWeight:700 }}>✦ How you are doing</div>
        <p style={{ color:"#e8e2d9", fontSize:15, lineHeight:1.7, margin:0 }}>{data.summary}</p>
      </div>
      <div style={{ background:"#161310", border:"1px solid #252220", borderRadius:14, padding:"16px 18px" }}>
        <div style={{ fontSize:11, color:"#a78bfa", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:8, fontWeight:700 }}>🧠 Good to know</div>
        <p style={{ color:"#c8c3bc", fontSize:14, lineHeight:1.7, fontStyle:"italic", margin:0 }}>{data.insight}</p>
      </div>
      <div>
        <div style={{ fontSize:11, color:"#6ee7b7", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:10, fontWeight:700 }}>💡 Try this</div>
        {(data.actions||[]).map((a,i) => (
          <div key={i} style={{ background:"#161310", border:"1px solid #252220", borderRadius:12, padding:"14px 16px", marginBottom:8 }}>
            <div style={{ fontWeight:700, fontSize:14, color:"#e8e2d9", marginBottom:5 }}>{a.title}</div>
            <div style={{ color:"#9a9590", fontSize:14, lineHeight:1.65 }}>{a.body}</div>
          </div>
        ))}
      </div>
      <div style={{ background:"linear-gradient(135deg,#181825,#161310)", border:"1px solid #252220", borderRadius:12, padding:"16px 18px", textAlign:"center" }}>
        <div style={{ fontSize:11, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>Remember</div>
        <div style={{ color:"#c9a96e", fontSize:15, fontStyle:"italic", lineHeight:1.6 }}>"{data.affirmation}"</div>
      </div>
    </div>
  );
}

function WeekSummary({ entries }) {
  const { thisAvg, lastAvg, topFactors, thisWeek } = computeTrends(entries);
  if (!thisWeek.length) return null;
  const delta = thisAvg!==null && lastAvg!==null ? thisAvg-lastAvg : null;
  const dc = delta===null ? "#5c5649" : delta>0.2 ? "#4ade80" : delta<-0.2 ? "#f87171" : "#facc15";
  const dl = delta===null ? "first week" : delta>0.2 ? "↑ improving" : delta<-0.2 ? "↓ dipping" : "→ stable";
  return (
    <div style={{ background:"linear-gradient(135deg,#1e1a14,#191610)", border:"1px solid #3a3630", borderRadius:14, padding:"16px 18px", marginBottom:20 }}>
      <div style={{ fontSize:11, color:"#c9a96e", textTransform:"uppercase", letterSpacing:"0.1em", fontWeight:700, marginBottom:14 }}>✦ This Week at a Glance</div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom: topFactors.length ? 14 : 0 }}>
        <div style={{ background:"#16130f", borderRadius:10, padding:"12px 14px" }}>
          <div style={{ fontSize:10, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>Avg mood</div>
          <div style={{ fontSize:22, fontWeight:700, color:"#c9a96e" }}>{thisAvg ? thisAvg.toFixed(1) : "—"}<span style={{ fontSize:11, color:"#5c5649" }}>/5</span></div>
        </div>
        <div style={{ background:"#16130f", borderRadius:10, padding:"12px 14px" }}>
          <div style={{ fontSize:10, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>vs last week</div>
          <div style={{ fontSize:16, fontWeight:700, color:dc }}>{dl}</div>
        </div>
      </div>
      {topFactors.length > 0 && (
        <div>
          <div style={{ fontSize:10, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:8 }}>Recurring this period</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {topFactors.slice(0,4).map(f => (
              <span key={f.id} style={{ background:"#252220", color:"#9a9590", fontSize:12, padding:"4px 10px", borderRadius:8, display:"flex", alignItems:"center", gap:5 }}>
                {f.icon} {f.label} <span style={{ color:"#5c5649" }}>x{f.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function HistoryView({ entries }) {
  const [openId, setOpenId] = useState(null);

  const buildSummary = e => {
    const mm = { 5:"had a great day", 4:"had a good day", 3:"had an okay day", 2:"was feeling low", 1:"was really struggling" };
    const parts = ["You " + (mm[e.score]||"logged a check-in") + "."];
    const fl = (e.factors||[]).map(id => ALL_FACTORS.find(f => f.id===id)?.label).filter(Boolean);
    if (fl.length) {
      const listed = fl.length===1 ? fl[0] : fl.slice(0,-1).join(", ") + " and " + fl[fl.length-1];
      parts.push("On your mind: " + listed + ".");
    }
    const note = e.freeWrite || e.reflection;
    if (note) parts.push("You wrote: \"" + (note.length>80 ? note.slice(0,80)+"…" : note) + "\"");
    if (e.feedback?.affirmation) parts.push("Reminder: " + e.feedback.affirmation);
    return parts.join(" ");
  };

  return (
    <div className="fu">
      <div className="sl" style={{ marginBottom:14 }}>Past entries</div>
      {[...entries].reverse().map(e => {
        const isOpen = openId === e.id;
        return (
          <div key={e.id} style={{ borderRadius:14, border:"1px solid "+(isOpen ? e.color+"44" : "#252220"), background: isOpen ? "#1e1b16" : "#1c1a17", overflow:"hidden", marginBottom:8, transition:"all 0.25s" }}>
            <button onClick={() => setOpenId(p => p===e.id ? null : e.id)}
              style={{ width:"100%", background:"none", border:"none", cursor:"pointer", padding:"14px", display:"flex", alignItems:"center", gap:13, textAlign:"left" }}>
              <span style={{ fontSize:28, flexShrink:0 }}>{e.emoji}</span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:3, flexWrap:"wrap" }}>
                  <span style={{ fontWeight:700, color:e.color, fontSize:14 }}>{e.label}</span>
                  {e.factors?.length > 0 && (
                    <span style={{ background:"#252220", color:"#9a9590", fontSize:11, padding:"2px 7px", borderRadius:5 }}>
                      {e.factors.length} factor{e.factors.length>1?"s":""}
                    </span>
                  )}
                  {(e.freeWrite||e.reflection) && (
                    <span style={{ background:"#252220", color:"#9b8dff", fontSize:11, padding:"2px 7px", borderRadius:5 }}>✍️</span>
                  )}
                </div>
                <div style={{ color:"#5c5649", fontSize:12 }}>{e.date}</div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5c5649" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                style={{ flexShrink:0, transform: isOpen?"rotate(180deg)":"rotate(0deg)", transition:"transform 0.25s" }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {isOpen && (
              <div style={{ padding:"0 14px 18px", animation:"fu 0.22s ease forwards" }}>
                <div style={{ height:1, background:"#252220", marginBottom:16 }} />
                <div style={{ background:"#16130f", borderRadius:12, padding:"14px 16px", marginBottom:12 }}>
                  <div style={{ fontSize:11, color:"#c9a96e", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:700, marginBottom:8 }}>✦ Day Summary</div>
                  <p style={{ color:"#d4cfc8", fontSize:14, lineHeight:1.7, margin:0 }}>{buildSummary(e)}</p>
                </div>
                {e.factors?.length > 0 && (
                  <div style={{ marginBottom: e.feedback ? 12 : 0 }}>
                    <div style={{ fontSize:11, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:700, marginBottom:8 }}>Factors logged</div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                      {e.factors.map(id => {
                        const f = ALL_FACTORS.find(f => f.id===id);
                        if (!f) return null;
                        const intensity = e.intensities?.[id];
                        return (
                          <span key={id} style={{ background:"#252220", color:"#9a9590", fontSize:12, padding:"5px 10px", borderRadius:8, display:"flex", alignItems:"center", gap:5 }}>
                            {f.icon} {f.label}{intensity && <span style={{ color:"#5c5649" }}> · {intensity}/10</span>}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                {e.feedback && (
                  <div style={{ marginTop:12, background:"linear-gradient(135deg,#1a1a2e,#16130f)", border:"1px solid #252220", borderRadius:12, padding:"14px 16px" }}>
                    <div style={{ fontSize:11, color:"#a78bfa", textTransform:"uppercase", letterSpacing:"0.08em", fontWeight:700, marginBottom:8 }}>🧠 Insight from that day</div>
                    <p style={{ color:"#c8c3bc", fontSize:13, lineHeight:1.65, fontStyle:"italic", margin:0 }}>{e.feedback.insight}</p>
                    {e.feedback.affirmation && (
                      <p style={{ color:"#c9a96e", fontSize:13, lineHeight:1.6, marginTop:10, marginBottom:0 }}>"{e.feedback.affirmation}"</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TrendsView({ entries }) {
  const [insight, setInsight] = useState(null);
  const [loadingIns, setLoadingIns] = useState(false);
  const [insightErr, setInsightErr] = useState("");
  const { weeks, byDay, topFactors } = computeTrends(entries);

  const fetchInsight = async () => {
    setLoadingIns(true); setInsightErr(""); setInsight(null);
    try {
      const recent = entries.slice(-14);
      const scores = recent.map(e => e.date.split(" ")[1] + ":" + e.score).join(", ");
      const fc = {};
      recent.forEach(e => (e.factors||[]).forEach(id => { fc[id] = (fc[id]||0)+1; }));
      const topF = Object.entries(fc).sort((a,b)=>b[1]-a[1]).slice(0,4)
        .map(([id,n]) => (ALL_FACTORS.find(f=>f.id===id)?.label||id) + "(x"+n+")").join(", ");
      const avgScore = (recent.reduce((s,e)=>s+e.score,0)/recent.length).toFixed(1);
      const prompt = [
        "You are a warm wellness coach for college students.",
        "14-day mood data: " + scores,
        "Top recurring factors: " + (topF || "none logged"),
        "Average mood: " + avgScore + "/5",
        "Avg sleep: " + (recent.filter(e=>e.sleepHours!=null).length ? (recent.filter(e=>e.sleepHours!=null).reduce((s,e)=>s+e.sleepHours,0)/recent.filter(e=>e.sleepHours!=null).length).toFixed(1) : "not tracked") + " hrs",
        "",
        "Write 3-4 sentences summarising their mood pattern. Cover: overall trend, any day patterns, what the recurring factors suggest, and one practical suggestion.",
        "Speak directly as 'you'. Plain language. Return ONLY the paragraph, no headers.",
      ].join("\n");
      const text = await callAI(prompt, 400);
      setInsight(text);
    } catch(e) {
      setInsightErr("Could not load insight. Tap to try again.");
    }
    setLoadingIns(false);
  };

  if (entries.length < 3) {
    return (
      <div className="fu" style={{ textAlign:"center", padding:"40px 0" }}>
        <div style={{ fontSize:36, marginBottom:12 }}>📊</div>
        <div style={{ color:"#9a9590", fontSize:15 }}>Log at least 3 days to see trends</div>
      </div>
    );
  }

  return (
    <div className="fu">
      {weeks.length >= 2 && (
        <div style={{ marginBottom:22 }}>
          <div className="sl">📅 Week over week</div>
          {weeks.map((w,i) => {
            const pct = ((w.avg-1)/4)*100;
            const isLatest = i === weeks.length-1;
            return (
              <div key={w.label} style={{ background: isLatest ? "linear-gradient(135deg,#1e1a14,#191610)" : "#1c1a17", border:"1px solid "+(isLatest?"#3a3630":"#252220"), borderRadius:12, padding:"12px 14px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <span style={{ fontSize:13, color: isLatest?"#e8e2d9":"#9a9590", fontWeight: isLatest?700:400 }}>{w.label}</span>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:11, color:"#5c5649" }}>{w.count}d</span>
                    <span style={{ fontSize:16, fontWeight:700, color:scoreColor(w.avg) }}>{w.avg.toFixed(1)}</span>
                  </div>
                </div>
                <div style={{ height:6, background:"#252220", borderRadius:99 }}>
                  <div style={{ height:"100%", width:pct+"%", background:"linear-gradient(90deg,#f87171,#facc15,#4ade80)", borderRadius:99, transition:"width 0.6s" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginBottom:22 }}>
        <div className="sl">📆 Best &amp; worst days</div>
        <div style={{ background:"#1c1a17", border:"1px solid #252220", borderRadius:14, padding:"16px 14px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:6 }}>
            {byDay.map(d => (
              <div key={d.day} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                <div style={{ fontSize:10, color:"#5c5649" }}>{d.day}</div>
                <div style={{ width:"100%", aspectRatio:"1", maxWidth:40, borderRadius:10, background: d.avg ? scoreColor(d.avg)+"33" : "#252220", border:"1.5px solid "+(d.avg ? scoreColor(d.avg)+"66" : "#2a2720"), display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <span style={{ fontSize:11, fontWeight:700, color: d.avg ? scoreColor(d.avg) : "#3a3630" }}>
                    {d.avg ? d.avg.toFixed(1) : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:11, color:"#5c5649", marginTop:12, textAlign:"center" }}>Average mood per day of week</div>
        </div>
      </div>

      {topFactors.length > 0 && (
        <div style={{ marginBottom:22 }}>
          <div className="sl">🔁 Most recurring factors</div>
          {topFactors.map((f,i) => {
            const pct = (f.count/entries.length)*100;
            const bc = i===0 ? "#f87171" : i===1 ? "#fb923c" : "#facc15";
            return (
              <div key={f.id} style={{ background:"#1c1a17", border:"1px solid #252220", borderRadius:11, padding:"11px 13px", marginBottom:7 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                  <span style={{ fontSize:13, color:"#d4cfc8" }}>{f.icon} {f.label}</span>
                  <span style={{ fontSize:12, color:"#5c5649" }}>{f.count}/{entries.length}d</span>
                </div>
                <div style={{ height:4, background:"#252220", borderRadius:99 }}>
                  <div style={{ height:"100%", width:pct+"%", background:bc, borderRadius:99, transition:"width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sleep correlation */}
      {(() => {
        const withSleep = entries.filter(e => e.sleepHours != null);
        if (withSleep.length < 3) return null;
        const underSix  = withSleep.filter(e => e.sleepHours < 6);
        const sixToEight = withSleep.filter(e => e.sleepHours >= 6 && e.sleepHours < 8);
        const overEight  = withSleep.filter(e => e.sleepHours >= 8);
        const avgM = arr => arr.length ? (arr.reduce((s,e)=>s+e.score,0)/arr.length) : null;
        const buckets = [
          { label:"Under 6hrs", avg: avgM(underSix),   count: underSix.length,   color:"#f87171" },
          { label:"6–8hrs",     avg: avgM(sixToEight), count: sixToEight.length, color:"#facc15" },
          { label:"Over 8hrs",  avg: avgM(overEight),  count: overEight.length,  color:"#4ade80" },
        ].filter(b => b.count > 0);
        if (buckets.length < 2) return null;
        const avgSleep = (withSleep.reduce((s,e)=>s+e.sleepHours,0)/withSleep.length).toFixed(1);
        const best = [...buckets].sort((a,b)=>b.avg-a.avg)[0];
        return (
          <div style={{ marginBottom:22 }}>
            <div className="sl">😴 Sleep vs mood</div>
            <div style={{ background:"#1c1a17", border:"1px solid #252220", borderRadius:14, padding:"16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <span style={{ fontSize:13, color:"#9a9590" }}>Your avg sleep</span>
                <span style={{ fontSize:18, fontWeight:700, color:+avgSleep < 6 ? "#f87171" : +avgSleep < 7 ? "#facc15" : "#4ade80" }}>{avgSleep}hrs</span>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
                {buckets.map(b => (
                  <div key={b.label} style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <div style={{ width:72, fontSize:12, color:"#5c5649", flexShrink:0 }}>{b.label}</div>
                    <div style={{ flex:1, height:6, background:"#252220", borderRadius:99 }}>
                      <div style={{ height:"100%", width:((b.avg-1)/4*100)+"%", background:b.color, borderRadius:99, transition:"width 0.5s" }}/>
                    </div>
                    <div style={{ width:28, fontSize:13, fontWeight:700, color:b.color, textAlign:"right" }}>{b.avg.toFixed(1)}</div>
                    <div style={{ width:24, fontSize:11, color:"#3a3630" }}>{b.count}d</div>
                  </div>
                ))}
              </div>
              <div style={{ background:"#16130f", borderRadius:10, padding:"10px 12px" }}>
                <span style={{ fontSize:13, color:"#c9a96e" }}>
                  {"On days you slept " + best.label.toLowerCase() + ", your mood averaged " + best.avg.toFixed(1) + "/5 — your best."}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      <div style={{ marginBottom:8 }}>
        <div className="sl">✦ 2-week pattern insight</div>
        {!insight && !loadingIns && (
          <div style={{ background:"linear-gradient(135deg,#1e1a14,#191610)", border:"1px solid #3a3630", borderRadius:14, padding:"18px" }}>
            <p style={{ color:"#9a9590", fontSize:14, lineHeight:1.7, margin:"0 0 14px" }}>
              Get a personalized read on your mood patterns — what is improving, what keeps coming up, and one thing to focus on.
            </p>
            <button className="cta" onClick={fetchInsight}>Generate My Pattern Insight ✦</button>
          </div>
        )}
        {loadingIns && (
          <div style={{ background:"#1c1a17", border:"1px solid #252220", borderRadius:14, padding:"32px 18px", textAlign:"center" }}>
            <div className="pulse" style={{ fontSize:28, marginBottom:10 }}>✦</div>
            <div style={{ color:"#9a9590", fontSize:14 }}>Reading your patterns...</div>
          </div>
        )}
        {insightErr && !loadingIns && (
          <div style={{ background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.2)", borderRadius:12, padding:14 }}>
            <div style={{ color:"#f87171", fontSize:13, marginBottom:10 }}>{insightErr}</div>
            <button className="cta" onClick={fetchInsight}>Try Again</button>
          </div>
        )}
        {insight && !loadingIns && (
          <div style={{ background:"linear-gradient(135deg,#1e1a14,#191610)", border:"1px solid #3a3630", borderRadius:14, padding:"18px" }}>
            <p style={{ color:"#e8e2d9", fontSize:14, lineHeight:1.8, margin:"0 0 14px" }}>{insight}</p>
            <button onClick={fetchInsight} style={{ background:"none", border:"none", color:"#5c5649", fontFamily:"inherit", fontSize:12, cursor:"pointer", padding:0 }}>Refresh ↺</button>
          </div>
        )}
      </div>
    </div>
  );
}

const ChartTip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background:"#1c1a17", border:"1px solid #2e2b26", borderRadius:8, padding:"8px 12px" }}>
      <div style={{ fontSize:18 }}>{d.emoji}</div>
      <div style={{ color:d.color, fontWeight:700, fontSize:12 }}>{d.label}</div>
    </div>
  );
};
const ChartDot = ({ cx, cy, payload }) => <text x={cx} y={cy+5} textAnchor="middle" fontSize={13}>{payload.emoji}</text>;


const UCONN_RESOURCES = [
  { name:"SHaW Counseling", desc:"Free counseling for UConn students", phone:"860-486-4705", url:"https://shaw.uconn.edu", emoji:"💙" },
  { name:"24/7 Crisis Line", desc:"Call SHaW and press option 2 anytime", phone:"860-486-4705 opt. 2", url:"https://shaw.uconn.edu", emoji:"🆘" },
  { name:"TimelyCare", desc:"Free virtual mental health support, available right now", phone:null, url:"https://timelycare.com/uconn", emoji:"📱" },
  { name:"Crisis Text Line", desc:"Text HOME to 741741 — free, 24/7, confidential", phone:"Text HOME to 741741", url:"https://crisistextline.org", emoji:"💬" },
];

function LowMoodFlag({ streak, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={{ background:"linear-gradient(135deg,#1a1525,#16130f)", border:"1px solid #4a3f6b", borderRadius:16, padding:"18px", marginBottom:20, animation:"fu 0.4s ease forwards" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:24 }}>🫂</span>
          <div>
            <div style={{ fontWeight:700, fontSize:15, color:"#c4b5fd" }}>Hey, we noticed something</div>
            <div style={{ fontSize:12, color:"#7c6fa0", marginTop:2 }}>You have been having a tough stretch — {streak} days now</div>
          </div>
        </div>
        <button onClick={onDismiss} style={{ background:"none", border:"none", color:"#5c5649", fontSize:18, cursor:"pointer", padding:"0 0 0 8px", lineHeight:1 }}>×</button>
      </div>
      <p style={{ color:"#d4cfc8", fontSize:14, lineHeight:1.75, margin:"0 0 14px" }}>
        That is completely okay — rough patches happen, especially at UConn. You do not have to push through alone. Here are some people who genuinely want to help.
      </p>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {(expanded ? UCONN_RESOURCES : UCONN_RESOURCES.slice(0,2)).map(r => (
          <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer"
            style={{ background:"rgba(196,181,253,0.06)", border:"1px solid #3d3358", borderRadius:12, padding:"12px 14px", textDecoration:"none", display:"block" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
              <span style={{ fontSize:16 }}>{r.emoji}</span>
              <span style={{ fontWeight:700, fontSize:14, color:"#c4b5fd" }}>{r.name}</span>
            </div>
            <div style={{ fontSize:13, color:"#9a9590", marginBottom: r.phone ? 4 : 0 }}>{r.desc}</div>
            {r.phone && <div style={{ fontSize:12, color:"#7c6fa0" }}>{r.phone}</div>}
          </a>
        ))}
      </div>
      {!expanded && (
        <button onClick={() => setExpanded(true)}
          style={{ background:"none", border:"none", color:"#7c6fa0", fontFamily:"inherit", fontSize:13, cursor:"pointer", padding:"10px 0 0", textDecoration:"underline" }}>
          Show more resources
        </button>
      )}
    </div>
  );
}

export default function MoodTracker() {
  const [entries, setEntries] = useState(() => {
    try {
      const saved = localStorage.getItem("mj-entries");
      return saved ? JSON.parse(saved) : SAMPLE_DATA;
    } catch { return SAMPLE_DATA; }
  });
  const [view, setView]           = useState("log");
  const [step, setStep]           = useState(0);
  const [selMood, setSelMood]     = useState(null);
  const [selFactors, setSelFactors] = useState([]);
  const [intensities, setIntensities] = useState({});
  const [freeWrite, setFreeWrite] = useState("");
  const [reflection, setReflection] = useState("");
  const [feedback, setFeedback]   = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [saved, setSaved]         = useState(false);
  const [quickMode, setQuickMode]  = useState(false);
  const [sleepHours, setSleepHours] = useState(7);

  const todayStr = new Date().toISOString().split("T")[0];
  const moodObj  = MOODS.find(m => m.score === selMood);
  const logged   = entries.some(e => e.fullDate === todayStr);
  const allS     = entries.map(e => e.score);
  const r7       = entries.slice(-7).map(e => e.score);
  // Persist entries to localStorage whenever they change
  useEffect(() => {
    try { localStorage.setItem("mj-entries", JSON.stringify(entries)); } catch {}
  }, [entries]);

  // Streak with 2-day grace period — gaps of 1-2 days pause streak, don't reset it
  const { streak, streakFrozen } = (() => {
    let s = 0, frozen = false, gapUsed = 0;
    for (let i = 0; i < 90; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];
      const found = entries.find(e => e.fullDate === ds);
      if (found) { s++; }
      else if (i === 0) { frozen = true; } // today not logged yet — streak paused
      else if (gapUsed < 2) { gapUsed++; frozen = true; } // grace day
      else { break; }
    }
    return { streak: s, streakFrozen: frozen && s > 0 };
  })();

  // Reminder: show if not logged today AND either it's past 8pm OR they missed yesterday
  const showReminder = (() => {
    if (logged) return false;
    const hour = new Date().getHours();
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const yd = yesterday.toISOString().split("T")[0];
    const missedYesterday = !entries.find(e => e.fullDate === yd);
    return hour >= 20 || missedYesterday;
  })();

  // Low mood flag — 3+ consecutive days with score <= 2
  const lowMoodStreak = (() => {
    let count = 0;
    for (let i = 0; i < 14; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const entry = entries.find(e => e.fullDate === d.toISOString().split("T")[0]);
      if (entry && entry.score <= 2) count++;
      else break;
    }
    return count;
  })();
  const showLowMoodFlag = lowMoodStreak >= 3 && (() => {
    const dismissed = localStorage.getItem("low-mood-dismissed");
    if (!dismissed) return true;
    const daysSince = (Date.now() - parseInt(dismissed)) / (1000 * 60 * 60 * 24);
    return daysSince >= 3;
  })();
  const dismissLowMoodFlag = () => localStorage.setItem("low-mood-dismissed", Date.now().toString());

  const toggleFactor = id => {
    setSelFactors(p => p.includes(id) ? p.filter(f=>f!==id) : [...p,id]);
    setIntensities(p => { if(p[id]!==undefined){const n={...p};delete n[id];return n;} return {...p,[id]:5}; });
  };

  const fetchFeedback = async () => {
    setLoading(true); setError(""); setFeedback(null);
    try {
      const fl = selFactors.length
        ? selFactors.map(id => (ALL_FACTORS.find(f=>f.id===id)?.label||id) + " (" + (intensities[id]||5) + "/10)").join(", ")
        : "none";

      // Build 7-day context for richer, pattern-aware feedback
      const last7 = entries.slice(-7);
      const recentMoodAvg = last7.length ? (last7.reduce((s,e)=>s+e.score,0)/last7.length).toFixed(1) : null;
      const recentSleepAvg = last7.filter(e=>e.sleepHours!=null).length
        ? (last7.filter(e=>e.sleepHours!=null).reduce((s,e)=>s+e.sleepHours,0)/last7.filter(e=>e.sleepHours!=null).length).toFixed(1)
        : null;
      const fc = {};
      last7.forEach(e => (e.factors||[]).forEach(id => { fc[id]=(fc[id]||0)+1; }));
      const topRecurring = Object.entries(fc).sort((a,b)=>b[1]-a[1]).slice(0,3)
        .map(([id,n]) => (ALL_FACTORS.find(f=>f.id===id)?.label||id) + "(x"+n+")").join(", ");
      const moodTrend = last7.length >= 3
        ? (() => {
            const first = last7.slice(0, Math.floor(last7.length/2));
            const second = last7.slice(Math.floor(last7.length/2));
            const a1 = first.reduce((s,e)=>s+e.score,0)/first.length;
            const a2 = second.reduce((s,e)=>s+e.score,0)/second.length;
            return a2 - a1 > 0.3 ? "improving" : a2 - a1 < -0.3 ? "declining" : "stable";
          })()
        : null;
      const lowDays = last7.filter(e => e.score <= 2).length;

      const contextLines = [
        recentMoodAvg   ? "7-day mood avg: " + recentMoodAvg + "/5" : null,
        moodTrend       ? "mood trend: " + moodTrend : null,
        recentSleepAvg  ? "avg sleep this week: " + recentSleepAvg + "hrs" : null,
        topRecurring    ? "recurring factors this week: " + topRecurring : null,
        lowDays >= 2    ? "low mood days this week: " + lowDays : null,
      ].filter(Boolean).join(" | ");

      const prompt = [
        "You are a warm wellness coach for college students. Be specific, not generic.",
        "Use the student's recent patterns to make feedback feel personal and relevant.",
        "",
        "TODAY: mood=" + moodObj.label + " (" + moodObj.score + "/5) | sleep=" + sleepHours + "hrs | factors=" + fl +
          (freeWrite   ? " | note: " + freeWrite.slice(0,150)   : "") +
          (reflection  ? " | context: " + reflection.slice(0,150) : ""),
        contextLines ? "RECENT PATTERN: " + contextLines : "",
        "",
        "Reply with ONLY a JSON object. No markdown. No text outside the JSON.",
        "{",
        '  "summary": "2 sentences. Reference their specific mood, sleep, and factors. If there is a pattern (e.g. declining mood, recurring anxiety), acknowledge it warmly.",',
        '  "insight": "1 sentence. A specific research-backed fact relevant to their exact situation today.",',
        '  "actions": [',
        '    {"title": "3-4 word title", "body": "2 sentences tailored to their specific factors and sleep."},',
        '    {"title": "3-4 word title", "body": "2 sentences."},',
        '    {"title": "3-4 word title", "body": "2 sentences."}',
        '  ],',
        '  "affirmation": "1 sentence. Make it specific to their situation — not generic."',
        "}",
      ].filter(Boolean).join("\n");

      const raw = await callAI(prompt, 1024);
      setFeedback(parseJSON(raw));
    } catch(e) {
      setError(e.message || "Something went wrong.");
    }
    setLoading(false);
  };

  const goNext = () => { if(step===4){setStep(5);fetchFeedback();}else setStep(s=>s+1); };

  const handleSave = () => {
    const entry = { id:new Date().toISOString(), date:new Date().toLocaleDateString("en-US",{month:"short",day:"numeric"}), fullDate:todayStr, ...moodObj, factors:selFactors, intensities, freeWrite, reflection, feedback, sleepHours };
    setEntries(p => [...p.filter(e=>e.fullDate!==todayStr), entry].sort((a,b)=>new Date(a.fullDate)-new Date(b.fullDate)));
    setSaved(true);
    setTimeout(() => { setSaved(false); setStep(0); setQuickMode(false); setSelMood(null); setSelFactors([]); setIntensities({}); setFreeWrite(""); setReflection(""); setFeedback(null); setSleepHours(7); }, 2000);
  };



  const handleQuickLog = (score) => {
    const mood = MOODS.find(m => m.score === score);
    const entry = {
      id: new Date().toISOString(),
      date: new Date().toLocaleDateString("en-US", { month:"short", day:"numeric" }),
      fullDate: todayStr,
      ...mood, factors:[], intensities:{}, freeWrite:"", reflection:"", feedback:null, quickLog:true, sleepHours:null,
    };
    setEntries(p => [...p.filter(e=>e.fullDate!==todayStr), entry].sort((a,b)=>new Date(a.fullDate)-new Date(b.fullDate)));
    setSaved(true);
    setTimeout(() => { setSaved(false); setQuickMode(false); }, 2000);
  };

  return (
    <div style={{ minHeight:"100vh", background:"#110f0c", color:"#e8e2d9", fontFamily:"'DM Sans',sans-serif" }}>
      <style>{CSS}</style>
      <div style={{ maxWidth:480, margin:"0 auto", padding:"24px 16px calc(80px + env(safe-area-inset-bottom))" }}>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:20 }}>
          <div>
            <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:28, fontWeight:500 }}>mood journal</div>
            <div style={{ color:"#5c5649", fontSize:13, marginTop:5 }}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</div>
          </div>

        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:18 }}>
          {[{l:"7-day avg",v:avgStr(r7),u:"/5"},{l:"all-time",v:avgStr(allS),u:"/5"},{l:"streak",v:streak,u:"🔥"}].map(({l,v,u}) => (
            <div key={l} style={{ background:"#1c1a17", borderRadius:12, padding:"12px", border:"1px solid #252220" }}>
              <div style={{ color:"#5c5649", fontSize:10, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>{l}</div>
              <div style={{ fontSize:20, fontWeight:700, color:"#c9a96e" }}>{v}<span style={{ fontSize:11, color:"#5c5649", fontWeight:400 }}>{u}</span></div>
            </div>
          ))}
        </div>

        {entries.length >= 2 ? (
          <div style={{ background:"#1c1a17", borderRadius:14, border:"1px solid #252220", padding:"12px 4px 6px", marginBottom:24 }}>
            <div style={{ padding:"0 10px 10px", color:"#5c5649", fontSize:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>14-day trend</div>
            <ResponsiveContainer width="100%" height={120}>
              <AreaChart data={entries.slice(-14)} margin={{top:16,right:10,left:-26,bottom:0}}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c9a96e" stopOpacity={0.2}/><stop offset="95%" stopColor="#c9a96e" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#252220" vertical={false}/>
                <XAxis dataKey="date" tick={{fill:"#5c5649",fontSize:10}} axisLine={false} tickLine={false} interval={3}/>
                <YAxis domain={[1,5]} ticks={[1,3,5]} tick={{fill:"#5c5649",fontSize:10}} axisLine={false} tickLine={false}/>
                <Tooltip content={<ChartTip/>}/>
                <Area type="monotone" dataKey="score" stroke="#c9a96e" strokeWidth={2} fill="url(#g)" dot={<ChartDot/>} activeDot={{r:5,fill:"#c9a96e",strokeWidth:0}}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ background:"#1c1a17", borderRadius:14, border:"1px solid #252220", padding:"24px 16px", marginBottom:24, textAlign:"center" }}>
            <div style={{ fontSize:11, color:"#5c5649", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:8 }}>14-day trend</div>
            <div style={{ fontSize:13, color:"#3a3630" }}>Your mood chart will appear after a few check-ins</div>
          </div>
        )}

        {view === "log" && (
          <div className="fu">
            {showLowMoodFlag && step === 0 && !saved && (
              <LowMoodFlag streak={lowMoodStreak} onDismiss={dismissLowMoodFlag} />
            )}
            {showReminder && step === 0 && !saved && (
              <div className="fu" style={{ background:"#1c1a17", border:"1px solid #2a2720", borderRadius:14, padding:"14px 16px", marginBottom:16, display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ fontSize:24, flexShrink:0 }}>
                  {streakFrozen && streak > 0 ? "❄️" : "👋"}
                </span>
                <div style={{ flex:1 }}>
                  {streakFrozen && streak > 0 ? (
                    <>
                      <div style={{ fontSize:14, color:"#e8e2d9", fontWeight:700, marginBottom:2 }}>Your streak is on pause</div>
                      <div style={{ fontSize:13, color:"#5c5649", lineHeight:1.5 }}>Log today to keep your {streak}-day streak alive — you have a 2-day grace period.</div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize:14, color:"#e8e2d9", fontWeight:700, marginBottom:2 }}>Time to check in</div>
                      <div style={{ fontSize:13, color:"#5c5649", lineHeight:1.5 }}>How are you doing today? It only takes a minute.</div>
                    </>
                  )}
                </div>
              </div>
            )}

            {logged && !saved && step===0 && (() => {
              const todayEntry = entries.find(e => e.fullDate === todayStr);
              return (
                <div className="fu">
                  {/* Today header card */}
                  <div style={{ background:"linear-gradient(135deg,#1e1a14,#191610)", border:"1px solid #3a3630", borderRadius:16, padding:"18px", marginBottom:16 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom: todayEntry?.sleepHours != null ? 14 : 0 }}>
                      <span style={{ fontSize:44 }}>{todayEntry?.emoji}</span>
                      <div>
                        <div style={{ fontWeight:700, fontSize:20, color:todayEntry?.color }}>{todayEntry?.label} day</div>
                        <div style={{ fontSize:12, color:"#5c5649", marginTop:3 }}>{todayEntry?.date} · logged {todayEntry?.quickLog ? "via quick log" : "full check-in"}</div>
                      </div>
                    </div>
                    {todayEntry?.sleepHours != null && (
                      <div style={{ display:"flex", alignItems:"center", gap:8, paddingTop:12, borderTop:"1px solid #252220" }}>
                        <span style={{ fontSize:16 }}>😴</span>
                        <span style={{ fontSize:13, color:"#9a9590" }}>
                          {todayEntry.sleepHours}hrs sleep · {todayEntry.sleepHours < 5 ? "not enough" : todayEntry.sleepHours < 7 ? "a bit short" : todayEntry.sleepHours < 9 ? "pretty good" : "well rested"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Factors */}
                  {todayEntry?.factors?.length > 0 && (
                    <div style={{ marginBottom:16 }}>
                      <div className="sl">On your mind today</div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                        {todayEntry.factors.map(id => {
                          const f = ALL_FACTORS.find(f => f.id===id);
                          const intensity = todayEntry.intensities?.[id];
                          if (!f) return null;
                          return (
                            <span key={id} style={{ background:"#1c1a17", border:"1px solid #252220", color:"#9a9590", fontSize:12, padding:"6px 11px", borderRadius:9, display:"flex", alignItems:"center", gap:5 }}>
                              {f.icon} {f.label}{intensity && <span style={{ color:"#3a3630" }}> · {intensity}/10</span>}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Free write */}
                  {todayEntry?.freeWrite && (
                    <div style={{ background:"#1c1a17", border:"1px solid #252220", borderRadius:12, padding:"14px 16px", marginBottom:16 }}>
                      <div className="sl" style={{ color:"#9b8dff", marginBottom:8 }}>✍️ Your note</div>
                      <p style={{ color:"#c8c3bc", fontSize:14, lineHeight:1.7, margin:0, fontStyle:"italic" }}>"{todayEntry.freeWrite}"</p>
                    </div>
                  )}

                  {/* AI feedback */}
                  {todayEntry?.feedback ? (
                    <div>
                      <div className="sl" style={{ marginBottom:12 }}>✦ Your feedback</div>
                      <FeedbackCard data={todayEntry.feedback} />
                    </div>
                  ) : todayEntry?.quickLog ? (
                    <div style={{ background:"#1c1a17", border:"1px dashed #2a2720", borderRadius:12, padding:"16px", textAlign:"center" }}>
                      <div style={{ fontSize:13, color:"#5c5649", marginBottom:10 }}>Want personalised feedback for today?</div>
                      <button className="cta" onClick={() => { setSelMood(todayEntry.score); setStep(1); }}>Get AI Feedback →</button>
                    </div>
                  ) : null}

                  <div style={{ textAlign:"center", marginTop:20 }}>
                    <div style={{ fontSize:12, color:"#3a3630" }}>Come back tomorrow 🌙</div>
                  </div>
                </div>
              );
            })()}

            {saved && (
              <div className="pop" style={{ textAlign:"center", padding:"44px 0" }}>
                <div style={{ fontSize:56, marginBottom:14 }}>{moodObj?.emoji}</div>
                <div style={{ color:"#c9a96e", fontWeight:700, fontSize:18 }}>Saved ✦</div>
                <div style={{ color:"#5c5649", fontSize:13, marginTop:4 }}>See you tomorrow</div>
              </div>
            )}

            {!logged && !saved && (
              <>
                <ProgressBar step={step+1} total={5} />

                {step === 0 && (
                  <div className="fu">
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
                      <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:22 }}>How are you feeling?</div>
                      <button onClick={() => setQuickMode(p => !p)}
                        style={{ background: quickMode ? "rgba(201,169,110,0.12)" : "#1c1a17", border:"1px solid " + (quickMode ? "#c9a96e" : "#2a2720"), borderRadius:10, padding:"6px 10px", cursor:"pointer", display:"flex", alignItems:"center", gap:5, transition:"all 0.18s", flexShrink:0 }}>
                        <span style={{ fontSize:13 }}>⚡</span>
                        <span style={{ fontSize:11, color: quickMode ? "#c9a96e" : "#5c5649", fontWeight:700, fontFamily:"inherit" }}>Quick</span>
                      </button>
                    </div>
                    <div style={{ color:"#5c5649", fontSize:14, marginBottom: quickMode ? 14 : 24 }}>Be honest — this is just for you.</div>
                    {quickMode && (
                      <div style={{ background:"#16130f", border:"1px solid #2a2720", borderRadius:14, padding:"14px", marginBottom:20 }}>
                        <div style={{ fontSize:12, color:"#5c5649", marginBottom:12 }}>Just tap your mood — logged instantly, no steps needed.</div>
                        <div style={{ display:"flex", gap:7 }}>
                          {MOODS.map(m => (
                            <button key={m.score} onClick={() => handleQuickLog(m.score)}
                              style={{ flex:1, background:"#1c1a17", border:"1.5px solid #2a2720", borderRadius:12, padding:"10px 4px", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:4, transition:"all 0.15s" }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor=m.color; e.currentTarget.style.background=m.bg; }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor="#2a2720"; e.currentTarget.style.background="#1c1a17"; }}>
                              <span style={{ fontSize:26 }}>{m.emoji}</span>
                              <span style={{ fontSize:10, color:"#5c5649", fontWeight:700 }}>{m.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {!quickMode && <div style={{ marginBottom:24 }} />}
                    <div style={{ display:"flex", gap:7, marginBottom:28 }}>
                      {MOODS.map(m => (
                        <button key={m.score} className={"mb"+(selMood===m.score?" sel":"")}
                          style={{ borderColor:selMood===m.score?m.color:"#2a2720", background:selMood===m.score?m.bg:"#1c1a17" }}
                          onClick={() => setSelMood(m.score)}>
                          <span style={{ fontSize:30 }}>{m.emoji}</span>
                          <span style={{ fontSize:11, color:selMood===m.score?m.color:"#5c5649", fontWeight:700 }}>{m.label}</span>
                        </button>
                      ))}
                    </div>
                    <button className="cta" disabled={!selMood} onClick={goNext}>Continue →</button>
                  </div>
                )}

                {step === 1 && (
                  <div className="fu">
                    <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:22, marginBottom:4 }}>How did you sleep last night?</div>
                    <div style={{ color:"#5c5649", fontSize:14, marginBottom:28 }}>Sleep is one of the biggest factors in how you feel.</div>
                    <div style={{ marginBottom:32 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:14 }}>
                        <div>
                          <span style={{ fontSize:44, fontWeight:700, color: sleepHours < 5 ? "#f87171" : sleepHours < 7 ? "#facc15" : "#4ade80", lineHeight:1 }}>{sleepHours}</span>
                          <span style={{ fontSize:18, color:"#5c5649", marginLeft:4 }}>hrs</span>
                        </div>
                        <div style={{ fontSize:13, color: sleepHours < 5 ? "#f87171" : sleepHours < 7 ? "#facc15" : "#4ade80", fontWeight:700 }}>
                          {sleepHours < 5 ? "Not enough 😔" : sleepHours < 7 ? "A bit short 😐" : sleepHours < 9 ? "Pretty good 🙂" : "Well rested 😄"}
                        </div>
                      </div>
                      <div style={{ position:"relative", height:10, background:"#2a2720", borderRadius:99 }}>
                        <div style={{ position:"absolute", left:0, top:0, height:"100%", width:((sleepHours/12)*100)+"%", background: sleepHours < 5 ? "#f87171" : sleepHours < 7 ? "#facc15" : "#4ade80", borderRadius:99, transition:"all 0.2s" }} />
                        <input type="range" min={0} max={12} step={0.5} value={sleepHours}
                          onChange={e => setSleepHours(+e.target.value)}
                          style={{ position:"absolute", inset:0, width:"100%", height:"100%", opacity:0, cursor:"pointer", touchAction:"none" }} />
                      </div>
                      <div style={{ display:"flex", justifyContent:"space-between", marginTop:6 }}>
                        <span style={{ fontSize:11, color:"#3a3630" }}>0 hrs</span>
                        <span style={{ fontSize:11, color:"#3a3630" }}>12 hrs</span>
                      </div>
                      <div style={{ display:"flex", justifyContent:"center", gap:6, marginTop:18, flexWrap:"wrap" }}>
                        {[4,5,6,7,8,9].map(h => (
                          <button key={h} onClick={() => setSleepHours(h)}
                            style={{ background: sleepHours===h ? "rgba(201,169,110,0.12)" : "#1c1a17", border:"1.5px solid "+(sleepHours===h ? "#c9a96e" : "#2a2720"), borderRadius:8, padding:"6px 12px", cursor:"pointer", fontSize:13, color: sleepHours===h ? "#c9a96e" : "#5c5649", fontFamily:"inherit", fontWeight:700, transition:"all 0.15s" }}>
                            {h}h
                          </button>
                        ))}
                      </div>
                    </div>
                    <div style={{ display:"flex", gap:9 }}>
                      <button className="bk" onClick={() => setStep(0)}>Back</button>
                      <button className="cta" onClick={goNext} style={{ flex:1 }}>Continue →</button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="fu">
                    <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:22, marginBottom:4 }}>What has been on your mind?</div>
                    <div style={{ color:"#5c5649", fontSize:14, marginBottom:22 }}>Tap anything affecting you — or write it out below.</div>
                    {FACTOR_GROUPS.map(g => (
                      <div key={g.group} style={{ marginBottom:22 }}>
                        <div className="sl"><span>{g.icon}</span>{g.group}</div>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:7 }}>
                          {g.factors.map(f => (
                            <button key={f.id} className={"chip"+(selFactors.includes(f.id)?" sel":"")} onClick={() => toggleFactor(f.id)}>
                              <span style={{ fontSize:16 }}>{f.icon}</span>
                              <span style={{ lineHeight:1.3 }}>{f.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <div style={{ marginBottom:26 }}>
                      <div className="sl" style={{ color:"#9b8dff" }}>✍️ Just write it out</div>
                      <textarea className="ta" value={freeWrite} onChange={e => setFreeWrite(e.target.value)} maxLength={600} rows={4} placeholder="Whatever is going on — just type it out..." />
                      <div style={{ textAlign:"right", color:"#3a3630", fontSize:11, marginTop:4 }}>{freeWrite.length}/600</div>
                    </div>
                    <div style={{ display:"flex", gap:9 }}>
                      <button className="bk" onClick={() => setStep(1)}>Back</button>
                      <button className="cta" onClick={goNext} style={{ flex:1 }}>
                        {selFactors.length ? "Continue ("+selFactors.length+" selected)" : freeWrite.trim() ? "Continue →" : "Skip →"}
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="fu">
                    <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:22, marginBottom:4 }}>How much is each affecting you?</div>
                    <div style={{ color:"#5c5649", fontSize:14, marginBottom:24 }}>Drag to rate.</div>
                    <div style={{ marginBottom:26 }}>
                      {selFactors.length === 0
                        ? <div style={{ color:"#5c5649", fontSize:14, padding:"24px 0", textAlign:"center" }}>No factors selected.</div>
                        : selFactors.map(id => <Slider key={id} factor={id} value={intensities[id]??5} onChange={(id,v) => setIntensities(p=>({...p,[id]:v}))} />)
                      }
                    </div>
                    <div style={{ display:"flex", gap:9 }}>
                      <button className="bk" onClick={() => setStep(2)}>Back</button>
                      <button className="cta" onClick={goNext} style={{ flex:1 }}>Continue →</button>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="fu">
                    <div style={{ fontFamily:"'Lora',serif", fontStyle:"italic", fontSize:22, marginBottom:4 }}>Anything else to add?</div>
                    <div style={{ color:"#5c5649", fontSize:14, marginBottom:22 }}>Optional — more context makes feedback better.</div>
                    <textarea className="ta" value={reflection} onChange={e => setReflection(e.target.value)} maxLength={400} rows={5} placeholder="e.g. I have a big exam tomorrow..." />
                    <div style={{ textAlign:"right", color:"#3a3630", fontSize:11, marginTop:4, marginBottom:24 }}>{reflection.length}/400</div>
                    <div style={{ display:"flex", gap:9 }}>
                      <button className="bk" onClick={() => setStep(3)}>Back</button>
                      <button className="cta" onClick={goNext} style={{ flex:1 }}>Get My Feedback ✦</button>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="fu">
                    <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:22, background:"#1c1a17", borderRadius:14, padding:"16px" }}>
                      <span style={{ fontSize:34 }}>{moodObj?.emoji}</span>
                      <div>
                        <div style={{ fontWeight:700, fontSize:16, color:moodObj?.color }}>{moodObj?.label} day</div>
                        <div style={{ color:"#5c5649", fontSize:12, marginTop:2 }}>
                          {[selFactors.length && selFactors.length+" factor"+(selFactors.length>1?"s":""), freeWrite && "free write", reflection && "extra notes"].filter(Boolean).join(" · ") || "Check-in complete"}
                        </div>
                      </div>
                    </div>
                    {loading && (
                      <div style={{ textAlign:"center", padding:"48px 0" }}>
                        <div className="pulse" style={{ fontSize:36, marginBottom:14 }}>✦</div>
                        <div style={{ color:"#9a9590", fontSize:15 }}>Building your feedback...</div>
                      </div>
                    )}
                    {error && !loading && (
                      <div style={{ background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.25)", borderRadius:12, padding:16, marginBottom:16 }}>
                        <div style={{ color:"#f87171", fontSize:14, marginBottom:10 }}>{error}</div>
                        <button className="cta" onClick={fetchFeedback}>Try Again</button>
                      </div>
                    )}
                    {feedback && !loading && (
                      <>
                        <FeedbackCard data={feedback} />
                        <div style={{ marginTop:20 }}>
                          <button className="cta" onClick={handleSave}>Save and Close ✦</button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {view === "history" && (
          <div className="fu">
            <WeekSummary entries={entries} />
            <HistoryView entries={entries} />
          </div>
        )}

        {view === "trends" && <TrendsView entries={entries} />}

      </div>

      <nav className="bnav">
        <button className={"nb"+(view==="log"?" on":"")} onClick={() => setView("log")}>
          <div style={{ position:"relative", display:"inline-flex" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width:20, height:20 }}>
              <circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/>
              <line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>
            </svg>
            {showReminder && (
              <span style={{ position:"absolute", top:-2, right:-2, width:7, height:7, borderRadius:"50%", background:"#f87171", border:"1.5px solid #161310" }} />
            )}
          </div>
          Today
        </button>
        <button className={"nb"+(view==="history"?" on":"")} onClick={() => setView("history")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
          History
        </button>
        <button className={"nb"+(view==="trends"?" on":"")} onClick={() => setView("trends")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"/>
            <line x1="12" y1="20" x2="12" y2="4"/>
            <line x1="6" y1="20" x2="6" y2="14"/>
          </svg>
          Trends
        </button>
      </nav>
    </div>
  );
}
