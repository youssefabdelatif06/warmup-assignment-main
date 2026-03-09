const fs = require("fs");

// ============================================================
// Function 1: getShiftDuration(startTime, endTime)
// startTime: (typeof string) formatted as hh:mm:ss am or hh:mm:ss pm
// endTime: (typeof string) formatted as hh:mm:ss am or hh:mm:ss pm
// Returns: string formatted as h:mm:ss
// ============================================================

   function getShiftDuration(startTime, endTime) {

  function toSeconds(t) {
    let [time, period] = t.trim().split(" ");
    let [h, m, s] = time.split(":").map(Number);

    if (period === "pm" && h !== 12) h += 12;
    if (period === "am" && h === 12) h = 0;

    return h * 3600 + m * 60 + s;
  }

  const start = toSeconds(startTime);
  const end = toSeconds(endTime);

  const diff = end - start;

  const h = Math.floor(diff / 3600);
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const s = String(diff % 60).padStart(2, "0");

  return `${h}:${m}:${s}`;
}

// ============================================================
// Function 2: getIdleTime(startTime, endTime)
// startTime: (typeof string) formatted as hh:mm:ss am or hh:mm:ss pm
// endTime: (typeof string) formatted as hh:mm:ss am or hh:mm:ss pm
// Returns: string formatted as h:mm:ss
// ============================================================
function getIdleTime(startTime, endTime) {

  function toSeconds(t) {
    let [time, period] = t.trim().split(" ");
    let [h, m, s] = time.split(":").map(Number);

    if (period === "pm" && h !== 12) h += 12;
    if (period === "am" && h === 12) h = 0;

    return h * 3600 + m * 60 + s;
  }

  const start = toSeconds(startTime);
  const end = toSeconds(endTime);

  const startDelivery = 8 * 3600;
  const endDelivery = 22 * 3600;

  let idle = 0;

  if (start < startDelivery) idle += Math.min(end, startDelivery) - start;
  if (end > endDelivery) idle += end - Math.max(start, endDelivery);

  const h = Math.floor(idle / 3600);
  const m = String(Math.floor((idle % 3600) / 60)).padStart(2, "0");
  const s = String(idle % 60).padStart(2, "0");

  return `${h}:${m}:${s}`;
}


// ============================================================
// Function 3: getActiveTime(shiftDuration, idleTime)
// shiftDuration: (typeof string) formatted as h:mm:ss
// idleTime: (typeof string) formatted as h:mm:ss
// Returns: string formatted as h:mm:ss
// ============================================================
function getActiveTime(shiftDuration, idleTime) {

  function toSeconds(t) {
    const [h, m, s] = t.split(":").map(Number);
    return h * 3600 + m * 60 + s;
  }

  const shift = toSeconds(shiftDuration);
  const idle = toSeconds(idleTime);

  const active = shift - idle;

  const h = Math.floor(active / 3600);
  const m = Math.floor((active % 3600) / 60);
  const s = active % 60;

  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");

  return `${h}:${mm}:${ss}`;
}

// ============================================================
// Function 4: metQuota(date, activeTime)
// date: (typeof string) formatted as yyyy-mm-dd
// activeTime: (typeof string) formatted as h:mm:ss
// Returns: boolean
// ============================================================
function metQuota(date, activeTime) {

  function toSeconds(t) {
    const [h, m, s] = t.split(":").map(Number);
    return h*3600 + m*60 + s;
  }

  const active = toSeconds(activeTime);

  let required;

  if (date >= "2025-04-10" && date <= "2025-04-30") {
    required = 6 * 3600;
  } else {
    required = (8 * 3600) + (24 * 60);
  }

  return active >= required;
}
// ============================================================
// Function 5: addShiftRecord(textFile, shiftObj)
// textFile: (typeof string) path to shifts text file
// shiftObj: (typeof object) has driverID, driverName, date, startTime, endTime
// Returns: object with 10 properties or empty object {}
// ============================================================
function addShiftRecord(textFile, shiftObj) {

  const data = fs.readFileSync(textFile, "utf8").trim();
  const lines = data ? data.split("\n") : [];

  for (let line of lines) {
    const parts = line.split(",");
    const driverID = parts[0];
    const date = parts[2];

    if (driverID === shiftObj.driverID && date === shiftObj.date) {
      return {};
    }
  }

  const shiftDuration = getShiftDuration(shiftObj.startTime, shiftObj.endTime);
  const idleTime = getIdleTime(shiftObj.startTime, shiftObj.endTime);
  const activeTime = getActiveTime(shiftDuration, idleTime);
  const quotaMet = metQuota(shiftObj.date, activeTime);

  const newRecord = {
    driverID: shiftObj.driverID,
    driverName: shiftObj.driverName,
    date: shiftObj.date,
    startTime: shiftObj.startTime,
    endTime: shiftObj.endTime,
    shiftDuration: shiftDuration,
    idleTime: idleTime,
    activeTime: activeTime,
    metQuota: quotaMet,
    hasBonus: false
  };

  const newLine = [
    newRecord.driverID,
    newRecord.driverName,
    newRecord.date,
    newRecord.startTime,
    newRecord.endTime,
    newRecord.shiftDuration,
    newRecord.idleTime,
    newRecord.activeTime,
    newRecord.metQuota,
    newRecord.hasBonus
  ].join(",");

  fs.appendFileSync(textFile, (lines.length ? "\n" : "") + newLine);

  return newRecord;
}
// ============================================================
// Function 6: setBonus(textFile, driverID, date, newValue)
// textFile: (typeof string) path to shifts text file
// driverID: (typeof string)
// date: (typeof string) formatted as yyyy-mm-dd
// newValue: (typeof boolean)
// Returns: nothing (void)
// ============================================================
function setBonus(textFile, driverID, date, newValue) {

  const data = fs.readFileSync(textFile, "utf8").trim();
  const lines = data.split("\n");

  for (let i = 0; i < lines.length; i++) {
    let parts = lines[i].split(",");

    if (parts[0] === driverID && parts[2] === date) {
      parts[9] = String(newValue);
      lines[i] = parts.join(",");
    }
  }

  fs.writeFileSync(textFile, lines.join("\n"));
}

function countBonusPerMonth(textFile, driverID, month) {

  const data = fs.readFileSync(textFile, "utf8").trim();
  if (!data) return -1;

  const lines = data.split("\n");

  let count = 0;
  let found = false;

  const targetMonth = Number(month);

  for (let line of lines) {
    const parts = line.split(",");

    const id = parts[0];
    const date = parts[2];
    const bonus = parts[9];

    if (id === driverID) {
      found = true;

      const recordMonth = Number(date.split("-")[1]);

      if (recordMonth === targetMonth && bonus === "true") {
        count++;
      }
    }
  }

  if (!found) return -1;

  return count;
}

function getTotalActiveHoursPerMonth(textFile, driverID, month) {

  const data = fs.readFileSync(textFile, "utf8").trim();
  if (!data) return "0:00:00";

  const lines = data.split("\n");

  let totalSeconds = 0;

  const targetMonth = Number(month);

  function toSeconds(t) {
    const [h, m, s] = t.split(":").map(Number);
    return h*3600 + m*60 + s;
  }

  for (let line of lines) {

    const parts = line.split(",");

    const id = parts[0];
    const date = parts[2];
    const activeTime = parts[7];

    if (id === driverID) {

      const recordMonth = Number(date.split("-")[1]);

      if (recordMonth === targetMonth) {
        totalSeconds += toSeconds(activeTime);
      }

    }

  }

  const h = Math.floor(totalSeconds/3600);
  const m = String(Math.floor((totalSeconds%3600)/60)).padStart(2,"0");
  const s = String(totalSeconds%60).padStart(2,"0");

  return `${h}:${m}:${s}`;
}

function getRequiredHoursPerMonth(textFile, rateFile, bonusCount, driverID, month) {

  const shiftsData = fs.readFileSync(textFile, "utf8").trim();
  const rateData = fs.readFileSync(rateFile, "utf8").trim();

  const shifts = shiftsData.split("\n");
  const rates = rateData.split("\n");

  let dayOff = "";

  for (let line of rates) {
    const parts = line.split(",");
    if (parts[0] === driverID) {
      dayOff = parts[1];
    }
  }

  let totalSeconds = 0;
  const targetMonth = Number(month);

  function getDayName(dateStr) {
    const date = new Date(dateStr);
    const days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    return days[date.getDay()];
  }

  for (let line of shifts) {

    const parts = line.split(",");
    const id = parts[0];
    const date = parts[2];

    if (id === driverID) {

      const recordMonth = Number(date.split("-")[1]);

      if (recordMonth === targetMonth) {

        if (getDayName(date) !== dayOff) {

          if (date >= "2025-04-10" && date <= "2025-04-30") {
            totalSeconds += 6 * 3600;
          } else {
            totalSeconds += (8 * 3600) + (24 * 60);
          }

        }

      }

    }

  }

  totalSeconds -= bonusCount * 2 * 3600;

  const h = Math.floor(totalSeconds / 3600);
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2,"0");
  const s = String(totalSeconds % 60).padStart(2,"0");

  return `${h}:${m}:${s}`;
}

function getNetPay(driverID, actualHours, requiredHours, rateFile) {

  const data = fs.readFileSync(rateFile, "utf8").trim();
  const lines = data.split("\n");

  let basePay = 0;
  let tier = 0;

  for (let line of lines) {
    const parts = line.split(",");
    if (parts[0] === driverID) {
      basePay = Number(parts[2]);
      tier = Number(parts[3]);
    }
  }

  function toSeconds(t) {
    const [h, m, s] = t.split(":").map(Number);
    return h*3600 + m*60 + s;
  }

  let actual = toSeconds(actualHours);
  let required = toSeconds(requiredHours);

  if (actual >= required) return basePay;

  let missingSeconds = required - actual;
  let missingHours = Math.floor(missingSeconds / 3600);

  let allowance = 0;

  if (tier === 1) allowance = 50;
  if (tier === 2) allowance = 20;
  if (tier === 3) allowance = 10;
  if (tier === 4) allowance = 3;

  missingHours = Math.max(0, missingHours - allowance);

  const deductionRate = Math.floor(basePay / 185);

  const deduction = missingHours * deductionRate;

  return basePay - deduction;
}
module.exports = {
    getShiftDuration,
    getIdleTime,
    getActiveTime,
    metQuota,
    addShiftRecord,
    setBonus,
    countBonusPerMonth,
    getTotalActiveHoursPerMonth,
    getRequiredHoursPerMonth,
    getNetPay
};
