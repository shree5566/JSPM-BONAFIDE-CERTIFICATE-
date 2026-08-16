/**
 * Official School Emblem Logo with 100% Transparent Background
 * Jijamata Shikshan Prasarak Mandal's
 * Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati
 */

export const DEFAULT_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 560" width="100%" height="100%">
  <defs>
    <!-- Gold Trim Gradients -->
    <linearGradient id="goldOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="30%" stop-color="#EAB308" />
      <stop offset="70%" stop-color="#CA8A04" />
      <stop offset="100%" stop-color="#854D0E" />
    </linearGradient>

    <linearGradient id="goldInnerGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#CA8A04" />
      <stop offset="50%" stop-color="#FEF08A" />
      <stop offset="100%" stop-color="#A16207" />
    </linearGradient>

    <!-- Shield Maroon / Crimson Gradient -->
    <radialGradient id="shieldMaroonGrad" cx="50%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#DC2626" />
      <stop offset="45%" stop-color="#991B1B" />
      <stop offset="80%" stop-color="#7F1D1D" />
      <stop offset="100%" stop-color="#450A0A" />
    </radialGradient>

    <!-- Ribbon Gradient -->
    <linearGradient id="ribbonGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#991B1B" />
      <stop offset="50%" stop-color="#7F1D1D" />
      <stop offset="100%" stop-color="#450A0A" />
    </linearGradient>

    <linearGradient id="ribbonFoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#3B0707" />
      <stop offset="100%" stop-color="#5B0C0C" />
    </linearGradient>

    <!-- Drop Shadow for Dimensionality -->
    <filter id="emblemGlow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.25" />
    </filter>
  </defs>

  <!-- Background Ribbon (Flowing behind & underneath the shield) -->
  <g id="ribbon-banner">
    <!-- Left Ribbon Tail (Swallowtail fold) -->
    <path d="M 120 375 L 35 375 L 65 405 L 35 435 L 125 435 L 135 390 Z" fill="url(#ribbonGrad)" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round" />
    <!-- Left Ribbon Fold Shadow -->
    <path d="M 120 375 L 135 390 L 125 435 Z" fill="url(#ribbonFoldGrad)" />

    <!-- Right Ribbon Tail (Swallowtail fold) -->
    <path d="M 380 375 L 465 375 L 435 405 L 465 435 L 375 435 L 365 390 Z" fill="url(#ribbonGrad)" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round" />
    <!-- Right Ribbon Fold Shadow -->
    <path d="M 380 375 L 365 390 L 375 435 Z" fill="url(#ribbonFoldGrad)" />

    <!-- Center Curved Ribbon Banner Body -->
    <path d="M 90 395 C 170 435, 330 435, 410 395 C 418 425, 400 455, 330 470 C 250 485, 170 470, 90 435 Z" fill="url(#ribbonGrad)" stroke="#CA8A04" stroke-width="3.5" stroke-linejoin="round" />
  </g>

  <!-- Main Heraldic Shield -->
  <g id="shield" filter="url(#emblemGlow)">
    <!-- Outer Shield Contour (Gold rim + Crimson body) -->
    <path d="M 250 30 
             C 335 30, 395 38, 410 65 
             C 415 155, 418 290, 365 395 
             C 325 470, 275 510, 250 535 
             C 225 510, 175 470, 135 395 
             C 82 290, 85 155, 90 65 
             C 105 38, 165 30, 250 30 Z"
          fill="url(#shieldMaroonGrad)" 
          stroke="url(#goldOuterGrad)" 
          stroke-width="12" 
          stroke-linejoin="round" />

    <!-- Inner Decorative Gold Inset Pinstripe -->
    <path d="M 250 48 
             C 328 48, 380 55, 394 78 
             C 398 160, 401 280, 352 380 
             C 315 450, 270 488, 250 510 
             C 230 488, 185 450, 148 380 
             C 99 280, 102 160, 106 78 
             C 120 55, 172 48, 250 48 Z"
          fill="none" 
          stroke="url(#goldInnerGrad)" 
          stroke-width="3.5" 
          stroke-linejoin="round" 
          opacity="0.95" />
  </g>

  <!-- Laurel Wreath & Monogram (White Crisp Elements) -->
  <g id="emblem-insignia" fill="#FFFFFF" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
    
    <!-- LEFT LAUREL BRANCH -->
    <!-- Leaf pair 1 (Top) -->
    <path d="M 160 115 C 152 102, 170 92, 182 100 C 185 110, 172 120, 160 115 Z" />
    <path d="M 188 122 C 185 110, 202 102, 210 112 C 210 125, 198 130, 188 122 Z" />
    <!-- Leaf pair 2 -->
    <path d="M 142 150 C 130 140, 148 125, 162 135 C 165 148, 152 158, 142 150 Z" />
    <path d="M 172 158 C 165 145, 185 138, 195 148 C 196 160, 182 168, 172 158 Z" />
    <!-- Leaf pair 3 -->
    <path d="M 130 195 C 118 185, 134 168, 150 178 C 152 192, 140 202, 130 195 Z" />
    <path d="M 160 202 C 152 188, 172 180, 182 192 C 184 205, 170 212, 160 202 Z" />
    <!-- Leaf pair 4 (Middle) -->
    <path d="M 125 245 C 112 235, 128 218, 145 228 C 148 242, 135 255, 125 245 Z" />
    <path d="M 155 252 C 145 238, 168 230, 178 242 C 180 255, 165 264, 155 252 Z" />
    <!-- Leaf pair 5 -->
    <path d="M 128 300 C 116 290, 132 272, 148 282 C 150 298, 138 310, 128 300 Z" />
    <path d="M 158 305 C 148 290, 170 282, 180 295 C 182 310, 166 318, 158 305 Z" />
    <!-- Leaf pair 6 (Lower) -->
    <path d="M 142 355 C 130 345, 148 328, 162 338 C 165 352, 152 365, 142 355 Z" />
    <path d="M 170 358 C 160 342, 182 335, 192 348 C 194 362, 178 370, 170 358 Z" />
    <!-- Leaf pair 7 (Bottom curving in) -->
    <path d="M 172 405 C 160 395, 178 378, 192 388 C 195 402, 182 415, 172 405 Z" />
    <path d="M 198 402 C 190 388, 210 380, 220 392 C 222 408, 206 415, 198 402 Z" />

    <!-- Stem Left -->
    <path d="M 178 115 C 145 190, 140 310, 215 425" fill="none" stroke-width="4.5" stroke-linecap="round" />

    <!-- RIGHT LAUREL BRANCH -->
    <!-- Leaf pair 1 (Top) -->
    <path d="M 340 115 C 348 102, 330 92, 318 100 C 315 110, 328 120, 340 115 Z" />
    <path d="M 312 122 C 315 110, 298 102, 290 112 C 290 125, 302 130, 312 122 Z" />
    <!-- Leaf pair 2 -->
    <path d="M 358 150 C 370 140, 352 125, 338 135 C 335 148, 348 158, 358 150 Z" />
    <path d="M 328 158 C 335 145, 315 138, 305 148 C 304 160, 318 168, 328 158 Z" />
    <!-- Leaf pair 3 -->
    <path d="M 370 195 C 382 185, 366 168, 350 178 C 348 192, 360 202, 370 195 Z" />
    <path d="M 340 202 C 348 188, 328 180, 318 192 C 316 205, 330 212, 340 202 Z" />
    <!-- Leaf pair 4 (Middle) -->
    <path d="M 375 245 C 388 235, 372 218, 355 228 C 352 242, 365 255, 375 245 Z" />
    <path d="M 345 252 C 355 238, 332 230, 322 242 C 320 255, 335 264, 345 252 Z" />
    <!-- Leaf pair 5 -->
    <path d="M 372 300 C 384 290, 368 272, 352 282 C 350 298, 362 310, 372 300 Z" />
    <path d="M 342 305 C 352 290, 330 282, 320 295 C 318 310, 334 318, 342 305 Z" />
    <!-- Leaf pair 6 (Lower) -->
    <path d="M 358 355 C 370 345, 352 328, 338 338 C 335 352, 348 365, 358 355 Z" />
    <path d="M 330 358 C 340 342, 318 335, 308 348 C 306 362, 322 370, 330 358 Z" />
    <!-- Leaf pair 7 (Bottom curving in) -->
    <path d="M 328 405 C 340 395, 322 378, 308 388 C 305 402, 318 415, 328 405 Z" />
    <path d="M 302 402 C 310 388, 290 380, 280 392 C 278 408, 294 415, 302 402 Z" />

    <!-- Stem Right -->
    <path d="M 322 115 C 355 190, 360 310, 285 425" fill="none" stroke-width="4.5" stroke-linecap="round" />

    <!-- Bottom Ribbon Tie & Calligraphic Flourishes -->
    <path d="M 215 425 C 235 435, 265 435, 285 425 C 275 448, 225 448, 215 425 Z" fill="#FFFFFF" />
    <path d="M 235 430 C 210 445, 195 465, 210 475 C 225 480, 240 455, 248 435" fill="none" stroke-width="3" />
    <path d="M 265 430 C 290 445, 305 465, 290 475 C 275 480, 260 455, 252 435" fill="none" stroke-width="3" />

    <!-- CENTRAL ORNATE GOTHIC MONOGRAM 'J' -->
    <g id="letter-J" stroke="none">
      <!-- Upper Left Hook & Flourish -->
      <path d="M 235 150 
               C 215 140, 195 152, 198 172 
               C 200 185, 212 195, 225 190 
               C 238 185, 242 168, 235 155 
               C 248 152, 275 148, 295 155 
               C 310 160, 312 172, 300 178 
               C 288 182, 280 175, 278 165 
               C 268 162, 255 165, 252 175
               L 252 230
               L 278 230
               L 278 245
               L 252 245
               L 252 320
               C 252 355, 242 385, 218 398
               C 192 412, 160 405, 150 380
               C 142 360, 158 340, 178 345
               C 195 350, 198 368, 185 378
               C 198 380, 215 372, 222 355
               C 228 340, 228 315, 228 280
               L 228 245
               L 205 245
               L 205 230
               L 228 230
               L 228 175
               C 228 160, 232 152, 235 150 Z" />

      <!-- Center Crossbar Accent -->
      <path d="M 195 237 C 220 232, 260 232, 288 237 C 288 242, 260 244, 238 244 C 218 244, 195 242, 195 237 Z" fill="#FFFFFF" />
    </g>
  </g>
</svg>`;

/**
 * Returns clean transparent SVG as Data URL for <img> tags and canvas renderers
 */
export const DEFAULT_LOGO_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  DEFAULT_LOGO_SVG.trim()
)}`;
