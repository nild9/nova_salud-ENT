const express = require('express');
const router = express.Router();
const Venta = require('../models/ventaModel');
const Cliente = require('../models/clienteModel');
const Producto = require('../models/productoModel');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

// Función para ajustar fechas en UTC
function ajustarFechas(fechaInicio, fechaFin) {
  const [anioI, mesI, diaI] = fechaInicio.split('-').map(Number);
  const [anioF, mesF, diaF] = fechaFin.split('-').map(Number);
  const inicio = new Date(Date.UTC(anioI, mesI - 1, diaI, 0, 0, 0, 0));
  const fin = new Date(Date.UTC(anioF, mesF - 1, diaF, 23, 59, 59, 999));
  return { inicio, fin };
}

// ===========================
// REPORTE DE VENTAS
// ===========================
router.get('/ventas', async (req, res) => {
  try {
    const { fechaInicio, fechaFin, formato } = req.query;
    if (!fechaInicio || !fechaFin)
      return res.status(400).json({ mensaje: "Faltan fechas" });

    const { inicio, fin } = ajustarFechas(fechaInicio, fechaFin);
    const ventas = await Venta.find({ fecha: { $gte: inicio, $lte: fin } }).populate('producto');

    if (!formato || formato === 'json') return res.json(ventas);

    // PDF
    if (formato === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_ventas.pdf"');
      doc.pipe(res);

      doc.fontSize(20).fillColor('#2575fc').text('📊 Reporte de Ventas', { align: 'center' });
      doc.moveDown(0.5).fontSize(12).fillColor('black').text(`Desde: ${fechaInicio} Hasta: ${fechaFin}`, { align: 'center' });
      doc.moveDown(1);

      const headers = ['#', 'Producto', 'Cant.', 'Unidad', 'Total (S/)', 'Fecha'];
      const colX = [50, 100, 280, 340, 420, 500];
      const startY = doc.y;

      doc.rect(40, startY - 5, 520, 25).fill('#2575fc');
      doc.fillColor('white').fontSize(12);
      headers.forEach((h, i) => doc.text(h, colX[i], startY));

      doc.moveDown(1).fillColor('black');
      let y = startY + 25;
      let totalGanancia = 0;

      ventas.forEach((v, i) => {
        const producto = v.nombreProducto || (v.producto?.nombre || 'Desconocido');
        const fecha = new Date(v.fecha).toLocaleString('es-PE');
        totalGanancia += v.total;

        doc.fontSize(11);
        doc.text(i + 1, colX[0], y);
        doc.text(producto, colX[1], y, { width: 160 });
        doc.text(v.cantidad, colX[2], y);
        doc.text(v.tipoUnidad || '-', colX[3], y);
        doc.text(`S/${v.total.toFixed(2)}`, colX[4], y);
        doc.text(fecha, colX[5], y, { width: 100 });
        y += 20;

        doc.moveTo(40, y - 5).lineTo(560, y - 5).strokeColor('#cccccc').lineWidth(0.5).stroke();
      });

      doc.moveDown(2).fontSize(14).fillColor('#2575fc').text(`Total: S/${totalGanancia.toFixed(2)}`, { align: 'right' });
      doc.moveDown(1).fontSize(9).fillColor('gray').text('Generado automáticamente por Nova Salud', { align: 'center' });

      doc.end();
      return;
    }

    // EXCEL
    if (formato === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Reporte de Ventas');

      sheet.columns = [
        { header: '#', key: 'i', width: 5 },
        { header: 'Producto', key: 'nombreProducto', width: 30 },
        { header: 'Cantidad', key: 'cantidad', width: 10 },
        { header: 'Unidad', key: 'tipoUnidad', width: 10 },
        { header: 'Total (S/)', key: 'total', width: 15 },
        { header: 'Fecha', key: 'fecha', width: 25 },
      ];

      // Encabezado
      sheet.getRow(1).eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2575FC' } };
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
      });

      let totalGanancia = 0;
      ventas.forEach((v, idx) => {
        const producto = v.nombreProducto || (v.producto?.nombre || 'Desconocido');
        const fecha = new Date(v.fecha).toLocaleString('es-PE');
        totalGanancia += v.total;

        sheet.addRow({
          i: idx + 1,
          nombreProducto: producto,
          cantidad: v.cantidad,
          tipoUnidad: v.tipoUnidad || '-',
          total: v.total.toFixed(2),
          fecha,
        });
      });

      const totalRow = sheet.addRow({ nombreProducto: 'Total:', total: totalGanancia.toFixed(2) });
      totalRow.font = { bold: true };

      sheet.eachRow(row => {
        row.eachCell(cell => {
          cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_ventas.xlsx"');
      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    res.status(400).json({ mensaje: 'Formato no soportado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error generando reporte' });
  }
});

// ===========================
// REPORTE DE CLIENTES
// ===========================
router.get('/clientes', async (req, res) => {
  try {
    const clientes = await Cliente.find().sort({ fechaRegistro: -1 });
    const { formato } = req.query;

    if (!formato || formato === 'json') return res.json(clientes);

    if (formato === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_clientes.pdf"');
      doc.pipe(res);

      doc.fontSize(20).fillColor('#2575fc').text('📋 Reporte de Clientes', { align: 'center' });
      doc.moveDown(1);

      clientes.forEach((c, i) => {
        const fecha = new Date(c.fechaRegistro).toLocaleString('es-PE');
        doc.fontSize(12).fillColor('black').text(`${i + 1}. ${c.nombre} - ${c.correo} - ${c.telefono} - ${fecha}`);
      });

      doc.moveDown(1).fontSize(9).fillColor('gray').text('Generado automáticamente por Nova Salud', { align: 'center' });
      doc.end();
      return;
    }

    if (formato === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Clientes');
      sheet.columns = [
        { header: '#', key: 'i', width: 5 },
        { header: 'Nombre', key: 'nombre', width: 30 },
        { header: 'Correo', key: 'correo', width: 30 },
        { header: 'Teléfono', key: 'telefono', width: 20 },
        { header: 'Fecha Registro', key: 'fechaRegistro', width: 25 },
      ];

      clientes.forEach((c, idx) => {
        sheet.addRow({
          i: idx + 1,
          nombre: c.nombre,
          correo: c.correo,
          telefono: c.telefono,
          fechaRegistro: new Date(c.fechaRegistro).toLocaleString('es-PE'),
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_clientes.xlsx"');
      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    res.status(400).json({ mensaje: 'Formato no soportado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error generando reporte' });
  }
});

// ===========================
// REPORTE DE PRODUCTOS
// ===========================
router.get('/productos', async (req, res) => {
  try {
    const productos = await Producto.find().sort({ fechaRegistro: -1 });
    const { formato } = req.query;

    if (!formato || formato === 'json') return res.json(productos);

    if (formato === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_productos.pdf"');
      doc.pipe(res);

      doc.fontSize(20).fillColor('#2575fc').text('💊 Reporte de Productos', { align: 'center' });
      doc.moveDown(1);

      productos.forEach((p, i) => {
        doc.fontSize(12).fillColor('black').text(`${i + 1}. ${p.nombre} - ${p.categoria} - Stock: ${p.stock}`);
        if (p.presentaciones?.length) {
          p.presentaciones.forEach(pre => {
            doc.fontSize(11).fillColor('gray').text(`    • ${pre.tipo}: ${pre.unidades} unidades - S/${pre.precio.toFixed(2)}`);
          });
        }
        doc.moveDown(0.5);
      });

      doc.moveDown(1).fontSize(9).fillColor('gray').text('Generado automáticamente por Nova Salud', { align: 'center' });
      doc.end();
      return;
    }

    if (formato === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('Productos');
      sheet.columns = [
        { header: '#', key: 'i', width: 5 },
        { header: 'Nombre', key: 'nombre', width: 25 },
        { header: 'Categoría', key: 'categoria', width: 20 },
        { header: 'Stock', key: 'stock', width: 10 },
        { header: 'Presentaciones', key: 'presentaciones', width: 50 },
      ];

      productos.forEach((p, idx) => {
        const presStr = p.presentaciones?.map(pre => `${pre.tipo} ${pre.unidades} unidades - S/${pre.precio.toFixed(2)}`).join('; ') || '-';
        sheet.addRow({ i: idx + 1, nombre: p.nombre, categoria: p.categoria, stock: p.stock, presentaciones: presStr });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="reporte_productos.xlsx"');
      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    res.status(400).json({ mensaje: 'Formato no soportado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error generando reporte' });
  }
});

module.exports = router;
