/**
 * 全民穿越外貌求生 — 課堂後端（Google Apps Script + Google Sheets）
 *
 * 部署步驟（一次性）：
 * 1. 新建一份 Google 試算表（不要分享給任何人），選單「擴充功能 → Apps Script」，貼上本檔。
 * 2. 在編輯器上方選擇函式 setup，按「執行」，授權後會建立 Rooms、Results 兩張表與隨機鹽值。
 * 3. 「部署 → 新增部署作業 → 網頁應用程式」：執行身分「我」、存取權「任何人」，複製網址（/exec 結尾）。
 * 4. 把網址貼到遊戲 07-zcloud.js 第一行的 CLOUD_URL。
 * 5.（建議）左側「觸發條件」新增 purgeOld，每天執行一次，自動清掉過期班級與資料。
 *
 * 安全設計：
 * - 管理碼只在建立班級時回傳老師一次；試算表只存「加鹽 SHA-256 雜湊」，連試算表擁有者也看不到原碼。
 * - 查詢結果、關閉班級都必須同時提供「班級代碼＋管理碼」，比對在這裡進行，前端沒有任何驗證邏輯或密碼。
 * - 同一班級連續輸錯管理碼 5 次，鎖定 15 分鐘；每小時最多建立 30 個班級。
 * - 學生端只能「加入」、「交件」與補送自己的「講解後測」，拿不到任何資料。
 */
var RETAIN_DAYS = 90;        // 班級保留天數
var MAX_RESULTS = 400;       // 每班最多收幾筆
var MAX_BODY = 6000;         // 單筆資料最大字元數
var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 去掉容易混淆的 I O 0 1 L
var TOKEN_BYTES = 24;
var SESSION_RETAIN_HOURS = 24;
var RATE_WINDOW_SEC = 60;

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var r = ss.getSheetByName('Rooms') || ss.insertSheet('Rooms');
  if (r.getLastRow() === 0) r.appendRow(['room', 'adminHash', 'created', 'status', 'label']);
  var d = ss.getSheetByName('Results') || ss.insertSheet('Results');
  if (d.getLastRow() === 0) d.appendRow(['room', 'ts', 'nick', 'json', 'tokenHash']);
  var s = ss.getSheetByName('Sessions') || ss.insertSheet('Sessions');
  if (s.getLastRow() === 0) s.appendRow(['room', 'tokenHash', 'nick', 'created', 'submitted']);
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SALT')) props.setProperty('SALT', randStr(32));
}

function doGet() { return out({ ok: true, svc: 'wf-class' }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (_) { return out({ ok: false, err: 'bad_request' }); }
  if (!req || typeof req.a !== 'string') return out({ ok: false, err: 'bad_request' });
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (_) { return out({ ok: false, err: 'busy' }); }
  try {
    switch (req.a) {
      case 'create':  return out(createRoom(req));
      case 'join':    return out(joinRoom(req));
      case 'submit':  return out(submit(req));
      case 'post2':   return out(post2(req));
      case 'results': return out(results(req));
      case 'close':   return out(closeRoom(req));
      default:        return out({ ok: false, err: 'bad_request' });
    }
  } catch (err) {
    return out({ ok: false, err: 'server' });
  } finally { lock.releaseLock(); }
}

/* ---------- 動作 ---------- */
function createRoom(req) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('create_cnt') || 0);
  if (n >= 30) return { ok: false, err: 'rate' };
  cache.put('create_cnt', String(n + 1), 3600);
  var sh = sheet('Rooms'), room;
  do { room = randStr(6); } while (findRoom(sh, room));
  var admin = randStr(12);
  var label = clean(req.label || '', 30);
  sh.appendRow([room, hash(room, admin), new Date(), 'open', label]);
  return { ok: true, room: room, admin: admin.replace(/(.{4})(?=.)/g, '$1-'), retainDays: RETAIN_DAYS };
}

function joinRoom(req) {
  var room = normRoom(req.room);
  var f = findRoom(sheet('Rooms'), room);
  if (!f || !isOpen(f.row)) return { ok: false, err: 'no_room' };
  if (!rateOk('join_' + room, 20, RATE_WINDOW_SEC)) return { ok: false, err: 'rate' };
  var nick = clean(req.nick || '匿名', 20) || '匿名';
  var token = randStr(32);
  sheet('Sessions').appendRow([room, hashToken(room, token), nick, new Date(), false]);
  return { ok: true, label: String(f.row[4] || ''), token: token, nick: nick };
}

function submit(req) {
  var room = normRoom(req.room), sh = sheet('Rooms'), f = findRoom(sh, room);
  if (!f || !isOpen(f.row)) return { ok: false, err: 'no_room' };
  if (!rateOk('submit_' + room, 80, RATE_WINDOW_SEC)) return { ok: false, err: 'rate' };
  var token = String(req.token || '');
  if (!/^[A-Z0-9]{32}$/.test(token)) return { ok: false, err: 'session' };
  var ss = sheet('Sessions'), sf = findSession(ss, room, hashToken(room, token));
  if (!sf) return { ok: false, err: 'session' };
  if (String(sf.row[4]) === 'true' || sf.row[4] === true) return { ok: false, err: 'duplicate' };
  var data = sanitizeResult(req.data || {});
  var json = JSON.stringify(data);
  if (json.length > MAX_BODY) return { ok: false, err: 'too_big' };
  var rs = sheet('Results');
  if (countRows(rs, room) >= MAX_RESULTS) return { ok: false, err: 'full' };
  rs.appendRow([room, new Date(), safeCell(String(sf.row[2] || '匿名')), safeCell(json), hashToken(room, token)]);
  ss.getRange(sf.index + 1, 5).setValue(true);
  return { ok: true };
}

/* 講解後測：學生用自己的 token 補送一個偏見指數，寫回自己那一筆（不能改別人的） */
function post2(req) {
  var room = normRoom(req.room), f = findRoom(sheet('Rooms'), room);
  if (!f || !isOpen(f.row)) return { ok: false, err: 'no_room' };
  if (!rateOk('post2_' + room, 80, RATE_WINDOW_SEC)) return { ok: false, err: 'rate' };
  var token = String(req.token || '');
  if (!/^[A-Z0-9]{32}$/.test(token)) return { ok: false, err: 'session' };
  var th = hashToken(room, token);
  if (!findSession(sheet('Sessions'), room, th)) return { ok: false, err: 'session' };
  var v = safeNum(req.p2, 0, 10);
  if (v === null) return { ok: false, err: 'bad_request' };
  var rs = sheet('Results'), vals = rs.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][0] === room && vals[i][4] && same(String(vals[i][4]), th)) {
      var data = {}; try { data = JSON.parse(String(vals[i][3]).replace(/^'/, '')); } catch (_) {}
      if (data.p2 != null) return { ok: false, err: 'duplicate' };
      data.p2 = v;
      rs.getRange(i + 1, 4).setValue(safeCell(JSON.stringify(data)));
      return { ok: true };
    }
  }
  return { ok: false, err: 'no_result' };
}

function results(req) {
  var auth = checkAdmin(req);
  if (!auth.ok) return auth;
  var rs = sheet('Results'), vals = rs.getDataRange().getValues(), rows = [];
  for (var i = 1; i < vals.length; i++) {
    if (vals[i][0] !== auth.room) continue;
    var data = {}; try { data = JSON.parse(String(vals[i][3]).replace(/^'/, '')); } catch (_) {}
    rows.push({ ts: new Date(vals[i][1]).getTime(), nick: String(vals[i][2]).replace(/^'/, ''), data: data });
  }
  return { ok: true, label: String(auth.row[4] || ''), open: isOpen(auth.row), created: new Date(auth.row[2]).getTime(), rows: rows };
}

function closeRoom(req) {
  var auth = checkAdmin(req);
  if (!auth.ok) return auth;
  sheet('Rooms').getRange(auth.index + 1, 4).setValue('closed');
  return { ok: true };
}

/* ---------- 驗證（只在後端） ---------- */
function checkAdmin(req) {
  var room = normRoom(req.room), admin = normAdmin(req.admin);
  var cache = CacheService.getScriptCache(), key = 'fail_' + room;
  if (Number(cache.get(key) || 0) >= 5) return { ok: false, err: 'locked' };
  if (!rateOk('admin_' + room, 20, RATE_WINDOW_SEC)) return { ok: false, err: 'rate' };
  var f = findRoom(sheet('Rooms'), room);
  var good = f && same(String(f.row[1]), hash(room, admin));
  if (!good) {
    cache.put(key, String(Number(cache.get(key) || 0) + 1), 900);
    return { ok: false, err: 'auth' };
  }
  cache.remove(key);
  return { ok: true, room: room, row: f.row, index: f.index };
}

function hashToken(room, token) { return hash(room, token); }
function findSession(sh, room, tokenHash) {
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === room && same(String(v[i][1]), tokenHash)) return { row: v[i], index: i };
  return null;
}
function rateOk(key, limit, ttl) {
  var cache = CacheService.getScriptCache();
  var k = 'rl_' + key;
  var n = Number(cache.get(k) || 0);
  if (n >= limit) return false;
  cache.put(k, String(n + 1), ttl);
  return true;
}
function sanitizeResult(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
  var o = {};
  o.v = 1;
  o.mode = ['full','std','fast'].indexOf(String(d.mode)) >= 0 ? String(d.mode) : 'full';
  o.days = clampInt(d.days, 0, 365);
  o.win = d.win === true;
  o.alive = clampInt(d.alive, 0, 999);
  if (Array.isArray(d.q)) o.q = [clampInt(d.q[0],0,999), clampInt(d.q[1],0,999)];
  if (Array.isArray(d.sc)) o.sc = [clampInt(d.sc[0],0,999), clampInt(d.sc[1],0,999)];
  o.pre = safeNum(d.pre, -100, 100);
  o.post = safeNum(d.post, -100, 100);
  o.main = clean(d.main || '', 80);
  o.second = clean(d.second || '', 80);
  o.pt = clean(d.pt || '', 40);
  if (Array.isArray(d.dims)) o.dims = d.dims.slice(0,30).map(function(x){ return Array.isArray(x) ? [clean(x[0]||'',40), clampInt(x[1],0,20)] : null; }).filter(Boolean);
  return o;
}
function clampInt(v, lo, hi) { var n = Number(v); if (!isFinite(n)) return lo; return Math.max(lo, Math.min(hi, Math.round(n))); }
function safeNum(v, lo, hi) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; }

/* ---------- 清理 ---------- */
function purgeOld() {
  var cutoff = Date.now() - RETAIN_DAYS * 86400000;
  var sh = sheet('Rooms'), vals = sh.getDataRange().getValues(), dead = {};
  for (var i = vals.length - 1; i >= 1; i--) {
    if (new Date(vals[i][2]).getTime() < cutoff) { dead[vals[i][0]] = 1; sh.deleteRow(i + 1); }
  }
  var rs = sheet('Results'), rv = rs.getDataRange().getValues();
  for (var j = rv.length - 1; j >= 1; j--) if (dead[rv[j][0]]) rs.deleteRow(j + 1);
  var ssn = sheet('Sessions'), sv = ssn.getDataRange().getValues();
  var sessionCutoff = Date.now() - SESSION_RETAIN_HOURS * 3600000;
  for (var k = sv.length - 1; k >= 1; k--) {
    if (dead[sv[k][0]] || new Date(sv[k][3]).getTime() < sessionCutoff) ssn.deleteRow(k + 1);
  }
}

/* ---------- 工具 ---------- */
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sheet(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function salt() { return PropertiesService.getScriptProperties().getProperty('SALT') || ''; }
function hash(room, admin) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt() + ':' + room + ':' + admin, Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function same(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function randStr(n) {
  var s = '';
  while (s.length < n) {
    var hex = Utilities.getUuid().replace(/-/g, '');
    for (var i = 0; i + 2 <= hex.length && s.length < n; i += 2) {
      var v = parseInt(hex.substr(i, 2), 16);
      if (v < 248) s += ALPHA.charAt(v % ALPHA.length);   // 248 = 31*8，避免取模偏差
    }
  }
  return s;
}
function normRoom(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }
function normAdmin(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }
function clean(s, n) { return String(s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n); }
function safeCell(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function findRoom(sh, room) {
  if (!room) return null;
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === room) return { row: v[i], index: i };
  return null;
}
function isOpen(row) { return row[3] === 'open' && (Date.now() - new Date(row[2]).getTime()) < RETAIN_DAYS * 86400000; }
function countRows(sh, room) { var v = sh.getDataRange().getValues(), c = 0; for (var i = 1; i < v.length; i++) if (v[i][0] === room) c++; return c; }
