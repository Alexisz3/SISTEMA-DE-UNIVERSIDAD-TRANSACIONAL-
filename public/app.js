const API_BASE = '/api';
document.getElementById('api-url').textContent = `${window.location.origin}/api`;

const definitions = {
  materias: {
    formId: 'form-materias',
    endpoint: '/carreras/materias/asignaciones',
    read(form) {
      const values = form.elements.materiaIds.value
        .split(/[\n,]+/)
        .map((value) => value.trim())
        .filter(Boolean);
      return {
        carreraId: form.elements.carreraId.value.trim(),
        materiaIds: values,
      };
    },
    valid: {
      carreraId: 'carrera-desarrollo-software',
      materiaIds: ['materia-pruebas-software'],
    },
    alternate: {
      carreraId: 'carrera-diseno-digital',
      materiaIds: ['materia-diseno-interfaces'],
    },
    invalid: {
      carreraId: 'carrera-inexistente',
      materiaIds: ['materia-programacion-1'],
    },
  },
  matricula: {
    formId: 'form-matricula',
    endpoint: '/matriculas',
    read(form) {
      return {
        estudianteId: form.elements.estudianteId.value.trim(),
        carreraId: form.elements.carreraId.value.trim(),
        cicloId: form.elements.cicloId.value.trim(),
      };
    },
    valid: {
      estudianteId: 'estudiante-demo',
      carreraId: 'carrera-desarrollo-software',
      cicloId: 'ciclo-2026-2027',
    },
    alternate: {
      estudianteId: 'estudiante-bruno-lopez',
      carreraId: 'carrera-redes-telecomunicaciones',
      cicloId: 'ciclo-2026-2027',
    },
    invalid: {
      estudianteId: 'estudiante-demo',
      carreraId: 'carrera-desarrollo-software',
      cicloId: 'ciclo-inexistente',
    },
  },
  laboratorio: {
    formId: 'form-laboratorio',
    endpoint: '/laboratorios/asignaciones',
    read(form) {
      return {
        cicloId: form.elements.cicloId.value.trim(),
        estudianteId: form.elements.estudianteId.value.trim(),
        materiaId: form.elements.materiaId.value.trim(),
        laboratorioId: form.elements.laboratorioId.value.trim(),
      };
    },
    valid: {
      cicloId: 'ciclo-2026-2027',
      estudianteId: 'estudiante-demo',
      materiaId: 'materia-programacion-2',
      laboratorioId: 'laboratorio-1',
    },
    alternate: {
      cicloId: 'ciclo-2026-2027',
      estudianteId: 'estudiante-bruno-lopez',
      materiaId: 'materia-seguridad-informatica',
      laboratorioId: 'laboratorio-2',
    },
    invalid: {
      cicloId: 'ciclo-inexistente',
      estudianteId: 'estudiante-demo',
      materiaId: 'materia-programacion-1',
      laboratorioId: 'laboratorio-1',
    },
  },
};

function setFormValues(form, values) {
  for (const [name, value] of Object.entries(values)) {
    form.elements[name].value = Array.isArray(value) ? value.join('\n') : value;
  }
}

function setLoading(card, loading) {
  card.querySelectorAll('button').forEach((button) => {
    button.disabled = loading;
  });
  if (loading) {
    const result = card.querySelector('.result');
    result.className = 'result';
    result.querySelector('.result__status').textContent = 'Enviando solicitud…';
  }
}

function showResult(card, response, body) {
  const result = card.querySelector('.result');
  const status = result.querySelector('.result__status');
  result.className = `result ${response.ok ? 'is-success' : 'is-error'}`;
  status.textContent = response.ok
    ? `Éxito · HTTP ${response.status}`
    : `Error · HTTP ${response.status}`;
  result.querySelector('pre').textContent = JSON.stringify(body, null, 2);
}

function showNetworkError(card, error) {
  const result = card.querySelector('.result');
  result.className = 'result is-error';
  result.querySelector('.result__status').textContent = 'No se pudo conectar con la API';
  result.querySelector('pre').textContent = JSON.stringify(
    { message: error instanceof Error ? error.message : String(error) },
    null,
    2,
  );
}

async function send(card, definition, payload) {
  setLoading(card, true);
  try {
    const response = await fetch(`${API_BASE}${definition.endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    showResult(card, response, body);
  } catch (error) {
    showNetworkError(card, error);
  } finally {
    setLoading(card, false);
    void refreshDatabaseState(true);
  }
}

for (const [name, definition] of Object.entries(definitions)) {
  const card = document.querySelector(`[data-card="${name}"]`);
  const form = document.getElementById(definition.formId);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void send(card, definition, definition.read(form));
  });

  card.querySelector('[data-test="valid"]').addEventListener('click', () => {
    setFormValues(form, definition.valid);
    void send(card, definition, definition.valid);
  });

  card.querySelector('[data-test="alternate"]').addEventListener('click', () => {
    setFormValues(form, definition.alternate);
    void send(card, definition, definition.alternate);
  });

  card.querySelector('[data-test="invalid"]').addEventListener('click', () => {
    setFormValues(form, definition.invalid);
    void send(card, definition, definition.invalid);
  });

  const pendingButton = card.querySelector('[data-test="pending"]');
  pendingButton.addEventListener('click', async () => {
    pendingButton.disabled = true;
    try {
      await useNextPending(name, card, form);
    } finally {
      pendingButton.disabled = false;
    }
  });
}

const queryDefinitions = {
  'carrera-materias': {
    formId: 'query-carrera-materias',
    endpoint(form) {
      return `/carreras/${encodeURIComponent(form.elements.carreraId.value.trim())}/materias`;
    },
  },
  'estudiante-matriculas': {
    formId: 'query-estudiante-matriculas',
    endpoint(form) {
      return `/estudiantes/${encodeURIComponent(form.elements.estudianteId.value.trim())}/matriculas`;
    },
  },
  'laboratorio-capacidad': {
    formId: 'query-laboratorio-capacidad',
    endpoint(form) {
      const cicloId = encodeURIComponent(form.elements.cicloId.value.trim());
      const laboratorioId = encodeURIComponent(
        form.elements.laboratorioId.value.trim(),
      );
      return `/ciclos/${cicloId}/laboratorios/${laboratorioId}/capacidad`;
    },
  },
  'laboratorio-asignaciones': {
    formId: 'query-laboratorio-asignaciones',
    endpoint(form) {
      return `/laboratorios/${encodeURIComponent(
        form.elements.laboratorioId.value.trim(),
      )}/asignaciones`;
    },
  },
  'dashboard-resumen': {
    formId: 'query-dashboard-resumen',
    endpoint() {
      return '/dashboard/resumen';
    },
  },
};

async function sendQuery(card, endpoint) {
  setLoading(card, true);
  try {
    const response = await fetch(`${API_BASE}${endpoint}`);
    const body = await response.json();
    showResult(card, response, body);
  } catch (error) {
    showNetworkError(card, error);
  } finally {
    setLoading(card, false);
  }
}

for (const [name, definition] of Object.entries(queryDefinitions)) {
  const card = document.querySelector(`[data-query="${name}"]`);
  const form = document.getElementById(definition.formId);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void sendQuery(card, definition.endpoint(form));
  });
}

const databaseStateStatus = document.getElementById('database-state-status');
const refreshDatabaseStateButton = document.getElementById(
  'refresh-database-state',
);
let activeDatabaseRefresh = null;
let currentDatabaseState = null;

async function getJson(endpoint) {
  const response = await fetch(`${API_BASE}${endpoint}`);
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.message ?? `Error HTTP ${response.status}`);
  }
  return body;
}

function createCell(content) {
  const cell = document.createElement('td');
  if (content instanceof Node) {
    cell.append(content);
  } else {
    cell.textContent = String(content);
  }
  return cell;
}

function appendRow(target, contents) {
  const row = document.createElement('tr');
  contents.forEach((content) => row.append(createCell(content)));
  target.append(row);
}

function createBadges(values, activeWhen) {
  if (values.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'state-empty';
    empty.textContent = 'Sin registros';
    return empty;
  }

  const list = document.createElement('div');
  list.className = 'state-list';
  values.forEach((value) => {
    const badge = document.createElement('span');
    badge.className = `state-badge${activeWhen?.(value) ? ' state-badge--active' : ''}`;
    badge.textContent = typeof value === 'string' ? value : value.label;
    list.append(badge);
  });
  return list;
}

function renderSummary(summary) {
  const labels = [
    ['totalCarreras', 'Carreras'],
    ['totalMaterias', 'Materias'],
    ['totalEstudiantes', 'Estudiantes'],
    ['totalMatriculasActivas', 'Matrículas activas'],
    ['totalLaboratorios', 'Laboratorios'],
    ['totalAsignacionesLaboratorio', 'Asignaciones'],
  ];
  const target = document.getElementById('database-summary');
  target.replaceChildren();
  labels.forEach(([key, label]) => {
    const item = document.createElement('div');
    item.className = 'summary-item';
    const value = document.createElement('strong');
    value.textContent = summary[key];
    const caption = document.createElement('span');
    caption.textContent = label;
    item.append(value, caption);
    target.append(item);
  });
}

function renderCareers(carreras) {
  const target = document.getElementById('state-careers');
  target.replaceChildren();
  carreras.forEach((carrera) => {
    appendRow(target, [
      carrera.carrera,
      createBadges(carrera.materias.map(({ nombre }) => nombre)),
    ]);
  });
}

function renderEnrollments(estudiantes) {
  const target = document.getElementById('state-enrollments');
  target.replaceChildren();
  estudiantes.forEach((estudiante) => {
    const matriculas = estudiante.matriculas.map((matricula) => ({
      label: `${matricula.carrera} · ${matricula.ciclo} · ${matricula.estado}`,
      estado: matricula.estado,
    }));
    appendRow(target, [
      estudiante.estudiante,
      createBadges(matriculas, (item) => item.estado === 'ACTIVA'),
    ]);
  });
}

function renderCapacities(results) {
  const target = document.getElementById('state-capacities');
  target.replaceChildren();
  results.forEach((capacity) => {
    appendRow(target, [
      capacity.ciclo,
      capacity.laboratorio,
      capacity.capacidadTotal,
      capacity.cuposOcupados,
      capacity.cuposDisponibles,
    ]);
  });
}

function renderAssignments(laboratorios) {
  const target = document.getElementById('state-assignments');
  target.replaceChildren();
  laboratorios.forEach((laboratorio) => {
    const assignments = laboratorio.asignaciones;
    if (assignments.length === 0) {
      appendRow(target, [laboratorio.laboratorio, 'Sin asignaciones', '—', '—']);
      return;
    }
    assignments.forEach((assignment) => {
      appendRow(target, [
        laboratorio.laboratorio,
        assignment.estudiante,
        assignment.materia,
        assignment.ciclo,
      ]);
    });
  });
}

async function performDatabaseRefresh() {
  refreshDatabaseStateButton.disabled = true;
  databaseStateStatus.className = 'database-state__status';
  databaseStateStatus.textContent = 'Actualizando información…';

  try {
    const state = await getJson('/dashboard/estado-completo');
    currentDatabaseState = state;
    renderSummary(state.resumen);
    renderCareers(state.materiasPorCarrera);
    renderEnrollments(state.matriculasPorEstudiante);
    renderCapacities(state.capacidades);
    renderAssignments(state.asignacionesPorLaboratorio);
    databaseStateStatus.textContent = `Actualizado: ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    databaseStateStatus.className = 'database-state__status is-error';
    databaseStateStatus.textContent = `No se pudo actualizar: ${
      error instanceof Error ? error.message : String(error)
    }`;
  } finally {
    refreshDatabaseStateButton.disabled = false;
  }
}

async function refreshDatabaseState(force = false) {
  if (activeDatabaseRefresh) {
    if (!force) return activeDatabaseRefresh;
    await activeDatabaseRefresh;
  }

  activeDatabaseRefresh = performDatabaseRefresh();
  try {
    await activeDatabaseRefresh;
  } finally {
    activeDatabaseRefresh = null;
  }
}

function showPendingMessage(card, message, fieldsCompleted = false) {
  const result = card.querySelector('.result');
  result.className = 'result is-info';
  result.querySelector('.result__status').textContent = fieldsCompleted
    ? 'Campos completados · revisa y envía'
    : message;
  result.querySelector('pre').textContent = JSON.stringify({ message }, null, 2);
}

async function getCurrentDatabaseState() {
  await refreshDatabaseState();
  if (!currentDatabaseState) {
    throw new Error('No se pudo consultar el estado actual');
  }
  return currentDatabaseState;
}

async function useNextPending(type, card, form) {
  try {
    const state = await getCurrentDatabaseState();

    if (type === 'materias') {
      for (const carrera of state.materiasPorCarrera) {
        const assignedIds = new Set(
          carrera.materias.map(({ id }) => id),
        );
        const pending = state.catalogos.materias.find(
          ({ id }) => !assignedIds.has(id),
        );
        if (pending) {
          setFormValues(form, {
            carreraId: carrera.carreraId,
            materiaIds: [pending.id],
          });
          showPendingMessage(
            card,
            `${pending.nombre} está pendiente para ${carrera.carrera}`,
            true,
          );
          return;
        }
      }
      showPendingMessage(card, 'No hay materias pendientes para asignar');
      return;
    }

    if (type === 'matricula') {
      const activeCycle = state.catalogos.ciclos.find(({ activo }) => activo);
      const pendingStudent = activeCycle
        ? state.matriculasPorEstudiante.find(
            ({ matriculas }) =>
              !matriculas.some(
                ({ cicloId, estado }) =>
                  cicloId === activeCycle.id && estado === 'ACTIVA',
              ),
          )
        : null;
      const career = state.catalogos.carreras[0];
      if (activeCycle && pendingStudent && career) {
        setFormValues(form, {
          estudianteId: pendingStudent.estudianteId,
          carreraId: career.id,
          cicloId: activeCycle.id,
        });
        showPendingMessage(
          card,
          `${pendingStudent.estudiante} está pendiente en ${activeCycle.nombre}`,
          true,
        );
        return;
      }
      showPendingMessage(card, 'No hay estudiantes pendientes de matrícula');
      return;
    }

    if (type === 'laboratorio') {
      const assignments = state.asignacionesPorLaboratorio.flatMap(
        ({ asignaciones }) => asignaciones,
      );

      for (const student of state.matriculasPorEstudiante) {
        const activeEnrollments = student.matriculas.filter(
          ({ estado, cicloActivo }) => estado === 'ACTIVA' && cicloActivo,
        );
        for (const enrollment of activeEnrollments) {
          const career = state.materiasPorCarrera.find(
            ({ carreraId }) => carreraId === enrollment.carreraId,
          );
          const assignedMateriaIds = new Set(
            assignments
              .filter(
                ({ matriculaId }) => matriculaId === enrollment.matriculaId,
              )
              .map(({ materiaId }) => materiaId),
          );
          const pendingMateria = career?.materias.find(
            ({ id }) => !assignedMateriaIds.has(id),
          );
          const availableLab = state.capacidades.find(
            ({ cicloId, cuposDisponibles }) =>
              cicloId === enrollment.cicloId && cuposDisponibles > 0,
          );

          if (pendingMateria && availableLab) {
            setFormValues(form, {
              cicloId: enrollment.cicloId,
              estudianteId: student.estudianteId,
              materiaId: pendingMateria.id,
              laboratorioId: availableLab.laboratorioId,
            });
            showPendingMessage(
              card,
              `${pendingMateria.nombre} está pendiente para ${student.estudiante}`,
              true,
            );
            return;
          }
        }
      }
      showPendingMessage(
        card,
        'No hay asignaciones de laboratorio pendientes',
      );
    }
  } catch (error) {
    showPendingMessage(
      card,
      error instanceof Error ? error.message : String(error),
    );
  }
}

refreshDatabaseStateButton.addEventListener('click', () => {
  void refreshDatabaseState(true);
});

void refreshDatabaseState();
