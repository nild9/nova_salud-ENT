const Producto = require('../models/productoModel');
const Venta = require('../models/ventaModel');

// Listar todas las ventas
const listVentas = async (req, res) => {
  try {
    const ventas = await Venta.find().sort({ fecha: -1 });
    res.json(ventas);
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al obtener ventas' });
  }
};

// Crear una nueva venta
const createVenta = async (req, res) => {
  try {
    const { nombreProducto, cantidad, tipoUnidad } = req.body;

    if (!nombreProducto || !cantidad || !tipoUnidad) {
      return res.status(400).json({ mensaje: 'Faltan datos obligatorios' });
    }

    const producto = await Producto.findOne({ nombre: nombreProducto });
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const presentacion = producto.presentaciones.find(p => p.tipo === tipoUnidad);
    if (!presentacion) {
      return res.status(400).json({ mensaje: `No existe la presentación "${tipoUnidad}" para este producto` });
    }

    const stockDisponible = Math.floor(producto.stock / presentacion.unidades);
    if (cantidad > stockDisponible) {
      return res.status(400).json({ mensaje: `Stock insuficiente. Solo quedan ${stockDisponible} unidades de ${tipoUnidad}.` });
    }

    const total = presentacion.precio * cantidad;
    producto.stock -= cantidad * presentacion.unidades;
    await producto.save();

    const venta = await Venta.create({
      producto: producto._id,
      nombreProducto: producto.nombre,
      cantidad,
      tipoUnidad,
      total
    });

    res.status(201).json({
      mensaje: 'Venta registrada correctamente',
      venta: {
        _id: venta._id,
        nombreProducto: venta.nombreProducto,
        cantidad: venta.cantidad,
        tipoUnidad: venta.tipoUnidad,
        total: venta.total,
        fecha: venta.fecha
      },
      nuevoStock: producto.stock
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al registrar venta' });
  }
};

// Eliminar una venta y restaurar stock
const deleteVenta = async (req, res) => {
  try {
    const { id } = req.params;
    const venta = await Venta.findById(id);
    if (!venta) {
      return res.status(404).json({ mensaje: 'Venta no encontrada' });
    }

    const producto = await Producto.findById(venta.producto);
    if (producto) {
      const presentacion = producto.presentaciones.find(p => p.tipo === venta.tipoUnidad);
      if (presentacion) {
        producto.stock += venta.cantidad * presentacion.unidades;
        await producto.save();
      }
    }

    await Venta.findByIdAndDelete(id);

    res.json({ mensaje: 'Venta eliminada y stock restaurado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al eliminar venta' });
  }
};

// Editar venta (solo dentro de los primeros 5 minutos)
const updateVenta = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombreProducto, cantidad, tipoUnidad } = req.body;

    const venta = await Venta.findById(id);
    if (!venta) {
      return res.status(404).json({ mensaje: 'Venta no encontrada' });
    }

    const tiempoTranscurrido = (new Date() - venta.fecha) / 1000 / 60; // minutos
    if (tiempoTranscurrido > 5) {
      return res.status(400).json({ mensaje: 'Solo se puede editar la venta dentro de los primeros 5 minutos' });
    }

    const producto = await Producto.findOne({ nombre: nombreProducto });
    if (!producto) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const presentacion = producto.presentaciones.find(p => p.tipo === tipoUnidad);
    if (!presentacion) {
      return res.status(400).json({ mensaje: `No existe la presentación "${tipoUnidad}" para este producto` });
    }

    // Restaurar stock anterior
    const productoAnterior = await Producto.findById(venta.producto);
    if (productoAnterior) {
      const presentacionAnterior = productoAnterior.presentaciones.find(p => p.tipo === venta.tipoUnidad);
      if (presentacionAnterior) {
        productoAnterior.stock += venta.cantidad * presentacionAnterior.unidades;
        await productoAnterior.save();
      }
    }

    // Verificar stock disponible para la nueva venta
    const stockDisponible = Math.floor(producto.stock / presentacion.unidades);
    if (cantidad > stockDisponible) {
      return res.status(400).json({ mensaje: `Stock insuficiente. Solo quedan ${stockDisponible} unidades de ${tipoUnidad}.` });
    }

    // Restar stock para la nueva venta
    producto.stock -= cantidad * presentacion.unidades;
    await producto.save();

    venta.producto = producto._id;
    venta.nombreProducto = producto.nombre;
    venta.cantidad = cantidad;
    venta.tipoUnidad = tipoUnidad;
    venta.total = presentacion.precio * cantidad;
    await venta.save();

    res.json({ mensaje: 'Venta editada correctamente', venta });
  } catch (err) {
    console.error(err);
    res.status(500).json({ mensaje: 'Error al editar venta' });
  }
};

module.exports = { listVentas, createVenta, deleteVenta, updateVenta };
