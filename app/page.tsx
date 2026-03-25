"use client";

import { useState } from "react";

// ── Constants ─────────────────────────────────────────────────────────────────
const LIFE_EXPECTANCY_MONTHS = 948; // 79 years (948 months)
const HOURS_IN_DAY = 24;

function getMonthsLeft(age: number) {
  return Math.max(0, LIFE_EXPECTANCY_MONTHS - age * 12);
}

function hoursToMonths(hoursPerDay: number, totalMonths: number) {
  return Math.round((hoursPerDay / HOURS_IN_DAY) * totalMonths);
}

interface Allocations {
  total: number;
  sleep: number;
  work: number;
  food: number;
  commute: number;
  chores: number;
  free: number;
}

function getAllocations(age: number): Allocations {
  const total = getMonthsLeft(age);

  // Sleep: 8 hrs/day (National Sleep Foundation)
  const sleep = hoursToMonths(8, total);

  // Work: 40h/week (5 days × 8 hrs) during working years 22–65
  const workStartAge = 22;
  const workEndAge = 65;
  const remainingWorkMonths = Math.max(
    0,
    (Math.min(workEndAge, age + total / 12) - Math.max(age, workStartAge)) * 12
  );
  const workHoursPerDay = (5 / 7) * 8; // 5 workdays out of 7, 8 hrs each
  const work = Math.round((workHoursPerDay / HOURS_IN_DAY) * remainingWorkMonths);

  // Eating & food prep: 1.5 hrs/day (BLS ATUS)
  const food = hoursToMonths(1.5, total);

  // Commuting & driving: 1 hr/day (US Census)
  const commute = hoursToMonths(1, total);

  // Chores, errands & hygiene: 2 hrs/day (BLS ATUS)
  const chores = hoursToMonths(2, total);

  // Free time absorbs rounding differences — guaranteed no overflow
  const free = Math.max(0, total - sleep - work - food - commute - chores);

  return { total, sleep, work, food, commute, chores, free };
}

// Converts months to a rounded year string, e.g. 148 → "12.3"
function yrs(months: number): string {
  return (Math.round((months / 12) * 10) / 10).toString();
}

function getPhoneMonths(age: number, hoursPerDay: number) {
  const { free } = getAllocations(age);
  // Free waking hours = 24 - 8 sleep - 2 chores - 1.5 food - 1 commute = ~11.5 hrs
  const freeHoursPerDay = 11.5;
  return Math.round(free * Math.min(hoursPerDay / freeHoursPerDay, 1));
}

// ── Colors ────────────────────────────────────────────────────────────────────
const COLORS = {
  empty: { bg: "transparent", border: "#CCCCCC" },
  sleep: { bg: "#6bbf6b", border: "#6bbf6b" },
  work: { bg: "#d4829a", border: "#d4829a" },
  food: { bg: "#d4c05a", border: "#d4c05a" },
  chores: { bg: "#8a7fd4", border: "#8a7fd4" },
  free: { bg: "#5ab4d6", border: "#5ab4d6" },
  phone: { bg: "#C8102E", border: "#C8102E" },
  gone: { bg: "#E0E0E0", border: "#E0E0E0" },
} as const;

type ColorKey = keyof typeof COLORS;

// ── Dot grid helpers ──────────────────────────────────────────────────────────
function buildDotColors(
  age: number,
  step: number,
  phoneHrs: number
): ColorKey[] {
  const lived = Math.min(age * 12, LIFE_EXPECTANCY_MONTHS);
  const { total: monthsLeft, sleep: sleepM, work: workM, food: foodM, commute: commuteM, chores: choresM, free: freeM } = getAllocations(age);
  const phoneMonths = step >= 8 ? getPhoneMonths(age, phoneHrs) : 0;

  // We show all 948 dots. First `lived` are "gone", rest are allocated.
  const dots: ColorKey[] = [];

  // Cumulative boundaries within remaining months
  // food + commute share the same `food` color key (combined category)
  const sleepEnd = sleepM;
  const workEnd = sleepEnd + workM;
  const foodEnd = workEnd + foodM + commuteM;
  const choresEnd = foodEnd + choresM;
  const freeEnd = choresEnd + freeM;

  for (let i = 0; i < LIFE_EXPECTANCY_MONTHS; i++) {
    if (i < lived) {
      dots.push("gone");
      continue;
    }
    // position within remaining months
    const pos = i - lived; // 0-indexed within future months

    if (step === 0) {
      dots.push("empty");
      continue;
    }

    if (pos >= monthsLeft) {
      dots.push("empty");
      continue;
    }

    if (step >= 2 && pos < sleepEnd) {
      dots.push("sleep");
    } else if (step >= 3 && pos >= sleepEnd && pos < workEnd) {
      dots.push("work");
    } else if (step >= 4 && pos >= workEnd && pos < foodEnd) {
      dots.push("food");
    } else if (step >= 5 && pos >= foodEnd && pos < choresEnd) {
      dots.push("chores");
    } else if (step >= 6 && pos >= choresEnd && pos < freeEnd) {
      // phone overlay on free time
      const freePos = pos - choresEnd; // position within free time
      if (step >= 8 && freePos < phoneMonths) {
        dots.push("phone");
      } else {
        dots.push("free");
      }
    } else {
      dots.push("empty");
    }
  }

  return dots;
}

// ── Sub-components ────────────────────────────────────────────────────────────
function Dot({ colorKey }: { colorKey: ColorKey }) {
  const c = COLORS[colorKey];
  return (
    <div
      style={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        backgroundColor: c.bg,
        border: `1.5px solid ${c.border}`,
        flexShrink: 0,
      }}
    />
  );
}

function DotGrid({
  dots,
}: {
  dots: ColorKey[];
}) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 4,
        maxWidth: 700,
        margin: "0 auto",
      }}
    >
      {dots.map((c, i) => (
        <Dot key={i} colorKey={c} />
      ))}
    </div>
  );
}

interface LegendItem {
  color: string;
  label: string;
}

function Legend({ items }: { items: LegendItem[] }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "8px 20px",
        justifyContent: "center",
        marginTop: 16,
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: item.color,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 13, color: "#555555" }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function ProgressDots({
  total,
  current,
}: {
  total: number;
  current: number;
}) {
  return (
    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            backgroundColor: i === current ? "#C8102E" : "#CCCCCC",
            transition: "background-color 0.2s",
          }}
        />
      ))}
    </div>
  );
}

function NavButtons({
  onBack,
  onNext,
  nextLabel = "Next →",
  hideBack = false,
}: {
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  hideBack?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 32,
        gap: 12,
      }}
    >
      {!hideBack ? (
        <button
          onClick={onBack}
          style={{
            padding: "10px 22px",
            background: "transparent",
            border: "1.5px solid #1A1A2E",
            color: "#1A1A2E",
            borderRadius: 6,
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          ← Back
        </button>
      ) : (
        <div />
      )}
      <button
        onClick={onNext}
        style={{
          padding: "10px 28px",
          background: "#C8102E",
          border: "none",
          color: "#FFFFFF",
          borderRadius: 6,
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
        }}
        onMouseEnter={(e) =>
          ((e.target as HTMLButtonElement).style.background = "#a50d25")
        }
        onMouseLeave={(e) =>
          ((e.target as HTMLButtonElement).style.background = "#C8102E")
        }
      >
        {nextLabel}
      </button>
    </div>
  );
}

function Highlight({
  children,
  color = "#C8102E",
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <span style={{ color, fontWeight: 700 }}>
      {children}
    </span>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "#FFFFFF",
        borderRadius: 12,
        padding: "32px 36px",
        boxShadow: "0 1px 6px rgba(0,0,0,0.07)",
        width: "100%",
      }}
    >
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid #E5E5E5",
        borderRadius: 10,
        padding: "20px 24px",
        flex: 1,
        minWidth: 140,
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 12, color: "#555555", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: "#C8102E", lineHeight: 1 }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 12, color: "#888", marginTop: 4 }}>{sub}</div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function LifeInMonths() {
  const [step, setStep] = useState(0);
  const [age, setAge] = useState(22);
  const [ageInput, setAgeInput] = useState("22");
  const [phoneHrs, setPhoneHrs] = useState(4);

  const monthsLeft = getMonthsLeft(age);
  const alloc = getAllocations(age);
  const freeMonths = alloc.free;
  const phoneMonths = getPhoneMonths(age, phoneHrs);

  const dots = buildDotColors(age, step === 0 ? 0 : step, phoneHrs);

  const TOTAL_STEPS = 10; // 0..9

  function next() {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }
  function back() {
    setStep((s) => Math.max(s - 1, 0));
  }

  const baseLegend: LegendItem[] = [
    { color: "#E0E0E0", label: "Already lived" },
  ];

  function getLegend(): LegendItem[] {
    const items: LegendItem[] = [...baseLegend];
    if (step >= 2) items.push({ color: COLORS.sleep.bg, label: `Sleep (${alloc.sleep} mo / ${yrs(alloc.sleep)} yrs)` });
    if (step >= 3) items.push({ color: COLORS.work.bg, label: `Work (${alloc.work} mo / ${yrs(alloc.work)} yrs)` });
    if (step >= 4) items.push({ color: COLORS.food.bg, label: `Food & commuting (${alloc.food + alloc.commute} mo / ${yrs(alloc.food + alloc.commute)} yrs)` });
    if (step >= 5) items.push({ color: COLORS.chores.bg, label: `Chores & hygiene (${alloc.chores} mo / ${yrs(alloc.chores)} yrs)` });
    if (step >= 6) items.push({ color: COLORS.free.bg, label: `Free time (${freeMonths} mo / ${yrs(freeMonths)} yrs)` });
    if (step >= 8) items.push({ color: COLORS.phone.bg, label: `Phone (${phoneMonths} mo / ${yrs(phoneMonths)} yrs)` });
    return items;
  }

  // ── Screen 0: Age input ───────────────────────────────────────────────────
  if (step === 0) {
    return (
      <PageShell>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", flex: 1, padding: "40px 16px" }}>
          <div style={{ width: "100%", maxWidth: 480 }}>
            <Card>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A1A2E", marginBottom: 8 }}>
                How old are you?
              </h2>
              <p style={{ fontSize: 15, color: "#555555", marginBottom: 28, lineHeight: 1.6 }}>
                We'll use a life expectancy of <strong>948 months</strong> (79 years) to show you exactly how your time is spent.
              </p>
              <label style={{ display: "block", fontSize: 13, color: "#555555", marginBottom: 6, fontWeight: 500 }}>
                Your current age
              </label>
              <input
                type="number"
                min={1}
                max={72}
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  fontSize: 18,
                  fontWeight: 600,
                  border: "1.5px solid #CCCCCC",
                  borderRadius: 8,
                  outline: "none",
                  color: "#1A1A2E",
                  marginBottom: 24,
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#C8102E")}
                onBlur={(e) => (e.target.style.borderColor = "#CCCCCC")}
              />
              <button
                onClick={() => {
                  const parsed = parseInt(ageInput, 10);
                  if (!isNaN(parsed) && parsed >= 1 && parsed <= 100) {
                    setAge(parsed);
                    next();
                  }
                }}
                style={{
                  width: "100%",
                  padding: "14px",
                  background: "#C8102E",
                  border: "none",
                  color: "#FFFFFF",
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
                onMouseEnter={(e) =>
                  ((e.target as HTMLButtonElement).style.background = "#a50d25")
                }
                onMouseLeave={(e) =>
                  ((e.target as HTMLButtonElement).style.background = "#C8102E")
                }
              >
                Let's see it →
              </button>
            </Card>
          </div>
        </div>
        <Footer />
      </PageShell>
    );
  }

  // ── Screen 7: Phone input ─────────────────────────────────────────────────
  if (step === 7) {
    return (
      <PageShell>
        <MainContent>
          <ProgressDots total={TOTAL_STEPS} current={step} />
          <div style={{ height: 24 }} />

          <Card>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A1A2E", marginBottom: 8 }}>
              One last question.
            </h2>
            <p style={{ fontSize: 15, color: "#555555", marginBottom: 8, lineHeight: 1.6 }}>
              How many hours a day do you spend on your phone?
            </p>
            <p style={{ fontSize: 13, color: "#888", marginBottom: 28 }}>
              The average American spends 4–5 hours. Be honest.
            </p>
            <label style={{ display: "block", fontSize: 13, color: "#555555", marginBottom: 6, fontWeight: 500 }}>
              Hours per day: <strong style={{ color: "#C8102E" }}>{phoneHrs}h</strong>
            </label>
            <input
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={phoneHrs}
              onChange={(e) => setPhoneHrs(parseFloat(e.target.value))}
              style={{ width: "100%", accentColor: "#C8102E", marginBottom: 8 }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#888", marginBottom: 24 }}>
              <span>0h</span>
              <span>6h</span>
              <span>12h</span>
            </div>
            <p style={{ fontSize: 14, color: "#555555", marginBottom: 28 }}>
              That's roughly{" "}
              <Highlight>{getPhoneMonths(age, phoneHrs)} months ({yrs(getPhoneMonths(age, phoneHrs))} yrs)</Highlight>{" "}
              of your remaining free time spent scrolling.
            </p>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <button
                onClick={back}
                style={{
                  padding: "10px 22px",
                  background: "transparent",
                  border: "1.5px solid #1A1A2E",
                  color: "#1A1A2E",
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                ← Back
              </button>
              <button
                onClick={next}
                style={{
                  padding: "10px 28px",
                  background: "#C8102E",
                  border: "none",
                  color: "#FFFFFF",
                  borderRadius: 8,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                  flex: 1,
                }}
                onMouseEnter={(e) =>
                  ((e.target as HTMLButtonElement).style.background = "#a50d25")
                }
                onMouseLeave={(e) =>
                  ((e.target as HTMLButtonElement).style.background = "#C8102E")
                }
              >
                Show me the truth →
              </button>
            </div>
          </Card>
        </MainContent>
        <Footer />
      </PageShell>
    );
  }

  // ── Screen 8: Final reveal ────────────────────────────────────────────────
  if (step === 8) {
    const remainingFree = freeMonths - phoneMonths;
    return (
      <PageShell>
        <MainContent>
          <ProgressDots total={TOTAL_STEPS} current={step} />
          <div style={{ height: 24 }} />

          <Card>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: "#1A1A2E", marginBottom: 6 }}>
              The full picture.
            </h2>
            <p style={{ fontSize: 15, color: "#555555", lineHeight: 1.6 }}>
              The <Highlight color="#C8102E">red dots</Highlight> are the months of free time you'll spend on your phone.
              That's <Highlight>{phoneMonths} months ({yrs(phoneMonths)} yrs)</Highlight> — gone to the abyss of the digital world , out of{" "}
              <Highlight>{freeMonths} months ({yrs(freeMonths)} yrs)</Highlight> total free time remaining.
            </p>
          </Card>

          <div style={{ height: 20 }} />

          {/* Dot grid */}
          <div style={{ background: "#FFFFFF", borderRadius: 12, padding: "28px 24px", boxShadow: "0 1px 6px rgba(0,0,0,0.07)" }}>
            <DotGrid dots={dots} />
            <Legend items={getLegend()} />
          </div>

          <div style={{ height: 20 }} />

          {/* Stat cards */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <StatCard label="Free months left" value={freeMonths} sub={`${yrs(freeMonths)} yrs after obligations`} />
            <StatCard label="Lost to phone" value={phoneMonths} sub={`${yrs(phoneMonths)} yrs at ${phoneHrs}h/day`} />
            <StatCard label="Truly yours" value={remainingFree} sub={`${yrs(remainingFree)} yrs to spend intentionally`} />
          </div>

          <div style={{ height: 20 }} />

          {/* Callout */}
          <div
            style={{
              background: "#FFFFFF",
              border: "2px solid #C8102E",
              borderRadius: 10,
              padding: "20px 24px",
            }}
          >
            <p style={{ fontSize: 15, color: "#1A1A2E", lineHeight: 1.7, margin: 0 }}>
              You have <Highlight>{remainingFree} months ({yrs(remainingFree)} yrs)</Highlight> of genuinely free time left in your life, assuming average life expectancy.
              {remainingFree < 50 ? " Every single month counts." : " Use them well and lets have the tough conversation of reclaiming your time. To help the younger generation live life off the phone, we have to lead by example :)"}
            </p>
          </div>

          <NavButtons onBack={back} onNext={() => { setStep(0); setAgeInput(String(age)); }} nextLabel="Start over" />
          <div style={{ textAlign: "center", marginTop: 16 }}>
            <button
              onClick={() => setStep(9)}
              style={{ background: "none", border: "none", color: "#C8102E", fontSize: 13, cursor: "pointer", textDecoration: "underline" }}
            >
              How I calculated this →
            </button>
          </div>
        </MainContent>
        <Footer />
      </PageShell>
    );
  }

  // ── Screen 9: Methodology & bibliography ─────────────────────────────────
  if (step === 9) {
    const calcRows = [
      {
        category: "Life expectancy baseline",
        assumption: `948 months total (79 years from birth). Your remaining months = 948 − (age × 12). At your age of ${age}, that is ${monthsLeft} months (${yrs(monthsLeft)} yrs) remaining.`,
        source: "CDC National Center for Health Statistics, U.S. Life Tables (2020)",
        url: "https://www.cdc.gov/nchs/data/nvsr/nvsr71/nvsr71-02.pdf",
      },
      {
        category: "Sleep",
        assumption: `8 hrs/day, every day. Formula: round(8 / 24 × remaining_months). At your age: round(8/24 × ${monthsLeft}) = ${alloc.sleep} months (${yrs(alloc.sleep)} yrs).`,
        source: "National Sleep Foundation Sleep Duration Recommendations (2015)",
        url: "https://www.sleepfoundation.org/how-sleep-works/how-much-sleep-do-we-really-need",
      },
      {
        category: "Work",
        assumption: `40 hrs/week (8 hrs/day × 5 days), applied only to remaining working-year calendar months between age 22 and 65. Working calendar months = (min(65, projected_end_age) − max(current_age, 22)) × 12. Then: round((5/7 × 8 / 24) × working_calendar_months) ≈ 23.8% of working-years time. At your age of ${age}: ${alloc.work} months (${yrs(alloc.work)} yrs).${age >= 65 ? " (Age ≥ 65 — working years complete, 0 months.)" : ""}`,
        source: "BLS American Time Use Survey (2022)",
        url: "https://www.bls.gov/tus/",
      },
      {
        category: "Eating & food prep",
        assumption: `1.5 hrs/day, every day. Formula: round(1.5 / 24 × remaining_months). At your age: ${alloc.food} months (${yrs(alloc.food)} yrs).`,
        source: "BLS American Time Use Survey (2022) — eating, drinking & food preparation",
        url: "https://www.bls.gov/tus/",
      },
      {
        category: "Commuting & driving",
        assumption: `1 hr/day, every day. Formula: round(1 / 24 × remaining_months). At your age: ${alloc.commute} months (${yrs(alloc.commute)} yrs).`,
        source: "US Census Bureau, American Community Survey Commuting Data (2022)",
        url: "https://www.census.gov/topics/employment/commuting.html",
      },
      {
        category: "Chores, errands & hygiene",
        assumption: `2 hrs/day, every day. Formula: round(2 / 24 × remaining_months). At your age: ${alloc.chores} months (${yrs(alloc.chores)} yrs).`,
        source: "BLS American Time Use Survey (2022) — household activities & personal care",
        url: "https://www.bls.gov/tus/",
      },
      {
        category: "Free time",
        assumption: `Everything left after all obligations. Formula: remaining_months − sleep − work − food − commute − chores. Free time also absorbs any rounding differences so the dot grid always sums exactly to remaining months. At your age: ${alloc.free} months (${yrs(alloc.free)} yrs).`,
        source: "",
        url: "",
      },
      {
        category: "Phone / screen time",
        assumption: `Your entered hours/day as a share of free waking time. Free waking hours = 24 − 8 (sleep) − 1.5 (food) − 1 (commute) − 2 (chores) = 11.5 hrs/day. Formula: round(free_months × min(your_hrs / 11.5, 1)). Capped at 100% of free time. At ${phoneHrs}h/day and your age of ${age}: ${phoneMonths} months (${yrs(phoneMonths)} yrs) of free time lost to phone.`,
        url: "",
      },
    ];

    const refs = [
      {
        text: "Sarin, S., O'Neill, J., Mäntylä, T., & Schultz, W. (2021). Striatal dopamine synthesis capacity reflects smartphone social activity. Scientific Reports, 11, 12721.",
        url: "https://doi.org/10.1038/s41598-021-91754-1",
      },
      {
        text: "Dores, A. R., Peixoto, M., Fernandes, C., Marques, A., & Barbosa, F. (2024). The effects of social feedback through the \"like\" feature on brain activity: A systematic review. Frontiers in Neuroscience, 18.",
        url: "https://doi.org/10.3389/fnins.2024.11719588",
      },
      {
        text: "Tereshchenko, S. Y. (2023). Neurobiological risk factors for problematic social media use as a specific form of Internet addiction. World Journal of Psychiatry, 13(5), 160–173.",
        url: "https://doi.org/10.5498/wjp.v13.i5.160",
      },
      {
        text: "Wadsley, M., Covey, J., & Ihssen, N. (2022). The predictive utility of reward-based motives underlying excessive and problematic social-networking-site use. Frontiers in Psychology, 13.",
        url: "https://doi.org/10.3389/fpsyg.2022.9483697",
      },
      {
        text: "American Psychological Association. (2022). Social media and youth mental health.",
        url: "https://www.apa.org/news/apa/2022/social-media-children-teens",
      },
    ];

    return (
      <PageShell>
        <MainContent>
          <ProgressDots total={TOTAL_STEPS} current={step} />
          <div style={{ height: 24 }} />

          <Card>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: "#1A1A2E", marginBottom: 6 }}>
              How we calculated this
            </h2>
            <p style={{ fontSize: 14, color: "#555555", lineHeight: 1.6, margin: 0 }}>
              Every number in this tool is derived from a published source. Here's exactly what we assumed and why.
            </p>
          </Card>

          <div style={{ height: 20 }} />

          {/* Section 1 */}
          <div style={{ background: "#FFFFFF", borderRadius: 12, padding: "28px 28px", boxShadow: "0 1px 6px rgba(0,0,0,0.07)" }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1A1A2E", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              The calculations
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {calcRows.map((row) => (
                <div
                  key={row.category}
                  style={{
                    border: "1px solid #E5E5E5",
                    borderRadius: 8,
                    padding: "14px 16px",
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#1A1A2E", marginBottom: 4 }}>
                    {row.category}
                  </div>
                  <div style={{ fontSize: 13, color: "#555555", lineHeight: 1.5, marginBottom: row.source ? 6 : 0 }}>
                    {row.assumption}
                  </div>
                  {row.source && (
                    row.url ? (
                      <a
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: 12, color: "#C8102E", textDecoration: "none" }}
                      >
                        {row.source} ↗
                      </a>
                    ) : (
                      <div style={{ fontSize: 12, color: "#AAAAAA" }}>{row.source}</div>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 2 */}
          <div style={{ background: "#FFFFFF", borderRadius: 12, padding: "28px 28px", boxShadow: "0 1px 6px rgba(0,0,0,0.07)" }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: "#1A1A2E", marginBottom: 16, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Academic references
            </h3>
            <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              {refs.map((ref, i) => (
                <li key={i} style={{ fontSize: 13, color: "#666666", lineHeight: 1.6 }}>
                  {ref.text}{" "}
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#C8102E", textDecoration: "none", wordBreak: "break-all" }}
                  >
                    {ref.url} ↗
                  </a>
                </li>
              ))}
            </ol>
          </div>

          <div style={{ height: 20 }} />

          {/* Disclaimer */}
          <p style={{ fontSize: 12, color: "#AAAAAA", textAlign: "center", lineHeight: 1.6 }}>
            This tool is for educational purposes. Individual results will vary based on lifestyle, occupation, and geography.
          </p>

          {/* Back only */}
          <div style={{ marginTop: 24 }}>
            <button
              onClick={() => setStep(8)}
              style={{
                padding: "10px 22px",
                background: "transparent",
                border: "1.5px solid #1A1A2E",
                color: "#1A1A2E",
                borderRadius: 6,
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              ← Back
            </button>
          </div>
        </MainContent>
        <Footer />
      </PageShell>
    );
  }

  // ── Screens 1–6: Progressive dot reveal ──────────────────────────────────
  const BLS_SOURCE = (
    <p style={{ fontSize: 12, color: "#AAAAAA", marginTop: 10, marginBottom: 0 }}>
      Source: BLS American Time Use Survey
    </p>
  );
  const NSF_SOURCE = (
    <p style={{ fontSize: 12, color: "#AAAAAA", marginTop: 10, marginBottom: 0 }}>
      Source: National Sleep Foundation
    </p>
  );
  const BLS_CENSUS_SOURCE = (
    <p style={{ fontSize: 12, color: "#AAAAAA", marginTop: 10, marginBottom: 0 }}>
      Source: BLS American Time Use Survey; US Census Bureau
    </p>
  );

  const screenContent: Record<number, { heading: React.ReactNode; sub: React.ReactNode; source?: React.ReactNode }> = {
    1: {
      heading: (
        <>
          If you're <Highlight>{age}</Highlight>, you have{" "}
          <Highlight>{monthsLeft} months ({yrs(monthsLeft)} yrs)</Highlight> left.
        </>
      ),
      sub: (
        <>
          Each dot is one month. The grayed dots are months you've already lived.
          The empty circles ahead — that's all you have.
        </>
      ),
    },
    2: {
      heading: (
        <>
          First, <Highlight color={COLORS.sleep.bg}>{alloc.sleep} months ({yrs(alloc.sleep)} yrs)</Highlight> will be spent sleeping.
        </>
      ),
      sub: (
        <>
          Adults average 8 hours of sleep per night. Sleep is non-negotiable —
          it's the single largest category of time in any human life.
        </>
      ),
      source: NSF_SOURCE,
    },
    3: {
      heading: age >= 65 ? (
        <>
          You've already completed your working years.
        </>
      ) : (
        <>
          Then <Highlight color={COLORS.work.bg}>{alloc.work} months ({yrs(alloc.work)} yrs)</Highlight> at work.
        </>
      ),
      sub: age >= 65 ? (
        <>
          Retirement means no more months lost to the job. That time is yours now.
        </>
      ) : (
        <>
          Assuming a standard 40-hour week (5 days × 8 hrs) from age 22 to 65.
          That's the job only at 5 days a week and a strict 8 hours a day (and I know most of us work more than that)
        </>
      ),
      source: age >= 65 ? undefined : BLS_SOURCE,
    },
    4: {
      heading: (
        <>
          Add <Highlight color={COLORS.food.bg}>{alloc.food + alloc.commute} months ({yrs(alloc.food + alloc.commute)} yrs)</Highlight> for eating, cooking & commuting.
        </>
      ),
      sub: (
        <>
          Americans spend about 1.5 hours a day on meals and food prep, plus
          another hour getting around. Small daily numbers compound into years.
        </>
      ),
      source: BLS_CENSUS_SOURCE,
    },
    5: {
      heading: (
        <>
          And <Highlight color={COLORS.chores.bg}>{alloc.chores} months ({yrs(alloc.chores)} yrs)</Highlight> on chores & hygiene.
        </>
      ),
      sub: (
        <>
          Cleaning, laundry, errands, grooming. About 2 hours a day — the invisible
          overhead of just existing.
        </>
      ),
      source: BLS_SOURCE,
    },
    6: {
      heading: (
        <>
          That leaves <Highlight color={COLORS.free.bg}>{freeMonths} months ({yrs(freeMonths)} yrs)</Highlight> of free time.
        </>
      ),
      sub: (
        <>
          {freeMonths} months ({yrs(freeMonths)} yrs) for hobbies, relationships, travel, growth — everything that
          makes life yours. Now let's see what you're doing with them.
        </>
      ),
    },
  };

  const content = screenContent[step];

  return (
    <PageShell>
      <MainContent>
        <ProgressDots total={TOTAL_STEPS} current={step} />
        <div style={{ height: 24 }} />

        <Card>
          <h2 style={{ fontSize: 21, fontWeight: 700, color: "#1A1A2E", marginBottom: 10, lineHeight: 1.4 }}>
            {content.heading}
          </h2>
          <p style={{ fontSize: 15, color: "#555555", lineHeight: 1.7, margin: 0 }}>
            {content.sub}
          </p>
          {content.source}
        </Card>

        <div style={{ height: 20 }} />

        <div style={{ background: "#FFFFFF", borderRadius: 12, padding: "28px 24px", boxShadow: "0 1px 6px rgba(0,0,0,0.07)" }}>
          <DotGrid dots={dots} />
          <Legend items={getLegend()} />
        </div>

        <NavButtons
          onBack={back}
          onNext={next}
          hideBack={step === 1}
        />
      </MainContent>
      <Footer />
    </PageShell>
  );
}

// ── Layout helpers ─────────────────────────────────────────────────────────────
function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: "#F5F5F5", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header
        style={{
          background: "#1A1A2E",
          padding: "0 24px",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ width: 180 }} />
        <div style={{ position: "relative", display: "inline-block" }}>
          <span style={{ color: "#FFFFFF", fontSize: 18, fontWeight: 700, letterSpacing: "0.01em" }}>
            Your Phones Impact
          </span>
          <div
            style={{
              position: "absolute",
              bottom: -4,
              left: 0,
              width: "100%",
              height: 2.5,
              background: "#C8102E",
              borderRadius: 2,
            }}
          />
        </div>
        <div style={{ width: 180, textAlign: "right" }}>
          <span style={{ color: "#555577", fontSize: 11, fontStyle: "italic" }}>
            Made by Talha Rafique for the EPIC team
          </span>
        </div>
      </header>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}

function MainContent({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        maxWidth: 760,
        margin: "0 auto",
        width: "100%",
        padding: "40px 16px",
        flex: 1,
      }}
    >
      {children}
    </div>
  );
}

function Footer() {
  return (
    <footer
      style={{
        textAlign: "center",
        padding: "16px",
        fontSize: 12,
        color: "#AAAAAA",
        flexShrink: 0,
      }}
    >
      By Talha Rafique
    </footer>
  );
}
