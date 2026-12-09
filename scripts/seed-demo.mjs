#!/usr/bin/env node
// Seeds a local RunTribe API with demo data (users, groups, group runs,
// RSVPs, chat, individual runs, shoes, challenges).
//
// Usage: API_URL=http://localhost:5071 node scripts/seed-demo.mjs
//
// Only point this at a local/dev database. It creates accounts with a
// shared, publicly known password.

const API = process.env.API_URL || "http://localhost:5071";
const PASSWORD = "DemoRun2026!";

export const DEMO_USER = { email: "demo@runtribe.test", password: PASSWORD, name: "Jordan Rivera" };
const OTHERS = [
  { email: "maya@runtribe.test", name: "Maya Chen" },
  { email: "sam@runtribe.test", name: "Sam Okafor" },
  { email: "lena@runtribe.test", name: "Lena Brooks" },
];

const RUNNER_IMG = "/uploads/groups/0035f738-00c9-4714-9341-0155e510c92b.jpg";
const SHOE_IMG = "/uploads/groups/32a918c8-69c4-42cd-aea8-8fdbdbca353e.jpg";

async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}
const q = (email) => `userEmail=${encodeURIComponent(email)}`;

const days = (n, hour = 7) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

async function register(u) {
  try {
    await call("POST", "/api/auth/register", { email: u.email, password: PASSWORD, name: u.name });
  } catch (e) {
    if (!/already/i.test(e.message)) throw e;
  }
}

async function main() {
  for (const u of [DEMO_USER, ...OTHERS]) await register(u);
  const [maya, sam, lena] = OTHERS;

  // Groups owned by others, so the demo user can discover and join them.
  const riverside = await call("POST", `/api/groups?${q(maya.email)}`, {
    name: "Riverside Dawn Patrol",
    description: "Easy-paced sunrise miles along the river trail. All paces welcome, nobody gets dropped.",
    location: "Riverside Park, Austin TX",
    imageUrl: RUNNER_IMG,
  });
  const track = await call("POST", `/api/groups?${q(sam.email)}`, {
    name: "Tuesday Track Club",
    description: "Weekly interval sessions at the high school track. Bring water and a watch.",
    location: "Eastside Stadium Track",
    imageUrl: RUNNER_IMG,
  });
  await call("POST", `/api/groups?${q(lena.email)}`, {
    name: "Trail Tribe",
    description: "Weekend trail adventures. Expect hills, mud and coffee afterwards.",
    location: "Greenbelt Trailhead",
    imageUrl: RUNNER_IMG,
  });

  for (const u of [sam, lena]) await call("POST", `/api/groups/${riverside.id}/join?${q(u.email)}`);
  await call("POST", `/api/groups/${riverside.id}/join?${q(DEMO_USER.email)}`);

  const longRun = await call("POST", `/api/groupruns?${q(maya.email)}`, {
    title: "Saturday Long Run",
    content: "10 miles conversational pace. Water stop at mile 5. Coffee after!",
    groupId: riverside.id,
    runDateTime: days(3, 7),
    runLocation: "Riverside Park Boathouse",
    pace: "9:30 /mi",
    distance: "10 mi",
  });
  await call("POST", `/api/groupruns?${q(maya.email)}`, {
    title: "Sunrise Shakeout",
    content: "Short and easy 3 miler to start the week.",
    groupId: riverside.id,
    runDateTime: days(5, 6),
    runLocation: "Riverside Park Boathouse",
    pace: "10:00 /mi",
    distance: "3 mi",
  });
  await call("POST", `/api/groupruns?${q(sam.email)}`, {
    title: "8 x 400m Repeats",
    content: "Warm up 1 mile, 8x400 with 90s rest, cool down.",
    groupId: track.id,
    runDateTime: days(2, 18),
    runLocation: "Eastside Stadium Track",
    pace: "Goal 5K pace",
    distance: "5 mi",
  });

  for (const u of [sam, lena]) {
    await call("POST", `/api/runattendance?${q(u.email)}`, { groupRunId: longRun.id, status: "Going" });
  }
  await call("POST", `/api/comments?${q(sam.email)}`, { runId: longRun.id, content: "Count me in! Bringing extra gels." });

  const chat = [
    [maya, "Morning crew! Route for Saturday is posted 🏃"],
    [sam, "Legs are still sore from track night but I'll be there"],
    [lena, "Anyone want to carpool from downtown?"],
  ];
  for (const [u, content] of chat) {
    await call("POST", `/api/messages/group/${riverside.id}?${q(u.email)}`, { content });
  }

  // Demo user's shoes and run log.
  await call("POST", `/api/shoe?${q(DEMO_USER.email)}`, {
    name: "Daily Trainer", brand: "Asics", startingMiles: 42, maxMiles: 400, imageUrl: SHOE_IMG,
  });
  await call("POST", `/api/shoe?${q(DEMO_USER.email)}`, {
    name: "Race Day Flyer", brand: "Saucony", startingMiles: 12, maxMiles: 300,
  });

  const runs = [
    ["Easy recovery jog", -1, 3.1, 1860, "Riverside Park"],
    ["Tempo Tuesday", -3, 5.0, 2490, "Eastside Track"],
    ["Hill repeats", -5, 4.2, 2400, "Greenbelt"],
    ["Long run", -7, 9.0, 5340, "Riverside Park"],
    ["Lunch loop", -9, 3.8, 2100, "Downtown"],
  ];
  for (const [title, d, distance, duration, location] of runs) {
    const paceSec = Math.round(duration / distance);
    await call("POST", `/api/individualruns?${q(DEMO_USER.email)}`, {
      title, runDate: days(d, 7), distance, duration, location,
      pace: `${Math.floor(paceSec / 60)}:${String(paceSec % 60).padStart(2, "0")}`,
      weather: "Sunny", temperature: "64°F",
    });
  }

  await call("POST", `/api/challenge?${q(maya.email)}`, {
    title: "December 100",
    description: "Run 100 miles before the new year.",
    type: 1,
    requiredDistancePerDay: 100,
    startDate: days(-7, 0),
    endDate: days(23, 23),
    isPublic: true,
  });
  await call("POST", `/api/challenge?${q(lena.email)}`, {
    title: "Run Streak: 2 Miles a Day",
    description: "At least 2 miles every day for 30 days.",
    type: 0,
    requiredDistancePerDay: 2,
    startDate: days(-2, 0),
    endDate: days(28, 23),
    isPublic: true,
  });

  console.log(`Seeded demo data. Log in as ${DEMO_USER.email} / ${PASSWORD}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
