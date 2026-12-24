type Notice = { type: "success" | "error"; message: string };

const RETRY = "Volver a intentarlo; si el problema continúa, comunicarse con soporte.";

export function bulkAssignMessage(assigned: number, failed: number): Notice {
  if (failed > 0) {
    const done = assigned === 1 ? "Se asignó 1 estudio" : `Se asignaron ${assigned} estudios`;
    const rest = failed === 1 ? "No se pudo asignar 1; quedó seleccionado" : `No se pudieron asignar ${failed}; quedaron seleccionados`;
    return { type: "error", message: `${done}. ${rest} para volver a intentarlo.` };
  }
  return { type: "success", message: assigned === 1 ? "Estudio asignado." : `${assigned} estudios asignados.` };
}

export const deletionQueuedMessage = (count: number) =>
  count === 1 ? "Eliminando el estudio. Se mostrará un aviso al finalizar." : `Eliminando ${count} estudios. Se mostrará un aviso al finalizar.`;

export function deletionResult(requested: number, failed: number): Notice {
  const deleted = requested - failed;
  if (failed === 0) return { type: "success", message: deleted === 1 ? "Estudio eliminado." : `${deleted} estudios eliminados.` };
  if (deleted === 0) {
    return { type: "error", message: `No se pudo eliminar ${failed === 1 ? "el estudio" : `ninguno de los ${failed} estudios`}. ${RETRY}` };
  }
  const done = deleted === 1 ? "Se eliminó 1 estudio" : `Se eliminaron ${deleted} estudios`;
  const rest = failed === 1 ? "1 no se pudo eliminar" : `${failed} no se pudieron eliminar`;
  return { type: "error", message: `${done}; ${rest}. ${RETRY}` };
}
