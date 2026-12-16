# Valle Salud en Windows

Esta copia incluye el código completo de la versión 2 del portal Valle Salud, sus imágenes y las migraciones de la base de datos. Los archivos `INICIAR_LOCAL.cmd` y `VER_BD_LOCAL.cmd` preparan y consultan la copia en tu PC.

## Iniciar el portal

1. Instala [Node.js 24 LTS](https://nodejs.org/en/download/) para Windows si todavía no lo tienes. Luego extrae todo el ZIP.
2. En la carpeta `Valle_Salud_Local`, abre `INICIAR_LOCAL.cmd` con doble clic. La primera vez descarga las dependencias y crea las tablas locales.
3. Cuando la ventana diga `Ready on http://127.0.0.1:8787`, abre [Valle Salud local](http://127.0.0.1:8787) en Chrome. Mantén la ventana de la consola abierta mientras pruebas. Para detener el portal, presiona **Ctrl+C** en esa ventana.

Usa usuarios y datos ficticios para las pruebas. La base local empieza vacía y los registros que crees se conservan en esa carpeta entre reinicios.

## Ver los logs

La ventana de inicio muestra las solicitudes al servidor. También quedan guardadas en `logs\portal.log`. Por ejemplo, un registro válido genera una línea como `POST /api/portal/registro 201`. Puedes abrir el archivo con el Bloc de notas.

Para ver nuevas líneas en directo, abre PowerShell en la carpeta del proyecto y ejecuta:

```powershell
Get-Content .\logs\portal.log -Tail 25 -Wait
```

El cotizador calcula en la pestaña del navegador. Para inspeccionar actividad del navegador y solicitudes, abre **F12 → Consola** o **F12 → Red** en Chrome.

## Ver la base de datos

Abre `VER_BD_LOCAL.cmd` después de iniciar el portal. Muestra los últimos registros guardados en `accounts` (cuentas), `contacts` (consultas) y `sessions` (sesiones). Para comprobar un registro, crea un usuario ficticio en el portal y vuelve a abrir ese archivo.

La base es SQLite, ejecutada por el entorno local de Cloudflare D1. El archivo `.sqlite` de datos tiene un nombre largo y queda en `.wrangler\state\v3\d1\miniflare-D1DatabaseObject\`. Las migraciones están en `drizzle\`.

Puedes ejecutar una consulta desde PowerShell en la carpeta del proyecto:

```powershell
node .\scripts\qa-local.mjs sql "SELECT username, age, dependents FROM accounts;"
```

## Código de la copia

- `app/page.tsx` contiene la interfaz.
- `app/api/portal/[action]/route.ts` contiene las operaciones de registro, sesión y contacto.
- `db/schema.ts` describe las tablas.
- `README.md` contiene la documentación original del proyecto.
