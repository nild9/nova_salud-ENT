const mongoose = require('mongoose');

const ventaSchema = new mongoose.Schema({
  producto: { type: mongoose.Schema.Types.ObjectId, ref: 'Producto', required: true },
  nombreProducto: { type: String, required: true },
  cantidad: { type: Number, required: true, min: 1 },
  tipoUnidad: { type: String, enum: ['cápsula','tableta','caja'], required: true },
  total: { type: Number, required: true, min: 0 },
  fecha: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Venta || mongoose.model('Venta', ventaSchema);
