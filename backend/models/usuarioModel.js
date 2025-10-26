const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const usuarioSchema = new mongoose.Schema({
  nombre: { 
    type: String, 
    required: [true, 'El nombre es obligatorio'], 
    trim: true 
  },
  correo: { 
    type: String, 
    required: [true, 'El correo es obligatorio'], 
    unique: true, 
    lowercase: true, 
    trim: true 
  },
  contraseña: { 
    type: String, 
    required: [true, 'La contraseña es obligatoria'], 
    minlength: [6, 'La contraseña debe tener al menos 6 caracteres']
  },
  rol: { 
    type: String, 
    enum: ['admin', 'trabajador'], 
    default: 'trabajador' 
  },
  estado: { 
    type: String, 
    enum: ['activo', 'desactivo'], 
    default: 'activo' 
  }
}, { 
  timestamps: true
});

// Encriptar contraseña antes de guardar
usuarioSchema.pre('save', async function (next) {
  if (!this.isModified('contraseña')) return next();
  const salt = await bcrypt.genSalt(10);
  this.contraseña = await bcrypt.hash(this.contraseña, salt);
  next();
});

// Comparar contraseña
usuarioSchema.methods.compararContraseña = async function (passwordIngresada) {
  return await bcrypt.compare(passwordIngresada, this.contraseña);
};

module.exports = mongoose.model('Usuario', usuarioSchema);
