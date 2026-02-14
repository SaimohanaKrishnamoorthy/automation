// Order Management Service

function logOrder(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Orders');
  
  const orderId = 'ORD' + String(Date.now()).slice(-8);
  
  sheet.appendRow([
    orderId,
    new Date(),
    data.name,
    data.phone,
    data.email,
    JSON.stringify(data.items),
    data.total,
    'New'
  ]);
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    orderId: orderId
  })).setMimeType(ContentService.MimeType.JSON);
}

function getOrders(adminEmail) {
  // TODO: Verify admin email
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Orders');
  const data = sheet.getDataRange().getValues();
  
  const orders = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) {
      orders.push({
        orderId: row[0],
        date: row[1],
        customerName: row[2],
        phone: row[3],
        email: row[4],
        items: JSON.parse(row[5]),
        total: row[6],
        status: row[7]
      });
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify(orders))
    .setMimeType(ContentService.MimeType.JSON);
}

function updateOrderStatus(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Orders');
  const dataRange = sheet.getDataRange().getValues();
  
  for (let i = 1; i < dataRange.length; i++) {
    if (dataRange[i][0] === data.orderId) {
      sheet.getRange(i + 1, 8).setValue(data.status);
      return ContentService.createTextOutput(JSON.stringify({success: true}))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify({error: 'Order not found'}))
    .setMimeType(ContentService.MimeType.JSON);
}
