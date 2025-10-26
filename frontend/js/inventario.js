const API_URL = "/api/productos";

// Cargar productos
async function cargarProductos() {
  const res = await fetch(API_URL, { credentials: "include" });
  const data = await res.json();

  const tbody = document.querySelector("#tablaProductos tbody");
  tbody.innerHTML = "";
  data.forEach(p => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.nombre}</td>
      <td>${p.categoria}</td>
      <td>S/ ${(p.precioUnitario ?? 0).toFixed(2)}</td>
      <td>S/ ${(p.precioTableta ?? 0).toFixed(2)}</td>
      <td>${p.stock}</td>
      <td>${new Date(p.fechaRegistro).toLocaleDateString()}</td>
      <td class="acciones">
        <button class="editar" onclick="editarProducto('${p._id}')">Editar</button>
        <button class="eliminar" onclick="eliminarProducto('${p._id}')">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// Registrar producto
document.getElementById("formProducto").addEventListener("submit", async e => {
  e.preventDefault();

  const producto = {
    nombre: document.getElementById("nombre").value.trim(),
    categoria: document.getElementById("categoria").value,
    precioUnitario: document.getElementById("precioUnitario").value ? parseFloat(document.getElementById("precioUnitario").value) : 0,
    precioTableta: document.getElementById("precioTableta").value ? parseFloat(document.getElementById("precioTableta").value) : 0,
    stock: parseInt(document.getElementById("stock").value)
  };

  // Validación
  if(!producto.nombre || !producto.categoria || isNaN(producto.stock)){
    alert("❌ Complete todos los campos obligatorios correctamente");
    return;
  }

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(producto)
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      alert("❌ Error al registrar medicamento: " + (errorData.mensaje || res.statusText));
      return;
    }

    alert("✅ Medicamento registrado correctamente");
    e.target.reset();
    cargarProductos();
  } catch (err) {
    console.error(err);
    alert("❌ Error de conexión con el servidor");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const usuario = JSON.parse(sessionStorage.getItem("usuario"));
  const formProducto = document.getElementById("formProducto");

  if (!usuario) {
    alert("⚠️ Debes iniciar sesión para acceder.");
    window.location.href = "login.html";
    return;
  }

  if (usuario.rol !== "admin") {
    formProducto.style.display = "none"; // Oculta formulario
    const aviso = document.createElement("p");
    aviso.textContent = "⚠️ Solo los administradores pueden registrar medicamentos.";
    aviso.style.color = "red";
    formProducto.parentNode.insertBefore(aviso, formProducto);
  }

  // Función para cargar productos
  cargarProductos();
});


// Eliminar producto
async function eliminarProducto(id) {
  if (!confirm("¿Eliminar este medicamento?")) return;
  const res = await fetch(`${API_URL}/${id}`, { method: "DELETE", credentials: "include" });
  if (res.ok) cargarProductos();
}

// Editar producto
async function editarProducto(id) {
  const nuevoStock = prompt("Ingrese nuevo stock:");
  if (nuevoStock === null) return;

  await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ stock: parseInt(nuevoStock) })
  });
  cargarProductos();
}

// Cargar al iniciar
cargarProductos();
