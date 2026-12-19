const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "script.js"), "utf8");
const elements = { startDay: {}, startTime: {}, income: {}, result: {} };
const frozen = new Date(2026, 11, 19, 1, 30, 0);
class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : [frozen.getTime()])); }
}
const context = vm.createContext({ Date: FixedDate, document: { getElementById: id => elements[id] } });
vm.runInContext(source, context);
const fn = context.calculateHourly;
let count = 0;
function check(label, test) { test(); count++; console.log("PASS", label); }
const date = (hour, min, sec = 0) => new Date(2026, 11, 19, hour, min, sec);
function success(day, time, income, now, minutes, hourly) {
  const x = fn(day, time, income, now);
  assert.equal(x.error, undefined); assert.equal(x.elapsedMinutes, minutes); assert.equal(x.hourly, hourly);
}
function failure(day, time, income, now, match) {
  const x = fn(day, time, income, now);
  assert.match(x.error, match); assert.equal(x.hourly, undefined);
}
check("same-day original calculation 2600/6.5 = 400", () => success("today","07:30","2600",date(14,0),390,400));
check("afternoon shift 2000/5 = 400", () => success("today","15:30","2000",date(20,30),300,400));
check("midnight 23:30 to 01:30 = 2 hours", () => success("yesterday","23:30","800",date(1,30),120,400));
check("midnight exactly 00:00", () => success("yesterday","23:00","400",date(0,0),60,400));
check("today 00:00 valid", () => success("today","00:00","300",date(1,30),90,200));
check("zero revenue valid", () => success("today","07:30","0",date(8,30),60,0));
check("rounded fractional gross hourly", () => success("today","07:30","1001",date(10,30),180,334));
check("one-minute elapsed valid", () => success("today","07:30","10",date(7,31),1,600));
check("same minute rejects divide by zero", () => failure("today","07:30","800",date(7,30,59),/未滿/));
check("future time today rejected", () => failure("today","23:30","800",date(1,30),/晚於現在/));
check("yesterday beyond 24h rejected", () => failure("yesterday","07:30","800",date(14,0),/超過 24/));
check("exactly 24h accepted", () => success("yesterday","01:30","2400",date(1,30),1440,100));
check("24h plus seconds rejected", () => failure("yesterday","01:30","2400",date(1,30,1),/超過 24/));
check("missing time rejected", () => failure("today","","800",date(1,30),/請輸入/));
check("empty revenue rejected", () => failure("today","00:30","  ",date(1,30),/請輸入/));
check("negative revenue rejected", () => failure("today","00:30","-1",date(1,30),/非負/));
check("invalid numeric revenue rejected", () => failure("today","00:30","abc",date(1,30),/非負/));
check("nonfinite revenue rejected", () => failure("today","00:30","1e309",date(1,30),/非負/));
check("invalid time rejected", () => failure("today","25:00","800",date(1,30),/無效/));
check("invalid day rejected", () => failure("other","00:30","800",date(1,30),/無效/));
check("oversize hourly rejected", () => failure("today","01:29",String(Number.MAX_SAFE_INTEGER),date(1,30),/超出/));
check("UI: cross-midnight calculate and duration", () => {
  elements.startDay.value = "yesterday"; elements.startTime.value = "23:30"; elements.income.value = "800";
  context.calculate(); assert.match(elements.result.textContent, /NT\$ 400／小時（歷時 2 小時 0 分）/);
});
check("UI: previous valid result removed after invalid input", () => {
  elements.startDay.value = "today"; context.calculate(); assert.match(elements.result.textContent,/晚於現在/);
  assert.doesNotMatch(elements.result.textContent,/NT\$ 400/);
});
console.log(`${count}/${count} checks passed`);
