# Gotham Collage • Gotham Tower

## Public experience

This design replaces the former public portal specification. Gotham Collage is a student-led venture studio. Keep the public story in the founder’s voice for personal experience only. Never publish member profiles, testimonials, projections, funding promises, equity percentages or invented project information. The seven segments represent the team. Second year is part of the story. All students, builders, founders and mentors are welcome.

The opening headline is “Talent is everywhere. Access isn’t.” The entrance, hosts, working lift and four destinations form a continuous 3D visit. Black stone, brushed titanium and white typography anchor the scene. Use warm lobby light, ice blue at the rings, red on the cabin panel, blue in the lab, mint in the gallery and dawn light on the roof. Use live HTML for navigation and content. The concept boards and Blender sources are local production materials, excluded from the public bundle and Docker context.

| URL | Altitude | Interaction |
| --- | --- | --- |
| `#home` or site root | Street | The first root visit plays a skippable 3.7 second approach. Enter triggers staggered bows and aligns the rings. |
| `#lobby` | 0 m on direct entry | Use the directory or press the physical panel. Back to lift returns to the cabin on the floor just visited. Select 00 to descend. |
| `#story` | 12 m | Four founder beats, seven workstations and a segmented crest. |
| `#engine` | 28 m | Connect, Build and Launch change the articulated arms and inspection lighting. |
| `#projects` | 48 m | Project 001, Chatty Bird, In development. Tap the bird or use the replay button. |
| `#vision` | 72 m | Sunrise and invitations to [LinkedIn](https://www.linkedin.com/company/gotham-collage) and [Instagram](https://www.instagram.com/gothamcollage/). |

Studio opens the directory. About, elevator, studio, chatty-bird, numeric and floor-00 through floor-04 hashes are aliases. Use arrows and Enter in the directory, left and right on the story and lab, digits 0–4 for destinations, and Escape to close menus, skip travel or return. Sign in retains the existing member and admin screens. Sound starts off. Sound preference uses local storage, approach and lightweight preferences use session storage. Reduced motion, unavailable WebGL, lost context or failure to load a required model select the HTML experience. An unavailable optional host leaves the entrance usable.

## Implementation map

- `src/App.jsx` mounts the lazy public branch exclusively on welcome. Set `VITE_LEGACY_PORTAL=true` before starting Vite or building to restore the old public component. The original floor files remain dormant.
- `src/tower/GothamTowerExperience.jsx` handles public history, semantic controls and the error boundary. `journey.js` defines floors, copy, routes, quality and travel math. Brand and social configuration live in `src/config.js`. Runtime paths live in `src/constants/assets.js`.
- `controller.js` owns discrete state and continuous travel. `Renderer.jsx` mounts one React Three Fiber canvas and camera, cancels obsolete loads, switches rooms, pauses hidden rendering and reduces pixel density on slow frames. `audio.js` synthesizes the motor and chime.
- `geometry.js`, `city.js`, `entrance.js`, `hosts.js`, `cabin.js`, `rooms.js`, `atelier.js` and `vault.js` build the environment. Window light patterns and haze are procedural. The polished floor uses an additional reflection pass. `crest.json` contains seven outline groups traced from the original transparent crest.
- `src/context/AuthContext.jsx` retains session and account ownership. Hashes `#member`, `#login`, `#signin` and `#admin` remain private entry points. Keep the induction gate, personalized letter, acknowledgment, member announcements and administrative operations behind these screens. `src/private.css` scopes private styling. PDF libraries load on download.

## Art assets

The supplied unanimated `Portal.glb` and `ChattyBird.glb` are copied byte for byte into `public/assets/tower/`. The source geometry was inspected in the supplied Blender generator. The adapted `src/tower/motion.js` drives named pivots and the fork from their rest transforms. Updating either GLB requires rerunning the hierarchy and motion checks.

The optional bespoke hosts were absent. Runtime hosts are adapted from the formal outfits and idle animations in [Avatar Studio](https://github.com/memoriesrohit/avatar-studio), derived from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). Retain `AVATAR_LICENSE.txt` and `THIRD_PARTY_NOTICES.md` alongside the GLBs. Only the body, hair, formal clothing, idle animation, eyelid and smile targets are needed. These are fictional, game-resolution characters. For closer reference fidelity, replace them with two licensed, realistic formalwear models. Check embedded textures, a planted idle clip, hands, hair, skin, eye bones, bilateral eyelid and smile morphs, neck and upper spine pivots, front +Z, up +Y, foot contact and clearance through the complete bow. Adjust the rig map and material names in `hosts.js` when changing suppliers.

## Local verification

Use Node 22 with npm. On Windows run `npm.cmd ci` on a fresh checkout. Run `npm.cmd run build`, `npm.cmd test` and `npm.cmd run test:browser`. The browser suite requires installed Chrome, starts its own loopback static server and intercepts all API calls using synthetic data. It never starts Express application routes or SQLite. For public preview without a database, run `npm.cmd exec -- vite preview --host 127.0.0.1 --port 4173` with the API offline. Vite may log an unavailable session endpoint. For full local development use `npm.cmd run dev` with an isolated development database, then open http://localhost:3000. The existing API uses port 5000.

Before any production release, review server-side admin authorization, identifier matching and default credential handling separately. Recheck physical mobile GPU performance, media preferences, keyboard paths, PDF pagination with unusually long induction messages and end-to-end account operations against a disposable backend.
