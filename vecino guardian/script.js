let puntosDisponibles = 400;
let fotoBase64 = ""; 
let map = null;
let marker = null;

const URL_WEB_APP_DRIVE = "https://script.google.com/macros/s/AKfycbyr03s0ywAUKsbDsCLA71szMmcOCGP7I6Pdg5ThjkRO7r2XoM0QXWntG4s134TXQESK/exec";

// Navegación de pestañas
function cambiarVista(idVista, elementoNav) {
    const vistas = document.querySelectorAll('.view');
    vistas.forEach(vista => vista.classList.remove('active'));

    const slots = document.querySelectorAll('.nav-slot');
    slots.forEach(slot => slot.classList.remove('active'));

    document.getElementById(idVista).classList.add('active');
    elementoNav.classList.add('active');

    // Inicializar o ajustar mapa al abrir el slot correspondiente
    if (idVista === 'vista-mapa') {
        inicializarMapaGps();
    }
}

// Inicialización de la carga de imagen de usuario
document.addEventListener("DOMContentLoaded", () => {
    const inputFoto = document.getElementById("input-foto");
    const fotoUsuario = document.getElementById("foto-usuario");

    if(inputFoto && fotoUsuario) {
        inputFoto.addEventListener("change", function() {
            const archivo = this.files[0];
            if (archivo) {
                const lector = new FileReader();
                lector.onload = function(evento) {
                    fotoUsuario.src = evento.target.result;
                    fotoBase64 = evento.target.result; // Almacena la imagen real cargada en formato de texto
                };
                lector.readAsDataURL(archivo);
            }
        });
    }
});

// Procesamiento de descuentos
function canjearPremio(nombreProducto, costoPuntos) {
    if (puntosDisponibles >= costoPuntos) {
        puntosDisponibles -= costoPuntos;
        document.getElementById("marcador-puntos").textContent = `⭐ ${puntosDisponibles} Puntos`;
        
        alert(`¡Canjeando ${nombreProducto}! Transmitiendo datos e imagen adjunta al servidor...`);
        enviarNotificacionDrive(nombreProducto, costoPuntos);
    } else {
        alert(`No cuentas con puntos suficientes para: ${nombreProducto}. Requiere ${costoPuntos} pts.`);
    }
}

// Envío unificado (Datos de compra + Imagen Base64) a Apps Script
function enviarNotificacionDrive(producto, costo) {
    const fotoAEnviar = fotoBase64 || "No se cargó ninguna fotografía personalizada";

    const datosCanje = {
        articulo: producto,
        costo_puntos: costo,
        saldo_restante: puntosDisponibles,
        foto: fotoAEnviar, 
        nombre_usuario: "Yago Ramos"
    };

    fetch(URL_WEB_APP_DRIVE, {
        method: "POST",
        mode: "no-cors",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(datosCanje)
    })
    .then(() => {
        console.log("Transmisión completada hacia la Web App.");
        alert("¡Registro y foto sincronizados en la carpeta de Drive con éxito!");
    })
    .catch(error => {
        console.error("Fallo de red al enviar a Drive:", error);
    });
}

// Geolocalización e inicialización del Mapa
function inicializarMapaGps() {
    // Coordenadas de respaldo inicial (El Tambo) si el usuario deniega el GPS
    const posicionRespaldo = [-12.0560, -75.2111];

    if (!map) {
        // Inicializar objeto de mapa Leaflet apuntando a la zona referencial por defecto
        map = L.map('map').setView(posicionRespaldo, 14);
        
        // Cargar capas visuales gratuitas desde OpenStreetMap
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
    }

    // Refrescar dimensiones estructurales del contenedor (corrige fallos de carga en pestañas ocultas)
    setTimeout(() => {
        map.invalidateSize();
    }, 150);

    // Solicitar coordenadas en tiempo real al dispositivo móvil/ordenador
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const latitud = position.coords.latitude;
                const longitud = position.coords.longitude;
                const coordenadasActuales = [latitud, longitud];

                // Reenfocar la vista del mapa en la localización física del usuario
                map.setView(coordenadasActuales, 16);

                if (marker) {
                    marker.setLatLng(coordenadasActuales);
                } else {
                    marker = L.marker(coordenadasActuales).addTo(map)
                        .bindPopup('<b>Estás aquí</b>')
                        .openPopup();
                }
            },
            (error) => {
                console.warn("Acceso a ubicación denegado. Cargando mapa base:", error.message);
                if (!marker) {
                    marker = L.marker(posicionRespaldo).addTo(map)
                        .bindPopup('<b>El Tambo (Referencial)</b>')
                        .openPopup();
                }
            }
        );
    } else {
        alert("Tu explorador de internet no cuenta con soporte de geolocalización.");
    }
}