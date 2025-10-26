const jwt = require('jsonwebtoken');
const Usuario = require('../models/usuarioModel');

exports.protegerRuta = (rolesPermitidos = []) => {
  return async (req, res, next) => {
    try {
      console.log('🟡 Ejecutando protegerRuta...');
      console.log('Cookies recibidas:', req.cookies);

      // Buscar token en cookie o encabezado
      let token = req.cookies?.token;

      if (!token && req.headers.authorization?.startsWith('Bearer ')) {
        token = req.headers.authorization.split(' ')[1];
      }

      if (!token) {
        console.log('❌ No se encontró token en cookies ni headers');
        return res.status(401).json({ mensaje: 'Acceso denegado, token no encontrado' });
      }

      // 🔐 Verificar token (usando la misma clave del login)
      const decoded = jwt.verify(token, 'CLAVE_SECRETA_SUPER_SEGURA');
      console.log('🔑 Token verificado correctamente. ID usuario:', decoded.id);

      // Buscar usuario
      const usuario = await Usuario.findById(decoded.id);
      if (!usuario) {
        console.log('❌ Usuario no encontrado en la base de datos');
        return res.status(404).json({ mensaje: 'Usuario no encontrado' });
      }

      req.usuario = usuario;

      // Verificar rol si hay restricción
      if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(usuario.rol)) {
        console.log(`❌ Rol no permitido: ${usuario.rol}`);
        return res.status(403).json({ mensaje: 'No autorizado: rol no permitido' });
      }

      console.log(`✅ Usuario autenticado: ${usuario.nombre || usuario.email} (rol: ${usuario.rol})`);
      next();

    } catch (err) {
      console.error('❌ Error en protegerRuta:', err.message);
      return res.status(401).json({ mensaje: 'Token inválido o expirado', error: err.message });
    }
  };
};
