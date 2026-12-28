/* 瑞数 6 最小沙箱（rs 项目）*/

const vm = require("vm");
const fs = require("fs");
const path = require("path");

const DIR = __dirname;
const cfgPath = process.argv[2] || path.join(DIR, "cfg.json");
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
const profile = JSON.parse(fs.readFileSync(path.join(DIR, "profiles", "win-chrome.json"), "utf8"));
const envCode = fs.readFileSync(path.join(DIR, "env.js"), "utf8");
const tsCode = fs.readFileSync(path.join(DIR, "ts.js"), "utf8");
const vmpCode = fs.readFileSync(path.join(DIR, "vmp.js"), "utf8");

// 瑞数在定时器回调里偶尔抛内部错（不影响已生成的 cookie），先兜住不让进程崩
process.on("uncaughtException", (e) => console.log("[uncaughtException]", e.message));
process.on("unhandledRejection", (e) => console.log("[unhandledRejection]", (e && e.message) || e));

const seedNames = Object.keys(cfg.cookies || {});

// 沙箱只给 console + 两个 JSON 字符串 + 定时器；其余环境都在 env.js 里 避免污染环境
const sb = {
  console,
  __CFG_JSON__: JSON.stringify(cfg),
  __PROFILE_JSON__: JSON.stringify(profile),
  setTimeout, clearTimeout, setInterval, clearInterval,
};
const ctx = vm.createContext(sb);

function run(name, code) {
  try {
    vm.runInContext(code, ctx, { filename: name, timeout: 8000 });
    console.log("OK   ", name);
    return true;
  } catch (e) {
    console.log("ERR  ", name, "->", e.message);
    const frames = String(e.stack || "").split("\n").filter((x) => x.trim().startsWith("at "))
      .slice(0, 6).map((x) => x.trim().slice(0, 160));
    if (frames.length) console.log("      " + frames.join("\n      "));
    return false;
  }
}

if (!run("env.js", envCode)) process.exit(1);
run("ts.js", tsCode);
run("vmp.js", vmpCode);

function jarString() {
  const jar = ctx.__JAR__ || {};
  return Object.keys(jar).map((k) => k + "=" + jar[k]).join("; ");
}
function ready() {
  const jar = ctx.__JAR__ || {};
  if (cfg.t_cookie && jar[cfg.t_cookie]) return true;
  for (const k of Object.keys(jar)) {
    if (!seedNames.includes(k) && jar[k] && String(jar[k]).length >= 8) return true;
  }
  return false;
}
function finish(ok) {
  console.log((ok ? "__COOKIES__" : "__NOCOOKIE__") + jarString() + "__END__");
  process.exit(ok ? 0 : 2);
}

// 轮询等 T 出现
const t0 = Date.now();
const timer = setInterval(() => {
  if (ready()) { clearInterval(timer); finish(true); return; }
  if (Date.now() - t0 > (cfg.timeout_ms || 3000)) { clearInterval(timer); finish(false); }
}, 50);
