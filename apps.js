import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

// SUPABASE
const supabaseClient = createClient(
  "https://htfdnisdbpcubsllfyxa.supabase.co",
  "sb_publishable_DXDgp0rhvyYw_gF8mdcIVg_QW1dJ9Jo"
);

// DOM
const lista = document.getElementById("lista");
const alerta = document.getElementById("alerta");
const buscador = document.getElementById("buscador");

let productos = [];

/* =========================
   INICIO DIRECTO (SIN DOM READY)
========================= */
setTimeout(() => {
    eventos();
    cargarProductos();
    realtime();
}, 300);

/* =========================
   EVENTOS
========================= */
function eventos() {

    const btn = document.getElementById("agregarBtn");

    if (!btn) {
        console.error("❌ No se encontró agregarBtn");
        return;
    }

    btn.addEventListener("click", agregarProducto);

    buscador.addEventListener("input", render);
}

/* =========================
   CARGAR
========================= */
async function cargarProductos() {
    const { data, error } = await supabaseClient
        .from("stock")
        .select("*")
        .order("id");

    if (error) {
        console.error(error);
        return;
    }

    productos = data || [];
    render();
}

/* =========================
   AGREGAR
========================= */
async function agregarProducto() {

    console.log("✔ CLICK AGREGAR FUNCIONA");

    const nombre = document.getElementById("nombre").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const cantidad = Number(document.getElementById("cantidad").value);

    if (!nombre || !categoria || isNaN(cantidad)) {
        alert("Completa todos los campos");
        return;
    }

    const { error } = await supabaseClient
        .from("stock")
        .insert([{ nombre, categoria, cantidad }]);

    if (error) {
        console.error(error);
        alert(error.message);
        return;
    }

    document.getElementById("nombre").value = "";
    document.getElementById("categoria").value = "";
    document.getElementById("cantidad").value = "";

    cargarProductos();
}

/* =========================
   ELIMINAR
========================= */
async function eliminar(id) {
    await supabaseClient
        .from("stock")
        .delete()
        .eq("id", id);

    cargarProductos();
}

/* =========================
   MODIFICAR
========================= */
async function modificar(id, cantidad) {
    await supabaseClient
        .from("stock")
        .update({ cantidad })
        .eq("id", id);

    cargarProductos();
}

/* =========================
   RENDER
========================= */
function render() {

    const filtro = (buscador?.value || "").toLowerCase();

    lista.innerHTML = "";

    let bajos = [];

    (productos || [])
        .filter(p =>
            p.nombre.toLowerCase().includes(filtro) ||
            p.categoria.toLowerCase().includes(filtro)
        )
        .forEach(p => {

            if (p.cantidad <= 5) bajos.push(p.nombre);

            lista.innerHTML += `
            <div class="producto">
                <div>
                    <b>${p.nombre}</b><br>
                    ${p.categoria} - ${p.cantidad}
                </div>
                <div>
                    <button onclick="sumar(${p.id},${p.cantidad})">➕</button>
                    <button onclick="restar(${p.id},${p.cantidad})">➖</button>
                    <button onclick="eliminar(${p.id})">❌</button>
                </div>
            </div>
            `;
        });

    alerta.innerHTML = bajos.length
        ? "Stock bajo: " + bajos.join(", ")
        : "";

    alerta.classList.toggle("oculto", bajos.length === 0);
}

/* =========================
   GLOBALES
========================= */
window.sumar = (id, c) => modificar(id, c + 1);
window.restar = (id, c) => modificar(id, Math.max(0, c - 1));
window.eliminar = eliminar;

/* =========================
   REALTIME (OPCIONAL)
========================= */
function realtime() {
    supabaseClient
        .channel("stock")
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "stock"
        }, () => cargarProductos())
        .subscribe();
}

/* =========================
   PDF + WHATSAPP
========================= */
window.exportarPDF = function () {

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.text("STOCK DE PRODUCTOS", 10, 10);

    let y = 20;

    productos.forEach(p => {
        doc.text(`${p.nombre} - ${p.categoria} - ${p.cantidad}`, 10, y);
        y += 10;
    });

    doc.save("stock.pdf");
};

window.compartirWhatsApp = function () {

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.text("STOCK DE PRODUCTOS", 10, 10);

    let y = 20;

    productos.forEach(p => {
        doc.text(`${p.nombre} - ${p.categoria} - ${p.cantidad}`, 10, y);
        y += 10;
    });

    doc.save("stock.pdf");

    window.open(
        `https://wa.me/?text=${encodeURIComponent("Te envío el stock en PDF 📦")}`,
        "_blank"
    );
};