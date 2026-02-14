// Product Management Service

function getProducts() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Products');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  const products = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) { // Has ID
      products.push({
        id: row[0],
        name: row[1],
        description: row[2],
        category: row[3],
        subCategory: row[4],
        price: row[5],
        tags: row[6] ? row[6].split(',').map(t => t.trim()) : [],
        availability: row[7],
        featured: row[8] === true || row[8] === 'TRUE',
        dateAdded: row[9],
        images: row[10] ? row[10].split(',').map(t => t.trim()) : []
      });
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify(products))
    .setMimeType(ContentService.MimeType.JSON);
}

function saveProduct(data) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Products');
  
  if (data.id && data.id !== 'new') {
    // Update existing
    const dataRange = sheet.getDataRange().getValues();
    for (let i = 1; i < dataRange.length; i++) {
      if (dataRange[i][0] === data.id) {
        sheet.getRange(i + 1, 1, 1, 11).setValues([[
          data.id,
          data.name,
          data.description,
          data.category,
          data.subCategory,
          data.price,
          data.tags.join(','),
          data.availability,
          data.featured,
          data.dateAdded || new Date(),
          data.images.join(',')
        ]]);
        return ContentService.createTextOutput(JSON.stringify({success: true, id: data.id}))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
  } else {
    // Create new
    const newId = 'P' + String(Date.now()).slice(-6);
    sheet.appendRow([
      newId,
      data.name,
      data.description,
      data.category,
      data.subCategory,
      data.price,
      data.tags.join(','),
      data.availability,
      data.featured,
      new Date(),
      data.images.join(',')
    ]);
    return ContentService.createTextOutput(JSON.stringify({success: true, id: newId}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function generateProductJSON() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName('Products');
  const data = sheet.getDataRange().getValues();
  
  const products = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0] && row[7] === 'In Stock') { // Active products only
      products.push({
        id: row[0],
        name: row[1],
        description: row[2],
        category: row[3],
        subCategory: row[4],
        price: row[5],
        tags: row[6] ? row[6].split(',').map(t => t.trim()) : [],
        availability: row[7],
        featured: row[8] === true || row[8] === 'TRUE',
        dateAdded: Utilities.formatDate(new Date(row[9]), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
        images: row[10] ? row[10].split(',').map(t => t.trim()) : []
      });
    }
  }
  
  const config = getConfig();
  const folder = DriveApp.getFolderById(config.JSON_FOLDER_ID);
  
  // Delete old JSON if exists
  const files = folder.getFilesByName('products.json');
  while (files.hasNext()) {
    files.next().setTrashed(true);
  }
  
  // Create new JSON
  const blob = Utilities.newBlob(JSON.stringify(products, null, 2), 'application/json', 'products.json');
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    url: file.getUrl(),
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}
