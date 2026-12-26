// Watch calendar: 12 small months, GitHub-style intensity. Shared by the app and the public profile.
// Dates are stored as 'YYYY-MM-DD' (Gregorian).
function fxJalOn() { return false; }
function fxYearOf(ds) { return String(ds).slice(0, 4); }

function fxCalendar(dates, year, lang, todayStr, labels) {
  const L = labels || FX_CAL_L.en, count = {};
  dates.forEach(d => { count[d] = (count[d] || 0) + 1; });
  const cell = ds => { const c = count[ds] || 0; return `<i class="l${c >= 3 ? 3 : c}${ds === todayStr ? ' today' : ''}${ds > todayStr ? ' fut' : ''}" title="${ds}${c ? ' · ' + c : ''}"></i>`; };
  const mf = new Intl.DateTimeFormat('en-US', {month: 'short', timeZone: 'UTC'});
  const months = [];
  if (year === 'all') { const t = new Date(todayStr + 'T12:00:00Z'); for (let k = 11; k >= 0; k--) months.push([t.getUTCFullYear(), t.getUTCMonth() - k]); }
  else for (let m = 0; m < 12; m++) months.push([+year, m]);
  let h = '<div class="fx-cal" dir="ltr">';
  months.forEach(([y, m]) => {
    const f1 = new Date(Date.UTC(y, m, 1)), Y = f1.getUTCFullYear(), M = f1.getUTCMonth();
    const len = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate(), lead = (f1.getUTCDay() + 6) % 7;
    let cells = '<i class="pad"></i>'.repeat(lead);
    for (let d = 1; d <= len; d++) cells += cell(Y + '-' + String(M + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'));
    h += `<div class="fx-calm"><span>${mf.format(f1)}</span><div class="fx-calg">${cells}</div></div>`;
  });
  h += '</div>';
  return h + `<div class="fx-callegend" dir="ltr"><span>${L.less}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><span>${L.more}</span></div>`;
}
const FX_CAL_L = {
  en: {less: 'Less', more: 'More', title: 'Watch calendar'},
};
