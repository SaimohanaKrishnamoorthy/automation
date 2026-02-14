// Main Google Apps Script Entry Point
// Deploy as Web App: Execute as Me, Access: Anyone

function doGet(e) {
  const action = e.parameter.action;
  
  try {
    if (action === 'getProducts') {
      return getProducts();
    } else if (action === 'getOrders') {
      return getOrders(e.parameter.email);
    }
    return ContentService.createTextOutput(JSON.stringify({error: 'Invalid action'}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({error: error.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action || e.parameter.action;
    
    if (action === 'logOrder') {
      return logOrder(data);
    } else if (action === 'createInvoice') {
      return createInvoice(data);
    } else if (action === 'updateOrderStatus') {
      return updateOrderStatus(data);
    } else if (action === 'saveProduct') {
      return saveProduct(data);
    } else if (action === 'generateJSON') {
      return generateProductJSON();
    }
    
    return ContentService.createTextOutput(JSON.stringify({error: 'Invalid action'}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({error: error.toString()}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Configuration - Set these in Script Properties
function getConfig() {
  const props = PropertiesService.getScriptProperties();
  return {
    SPREADSHEET_ID: props.getProperty('SPREADSHEET_ID'),
    INVOICE_TEMPLATE_ID: props.getProperty('INVOICE_TEMPLATE_ID'),
    INVOICE_FOLDER_ID: props.getProperty('INVOICE_FOLDER_ID'),
    JSON_FOLDER_ID: props.getProperty('JSON_FOLDER_ID'),
    ALLOWED_ADMINS: (props.getProperty('ALLOWED_ADMINS') || '').split(','),
    TAX_RATE: parseFloat(props.getProperty('TAX_RATE') || '0.18')
  };
}

function getSpreadsheet() {
  const config = getConfig();
  return SpreadsheetApp.openById(config.SPREADSHEET_ID);
}
