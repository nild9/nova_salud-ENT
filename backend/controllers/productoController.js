const Producto = require('../models/productoModel');

// 🟢 Crear producto
exports.createProduct = async (req, res) => {
  try {
    const nuevoProducto = new Producto(req.body);
    await nuevoProducto.save();
    res.status(201).json({
      mensaje: 'Producto registrado correctamente',
      producto: nuevoProducto
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// 🟢 Listar productos
exports.listProducts = async (req, res) => {
  try {
    const productos = await Producto.find().sort({ nombre: 1 });
    res.json(productos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🟢 Actualizar producto
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const actualizado = await Producto.findByIdAndUpdate(id, req.body, { new: true });
    if (!actualizado) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ mensaje: 'Producto actualizado correctamente', producto: actualizado });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// 🟢 Actualizar stock (sumar o restar)
exports.updateStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { delta } = req.body; // ejemplo: { "delta": +10 } o { "delta": -3 }

    const producto = await Producto.findById(id);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

    producto.stock = Math.max(producto.stock + delta, 0);
    await producto.save();

    res.json({ mensaje: 'Stock actualizado correctamente', producto });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// 🟢 Eliminar producto
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const eliminado = await Producto.findByIdAndDelete(id);
    if (!eliminado) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ mensaje: 'Producto eliminado correctamente', producto: eliminado });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 🟢 Productos críticos (stock ≤ 10)
exports.criticalProducts = async (req, res) => {
  try {
    const list = await Producto.find({ stock: { $lte: 10 } });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
