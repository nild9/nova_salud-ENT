const express = require('express');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/usuarioModel');
const { protegerRuta } = require('../middlewares/authMiddleware');
const router = express.Router();

// ====== REGISTRO DE USUARIO (solo admin) ======
router.post('/registrar', protegerRuta(['admin']), async (req, res) => {
  try {
    const { nombre, correo, contraseña, rol, estado } = req.body;

    if (!nombre || !correo || !contraseña) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    // Verificar si el correo ya existe
    const existe = await Usuario.findOne({ correo });
    if (existe) {
      return res.status(400).json({ mensaje: 'El correo ya está registrado' });
    }

    const nuevoUsuario = new Usuario({
      nombre,
      correo,
      contraseña,
      rol: rol || 'trabajador',
      estado: estado || 'activo'
    });

    await nuevoUsuario.save();
    res.json({ mensaje: '✅ Usuario registrado correctamente', usuario: nuevoUsuario });
  } catch (err) {
    res.status(400).json({ mensaje: 'Error al registrar usuario', error: err.message });
  }
});

// ====== LOGIN ======
router.post('/login', async (req, res) => {
  const { correo, contraseña } = req.body;

  try {
    const usuario = await Usuario.findOne({ correo });
    if (!usuario) return res.status(400).json({ mensaje: 'Usuario no encontrado' });

    if (usuario.estado === 'desactivo') {
      return res.status(403).json({ mensaje: 'Usuario desactivado. Contacta al administrador.' });
    }

    const esValido = await usuario.compararContraseña(contraseña);
    if (!esValido) return res.status(400).json({ mensaje: 'Contraseña incorrecta' });

    // Generar token JWT
    const token = jwt.sign(
      { id: usuario._id, rol: usuario.rol, nombre: usuario.nombre },
      'CLAVE_SECRETA_SUPER_SEGURA',
      { expiresIn: '2h' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 2 * 60 * 60 * 1000
    });

    res.json({
      mensaje: 'Inicio de sesión exitoso',
      rol: usuario.rol,
      nombre: usuario.nombre,
      token
    });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error interno en login', error: err.message });
  }
});

// ====== LOGOUT ======
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ mensaje: 'Sesión cerrada correctamente' });
});

// ====== PERFIL ======
router.get('/perfil', protegerRuta(), async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id).select('-contraseña');
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al obtener perfil', error: err.message });
  }
});

// ====== LISTAR USUARIOS (solo admin) ======
router.get('/listar', protegerRuta(['admin']), async (req, res) => {
  try {
    const usuarios = await Usuario.find().select('-contraseña');
    res.json(usuarios);
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al listar usuarios', error: err.message });
  }
});

// ====== CAMBIAR ESTADO DE USUARIO (solo admin) ======
router.put('/estado/:id', protegerRuta(['admin']), async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    usuario.estado = usuario.estado === 'activo' ? 'desactivo' : 'activo';
    await usuario.save();

    res.json({ mensaje: `Estado cambiado a ${usuario.estado}`, usuario });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al cambiar estado', error: err.message });
  }
});

// ====== EDITAR USUARIO (solo admin) ======
router.put('/editar/:id', protegerRuta(['admin']), async (req, res) => {
  try {
    const { nombre, correo, rol, estado, contraseña } = req.body;

    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    if (nombre) usuario.nombre = nombre;
    if (correo) usuario.correo = correo;
    if (rol) usuario.rol = rol;
    if (estado) usuario.estado = estado;

    if (contraseña) {
      usuario.contraseña = contraseña; // Se cifrará automáticamente por pre-save
    }

    await usuario.save();
    res.json({ mensaje: 'Usuario actualizado correctamente', usuario });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al editar usuario', error: err.message });
  }
});

// ====== ELIMINAR USUARIO (solo admin) ======
router.delete('/eliminar/:id', protegerRuta(['admin']), async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) return res.status(404).json({ mensaje: 'Usuario no encontrado' });

    await usuario.deleteOne();
    res.json({ mensaje: 'Usuario eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ mensaje: 'Error al eliminar usuario', error: err.message });
  }
});

module.exports = router;
