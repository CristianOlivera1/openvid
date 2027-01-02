
<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Openvid

Editor de video y mockups que funciona en el navegador (https://openvid.dev): graba la pantalla o importa un video/imagen, añade zooms, fondos, mockups 2D/3D, audio y elementos, y exporta. La edición y la exportación de video ocurren en el cliente; el servidor solo cubre autenticación, emails, feedback, búsqueda de fotos y codificación de imágenes de respaldo.

## Stack

- Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind CSS 4, shadcn/Radix
- next-intl, Supabase (auth y datos), Resend + React Email
- Canvas 2D, Three.js / React Three Fiber, MediaBunny (WebCodecs), FFmpeg.wasm, html-to-image
- Gestor de paquetes y runtime: Bun 1.5.0 (versión fijada en `packageManager`). Alias de imports: `@/*` apunta a la raíz del repo

## Comandos

```bash
bun run dev
bun run build
bunx tsc --noEmit
bun run test
bun run email
```

- `bun run lint` sobre todo el repo tarda varios minutos; para iterar, usar `bunx eslint <rutas>`.
- Los tests usan la API `node:test` e importan los `.ts` directamente, así que los módulos probados no pueden depender en tiempo de ejecución del alias `@/`.
- Variables de entorno: copiar `.env.example`. Supabase es necesario para la autenticación; las claves de fotos son opcionales.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `app/[locale]/` | Páginas por grupos: `(home)`, `(editor)`, `(auth)`, `(legal)`, más `auth/callback` |
| `app/api/` | Route handlers, sin prefijo de idioma |
| `app/components/` | Componentes de producto: `common`, `seo`, `ui/home`, `ui/editor` |
| `app/contexts/` | `useAuth`, `RecordingContext`, `Mockup3dContext` |
| `components/ui/` | Primitivas shadcn y controles reutilizables |
| `components/emails/` | Plantillas de React Email |
| `hooks/` | Lógica con estado del editor: grabación, exportación, audio, zoom, atajos, undo |
| `lib/` | Lógica sin UI: dibujo en canvas, animación, cachés IndexedDB, sonidos, SEO |
| `types/` | Tipos de dominio; varios archivos incluyen también valores por defecto y helpers |
| `utils/` | Clientes de Supabase (`client`, `server`, `admin`, `middleware`) y Resend |
| `messages/` | Traducciones `en`, `es`, `ru`, `ko` |
| `public/` | Modelos GLB, HDRI, binarios de FFmpeg y Draco, imágenes y videos |

Hay dos carpetas de componentes distintas: `app/components/` (producto) y `components/` (reutilizable).

## Rutas, idiomas y autenticación

- `proxy.ts` (no `middleware.ts`) combina next-intl con la renovación de la sesión de Supabase. Las URLs siempre llevan idioma. Si se añade una carpeta estática a `public/`, comprobar su `matcher`.
- Los idiomas se definen en `i18n.ts`, pero también están escritos a mano en los `headers` de `next.config.ts`.
- Para navegar entre páginas localizadas, usar `Link`, `useRouter`, etc. de `@/navigation`.
- `app/[locale]/layout.tsx` solo envía al cliente los namespaces listados en `publicMessages`. Un namespace nuevo usado por un componente cliente público debe añadirse ahí. El layout del editor envía todos los mensajes.
- El proxy no bloquea el editor a usuarios sin sesión; solo redirige fuera de `/login` a quien ya la tiene.
- `utils/supabase/admin.ts` usa la service role key: solo servidor.
- Las tablas usadas desde el código son `user_profiles` y `feedback`. El esquema (`supabase-setup.sql`) es local y no está versionado.
- El SEO se centraliza en `lib/seo.ts` (`buildPageMetadata`). Las páginas públicas nuevas se añaden a mano en `app/sitemap.xml/route.ts`.

## API

| Ruta | Función |
| --- | --- |
| `GET /api/photos` | Busca en Unsplash, Pexels y Pixabay |
| `POST /api/export-image` | Codifica imágenes con sharp cuando el navegador no puede |
| `POST /api/feedback` | Guarda feedback, con límite de peticiones en memoria |
| `GET /api/github` | Estrellas del repositorio |
| `POST /api/cron/send-daily-emails` | Envío por lotes, protegido con `CRON_SECRET`; envía emails reales |
| `GET, POST /api/email/unsubscribe` | Baja mediante enlace firmado |

## Arquitectura del editor

`app/[locale]/(editor)/editor/page.tsx` (unas 3600 líneas) es el orquestador: contiene casi todo el estado y lo pasa por props. El modo se elige por URL: video por defecto, `?mode=photo` para fotos.

**Estado y undo/redo.** El estado vive en `useState` individuales, hooks y `Mockup3dContext`. Con un debounce de 300 ms se copia a un `EditorState` en `useUndoRedo` (máximo 50 pasos); al deshacer, un efecto devuelve ese snapshot a cada estado. Una propiedad editable nueva debe añadirse en:

1. `types/editor-state.types.ts` (tipo y valor inicial)
2. El efecto que llama a `setEditorState` y sus dependencias
3. El efecto que restaura al cambiar `undoRedoVersion`
4. La persistencia: `lib/video-project-cache.ts` y/o `types/image-project.types.ts` con `hooks/useImageProjects.ts`, incluyendo guardado y carga en la página

**Renderizado.** `VideoCanvas.tsx` (unas 2900 líneas) muestra la vista previa y dibuja los fotogramas de exportación. Expone `VideoCanvasHandle` (`drawFrame`, `getExportCanvas`, `getPreviewContainer`). Como vista previa y exportación tienen caminos de dibujo distintos, todo cambio visual debe comprobarse en ambas.

**Exportación de video** (`hooks/useVideoExport.ts`), fotograma a fotograma con `drawFrame`:

- MP4: MediaBunny / WebCodecs, con el elemento de video como alternativa para decodificar
- GIF y WebM transparente: FFmpeg.wasm, servido desde `public/ffmpeg`
- Resoluciones, bitrate y fps: `QUALITY_SETTINGS` en `lib/constants.ts`

**Exportación de imagen** (`hooks/useImageExport.ts`): html-to-image sobre la vista previa y codificación en `lib/image-codecs/exportEncoders.ts`, que puede recurrir a `/api/export-image`.

**Mockups 2D.** Cada uno tiene dos implementaciones que deben coincidir: React para la vista previa (`app/components/ui/editor/mockups/`) y Canvas para exportar (`lib/mockup-canvas/`). Al añadir uno, registrarlo en:

- `mockups/index.ts` y `MockupWrapper.tsx`
- `lib/mockup-canvas/index.ts` y el `switch` de `lib/mockup-canvas.utils.ts`
- `lib/mockup-data.tsx`
- `BOTTOM_ONLY_RADIUS_MOCKUPS` en `lib/constants.ts`, si aplica

**Mockups 3D.** Visores en `app/components/ui/editor/mockups-3d/`, con escena común en `Mockup3DStage.tsx`. Dispositivos en `types/mockup.types.ts`, ajustes en `lib/phone3d.utils.ts`, cámara en `lib/viewer-controls3d.ts` y animación en `lib/mockup-motion*.ts`. Al exportar, `lib/export-screen-swapper.ts` sustituye la textura de video por el fotograma exacto.

**Timeline.** Los clips y sus operaciones (dividir, recortar, reordenar) están en `types/video-track.types.ts`. Al cambiar clips, `lib/timeline-overlay-remap.ts` recoloca los overlays. Zooms, movimientos, elementos, animaciones y fotogramas de cámara siguen a su clip; el audio mantiene su posición y solo se acorta si el video termina antes. La escala, la regla y el avance por fotograma están en `lib/timeline-scale.ts`. Tests en `tests/timeline.test.mjs`.

## Persistencia local

Los proyectos se guardan en el navegador, no en Supabase. Cada módulo abre su propia base IndexedDB:

| Base | Módulo |
| --- | --- |
| `openvidDB` | `hooks/useScreenRecording.ts` (grabación actual, 7 días) |
| `openvid-uploaded-videos` | `lib/video-upload-cache.ts` (video actual, 7 días) |
| `openvid-videos-library` | `lib/videos-library.ts` (biblioteca, 60 días) |
| `openvid-video-project` | `lib/video-project-cache.ts` (proyecto, audios y cámara) |
| `openvid-image-projects` | `lib/image-projects-cache.ts` |
| `openvid-uploaded-images` | `lib/image-upload-cache.ts` |
| `openvid-thumbnails` | `lib/thumbnail-cache.ts` |

Al cambiar stores o índices, subir `DB_VERSION` y mantener compatibles los proyectos ya guardados. Revocar los object URLs que dejen de usarse.

## Convenciones

- No añadir comentarios al código nuevo.
- Los textos visibles van en los cuatro archivos de `messages/`, con las mismas claves.
- Three.js, FFmpeg, IndexedDB y WebCodecs solo funcionan en el cliente; cargar con `lazy` los paneles pesados.
- `/images`, `/svg`, `/models`, `/hdri` y `/ffmpeg` se sirven con caché inmutable de un año: al modificar un archivo, cambiarle el nombre.
- `openvid-autozoom/` y `scripts/` son carpetas locales ignoradas por git. No leer, analizar ni modificar `openvid-autozoom/`.
