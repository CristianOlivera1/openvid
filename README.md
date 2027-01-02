<div align="center">
   
<picture>
  <source
    media="(prefers-color-scheme: dark)"
    srcset="https://github.com/user-attachments/assets/c8fb0340-e05d-403e-9805-b1006a6218cc"
  />

  <img
    width="50%"
    alt="openvid"
    src="https://openvid.dev/images/pages/openvid-animation.svg"
  />
</picture>

  ## Create professional demos and mockups in seconds, directly in your browser
  **Record your screen or upload a video, add smooth zooms, device mockups, 3D effects, and custom backgrounds - export a cinematic demo.**

[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=next.js&logoColor=white)](https://nextjs.org)
[![FFmpeg.wasm](https://img.shields.io/badge/FFmpeg.wasm-007808?logo=ffmpeg&logoColor=white)](https://ffmpeg.org)
[![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)](https://threejs.org)
[![Discord Community](https://img.shields.io/badge/Discord-Community-5865F2?logo=discord&logoColor=white)](https://discord.gg/aBu5A2tBXb)
</div>

<div align="center">
   <img width="952" height="550" alt="Openvid editor turning a screen recording into a product demo" src="https://github.com/user-attachments/assets/90c23e69-a542-4887-ab4c-955e6e39e981" />
</div>

## Features

### Record or import
- **Screen recording** - Capture a tab, a window or the whole screen, with optional camera and microphone
- **Video upload** - MP4, WebM, QuickTime and MKV
- **Photo mode** - Turn screenshots and images into mockups

### Mockups
- **2D frames** - 21 styles, including macOS, Chrome, Brave, VS Code, iPhone and Galaxy S24 Ultra
- **3D devices** - iPhone 13 Pro, 15 Pro, 17 Pro, iPhone Duo, iPad mini, laptop and more
- **Motion presets** - Entrance, continuous and exit animations

### Backgrounds
- 280+ built-in wallpapers
- Your own images, or search Unsplash, Pexels and Pixabay
- Solid colors, gradients and transparency

### Canvas elements
- Text, shapes, SVG and image overlays
- Masks for images and video

### Zoom and camera
- Zoom fragments placed on the timeline, with speed and easing control
- 3D camera movement with tilt and rotation

### Timeline and audio
- Multiple clips that can be split, trimmed and reordered
- Multiple audio tracks with trimming and volume, plus a built-in sound library
- Undo and redo

### Export

| Quality | Resolution |
| --- | --- |
| 4K | 3840×2160 |
| 2K | 2560×1440 |
| 1080p | 1920×1080 |
| 720p | 1280×720 |
| 480p | 854×480 |

- **Video** - MP4 (H.264) at 30, 60 or 120 fps, WebM (VP8) with transparency, and GIF
- **Image** - PNG, JPG, WebP and AVIF

### Languages
English, Spanish, Russian and Korean.

---

## Screenshots

<img width="1091" height="480" alt="zoom" src="https://github.com/user-attachments/assets/b163c6a6-7946-47a5-9c21-b0b5c1c9c836" />


<table width="100%">
  <tr>
    <td width="60%">
      <a href="https://www.youtube.com/watch?v=BreTDBD_pGY" target="_blank">
        <img
          src="https://github.com/user-attachments/assets/82a82dc8-ce81-4d78-829e-12c9ef096758"
          alt="Openvid demo video on YouTube"
          width="100%"
        />
      </a>
    </td>
    <td width="40%">
      <img
        src="https://github.com/user-attachments/assets/9053805f-aa96-4a45-8c0e-cddd46df5406"
        alt="Frame 1116606751"
        width="100%"
      />
    </td>
  </tr>
  <tr>
    <td width="60%">
      <img
        src="https://github.com/user-attachments/assets/a22c3d1b-a3d3-4934-ad6a-2c2542fd6206"
        alt="Frame 1116606753"
        width="100%"
      />
    </td>
    <td width="40%">
     <img
        src="https://github.com/user-attachments/assets/28ce5648-4085-4503-ac68-d8224f7bcccb"
        alt="Frame 1116606752"
        width="100%"
      />
    </td>
  </tr>
</table>

---

## Technology

- **App** - Next.js 16, React 19, TypeScript, Tailwind CSS 4, next-intl
- **Runtime and package manager** - Bun 1.5
- **Video** - MediaBunny (WebCodecs) for MP4, FFmpeg.wasm for GIF and transparent WebM
- **Rendering** - Canvas 2D and Three.js / React Three Fiber
- **Image export** - html-to-image, with sharp on the server when the browser cannot encode the format
- **Auth and data** - Supabase
- **Email** - Resend and React Email

Video editing and export run in your browser. Projects, recordings and uploads are kept in IndexedDB on your device. Cloud backups with Supabase Storage are planned.

---

## Quick Start

Requires [Bun](https://bun.sh) 1.5 and a Supabase project.

```bash
bun install
cp .env.example .env
bun run dev
```

Add your Supabase credentials to `.env` before starting the server, then open [http://localhost:3000](http://localhost:3000). The other variables in `.env.example` are only needed for photo search, analytics and email.

### Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Development server |
| `bun run build` | Production build |
| `bun run start` | Serve the production build |
| `bun run test` | Tests |
| `bun run lint` | ESLint |
| `bun run email` | Preview email templates |


---

## 💬 Community

Contributions are welcome! Join our **Discord** to collaborate: [![Discord](https://img.shields.io/badge/Discord-Join%20Chat-5865F2?logo=discord&logoColor=white)](https://discord.gg/aBu5A2tBXb)

## Contributors
<a href="https://github.com/CristianOlivera1/openvid/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=CristianOlivera1/openvid" />
</a>

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md)
