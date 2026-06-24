const prisma = require("../database");

async function setCanalRespuestas(guildId, channelId) {
  return await prisma.cuestionarioConfig.upsert({
    where: { guildId },
    update: { respuestasCanal: channelId },
    create: { guildId, respuestasCanal: channelId },
  });
}

async function crearSeccion(guildId, nombre) {
  const total = await prisma.seccionCuestionario.count({ where: { guildId } });
  return await prisma.seccionCuestionario.create({
    data: { guildId, nombre, orden: total + 1 },
  });
}

async function eliminarSeccion(guildId, orden) {
  const seccion = await prisma.seccionCuestionario.findFirst({
    where: { guildId, orden },
  });
  if (!seccion) return null;

  await prisma.seccionCuestionario.delete({ where: { id: seccion.id } });

  await prisma.seccionCuestionario.updateMany({
    where: { guildId, orden: { gt: orden } },
    data: { orden: { decrement: 1 } },
  });
  return true;
}

async function setTextoIntro(guildId, orden, textoIntro) {
  const seccion = await prisma.seccionCuestionario.findFirst({
    where: { guildId, orden },
  });
  if (!seccion) return null;
  return await prisma.seccionCuestionario.update({
    where: { id: seccion.id },
    data: { textoIntro },
  });
}

async function crearPregunta(guildId, seccionOrden, pregunta) {
  const seccion = await prisma.seccionCuestionario.findFirst({
    where: { guildId, orden: seccionOrden },
  });
  if (!seccion) return null;

  const totalPreguntas = await prisma.preguntaCuestionario.count({
    where: { seccionId: seccion.id },
  });
  return await prisma.preguntaCuestionario.create({
    data: { seccionId: seccion.id, pregunta, orden: totalPreguntas + 1 },
  });
}

async function eliminarPregunta(guildId, seccionOrden, preguntaOrden) {
  const seccion = await prisma.seccionCuestionario.findFirst({
    where: { guildId, orden: seccionOrden },
  });
  if (!seccion) return null;

  const pregunta = await prisma.preguntaCuestionario.findFirst({
    where: { seccionId: seccion.id, orden: preguntaOrden },
  });
  if (!pregunta) return null;

  await prisma.preguntaCuestionario.delete({ where: { id: pregunta.id } });

  await prisma.preguntaCuestionario.updateMany({
    where: { seccionId: seccion.id, orden: { gt: preguntaOrden } },
    data: { orden: { decrement: 1 } },
  });
  return true;
}

async function vaciarSeccion(guildId, seccionOrden) {
  const seccion = await prisma.seccionCuestionario.findFirst({
    where: { guildId, orden: seccionOrden },
  });
  if (!seccion) return null;
  await prisma.preguntaCuestionario.deleteMany({
    where: { seccionId: seccion.id },
  });
  return true;
}

async function getEstructuraCompleta(guildId) {
  return await prisma.seccionCuestionario.findMany({
    where: { guildId },
    orderBy: { orden: "asc" },
    include: {
      preguntas: { orderBy: { orden: "asc" } },
    },
  });
}

module.exports = {
  setCanalRespuestas,
  crearSeccion,
  eliminarSeccion,
  setTextoIntro,
  crearPregunta,
  eliminarPregunta,
  vaciarSeccion,
  getEstructuraCompleta,
};
