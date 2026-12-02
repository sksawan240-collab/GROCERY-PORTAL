"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamInvoicePdf = streamInvoicePdf;
const pdfkit_1 = __importDefault(require("pdfkit"));
function streamInvoicePdf(order, customerName, customerEmail, res) {
    const doc = new pdfkit_1.default({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=GreenCart-Invoice-${order.orderNumber}.pdf`);
    doc.pipe(res);
    // Header
    doc
        .fillColor('#15803d')
        .fontSize(24)
        .text('GreenCart', 50, 45)
        .fontSize(10)
        .fillColor('#4b5563')
        .text('Eco-Friendly Online Grocery Portal', 50, 74)
        .text('42 Eco Valley Parkway, Green City | support@greencart.eco', 50, 88);
    doc
        .fillColor('#111827')
        .fontSize(18)
        .text('INVOICE', 400, 45, { align: 'right' })
        .fontSize(10)
        .fillColor('#4b5563')
        .text(`Order #: ${order.orderNumber}`, 400, 70, { align: 'right' })
        .text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 84, { align: 'right' })
        .text(`Status: ${order.status}`, 400, 98, { align: 'right' });
    doc.moveTo(50, 120).lineTo(545, 120).strokeColor('#d1fae5').stroke();
    // Customer & Delivery Info
    doc
        .fillColor('#111827')
        .fontSize(11)
        .text('Billed To:', 50, 138)
        .fontSize(10)
        .fillColor('#374151')
        .text(customerName, 50, 155)
        .text(customerEmail, 50, 169)
        .text(`${order.deliveryAddress.street}, ${order.deliveryAddress.city}, ${order.deliveryAddress.state} ${order.deliveryAddress.postalCode}`, 50, 183, { width: 250 });
    doc
        .fillColor('#111827')
        .fontSize(11)
        .text('Delivery & Payment:', 330, 138)
        .fontSize(10)
        .fillColor('#374151')
        .text(`Slot: ${order.deliverySlot}`, 330, 155)
        .text(`Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})`, 330, 169)
        .text(`CO2 Saved: ${order.totalCarbonSavedKg.toFixed(2)} kg`, 330, 183);
    // Items Table Header
    let y = 235;
    doc.rect(50, y, 495, 24).fill('#ecfdf5');
    doc
        .fillColor('#065f46')
        .fontSize(10)
        .text('Item', 58, y + 7)
        .text('Qty', 280, y + 7, { width: 50, align: 'right' })
        .text('Price', 345, y + 7, { width: 70, align: 'right' })
        .text('Total', 440, y + 7, { width: 95, align: 'right' });
    y += 32;
    doc.fillColor('#1f2937').fontSize(10);
    for (const item of order.items) {
        const unitPrice = item.price * (1 - (item.discountPercent || 0) / 100);
        const lineTotal = unitPrice * item.quantity;
        doc.text(`${item.name} (${item.unit})`, 58, y, { width: 215 });
        doc.text(String(item.quantity), 280, y, { width: 50, align: 'right' });
        doc.text(unitPrice.toFixed(2), 345, y, { width: 70, align: 'right' });
        doc.text(lineTotal.toFixed(2), 440, y, { width: 95, align: 'right' });
        y += 24;
        if (y > 700) {
            doc.addPage();
            y = 50;
        }
    }
    doc.moveTo(50, y + 5).lineTo(545, y + 5).strokeColor('#e5e7eb').stroke();
    y += 18;
    const summaryRows = [
        ['Subtotal', order.subtotal.toFixed(2)],
        ['Discount', `-${order.discountAmount.toFixed(2)}`],
        ['Tax', order.taxAmount.toFixed(2)],
        ['Shipping', order.shippingFee.toFixed(2)],
    ];
    for (const [label, value] of summaryRows) {
        doc.fillColor('#4b5563').text(label, 350, y, { width: 80, align: 'right' });
        doc.fillColor('#111827').text(value, 440, y, { width: 95, align: 'right' });
        y += 18;
    }
    doc
        .fontSize(12)
        .fillColor('#15803d')
        .text('Grand Total', 340, y + 4, { width: 90, align: 'right' })
        .text(order.totalAmount.toFixed(2), 440, y + 4, { width: 95, align: 'right' });
    doc
        .fontSize(9)
        .fillColor('#16a34a')
        .text(`Thank you for choosing GreenCart! You saved ${order.totalCarbonSavedKg.toFixed(2)} kg CO2 and earned ${order.greenPointsEarned} Green Points.`, 50, y + 45, { align: 'center', width: 495 });
    doc.end();
}
