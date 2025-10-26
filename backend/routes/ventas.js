const express = require('express');
const router = express.Router();
const Venta = require('../models/ventaModel');
const Producto = require('../models/productoModel');

// --- Obtener todas las ventas ---
router.get('/', async (req, res) => {
  try {
    const ventas = await Venta.find()
      .sort({ fecha: -1 })
      .populate('producto', 'nombre presentaciones stock');

    const ventasCompletas = ventas.map(v => ({
      _id: v._id,
      nombreProducto: v.nombreProducto || v.producto?.nombre,
      producto: v.producto?._id,
      cantidad: v.cantidad,
      tipoUnidad: v.tipoUnidad,
      total: v.total,
      fecha: v.fecha,
      stockActual: v.producto?.stock
    }));

    res.json(ventasCompletas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al obtener ventas', error: err.message });
  }
});

// --- Registrar nueva venta ---
router.post('/', async (req, res) => {
  try {
    const { productoId, cantidad, tipoUnidad } = req.body;

    if (!productoId || !cantidad || !tipoUnidad)
      return res.status(400).json({ mensaje: 'Datos incompletos' });

    const producto = await Producto.findById(productoId);
    if (!producto) return res.status(404).json({ mensaje: 'Producto no encontrado' });

    const presentacion = producto.presentaciones.find(
      p => p.tipo.toLowerCase() === tipoUnidad.toLowerCase()
    );
    if (!presentacion)
      return res.status(400).json({ mensaje: 'Presentación no encontrada' });

    const stockDisponible = Math.floor(producto.stock / presentacion.unidades);
    if (cantidad > stockDisponible)
      return res.status(400).json({ mensaje: `Stock insuficiente. Solo quedan ${stockDisponible}` });

    const venta = new Venta({
      producto: productoId,
      nombreProducto: producto.nombre,
      cantidad,
      tipoUnidad,
      total: cantidad * presentacion.precio
    });

    await venta.save();

    producto.stock -= cantidad * presentacion.unidades;
    await producto.save();

    res.status(201).json(venta);
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error en el servidor', error: err.message });
  }
});

// --- Editar una venta ---
router.put('/:id', async (req, res) => {
  try {
    const { cantidad, tipoUnidad } = req.body;
    const venta = await Venta.findById(req.params.id);
    if (!venta) return res.status(404).json({ mensaje: 'Venta no encontrada' });

    const producto = await Producto.findById(venta.producto);
    if (!producto) return res.status(404).json({ mensaje: 'Producto no encontrado' });

    // Restaurar stock previo
    const presentacionOld = producto.presentaciones.find(
      p => p.tipo.toLowerCase() === venta.tipoUnidad.toLowerCase()
    );
    if (presentacionOld) producto.stock += venta.cantidad * presentacionOld.unidades;

    // Verificar stock nuevo
    const presentacionNew = producto.presentaciones.find(
      p => p.tipo.toLowerCase() === tipoUnidad.toLowerCase()
    );
    if (!presentacionNew) return res.status(400).json({ mensaje: 'Presentación no encontrada' });

    const stockDisponible = Math.floor(producto.stock / presentacionNew.unidades);
    if (cantidad > stockDisponible)
      return res.status(400).json({ mensaje: `Stock insuficiente. Solo quedan ${stockDisponible}` });

    // Actualizar venta
    venta.cantidad = cantidad;
    venta.tipoUnidad = tipoUnidad;
    venta.total = cantidad * presentacionNew.precio;
    await venta.save();

    // Actualizar stock del producto
    producto.stock -= cantidad * presentacionNew.unidades;
    await producto.save();

    res.json({ mensaje: 'Venta editada correctamente', venta });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error en el servidor', error: err.message });
  }
});

// --- Eliminar venta ---
router.delete('/:id', async (req, res) => {
  try {
    const venta = await Venta.findById(req.params.id);
    if (!venta) return res.status(404).json({ mensaje: 'Venta no encontrada' });

    const producto = await Producto.findById(venta.producto);
    if (producto) {
      const presentacion = producto.presentaciones.find(
        p => p.tipo.toLowerCase() === venta.tipoUnidad.toLowerCase()
      );
      if (presentacion) producto.stock += venta.cantidad * presentacion.unidades;
      await producto.save();
    }

    await venta.deleteOne();
    res.json({ mensaje: 'Venta eliminada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error en el servidor', error: err.message });
  }
});

module.exports = router;
