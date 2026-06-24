# Casos de uso académicos — NestJS, Prisma y PostgreSQL

API organizada en capas (`Controller → Service → Repository`) para:

1. Asignar materias a una carrera.
2. Registrar una matrícula.
3. Asignar un laboratorio.

Las validaciones y escrituras de cada caso de uso se ejecutan dentro de una
transacción Prisma con aislamiento `Serializable`.

## Estado verificado

La aplicación fue probada funcionalmente el 22 de junio de 2026 con:

- PostgreSQL 18.0 real en `127.0.0.1:55432`.
- Base de datos `validaciones`.
- Migración `20260622000000_init` aplicada con `prisma migrate deploy`.
- Datos iniciales cargados con `prisma db seed`.
- API NestJS en `http://127.0.0.1:3000/api`.
- Prisma Client generado y compilación NestJS exitosa.
- 32 comprobaciones HTTP y de persistencia superadas: 20 de operaciones POST
  y 12 de consultas GET.

## Ejecutar desde cero

### Requisitos

- Node.js 20 o superior.
- PostgreSQL accesible localmente o mediante un servidor externo.
- Una base de datos vacía destinada al proyecto.

### 1. Instalar y configurar

```powershell
npm install
Copy-Item .env.example .env
```

Editar `.env` con la conexión PostgreSQL real:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/validaciones?schema=public"
PORT=3000
```

Crear la base si todavía no existe:

```powershell
createdb -h localhost -p 5432 -U postgres validaciones
```

### 2. Aplicar el esquema y cargar la semilla

```powershell
npm run prisma:generate
npx prisma migrate deploy
npm run prisma:seed
```

La semilla crea IDs deterministas para que los ejemplos se puedan copiar sin
consultar primero la base. Incluye 3 carreras, 10 materias, 10 estudiantes,
2 ciclos, 4 laboratorios y relaciones carrera–materia.

Después de ejecutar `npm run prisma:seed`, la base queda intencionalmente con:

- `0` matrículas.
- `0` asignaciones de laboratorio.
- Las relaciones carrera–materia necesarias para poder registrar una matrícula
  y asignar un laboratorio manualmente desde el dashboard.

## IDs disponibles en la semilla

### Carreras

| ID | Nombre |
|---|---|
| `carrera-desarrollo-software` | Desarrollo de Software |
| `carrera-redes-telecomunicaciones` | Redes y Telecomunicaciones |
| `carrera-diseno-digital` | Diseño Digital |

### Materias

```text
materia-programacion-1
materia-programacion-2
materia-base-datos
materia-desarrollo-web
materia-pruebas-software
materia-redes-1
materia-sistemas-operativos
materia-seguridad-informatica
materia-experiencia-usuario
materia-diseno-interfaces
```

### Estudiantes

```text
estudiante-demo
estudiante-ana-torres
estudiante-bruno-lopez
estudiante-carla-mendez
estudiante-diego-ortiz
estudiante-elena-ruiz
estudiante-felipe-soto
estudiante-gabriela-paz
estudiante-hugo-leon
estudiante-ines-vega
```

### Ciclos

| ID | Estado |
|---|---|
| `ciclo-2026-2027` | Activo |
| `ciclo-2025-2026` | Inactivo |

### Laboratorios

| ID | Capacidad |
|---|---:|
| `laboratorio-1` | 30 |
| `laboratorio-2` | 24 |
| `laboratorio-3` | 20 |
| `laboratorio-4` | 16 |

Ningún estudiante tiene matrícula después del seed. Para un recorrido limpio
puedes usar `estudiante-demo` con Desarrollo de Software o
`estudiante-bruno-lopez` con Redes y Telecomunicaciones.

`materia-pruebas-software` y `materia-diseno-interfaces` quedan sin asignar
inicialmente para probar también el primer caso POST.

### 3. Iniciar la API

```powershell
npm run start:dev
```

La API queda disponible en `http://127.0.0.1:3000/api`.

## Página visual de pruebas

Con NestJS en ejecución, abrir en el navegador:

```text
http://127.0.0.1:3000
```

El dashboard se sirve desde `public/` y contiene una tarjeta por caso de uso:

- **Asignar materias:** carrera y lista de materias.
- **Registrar matrícula:** estudiante, carrera y ciclo.
- **Asignar laboratorio:** ciclo, estudiante, materia y laboratorio.
- **Consultas derivadas:** cinco tarjetas GET con los IDs de la semilla.

Cada tarjeta permite:

- Editar los identificadores y pulsar **Enviar formulario**.
- Pulsar **Ejemplo válido A** o **Ejemplo válido B** para usar distintas
  combinaciones coherentes de la semilla.
- Pulsar **Caso inválido** para enviar un identificador inexistente.
- Consultar el código HTTP y la respuesta JSON con estilos distintos para éxito
  y error.
- Consultar materias, matrículas, capacidad, asignaciones y resumen general sin
  escribir datos.

Los botones válidos están preparados para no duplicar los registros incluidos
por la semilla. Repetir el mismo botón después de guardarlo produce
correctamente una validación de duplicado.

Recorridos recomendados desde una semilla limpia:

- **Ejemplo A:** matricular `estudiante-demo` en Desarrollo de Software y luego
  asignarle `materia-programacion-2` en `laboratorio-1`.
- **Ejemplo B:** matricular `estudiante-bruno-lopez` en Redes y
  Telecomunicaciones y luego asignarle `materia-seguridad-informatica` en
  `laboratorio-2`.

La interfaz usa rutas relativas bajo `/api`, por lo que funciona en el mismo
host y puerto donde se levanta NestJS y no requiere configuración CORS.

### Estado actual de la base de datos

En la parte superior del dashboard aparece una sección que muestra:

- Los seis totales del resumen general.
- Las materias asignadas a cada carrera.
- Las matrículas activas o inactivas de cada estudiante.
- La capacidad total, ocupada y disponible de cada laboratorio por ciclo.
- Las asignaciones registradas en cada laboratorio.

El estado se carga automáticamente al abrir la página y se vuelve a consultar
después de cualquier POST, tanto si responde exitosamente como si devuelve
HTTP `400` o `404`. También puede actualizarse manualmente con el botón
**Actualizar estado**.

Para descubrir los IDs actuales sin fijarlos en JavaScript se agregó:

```http
GET /api/dashboard/catalogos
```

Este endpoint devuelve carreras, materias, estudiantes, ciclos y laboratorios.

Para reducir el número de peticiones del dashboard se agregó también:

```http
GET /api/dashboard/estado-completo
```

Este endpoint entrega en una sola respuesta los catálogos, resumen, materias
por carrera, matrículas por estudiante, capacidades y asignaciones. La lectura
se realiza dentro de una transacción para producir un snapshot consistente.

### Botón Usar siguiente pendiente

Cada tarjeta POST incluye **Usar siguiente pendiente**. El botón únicamente
rellena los campos; nunca envía el formulario automáticamente.

- **Asignar materias:** busca la primera carrera con una materia del catálogo
  que todavía no esté relacionada.
- **Registrar matrícula:** usa un ciclo activo y busca el primer estudiante sin
  matrícula `ACTIVA` en ese ciclo.
- **Asignar laboratorio:** busca una matrícula activa, una materia de su carrera
  todavía sin laboratorio y un laboratorio con cupos disponibles en el ciclo.

Cuando no existe una opción posible, la tarjeta muestra respectivamente:

```text
No hay materias pendientes para asignar
No hay estudiantes pendientes de matrícula
No hay asignaciones de laboratorio pendientes
```

Después de revisar los IDs seleccionados, se debe pulsar **Enviar formulario**.

### 4. Ejecutar la prueba funcional automatizada

Con la API activa, abrir otra terminal y ejecutar:

```powershell
npm run test:functional
```

> El script elimina y recrea los datos funcionales mediante Prisma. Debe
> ejecutarse únicamente contra una base de pruebas. Al finalizar restaura los
> catálogos y relaciones de la semilla limpia, sin matrículas ni asignaciones.

Se puede probar otra URL mediante `TEST_BASE_URL`:

```powershell
$env:TEST_BASE_URL="http://127.0.0.1:3000/api"
npm run test:functional
```

## Endpoints y respuestas comprobadas

### 1. Asignar materias a una carrera

`POST /api/carreras/materias/asignaciones`

```powershell
$body = @{
  carreraId = "carrera-desarrollo-software"
  materiaIds = @(
    "materia-programacion-1",
    "materia-programacion-2",
    "materia-base-datos"
  )
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://127.0.0.1:3000/api/carreras/materias/asignaciones" `
  -Method Post -ContentType "application/json" -Body $body
```

Respuesta comprobada, HTTP `201`:

```json
{
  "carrera": "Desarrollo de Software",
  "materias": ["Programación 1", "Programación 2", "Base de Datos"]
}
```

Validaciones comprobadas:

- Carrera inexistente: HTTP `404`.
- Una materia inexistente: HTTP `404` y ninguna asignación persistida.
- IDs repetidos dentro del DTO: HTTP `400`.
- Materia previamente asignada a la carrera: HTTP `400`.
- Asignación correcta de las tres materias: HTTP `201`.

### 2. Registrar matrícula

`POST /api/matriculas`

```powershell
$body = @{
  estudianteId = "estudiante-demo"
  carreraId = "carrera-desarrollo-software"
  cicloId = "ciclo-2026-2027"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://127.0.0.1:3000/api/matriculas" `
  -Method Post -ContentType "application/json" -Body $body
```

Respuesta comprobada, HTTP `201`:

```json
{
  "estudiante": "Estudiante Demo",
  "carrera": "Desarrollo de Software",
  "ciclo": "2026-2027",
  "estado": "ACTIVA"
}
```

Validaciones comprobadas:

- Ciclo inexistente: HTTP `404`.
- Ciclo existente pero inactivo: HTTP `400`.
- Carrera inexistente: HTTP `404`.
- Estudiante inexistente: HTTP `404`.
- Matrícula activa duplicada en el ciclo: HTTP `400`.
- Registro correcto con estado `ACTIVA`: HTTP `201`.

### 3. Asignar laboratorio

`POST /api/laboratorios/asignaciones`

```powershell
$body = @{
  cicloId = "ciclo-2026-2027"
  estudianteId = "estudiante-demo"
  materiaId = "materia-programacion-1"
  laboratorioId = "laboratorio-1"
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri "http://127.0.0.1:3000/api/laboratorios/asignaciones" `
  -Method Post -ContentType "application/json" -Body $body
```

Respuesta comprobada, HTTP `201`:

```json
{
  "laboratorio": "Laboratorio 1",
  "materia": "Programación 1",
  "estudiante": "Estudiante Demo",
  "ciclo": "2026-2027"
}
```

Validaciones comprobadas:

- Ciclo inexistente: HTTP `404`.
- Ciclo inactivo: HTTP `400`.
- Matrícula activa inexistente: HTTP `404`.
- Materia inexistente: HTTP `404`.
- Laboratorio inexistente: HTTP `404`.
- Materia no perteneciente a la carrera de la matrícula: HTTP `400`.
- Duplicado de estudiante y materia: HTTP `400`.
- Laboratorio sin capacidad disponible: HTTP `400` y ningún registro parcial.
- Asignación correcta: HTTP `201`.

## Endpoints GET de consultas derivadas

Las consultas no modifican datos. Los ejemplos siguientes muestran el estado
inicial inmediatamente posterior a `npm run prisma:seed`; las listas y totales
cambian a medida que se ejecutan los formularios POST.

### Materias asignadas a una carrera

```http
GET /api/carreras/carrera-desarrollo-software/materias
```

```json
{
  "carrera": "Desarrollo de Software",
  "materias": [
    "Base de Datos",
    "Desarrollo Web",
    "Programación 1",
    "Programación 2"
  ]
}
```

### Matrículas de un estudiante

```http
GET /api/estudiantes/estudiante-demo/matriculas
```

```json
{
  "estudiante": "Estudiante Demo",
  "matriculas": []
}
```

### Capacidad de un laboratorio por ciclo

```http
GET /api/ciclos/ciclo-2026-2027/laboratorios/laboratorio-1/capacidad
```

```json
{
  "laboratorio": "Laboratorio 1",
  "ciclo": "2026-2027",
  "capacidadTotal": 30,
  "cuposOcupados": 0,
  "cuposDisponibles": 30
}
```

### Asignaciones de un laboratorio

```http
GET /api/laboratorios/laboratorio-1/asignaciones
```

```json
{
  "laboratorio": "Laboratorio 1",
  "asignaciones": []
}
```

### Resumen general

```http
GET /api/dashboard/resumen
```

```json
{
  "totalCarreras": 3,
  "totalMaterias": 10,
  "totalEstudiantes": 10,
  "totalMatriculasActivas": 0,
  "totalLaboratorios": 4,
  "totalAsignacionesLaboratorio": 0
}
```

Los totales reflejan el estado actual de la base y pueden cambiar después de
ejecutar la suite funcional o nuevas operaciones.

## Cómo probar las consultas GET

### Navegador

Con la API activa, se puede abrir directamente una URL GET, por ejemplo:

```text
http://127.0.0.1:3000/api/dashboard/resumen
```

### Dashboard

Abrir `http://127.0.0.1:3000`, bajar hasta **Consultas derivadas** y pulsar el
botón de cada tarjeta. Los campos ya contienen `carrera-desarrollo-software`,
`estudiante-demo`, `ciclo-2026-2027` y `laboratorio-1`.

### PowerShell

```powershell
Invoke-RestMethod "http://127.0.0.1:3000/api/dashboard/resumen"
Invoke-RestMethod "http://127.0.0.1:3000/api/carreras/carrera-desarrollo-software/materias"
```

### Postman

1. Crear una petición nueva con método `GET`.
2. Pegar uno de los endpoints anteriores con la URL base
   `http://127.0.0.1:3000/api`.
3. No configurar body ni headers especiales.
4. Pulsar **Send** y comprobar HTTP `200` y la respuesta JSON.
5. Cambiar un ID por `inexistente` para comprobar la respuesta HTTP `404`.

Si el puerto `3000` está ocupado, iniciar temporalmente con otro puerto:

```powershell
$env:PORT="3010"
npm run start:dev
```

En otra terminal:

```powershell
$env:TEST_BASE_URL="http://127.0.0.1:3010/api"
npm run test:functional
```

## Consistencia de datos

- `CarreraMateria(carreraId, materiaId)` tiene una restricción única.
- PostgreSQL usa un índice único parcial para permitir una sola matrícula
  `ACTIVA` por estudiante y ciclo, sin impedir el historial de matrículas
  inactivas.
- `AsignacionLaboratorio(matriculaId, materiaId)` tiene una restricción única.
- La capacidad del laboratorio se contabiliza por ciclo.
- La migración exige que la capacidad del laboratorio sea mayor que cero.
- Los conflictos concurrentes se manejan con transacciones `Serializable` y
  se traducen a respuestas controladas.

## PostgreSQL aislado usado en esta comprobación

Para evitar modificar otra instalación local, se creó un clúster desechable en
`.postgres-data` y se configuró `.env` con:

```env
DATABASE_URL="postgresql://postgres@127.0.0.1:55432/validaciones?schema=public"
```

Los archivos del clúster, `.env` y los logs están excluidos de Git.
