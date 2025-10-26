const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');
require('dotenv').config({ path: path.join(__dirname, 'config/.env') });


const app = express();

app.use(express.json());
app.use(cookieParser());

const SECRET_KEY = process.env.JWT_SECRET || 'clave_secreta_nova_salud';
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nova_salud';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB conectado'))
  .catch(err => console.error('❌ Error de conexión:', err));

const Usuario = require('./models/usuarioModel');
const Producto = require('./models/productoModel');
const Venta = require('./models/ventaModel');

function protegerRuta(rolesPermitidos = []) {
  return (req, res, next) => {
    const token = req.cookies.token || req.headers['authorization']?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ mensaje: 'Acceso denegado, token no encontrado' });

    try {
      const decoded = jwt.verify(token, SECRET_KEY);
      req.usuario = decoded;

      if (rolesPermitidos.length && !rolesPermitidos.includes(req.usuario.rol)) {
        return res.status(403).json({ mensaje: 'No autorizado para esta acción' });
      }

      next();
    } catch (err) {
      return res.status(401).json({ mensaje: 'Token inválido o expirado' });
    }
  };
}

const productosRoutes = require('./routes/productos');
const ventasRoutes = require('./routes/ventas');
const usuariosRoutes = require('./routes/usuarios');
const clientesRoutes = require('./routes/clientes');

const reportesRoutes = require('./routes/reportes');
app.use('/api/reportes', reportesRoutes);


app.use('/api/productos', productosRoutes);
app.use('/api/ventas', ventasRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/clientes', clientesRoutes);


// ✅ Nueva ruta: productos con stock bajo
app.get('/api/inventario/stock-bajo', async (req, res) => {
  try {
    const productos = await Producto.find({ stock: { $lte: 5 } });
    res.json(productos);
  } catch (err) {
    console.error('Error al obtener productos con bajo stock:', err);
    res.status(500).json({ error: 'Error al obtener productos con bajo stock' });
  }
});


app.post('/api/login', async (req, res) => {
  try {
    const { correo, contraseña } = req.body;
    const usuario = await Usuario.findOne({ correo });
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    const valido = await bcrypt.compare(contraseña, usuario.contraseña);
    if (!valido) return res.status(401).json({ mensaje: 'Contraseña incorrecta' });

    const token = jwt.sign(
      { id: usuario._id, correo: usuario.correo, rol: usuario.rol },
      SECRET_KEY,
      { expiresIn: process.env.JWT_EXPIRES_IN || '3h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 3 * 60 * 60 * 1000,
    });

    res.json({
      mensaje: 'Login exitoso',
      rol: usuario.rol,
      nombre: usuario.nombre,
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ mensaje: 'Error interno en login' });
  }
});

app.use(express.static(path.join(__dirname, '../frontend')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.use((req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});
