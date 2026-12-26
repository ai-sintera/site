# Sintera Brand and Repository Marks

## Core idea

Sintera means separate pieces becoming one reliable system. The visual identity uses a single flowing `S` monogram surrounded by small grains. The continuous stroke represents a run moving through the system. The grains represent agents, skills, evidence, environments, providers, and operators.

The mark must feel technical and deliberate. Avoid robot heads, chat bubbles, generic infinity symbols, and stock circuit-board patterns.

## Organization mark

### Sintera Core

The organization mark is a flowing `S` stroke with four small grains around it. The center remains open so the mark feels like motion and space rather than a sealed badge.

```text
       •       •
          S
       •       •
```

The center is never filled. It is the most important negative space in the identity.

### Organization lockup

```text
[Sintera Core]  SINTERA
                Agent systems that improve by shipping
```

Use the full lockup on the organization profile, website header, presentations, and release pages.

## Product mark

### Sintera Runtime

The product mark uses the same Core symbol with a short forward arrow attached to the stroke. The arrow represents a run moving from execution to verification.

```text
       •
     S ---->
       •
```

The product wordmark is `Sintera` in a geometric sans-serif. The runtime descriptor is set in a compact mono face.

```text
SINTERA / RUNTIME
```

## Repository marks

Each repository receives one variation of the six-grain system. The shape remains consistent, while one structural gesture identifies the repository.

| Repository | Mark gesture | Meaning | Accent |
|---|---|---|---|
| `sintera` | Core with forward cut | coordinator and verified runtime | Coral `#FF6B4A` |
| `site` | Core inside an open frame | public surface and documentation | Cyan `#32D6C8` |
| `.github` | Core with three orbit dots | governance and automation | Amber `#FFC857` |
| `benchmarks` | Core inside a target ring | measurable evaluation | Cobalt `#5C7CFA` |
| `integrations` | two interlocked cores | provider and harness adapters | Lime `#C7F36B` |
| `examples` | one core becoming three sparks | learning through working examples | Orange `#FF9F43` |
| `infrastructure` | core over three stacked planes | deployment and operations | Steel `#8FA3BF` |

## Color system

### Base colors

```css
:root {
  --sintera-ink: #0B1020;
  --sintera-paper: #F7F4EE;
  --sintera-muted: #8FA3BF;
  --sintera-coral: #FF6B4A;
  --sintera-cyan: #32D6C8;
  --sintera-amber: #FFC857;
  --sintera-cobalt: #5C7CFA;
  --sintera-lime: #C7F36B;
  --sintera-orange: #FF9F43;
}
```

Use `--sintera-ink` for the primary mark on light surfaces and `--sintera-paper` for the mark on dark surfaces. Repository accents are used for the forward cut, documentation labels, and small badges. They do not recolor the entire logo.

## Typography

- Wordmark and headings use Space Grotesk or Sora.
- Technical labels and version numbers use IBM Plex Mono.
- Body copy uses a neutral grotesk with strong x-height.

Do not use default system typography in the public brand lockup.

## Construction rules

- Use a 6 by 6 construction grid.
- Keep the monogram stroke width between 10 and 13 percent of the mark width.
- Keep the center opening at least 22 percent of the mark width.
- Keep the grains small enough to support the continuous stroke.
- Keep the forward arrow aligned to the 3 o'clock axis for product marks.
- Keep the mark legible at 16 by 16 pixels.
- Use the single-color version for favicons and terminal output.

## Repository avatar system

GitHub avatars should use the symbol only. The repository accent identifies the repo. The organization avatar uses the multicolor Core mark. Product releases use the product mark in coral.

```text
Organization   multicolor Core
Product        coral Core with forward cut
Runtime        coral
Site           cyan
Benchmarks     cobalt
Integrations   lime
Examples       orange
Infrastructure steel
```

## Marketing language

Primary line:

> Sintera turns agent work into a verified engineering system.

Secondary line:

> Execute. Verify. Improve.

Repository descriptions:

- `sintera` — Verified agent runtime for software delivery and evolving skills.
- `site` — Sintera marketing site and product documentation.
- `.github` — Organization-wide workflows, policies, and community templates.
- `benchmarks` — Reproducible tasks, manifests, and evaluation fixtures for Sintera.
- `integrations` — Provider, harness, and evaluator adapters for Sintera.
- `examples` — Small, runnable Sintera projects and walkthroughs.
- `infrastructure` — Deployment, release, and operational configuration for Sintera.

## Asset set

The initial asset set should contain:

```text
brand/
  logo-core.svg
  logo-runtime.svg
  logo-core-mono.svg
  wordmark-dark.svg
  wordmark-light.svg
  repository-marks/
    runtime.svg
    site.svg
    github.svg
    benchmarks.svg
    integrations.svg
    examples.svg
    infrastructure.svg
  favicon.svg
  social-card.svg
  png/
    organization.png
    product.png
    site.png
    benchmarks.png
    integrations.png
    examples.png
    infrastructure.png
```

The SVGs should be hand-authored from the construction rules above. Raster exports are generated from the SVG source and are never the source of truth.

GitHub organization and repository avatars use the PNG exports under `brand/png/`. Each export is 1024 by 1024 pixels.

## Usage boundaries

- The organization mark identifies the Sintera ecosystem.
- The product mark identifies the runtime and releases.
- Repository marks identify implementation areas.
- Repository marks never appear as independent brands.
- Third-party provider logos remain separate and use their own brand guidelines.
