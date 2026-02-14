// Invoice Automation Service

function createInvoice(data) {
  const config = getConfig();
  const ss = getSpreadsheet();
  const invoiceSheet = ss.getSheetByName('Invoices');
  
  // Generate invoice number
  const invoiceNumber = 'INV' + String(Date.now()).slice(-8);
  
  // Calculate totals
  let subtotal = 0;
  data.items.forEach(item => {
    let itemTotal = item.price * item.qty;
    if (item.discount) {
      if (item.discountType === 'percent') {
        itemTotal -= itemTotal * (item.discount / 100);
      } else {
        itemTotal -= item.discount;
      }
    }
    subtotal += itemTotal;
  });
  
  if (data.orderDiscount) {
    subtotal -= data.orderDiscount;
  }
  
  const tax = subtotal * config.TAX_RATE;
  const total = subtotal + tax;
  
  // Generate PDF
  const pdfUrl = generateInvoicePDF({
    invoiceNumber: invoiceNumber,
    date: new Date(),
    customer: {
      name: data.customerName,
      phone: data.customerPhone,
      email: data.customerEmail,
      location: data.location
    },
    items: data.items,
    subtotal: subtotal,
    tax: tax,
    taxRate: config.TAX_RATE * 100,
    total: total
  });
  
  // Send email
  const emailStatus = sendInvoiceEmail(data.customerEmail, invoiceNumber, pdfUrl);
  
  // Log invoice
  invoiceSheet.appendRow([
    invoiceNumber,
    new Date(),
    data.customerName,
    data.customerPhone,
    data.customerEmail,
    data.location,
    JSON.stringify(data.items),
    subtotal,
    tax,
    total,
    pdfUrl,
    emailStatus
  ]);
  
  return ContentService.createTextOutput(JSON.stringify({
    success: true,
    invoiceNumber: invoiceNumber,
    pdfUrl: pdfUrl,
    emailStatus: emailStatus
  })).setMimeType(ContentService.MimeType.JSON);
}

function generateInvoicePDF(invoiceData) {
  const config = getConfig();
  const template = DriveApp.getFileById(config.INVOICE_TEMPLATE_ID);
  const folder = DriveApp.getFolderById(config.INVOICE_FOLDER_ID);
  
  // Copy template
  const docCopy = template.makeCopy('Invoice_' + invoiceData.invoiceNumber, folder);
  const doc = DocumentApp.openById(docCopy.getId());
  const body = doc.getBody();
  
  // Replace placeholders
  body.replaceText('{{invoiceNumber}}', invoiceData.invoiceNumber);
  body.replaceText('{{date}}', Utilities.formatDate(invoiceData.date, Session.getScriptTimeZone(), 'dd-MMM-yyyy'));
  body.replaceText('{{customerName}}', invoiceData.customer.name);
  body.replaceText('{{customerPhone}}', invoiceData.customer.phone);
  body.replaceText('{{customerEmail}}', invoiceData.customer.email);
  body.replaceText('{{location}}', invoiceData.customer.location || '');
  body.replaceText('{{subtotal}}', '₹' + invoiceData.subtotal.toFixed(2));
  body.replaceText('{{tax}}', '₹' + invoiceData.tax.toFixed(2));
  body.replaceText('{{taxRate}}', invoiceData.taxRate + '%');
  body.replaceText('{{total}}', '₹' + invoiceData.total.toFixed(2));
  
  // Add line items (simplified - template should have table)
  let itemsText = '';
  invoiceData.items.forEach((item, idx) => {
    itemsText += `${idx + 1}. ${item.name} x ${item.qty} @ ₹${item.price} = ₹${item.price * item.qty}\n`;
  });
  body.replaceText('{{items}}', itemsText);
  
  doc.saveAndClose();
  
  // Convert to PDF
  const pdf = docCopy.getAs('application/pdf');
  const pdfFile = folder.createFile(pdf);
  pdfFile.setName('Invoice_' + invoiceData.invoiceNumber + '.pdf');
  pdfFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  // Delete doc copy
  docCopy.setTrashed(true);
  
  return pdfFile.getUrl();
}

function sendInvoiceEmail(email, invoiceNumber, pdfUrl) {
  try {
    const config = getConfig();
    const pdfFile = DriveApp.getFileByUrl(pdfUrl);
    
    MailApp.sendEmail({
      to: email,
      subject: 'Invoice ' + invoiceNumber,
      body: 'Dear Customer,\n\nPlease find attached your invoice.\n\nThank you for your business!\n\nBest regards,\nWhatsApp Store',
      attachments: [pdfFile.getAs(MimeType.PDF)]
    });
    
    return 'Sent';
  } catch (error) {
    Logger.log('Email failed: ' + error);
    return 'Failed: ' + error.toString();
  }
}
