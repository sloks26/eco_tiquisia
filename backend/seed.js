const mongoose = require('mongoose');
const URI = 'mongodb+srv://admin:melanie@cluster0.f63tu7r.mongodb.net/cozy_salon?retryWrites=true&w=majority';

async function seed() {
  await mongoose.connect(URI);
  console.log('Connected');
  
  const db = mongoose.connection.db;
  await db.collection('servicios').deleteMany({});
  await db.collection('barberos').deleteMany({});
  await db.collection('resenas').deleteMany({});
  await db.collection('boutiques').deleteMany({}); // in case there's a boutique collection

  await db.collection('servicios').insertMany([
    { nombre: 'Masaje Relajante Profundo', precio: '35000', descripcion: 'Tratamiento de 60 min\nRelajación muscular\nAromaterapia', imagen: '/spa_service.png' },
    { id: '2', nombre: 'Limpieza Facial Premium', precio: '25000', descripcion: 'Exfoliación suave\nMascarilla hidratante\nMasaje facial', imagen: '/spa_service.png' },
    { id: '3', nombre: 'Manicure & Pedicure Spa', precio: '22000', descripcion: 'Tratamiento completo\nEsmaltado semipermanente\nHidratación profunda', imagen: '/spa_service.png' },
    { id: '4', nombre: 'Terapia de Piedras Calientes', precio: '45000', descripcion: 'Tensión muscular\nPiedras volcánicas\n90 min de relajación', imagen: '/spa_service.png' }
  ]);

  await db.collection('barberos').insertMany([
    { nombre: 'Valeria R.', especialidad: 'Especialista en Piel', descripcion: 'Dermatóloga y esteticista con 10 años de experiencia.', sede: 'Sede Principal', imagen: '/spa_team.png' },
    { nombre: 'Sofia M.', especialidad: 'Masajista Terapéutica', descripcion: 'Experta en terapias de relajación y bienestar holístico.', sede: 'Sede Principal', imagen: '/spa_team.png' },
    { nombre: 'Camila J.', especialidad: 'Estilista de Uñas', descripcion: 'Diseños únicos y cuidado especializado para tus manos y pies.', sede: 'Sede Boutique', imagen: '/spa_team.png' }
  ]);

  await db.collection('resenas').insertMany([
    { n: 'Mariana S.', t: 'El facial me dejó la piel como nueva, super recomendado. Las instalaciones son hermosas.', s: 5, estado: 'Aprobada' },
    { n: 'Fernanda A.', t: 'Un santuario de paz en medio de la ciudad. El masaje de piedras calientes es espectacular.', s: 5, estado: 'Aprobada' },
    { n: 'Lucía M.', t: 'Mis uñas nunca se vieron mejor. Gracias Camila por el trato tan especial y delicado.', s: 5, estado: 'Aprobada' }
  ]);

  console.log('Seeded');
  process.exit();
}
seed().catch(console.error);
