// SERVEUR CENTRAL - remplace Blynk
// Reçoit les infos de l'ESP32 (Wokwi) et les renvoie au site web, et inversement.

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" } // autorise tout le monde à se connecter (ok pour un projet scolaire)
});

// Sert le dashboard (le dossier public/) comme site web
app.use(express.static('public'));

// On garde en mémoire le dernier état connu (comme les "virtual pins" de Blynk)
let etatGlobal = {
  etat: "ROUGE",
  dureeVert: 9,
  compteurPietons: 0,
  distanceReelle: 200,
  distanceSimulee: 200
};

io.on('connection', (socket) => {
  console.log('Nouvelle connexion :', socket.id);

  // Dès qu'un client (site OU ESP32) se connecte, on lui envoie l'état actuel
  socket.emit('etatComplet', etatGlobal);

  // ---- Messages envoyés PAR L'ESP32 vers le serveur ----
  socket.on('espMiseAJour', (data) => {
    // data = { canal: "etat", valeur: "VERT" }  par exemple
    etatGlobal[data.canal] = data.valeur;
    // On retransmet à TOUT LE MONDE (y compris le site web)
    io.emit('miseAJour', data);
  });

  // ---- Messages envoyés PAR LE SITE WEB vers le serveur ----
  socket.on('siteAction', (data) => {
    // data = { canal: "demandePieton", valeur: 1 }  par exemple
    etatGlobal[data.canal] = data.valeur;
    // On retransmet à TOUT LE MONDE (y compris l'ESP32)
    io.emit('miseAJour', data);
  });

  socket.on('disconnect', () => {
    console.log('Déconnecté :', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('Serveur démarré sur le port ' + PORT);
});
