/*
  Apps Script backend for ShortNewsApp
  - doGet?sheet=News  -> returns JSON array of rows from News sheet
  - doGet?sheet=Ads   -> returns JSON array from Ads sheet
  - doPost with JSON body to perform upsert/delete operations
    Payload examples:
      { action: 'upsertNews', item: { id: '', title:'', summary:'', content:'', image_url:'', date:'' } }
      { action: 'deleteNews', id: '162...' }
      { action: 'upsertAd', item: {...} }
      { action: 'deleteAd', id: '...' }
*/

function _sheetToJson(sheetName) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      console.log("Sheet not found: " + sheetName);
      return [];
    }
    var values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      console.log("No data in sheet: " + sheetName);
      return [];
    }
    var headers = values.shift();
    var out = values.map(function(row) {
      var obj = {};
      headers.forEach(function(h, i) {
        obj[h] = row[i];
      });
      return obj;
    });
    console.log("Returning " + out.length + " items from " + sheetName);
    return out;
  } catch (e) {
    console.error("Error in _sheetToJson: " + e.toString());
    return [];
  }
}

// Handle CORS for GET requests
function doGet(e) {
  console.log("doGet called with parameters: " + JSON.stringify(e.parameter));
  try {
    var sheetName = e.parameter.sheet || 'News';
    console.log("Loading data from sheet: " + sheetName);
    var json = _sheetToJson(sheetName);
    console.log("Data loaded, items count: " + json.length);
    
    // Create output
    var output = ContentService.createTextOutput(JSON.stringify(json));
    output.setMimeType(ContentService.MimeType.JSON);
    
    return output;
  } catch (e) {
    console.error("Error in doGet: " + e.toString());
    var errorOutput = ContentService.createTextOutput(JSON.stringify({error: e.toString()}));
    errorOutput.setMimeType(ContentService.MimeType.JSON);
    return errorOutput;
  }
}

// Handle CORS for POST requests
function doPost(e) {
  console.log("doPost called with data: " + e.postData.contents);
  try {
    var payload = JSON.parse(e.postData.contents);
    console.log("Parsed payload: " + JSON.stringify(payload));
    var action = payload.action;
    console.log("Action: " + action);
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var result;
    
    if (action === 'upsertNews') {
      var item = payload.item;
      console.log("Upserting news item: " + JSON.stringify(item));
      if (!item.id) {
        // Generate a proper sequential ID
        item.id = generateNextId('News');
        console.log("New item, assigned ID: " + item.id);
        // write new
        _writeRow('News', item);
      } else {
        console.log("Updating existing item with ID: " + item.id);
        // update
        var sheet = ss.getSheetByName('News');
        var idx = _findRowIndexById(sheet, item.id);
        if (idx > 0) {
          console.log("Found item at row: " + idx);
          var headers = sheet.getDataRange().getValues()[0];
          headers.forEach(function(h, colIdx){
            sheet.getRange(idx, colIdx+1).setValue(item[h] || '');
          });
        } else {
          console.log("Item not found, appending as new");
          // if not found, append
          _writeRow('News', item);
        }
      }
      result = {status:'success', id: item.id};
    }
    else if (action === 'deleteNews') {
      var id = payload.id;
      console.log("Deleting news item with ID: " + id);
      var sheet = ss.getSheetByName('News');
      var idx = _findRowIndexById(sheet, id);
      if (idx > 0) {
        console.log("Found item at row: " + idx + ", deleting");
        sheet.deleteRow(idx);
      } else {
        console.log("Item not found for deletion");
      }
      result = {status:'success'};
    }
    else if (action === 'upsertAd') {
      var item = payload.item;
      console.log("Upserting ad item: " + JSON.stringify(item));
      if (!item.id) {
        // Generate a proper sequential ID
        item.id = generateNextId('Ads');
        console.log("New item, assigned ID: " + item.id);
        _writeRow('Ads', item);
      } else {
        console.log("Updating existing item with ID: " + item.id);
        var sheet = ss.getSheetByName('Ads');
        var idx = _findRowIndexById(sheet, item.id);
        if (idx > 0) {
          console.log("Found item at row: " + idx);
          var headers = sheet.getDataRange().getValues()[0];
          headers.forEach(function(h, colIdx){
            sheet.getRange(idx, colIdx+1).setValue(item[h] || '');
          });
        } else {
          console.log("Item not found, appending as new");
          _writeRow('Ads', item);
        }
      }
      result = {status:'success', id: item.id};
    }
    else if (action === 'deleteAd') {
      var id = payload.id;
      console.log("Deleting ad item with ID: " + id);
      var sheet = ss.getSheetByName('Ads');
      var idx = _findRowIndexById(sheet, id);
      if (idx > 0) {
        console.log("Found item at row: " + idx + ", deleting");
        sheet.deleteRow(idx);
      } else {
        console.log("Item not found for deletion");
      }
      result = {status:'success'};
    }
    else {
      console.log("Unknown action: " + action);
      result = {status:'unknown action', action: action};
    }
    
    console.log("Returning result: " + JSON.stringify(result));
    
    // Create output
    var output = ContentService.createTextOutput(JSON.stringify(result));
    output.setMimeType(ContentService.MimeType.JSON);
    
    return output;
  } catch (err) {
    console.error("Error in doPost: " + err.toString());
    var result = {status:'error', message: String(err)};
    var output = ContentService.createTextOutput(JSON.stringify(result));
    output.setMimeType(ContentService.MimeType.JSON);
    
    return output;
  }
}

// Generate next sequential ID for a sheet
function generateNextId(sheetName) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      console.log("Sheet not found for ID generation: " + sheetName);
      return "1";
    }
    
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      // No data rows, start with 1
      console.log("No existing data, starting with ID 1");
      return "1";
    }
    
    // Get the ID from the last row (assuming ID is in column A)
    var lastId = sheet.getRange(lastRow, 1).getValue();
    console.log("Last ID found: " + lastId);
    
    // Try to parse as number, if not possible start with 1
    var nextId;
    if (lastId && !isNaN(lastId)) {
      nextId = (parseInt(lastId) + 1).toString();
    } else {
      nextId = "1";
    }
    
    console.log("Generated next ID: " + nextId);
    return nextId;
  } catch (e) {
    console.error("Error in generateNextId: " + e.toString());
    return "1"; // fallback
  }
}

function _writeRow(sheetName, rowObj) {
  console.log("Writing row to sheet " + sheetName + ": " + JSON.stringify(rowObj));
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      console.error("Sheet not found: " + sheetName);
      return;
    }
    var headers = sheet.getDataRange().getValues()[0];
    var row = headers.map(function(h) { return rowObj[h] || ''; });
    sheet.appendRow(row);
    console.log("Row written successfully to " + sheetName);
  } catch (e) {
    console.error("Error in _writeRow: " + e.toString());
  }
}

function _findRowIndexById(sheet, id) {
  console.log("Searching for ID: " + id);
  try {
    var values = sheet.getDataRange().getValues();
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][0]) === String(id)) {
        console.log("Found ID at row: " + (r+1));
        return r+1; // 1-based
      }
    }
    console.log("ID not found: " + id);
    return -1;
  } catch (e) {
    console.error("Error in _findRowIndexById: " + e.toString());
    return -1;
  }
}