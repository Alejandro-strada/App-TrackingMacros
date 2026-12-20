# UX and UI

The layout uses a mobile bottom bar and desktop sidebar. Page titles and the date selector anchor the dashboard. The pine nutrition panel separates measured data from the photographic scanner action. The history screen includes the calendar, a nutrient metric selector, and saved records.

The catalog and ingredient editor stack on narrow screens. AI matches show a USDA entry before it can be added. The weight remains unset until entered by the user. Dates, empty states, preferences, and messages are localized across Spanish and English. Individual catalog entries without translations retain their original USDA descriptions.

Semantic surface, text, accent, nutrient and destructive tokens live in `src/styles/app.css`. Controls have labeled actions, keyboard focus states, and generally at least 44 px targets. Reduced-motion preferences suppress the scanner sweep and transitions. The scan progress represents weight-file byte counts and becomes indeterminate during inference. The sweep is a CSS transform with opacity and runs only during work.

UI UX Pro Max informed the layout and accessibility checks. Impeccable informed the visual hierarchy and use of real content. Design System informed the semantic tokens. Motion Design and Animation Performance informed the CSS motion.
