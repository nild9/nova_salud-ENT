// frontend/js/verificarSesion.js
async function verificarSesion() {
  try {
    const res = await fetch('http://localhost:4000/api/usuarios/perfil', {
      method: 'GET',
      credentials: 'include', // envía cookies
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) {
      // Si el token no existe o es inválido
      window.location.href = 'login.html';
      return;
    }

    const usuario = await res.json();
    console.log('Usuario activo:', usuario);
    // Aquí puedes mostrar el nombre o rol en tu UI
  } catch (err) {
    console.error('Error al verificar sesión:', err);
    window.location.href = 'login.html';
  }
}

// Bloquear flechas ← y →
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
  }
});

// Ejecutar verificación al cargar la página
verificarSesion();
