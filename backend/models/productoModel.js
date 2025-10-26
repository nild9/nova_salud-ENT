const mongoose = require('mongoose');

const presentacionSchema = new mongoose.Schema({
  tipo: { type: String, enum: ['cápsula', 'tableta', 'caja'], required: true },
  unidades: { type: Number, required: true, min: 1, default: 1 },
  precio: { type: Number, required: true, min: 0 }
});

const productoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  categoria: { type: String, required: true },
  stock: { type: Number, required: true, min: 0 },
  presentaciones: [presentacionSchema],
  fechaRegistro: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Producto', productoSchema);
