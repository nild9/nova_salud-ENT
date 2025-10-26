const buscarProducto = document.getElementById("buscarProducto");
const listaProductos = document.getElementById("listaProductos");
const inputCantidad = document.getElementById("cantidad");
const tipoVentaSelect = document.getElementById("tipoVenta");
const inputPrecio = document.getElementById("precio");
const formVenta = document.getElementById("formVenta");
const tablaVentas = document.querySelector("#tablaVentas tbody");

let inventario = [];
let ventas = [];
let editarVentaId = null; // ID de la venta que se va a editar
let editarVentaIdProducto = null; // ID del producto al editar

// --- Cargar inventario ---
async function cargarInventario() {
  try {
    const res = await fetch('/api/productos');
    inventario = await res.json();
  } catch (err) {
    console.error("Error cargando inventario:", err);
  }
}

// --- Cargar ventas ---
async function cargarVentas() {
  try {
    const res = await fetch('/api/ventas');
    ventas = await res.json();
    renderVentas();
  } catch (err) {
    console.error("Error cargando ventas:", err);
  }
}

// --- Mostrar lista de productos ---
function mostrarListaProductos(filtro) {
  listaProductos.innerHTML = "";
  if (!filtro) {
    listaProductos.style.display = "none";
    return;
  }

  const filtrados = inventario.filter(p => p.nombre.toLowerCase().includes(filtro.toLowerCase()));
  filtrados.forEach(prod => {
    const div = document.createElement("div");
    div.textContent = `${prod.nombre} (Stock total: ${prod.stock})`;
    div.addEventListener("click", () => {
      buscarProducto.value = prod.nombre;
      buscarProducto.dataset.id = prod._id;
      editarVentaIdProducto = prod._id; // almacenar para editar
      listaProductos.style.display = "none";

      // Llenar opciones de unidades
      tipoVentaSelect.innerHTML = "";
      prod.presentaciones.forEach(p => {
        const option = document.createElement("option");
        option.value = p.tipo;
        option.textContent = `${p.tipo} - ${p.unidades} unidades`;
        tipoVentaSelect.appendChild(option);
      });

      calcularPrecio();
    });
    listaProductos.appendChild(div);
  });
  listaProductos.style.display = filtrados.length ? "block" : "none";
}

buscarProducto.addEventListener("input", e => mostrarListaProductos(e.target.value));
buscarProducto.addEventListener("focus", e => mostrarListaProductos(e.target.value));
document.addEventListener("click", e => {
  if (!e.target.closest("#buscarProducto")) listaProductos.style.display = "none";
});

// --- Calcular precio ---
function calcularPrecio() {
  const productoId = buscarProducto.dataset.id || editarVentaIdProducto;
  const cantidad = parseInt(inputCantidad.value);
  const tipoVenta = tipoVentaSelect.value;
  const producto = inventario.find(p => p._id === productoId);

  if (!producto || !cantidad || !tipoVenta) {
    inputPrecio.value = "";
    return;
  }

  const presentacion = producto.presentaciones.find(p => p.tipo === tipoVenta);
  if (!presentacion) {
    inputPrecio.value = "";
    return;
  }

  const stockDisponible = Math.floor(producto.stock / presentacion.unidades);
  if (cantidad > stockDisponible) {
    inputPrecio.value = "";
    alert(`Stock insuficiente (${stockDisponible} unidades disponibles)`);
    return;
  }

  inputPrecio.value = (presentacion.precio * cantidad).toFixed(2);
}

inputCantidad.addEventListener("input", calcularPrecio);
tipoVentaSelect.addEventListener("change", calcularPrecio);

// --- Renderizar ventas ---
// --- Renderizar ventas ---
function renderVentas() {
  tablaVentas.innerHTML = "";
  ventas.forEach(v => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${v.nombreProducto}</td>
      <td>${v.cantidad} (${v.tipoUnidad})</td>
      <td>${parseFloat(v.total).toFixed(2)}</td>
      <td>${new Date(v.fecha).toLocaleString()}</td>
      <td>
        <button class="accion-btn editar" data-id="${v._id}" title="Editar">
          <i class="fas fa-edit"></i>
        </button>
        <button class="accion-btn eliminar" data-id="${v._id}" title="Eliminar">
          <i class="fas fa-trash-alt"></i>
        </button>
      </td>
    `;
    tablaVentas.appendChild(fila);

    // --- Botón eliminar ---
    fila.querySelector(".eliminar").addEventListener("click", async () => {
      if (!confirm("¿Deseas eliminar esta venta?")) return;
      try {
        await fetch(`/api/ventas/${v._id}`, { method: 'DELETE' });
        await cargarInventario();
        await cargarVentas();
      } catch (err) {
        console.error(err);
        alert("Error al eliminar la venta");
      }
    });

    // --- Botón editar ---
    fila.querySelector(".editar").addEventListener("click", () => {
      const ahora = new Date();
      const fechaVenta = new Date(v.fecha);
      const minutos = (ahora - fechaVenta) / 1000 / 60;

      if (minutos > 5) {
        alert("Solo se puede editar la venta dentro de los primeros 5 minutos");
        return;
      }

      editarVentaId = v._id;
      buscarProducto.value = v.nombreProducto;
      buscarProducto.dataset.id = v.producto; // ID del producto
      editarVentaIdProducto = v.producto; // almacenar ID para editar
      inputCantidad.value = v.cantidad;

      tipoVentaSelect.innerHTML = `<option value="${v.tipoUnidad}" selected>${v.tipoUnidad}</option>`;
      inputPrecio.value = parseFloat(v.total).toFixed(2);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// --- Registrar o editar venta ---
formVenta.addEventListener("submit", async e => {
  e.preventDefault();

  const productoId = buscarProducto.dataset.id || editarVentaIdProducto;
  const producto = inventario.find(p => p._id === productoId);
  const cantidad = parseInt(inputCantidad.value);
  const tipoUnidad = tipoVentaSelect.value;

  if (!producto) {
    alert("Selecciona un producto válido.");
    return;
  }
  if (!cantidad || cantidad <= 0 || isNaN(cantidad)) {
    alert("Ingresa una cantidad válida.");
    return;
  }
  if (!tipoUnidad) {
    alert("Selecciona un tipo de unidad.");
    return;
  }

  const payload = {
    productoId, // <--- ahora sí enviamos el ID del producto
    cantidad,
    tipoUnidad
  };

  try {
    let res;
    if (editarVentaId) {
      // --- Editar venta ---
      res = await fetch(`/api/ventas/${editarVentaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      // --- Registrar venta ---
      res = await fetch('/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    const data = await res.json();

    if (res.ok) {
      formVenta.reset();
      inputPrecio.value = "";
      buscarProducto.dataset.id = "";
      editarVentaId = null;
      editarVentaIdProducto = null;
      tipoVentaSelect.innerHTML = "";
      await cargarInventario();
      await cargarVentas();
      alert(data.mensaje || "Operación exitosa");
    } else {
      alert(data.mensaje || "Error al procesar la venta");
    }
  } catch (err) {
    console.error(err);
    alert("Error en el servidor");
  }
});

// --- Inicializar ---
(async function init() {
  await cargarInventario();
  await cargarVentas();
})();
