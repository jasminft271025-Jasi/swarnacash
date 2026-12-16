# Decisions Log — SwarnaCash

## Phase 1

1. **Pure Static Architecture (`index.html`, `styles.css`, `app.js`):**
   - Chose vanilla HTML5, CSS3, and ES6+ JavaScript with zero external dependencies or CDN fonts/icons that could fail offline or in restricted environments. System UI font stack (`Inter` / `-apple-system` / `Segoe UI` / `Roboto`) with inline SVG icons ensures crisp rendering and zero external network dependencies.
2. **Hash Routing (`#/welcome`, `#/signup`, `#/kyc`, `#/consent`, `#/offer`, `#/accept`, `#/disbursed`):**
   - Used `window.location.hash` for routing so GitHub Pages serves `index.html` cleanly without 404s on refresh, and browser Back/Forward buttons work naturally alongside the in-app Back button.
3. **Persistent State (`localStorage` key `swarnacash_state_v1`):**
   - All user progress, current step, and prefilled sample data for Lakshmi are stored in `localStorage` so refreshing the page preserves the exact step and inputs. Clicking **Restart** clears `localStorage` and resets to `#/welcome`.
4. **Desktop Phone Frame + Mobile-First Viewport:**
   - On screens `>= 520px`, the app renders inside a centred, realistic mobile phone frame (`max-width: 412px`, subtle bezel, rounded corners, and shadow) over a warm neutral backdrop. On mobile screens (`< 520px`), it fills 100% of the viewport width and height seamlessly.
5. **Visual Identity:**
   - Chose a trustworthy, warm gold-and-emerald fintech palette: deep emerald green (`#0F5132` / `#14532D`) for trust and financial clarity, warm antique gold (`#D97706` / `#F59E0B`) as the SwarnaCash brand accent, and crisp off-white (`#FAF9F6`) card surfaces for high readability on mobile.
6. **Phase 1 Placeholders for Steps 2–7:**
   - Built the complete Welcome screen (with Jasmin Jariwala, "Option 1: Lending App", 2-line description, SwarnaCash value prop, and Start CTA) plus interactive clickable placeholder screens for Sign-Up, Identity Check, Consent, Offer, Accept, and Money Received—each showing Lakshmi's sample context, the relevant RBI 2025 compliance note, and working Next/Back/Restart navigation so the full 7-step flow can be clicked through end-to-end in Phase 1.
