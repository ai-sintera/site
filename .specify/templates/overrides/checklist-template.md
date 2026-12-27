# [FEATURE] Review Checklist

## Content and Ownership

- [ ] Every route has a canonical source, audience, and owning role.
- [ ] Proposed product behavior is labelled and is not presented as shipped.
- [ ] Internal links resolve and outbound claims have a reviewable source.

## Accessibility

- [ ] Landmarks, headings, keyboard order, focus, labels, and alternative text are reviewed.
- [ ] WCAG 2.2 AA contrast and reduced-motion behavior are verified.
- [ ] Pages reflow at 320 CSS pixels without horizontal page scrolling.
- [ ] Manual keyboard review supplements automated accessibility checks.

## Privacy and Security

- [ ] No credentials, private data, or personal information enter content or build metadata.
- [ ] Third-party requests and embeds are enumerated and approved.
- [ ] Analytics remain disabled until a compliant privacy policy is published.
- [ ] Preview builds have no production credentials or production publish permission.

## Assets

- [ ] Required SVG and PNG files exist at canonical `public/brand/` paths.
- [ ] PNG exports remain traceable to SVG sources and match documented dimensions.
- [ ] Brand geometry, color, clear space, typography, and alternative text follow the guide.

## Architecture and Deployment

- [ ] `architecture.yaml` validates and declares source, brand, deployment, and output paths.
- [ ] Formatting, lint, type, link, asset, test, and production build checks pass.
- [ ] Release metadata identifies the immutable source revision.
- [ ] Production rollback is documented and tested before deployment approval.

## Evidence

- [ ] Each selected FR and SC maps to an executed check or explicit manual review.
- [ ] `evidence.md` records commands, outcomes, limitations, and reviewer decision.
- [ ] No deferred, unavailable, or failed check is reported as successful.
