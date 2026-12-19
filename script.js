// Calculate gross revenue per elapsed shift hour, without assuming an earlier date.
function calculateHourly(startDay, startTime, incomeText, now = new Date()) {
  if (!startTime || String(incomeText).trim() === "") {
    return { error: "請輸入開始時間與營收。" };
  }
  if (!["today", "yesterday"].includes(startDay) ||
      !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(startTime)) {
    return { error: "開始日期或時間無效。" };
  }
  const income = Number(incomeText);
  if (!Number.isFinite(income) || income < 0 || income > Number.MAX_SAFE_INTEGER) {
    return { error: "營收必須是有效的非負金額。" };
  }

  const [hours, minutes] = startTime.split(":").map(Number);
  const start = new Date(now.getTime());
  if (startDay === "yesterday") start.setDate(start.getDate() - 1);
  start.setHours(hours, minutes, 0, 0);
  const elapsed = now.getTime() - start.getTime();
  if (elapsed < 0) {
    return { error: "開始時間晚於現在；若昨天開工，請改選昨天。" };
  }
  const elapsedMinutes = Math.floor(elapsed / 60000);
  if (elapsedMinutes === 0) {
    return { error: "開始未滿 1 分鐘，請稍後再算。" };
  }
  if (elapsed > 24 * 60 * 60000) {
    return { error: "班次超過 24 小時，請確認開始日期與時間。" };
  }

  const hourly = Math.round(income * 60 / elapsedMinutes);
  if (!Number.isSafeInteger(hourly)) {
    return { error: "計算結果超出有效金額範圍。" };
  }
  return { elapsedMinutes, hourly };
}

function calculate() {
  const result = calculateHourly(
    document.getElementById("startDay").value,
    document.getElementById("startTime").value,
    document.getElementById("income").value
  );
  const output = document.getElementById("result");
  if (result.error) {
    output.textContent = result.error;
    return;
  }
  const h = Math.floor(result.elapsedMinutes / 60);
  const m = result.elapsedMinutes % 60;
  output.textContent = `毛時薪 NT$ ${result.hourly.toLocaleString("zh-TW")}／小時（歷時 ${h} 小時 ${m} 分）`;
}
