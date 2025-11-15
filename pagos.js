// Mostrar la moto seleccionada
const nombreMoto = document.getElementById("nombre-moto");
const imagenMoto = document.getElementById("imagen-moto");
const precioMoto = document.getElementById("precio-moto");

// Obtener los datos del localStorage (guardados en marketplace)
const motoSeleccionada = JSON.parse(localStorage.getItem("motoSeleccionada"));

if (motoSeleccionada) {
  nombreMoto.textContent = motoSeleccionada.nombre;
  precioMoto.textContent = motoSeleccionada.precio;
  imagenMoto.src = motoSeleccionada.galeria[0]; // muestra la primera imagen
  imagenMoto.alt = motoSeleccionada.nombre;
} else {
  nombreMoto.textContent = "No se ha seleccionado ninguna moto";
  imagenMoto.style.display = "none";
}

// Mostrar/ocultar mensaje de pago en efectivo
const radios = document.querySelectorAll('input[name="metodo"]');
const mensajeEfectivo = document.getElementById("mensaje-efectivo");

radios.forEach(radio => {
  radio.addEventListener("change", () => {
    if (radio.value === "efectivo") {
      mensajeEfectivo.style.display = "block";
    } else {
      mensajeEfectivo.style.display = "none";
    }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const moto = JSON.parse(localStorage.getItem("motoSeleccionada"));
  if (!moto) return;

  document.querySelector(".pago-nombre").textContent = moto.nombre;
  document.querySelector(".pago-precio").textContent = moto.precio;

  // Mostrar imagen principal
  const imagen = document.querySelector(".pago-imagen");
  if (moto.imagen) {
    imagen.src = moto.imagen;
  } else if (moto.galeria && moto.galeria.length > 0) {
    imagen.src = moto.galeria[0];
  }
});
