const API_URL = 'http://localhost:4000/api/usuarios';

// === Cargar usuarios al inicio ===
document.addEventListener('DOMContentLoaded', () => {
  verificarSesionYListar();
  const form = document.getElementById('formUsuario');
  form.addEventListener('submit', registrarUsuario);
});

// === Verificar sesión y listar usuarios ===
async function verificarSesionYListar() {
  try {
    const res = await fetch(`${API_URL}/perfil`, { credentials: 'include' });
    if (!res.ok) return window.location.href = 'login.html';

    const usuario = await res.json();
    if (usuario.rol !== 'admin') {
      alert('⚠️ Solo los administradores pueden acceder a esta página.');
      return window.location.href = 'index.html';
    }

    listarUsuarios();
  } catch (err) {
    console.error('Error al verificar sesión:', err);
    window.location.href = 'login.html';
  }
}

// === Registrar nuevo usuario ===
async function registrarUsuario(e) {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value;
  const correo = document.getElementById('correo').value;
  const contraseña = document.getElementById('contraseña').value;
  const rol = document.getElementById('rol').value;
  const estado = document.getElementById('estado').value;

  try {
    const res = await fetch(`${API_URL}/registrar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ nombre, correo, contraseña, rol, estado })
    });

    const data = await res.json();
    if (!res.ok) return alert(`❌ ${data.mensaje || 'Error al registrar usuario'}`);

    alert('✅ Usuario registrado correctamente');
    document.getElementById('formUsuario').reset();
    listarUsuarios();
  } catch (err) {
    console.error('Error al registrar usuario:', err);
    alert('❌ Error de conexión con el servidor');
  }
}

// === Listar usuarios ===
async function listarUsuarios() {
  try {
    const res = await fetch(`${API_URL}/listar`, { credentials: 'include' });
    const usuarios = await res.json();

    const tbody = document.querySelector('#tablaUsuarios tbody');
    tbody.innerHTML = '';

    usuarios.forEach(u => {
      const fila = document.createElement('tr');
      fila.innerHTML = `
        <td>${u.nombre}</td>
        <td>${u.correo}</td>
        <td>${u.rol}</td>
        <td class="${u.estado}">${u.estado}</td>
        <td>
          <button class="btn-estado" onclick="cambiarEstado('${u._id}')">Cambiar Estado</button>
          <button class="btn-editar" title="Editar" onclick="editarUsuario('${u._id}')">✏️</button>
          <button class="btn-eliminar" title="Eliminar" onclick="eliminarUsuario('${u._id}')">🗑️</button>
        </td>
      `;
      tbody.appendChild(fila);
    });
  } catch (err) {
    console.error('Error al listar usuarios:', err);
  }
}

// === Cambiar estado del usuario ===
async function cambiarEstado(id) {
  if (!confirm('¿Deseas cambiar el estado de este usuario?')) return;

  try {
    const res = await fetch(`${API_URL}/estado/${id}`, { method: 'PUT', credentials: 'include' });
    const data = await res.json();
    if (!res.ok) return alert(`❌ ${data.mensaje}`);
    alert(`✅ ${data.mensaje}`);
    listarUsuarios();
  } catch (err) {
    console.error('Error al cambiar estado:', err);
  }
}

// === Editar usuario ===
async function editarUsuario(id) {
  const nuevoNombre = prompt('Ingrese el nuevo nombre del usuario:');
  if (!nuevoNombre) return alert('El nombre no puede estar vacío.');

  const nuevoRol = prompt('Ingrese el nuevo rol (admin o trabajador):', 'trabajador');
  if (!['admin', 'trabajador'].includes(nuevoRol)) return alert('Rol inválido.');

  try {
    const res = await fetch(`${API_URL}/editar/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nuevoNombre, rol: nuevoRol })
    });

    const data = await res.json();
    if (!res.ok) return alert(`❌ ${data.mensaje || 'Error al editar usuario'}`);

    alert('✅ Usuario actualizado correctamente');
    listarUsuarios();
  } catch (err) {
    console.error('Error al editar usuario:', err);
    alert('❌ Error de conexión con el servidor');
  }
}

// === Eliminar usuario ===
async function eliminarUsuario(id) {
  if (!confirm('¿Seguro que deseas eliminar este usuario?')) return;

  try {
    const res = await fetch(`${API_URL}/eliminar/${id}`, { method: 'DELETE', credentials: 'include' });
    const data = await res.json();
    if (!res.ok) return alert(`❌ ${data.mensaje || 'Error al eliminar usuario'}`);

    alert('✅ Usuario eliminado correctamente');
    listarUsuarios();
  } catch (err) {
    console.error('Error al eliminar usuario:', err);
    alert('❌ Error de conexión con el servidor');
  }
}
