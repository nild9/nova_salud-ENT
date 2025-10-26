const express = require('express');
const router = express.Router();
const { protegerRuta } = require('../middlewares/authMiddleware');
const {
  createProduct,
  listProducts,
  updateProduct,
  updateStock,
  deleteProduct,
  criticalProducts
} = require('../controllers/productoController');

// Listar todos los productos (todos pueden)
router.get('/', protegerRuta(), listProducts);

// Productos críticos (solo admin)
router.get('/criticos', protegerRuta(['admin']), criticalProducts);

// Crear producto (solo admin)
router.post('/', protegerRuta(['admin']), createProduct);

// Actualizar producto (solo admin)
router.put('/:id', protegerRuta(['admin']), updateProduct);

// Actualizar stock (solo admin)
router.patch('/:id/stock', protegerRuta(['admin']), updateStock);

// Eliminar producto (solo admin)
router.delete('/:id', protegerRuta(['admin']), deleteProduct);

module.exports = router;
