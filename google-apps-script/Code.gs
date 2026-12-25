var SHEET_ID = '19pIEONLKD8tUKSoIey3w9FOs7EYInUf87lH0RVcUlro';
var TABS = ['Accounts', 'Transactions', 'SavingsBuckets', 'Settings'];

function doGet() {
  var state = readFullState();
  return ContentService.createTextOutput(JSON.stringify(state)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  try {
    var body = e && e.postData ? e.postData.contents : '{}';
    var state = JSON.parse(body);
    syncState(state);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function readFullState() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  return {
    accounts: sheetToObjects(ss.getSheetByName('Accounts')),
    transactions: sheetToObjects(ss.getSheetByName('Transactions')),
    savingsBuckets: sheetToObjects(ss.getSheetByName('SavingsBuckets')),
    settings: settingsFromSheet(ss.getSheetByName('Settings')),
  };
}

function syncState(state) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  writeObjects(ss.getSheetByName('Accounts'), state.accounts || [], [
    'id',
    'name',
    'type',
    'balance',
    'currency',
    'updatedAt',
  ]);
  writeObjects(ss.getSheetByName('Transactions'), state.transactions || [], [
    'id',
    'date',
    'type',
    'amount',
    'accountId',
    'toAccountId',
    'category',
    'isOneOff',
    'note',
    'createdAt',
    'fee',
  ]);
  writeObjects(ss.getSheetByName('SavingsBuckets'), state.savingsBuckets || [], [
    'id',
    'name',
    'targetAmount',
    'currentAmount',
    'allocationPct',
  ]);
  writeSettings(ss.getSheetByName('Settings'), (state.settings || {}));
}

function sheetToObjects(sheet) {
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0];
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = data[i][j];
    }
    rows.push(obj);
  }
  return rows;
}

function writeObjects(sheet, rows, headers) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (!rows.length) return;
  var values = rows.map(function (row) {
    return headers.map(function (h) {
      return row[h] !== undefined && row[h] !== null ? row[h] : '';
    });
  });
  sheet.getRange(2, 1, values.length, headers.length).setValues(values);
}

function settingsFromSheet(sheet) {
  var data = sheet.getDataRange().getValues();
  var out = {};
  for (var i = 1; i < data.length; i++) {
    out[String(data[i][0])] = data[i][1];
  }
  return out;
}

function writeSettings(sheet, settings) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, 2).setValues([['key', 'value']]);
  var keys = Object.keys(settings);
  if (!keys.length) return;
  var values = keys.map(function (k) {
    return [k, settings[k]];
  });
  sheet.getRange(2, 1, values.length, 2).setValues(values);
}