const API_URL = "http://localhost:4000/api/clientes";

let clientes = [];
let editId = null;

const form = document.getElementById("formCliente");
const tabla = document.querySelector("#tablaClientes tbody");

// ===============================
// CARGAR CLIENTES DESDE MONGODB
// ===============================
async function cargarClientes() {
  const res = await fetch(API_URL);
  clientes = await res.json();
  mostrarClientes();
}
cargarClientes();

// ===============================
// GUARDAR / EDITAR CLIENTE
// ===============================
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const clienteData = {
    nombre: form.nombre.value,
    correo: form.correo.value,
    telefono: form.telefono.value,
    fechaRegistro: form.fechaRegistro.value
  };

  try {
    if (!editId) {
      // 👉 Crear nuevo
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clienteData)
      });
      if (!res.ok) throw new Error("Error al guardar cliente");
    } else {
      // 👉 Editar existente
      const res = await fetch(`${API_URL}/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clienteData)
      });
      if (!res.ok) throw new Error("Error al editar cliente");
      editId = null;
    }

    form.reset();
    await cargarClientes();
  } catch (error) {
    alert(error.message);
  }
});

// ===============================
// MOSTRAR CLIENTES EN TABLA
// ===============================
function mostrarClientes() {
  tabla.innerHTML = "";

  clientes.forEach((c) => {
    const fila = document.createElement("tr");
    const fecha = new Date(c.fechaRegistro).toLocaleDateString();
    fila.innerHTML = `
      <td>${c.nombre}</td>
      <td>${c.correo}</td>
      <td>${c.telefono}</td>
      <td>${fecha}</td>
      <td>
        <button class="btn-editar" onclick="editarCliente('${c._id}')">✏️</button>
        <button class="btn-eliminar" onclick="eliminarCliente('${c._id}')">🗑️</button>
      </td>
    `;
    tabla.appendChild(fila);
  });
}

// ===============================
// EDITAR CLIENTE
// ===============================
function editarCliente(id) {
  const c = clientes.find(cli => cli._id === id);
  form.nombre.value = c.nombre;
  form.correo.value = c.correo;
  form.telefono.value = c.telefono;
  form.fechaRegistro.value = c.fechaRegistro.split("T")[0];
  editId = id;
}

// ===============================
// ELIMINAR CLIENTE
// ===============================
async function eliminarCliente(id) {
  if (confirm("¿Seguro que deseas eliminar este cliente?")) {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (res.ok) {
      await cargarClientes();
    } else {
      alert("Error al eliminar cliente");
    }
  }
}
