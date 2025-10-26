document.getElementById('btnLogin').addEventListener('click', async () => {
  const correo = document.getElementById('correo').value.trim();
  const contraseña = document.getElementById('contraseña').value.trim();
  const mensajeError = document.getElementById('mensajeError');

  if (!correo || !contraseña) {
    mensajeError.textContent = 'Por favor, complete todos los campos.';
    return;
  }

  try {
    const res = await fetch('http://localhost:4000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ correo, contraseña })
    });

    const data = await res.json();

    if (res.ok) {
      // Guardar datos del usuario en localStorage/sessionStorage
      sessionStorage.setItem('usuario', JSON.stringify(data.usuario));

      // Redirigir a la página principal
      window.location.href = 'index.html';
    } else {
      mensajeError.textContent = data.mensaje || 'Credenciales incorrectas.';
    }
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    mensajeError.textContent = 'Error al conectar con el servidor.';
  }
});
