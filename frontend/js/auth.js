// auth.js

// ===== BLOQUEAR FLECHAS <- Y -> =====
document.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();    // evita acción por defecto
        e.stopPropagation();   // evita que llegue a otros listeners
        return false;
    }
});

// ===== VERIFICAR SESIÓN =====
async function verificarSesion() {
    try {
        const res = await fetch('http://localhost:4000/api/usuarios/perfil', {
            method: 'GET',
            credentials: 'include', // envía cookies automáticamente
            headers: { 'Content-Type': 'application/json' }
        });

        if (!res.ok) {
            // Si no hay sesión válida, ir a login
            window.location.href = 'login.html';
            return;
        }

        const usuario = await res.json();
        console.log('Usuario activo:', usuario);
    } catch (err) {
        console.error('Error al verificar sesión:', err);
        window.location.href = 'login.html';
    }
}

// ===== EJECUTAR AL CARGAR =====
document.addEventListener('DOMContentLoaded', verificarSesion);
