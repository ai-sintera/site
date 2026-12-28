# Accessibility and Content Checklist

## T000 design gates

- [x] Every planned route has a purpose, audience, canonical source, and owning role.
- [x] Proposed upstream behavior must be labelled; no shipped claim is invented.
- [x] Semantic landmarks, heading order, keyboard access, visible focus, and alt text are mandatory.
- [x] WCAG 2.2 AA contrast, reduced motion, and 320-CSS-pixel reflow are release gates.
- [x] Automated checks must be supplemented by manual keyboard and content review.
- [x] Templates and the constitution carry these requirements into future features.

## T001 shell implementation gates

- [x] Semantic header/nav/main/footer landmarks, one `h1`, skip navigation, and image alternatives.
- [x] Keyboard Tab/Enter, visible focus, no-JavaScript navigation, and reduced-motion checks pass.
- [x] Desktop and 320-pixel browser checks pass without horizontal overflow; screenshots reviewed.
- [x] Reviewed text and focus color pairs meet their WCAG AA thresholds; local fonts use `swap`.

These results cover only the technical T001 shell, not the reviewed T010/T020 routes or T030 release.

## Implementation gates (not run in T000)

- [ ] T010/T020: run route-level automated accessibility checks.
- [ ] T010/T020: manually complete keyboard, focus, heading, alt-text, and mobile review.
- [ ] T030: verify final color contrast, social metadata, and responsive production pages.
