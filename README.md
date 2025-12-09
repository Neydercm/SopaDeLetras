# 🧩 Sopa de Letras Multijugador  
**Juego de Sopa de Letras con Torneo Secuencial – Node.js + Express + Socket.IO**

Este proyecto implementa un juego de **Sopa de Letras multijugador** donde los jugadores participan en un **torneo secuencial**, cada uno con su propio tablero generado de forma dinámica e independiente.  
El sistema mide el tiempo individual, valida palabras seleccionadas y al final genera un **ranking automático** con medallas 🥇🥈🥉.

---

## 🚀 Características principales

- ✔ **Modo torneo secuencial** (cada jugador juega por turnos).
- ✔ **Generación dinámica de tableros** (cada jugador recibe un tablero único).
- ✔ **Colocación de palabras simulando concurrencia** (workers simulados con hilos).
- ✔ **Comunicación en tiempo real con Socket.IO**.
- ✔ **Interfaz gráfica moderna** en HTML, CSS y JS.
- ✔ **Renderizado de progreso, palabras, jugadores y ranking**.
- ✔ **Validación precisa de palabras** (direcciones, continuidad, exactitud).
- ✔ **Sistema de temporizador por jugador**.
- ✔ **Ranking final automático** con posiciones y medallas.

---

## 🧱 Tecnologías utilizadas

### **Backend**
- Node.js
- Express.js
- Socket.IO
- UUID

### **Frontend**
- HTML5
- CSS3 (estilización avanzada y responsiva)
- JavaScript Vanilla
- Socket.IO client

---

## 📁 Estructura del proyecto

Parcial-SopaDeLetras/
│
├── cliente.html # Interfaz principal del usuario
├── cliente.js # Lógica del cliente: UI + sockets
├── styles.css # Estilos del juego
│
├── servidor_multijugador.js # Servidor Node.js (torneo y tableros)
│
└── README.md # Este archivo

## ⚙️ Instalación y ejecución

### 1️⃣ Clonar el repositorio

git clone https://github.com/Neydercm/SopaDeLetras.git
cd SopaDeLetras

2️⃣ Instalar dependencias
Si tu proyecto aún no tiene package.json:
npm init -y
npm install express socket.io uuid

3️⃣ Ejecutar el servidor
node servidor_multijugador.js

4️⃣ Abrir el navegador
http://localhost:3000
🎮 ¿Cómo funciona el juego?
🔹 1. Pantalla de configuración
Los jugadores ingresan su nombre.
Se deben añadir al menos 2 jugadores.
Se inicia el torneo con el botón "Iniciar Torneo".

🔹 2. Turno del jugador
Cada jugador recibe:

Un tablero 15x15 generado automáticamente.
5 palabras aleatorias tomadas de la base de datos.
El temporizador empieza apenas inicia su turno.

El jugador puede:
Seleccionar letras.
Verificar palabra.
Limpiar selección.
Mostrar solución.

🔹 3. Validación de palabras
El servidor verifica:
Que las letras estén en línea recta.
Que sean contiguas.
Que formen exactamente una de las palabras de la lista.
Que no haya sido encontrada previamente.

🔹 4. Final del turno
Cuando un jugador encuentra todas sus palabras:
Termina su tiempo.
Pasa al siguiente jugador.

🔹 5. Ranking final
Al finalizar todos los turnos:
El servidor genera un ranking ordenado por tiempo.
Muestra medallas:
🥇 1er lugar
🥈 2do lugar
🥉 3er lugar
🏅 Participante restante

🧠 Arquitectura del backend
El servidor implementa dos clases principales:

📌 WordSearchGame
Responsable de:
Selección de palabras.
Creación del tablero.
Lógica de colocación en direcciones válidas.
Registro de soluciones exactas.
Validación de palabras.
Manejo de tiempo por jugador.

📌 TournamentSession
Responsable de:
Lista de jugadores.
Control de turnos.
Inicio y fin de cada partida.
Gestión de tiempos individuales.
Generación de ranking final.
Estado del torneo (inicial, en progreso, finalizado).

🔌 Comunicación Socket.IO
Eventos principales:

Cliente → Servidor
start_tournament
check_word
get_time

Servidor → Cliente
tournament_started
word_checked
player_finished
time_update
disconnect
connect

📄 Licencia
Este proyecto está bajo la licencia MIT.
Eres libre de modificarlo y utilizarlo para fines educativos y profesionales.

👨‍💻 Autor
Neyder Correa
GitHub: https://github.com/Neydercm
Proyecto académico – Programación Distribuida y Paralela (2025-2)
